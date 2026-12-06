"use strict";
function createAutomationWorker({pool,providerRequest,recordUserUsage,logger=console,pollIntervalMs=30000,batchSize=2}){
  let timer=null,running=false,stopped=false;
  async function claimDueAutomations(){
    const client=await pool.connect();
    try{
      await client.query("BEGIN");
      const result=await client.query(
        "SELECT id,user_id,name,instructions,schedule_interval_minutes FROM atlas_automations WHERE enabled=TRUE AND trigger_type='interval' AND schedule_interval_minutes BETWEEN 15 AND 10080 AND next_run_at IS NOT NULL AND next_run_at<=NOW() ORDER BY next_run_at ASC LIMIT $1 FOR UPDATE SKIP LOCKED",
        [Math.max(1,Math.min(10,Number(batchSize)||2))]
      );
      for(const job of result.rows){
        await client.query("UPDATE atlas_automations SET next_run_at=NOW()+(schedule_interval_minutes*INTERVAL '1 minute'),last_run_at=NOW(),updated_at=NOW() WHERE id=$1",[job.id]);
      }
      await client.query("COMMIT");
      return result.rows;
    }catch(error){await client.query("ROLLBACK").catch(()=>{});throw error;}
    finally{client.release();}
  }
  async function execute(job){
    let runId=null;
    try{
      const started=await pool.query("INSERT INTO atlas_automation_runs(automation_id,user_id,status,input) VALUES($1,$2,'running',$3) RETURNING id",[job.id,job.user_id,"Zamanlanmış otomatik çalıştırma"]);
      runId=started.rows[0].id;
      const prompt="AUTOMATION: "+job.name+"\nINSTRUCTIONS:\n"+job.instructions+"\n\nINPUT:\nBu, zamanlanmış bir otomatik çalıştırmadır. Talimatları uygula ve sonucu raporla. Harici sistemlerde işlem yaptığını iddia etme.";
      const output=await providerRequest([
        {role:"system",content:"You are an ATLAS scheduled automation worker. Follow the stored instructions. Do not claim external actions were performed unless a connected tool actually performed them."},
        {role:"user",content:prompt}
      ]);
      await pool.query("UPDATE atlas_automation_runs SET status='completed',output=$1,finished_at=NOW() WHERE id=$2",[output,runId]);
      if(recordUserUsage)await recordUserUsage(job.user_id,Math.ceil((job.instructions.length+job.name.length)/4),Math.ceil(String(output).length/4));
    }catch(error){
      if(runId)await pool.query("UPDATE atlas_automation_runs SET status='failed',error=$1,finished_at=NOW() WHERE id=$2",[String(error.message||"Scheduled run failed").slice(0,1000),runId]).catch(()=>{});
      logger.error("ATLAS scheduled automation failed:",job.id,error.message);
    }
  }
  async function tick(){
    if(running||stopped)return;
    running=true;
    try{const jobs=await claimDueAutomations();await Promise.all(jobs.map(execute));}
    catch(error){logger.error("ATLAS automation scheduler error:",error.message);}
    finally{running=false;}
  }
  function start(){if(timer||stopped)return;timer=setInterval(tick,Math.max(5000,Number(pollIntervalMs)||30000));timer.unref?.();tick();logger.info("ATLAS automation scheduler started.");}
  function stop(){stopped=true;if(timer)clearInterval(timer);timer=null;}
  return {start,stop,tick,claimDueAutomations};
}
module.exports={createAutomationWorker};
