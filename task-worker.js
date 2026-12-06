"use strict";

// Durable project-task queue. PostgreSQL owns the queue state, so restarts and
// multiple Railway replicas do not lose or double-claim queued work.
function createTaskWorker({pool,providerRequest,recordUserUsage,logger=console,pollIntervalMs=5000,batchSize=2}){
  let timer=null,running=false,stopped=false;
  async function claim(){
    const client=await pool.connect();
    try{
      await client.query("BEGIN");
      const selected=await client.query(`
        SELECT t.id,t.title,t.description,t.assigned_agent,t.attempt_count,t.max_attempts,
          p.user_id,a.name AS agent_name,a.instructions AS agent_instructions
        FROM atlas_tasks t
        JOIN atlas_projects p ON p.id=t.project_id
        LEFT JOIN atlas_agents a ON a.id=t.assigned_agent
        WHERE t.status IN ('queued','pending')
          AND (t.next_run_at IS NULL OR t.next_run_at<=NOW())
        ORDER BY t.created_at ASC
        LIMIT $1 FOR UPDATE OF t SKIP LOCKED
      `,[Math.max(1,Math.min(10,Number(batchSize)||2))]);
      const jobs=[];
      for(const row of selected.rows){
        const updated=await client.query(`
          UPDATE atlas_tasks SET status='running',attempt_count=attempt_count+1,
            started_at=NOW(),last_error=NULL,updated_at=NOW()
          WHERE id=$1 AND status IN ('queued','pending')
          RETURNING attempt_count,max_attempts
        `,[row.id]);
        if(!updated.rows[0])continue;
        const run=await client.query(`
          INSERT INTO atlas_task_runs(task_id,user_id,attempt,status)
          VALUES($1,$2,$3,'running') RETURNING id
        `,[row.id,row.user_id,updated.rows[0].attempt_count]);
        jobs.push({...row,attempt_count:updated.rows[0].attempt_count,max_attempts:updated.rows[0].max_attempts,run_id:run.rows[0].id});
      }
      await client.query("COMMIT");
      return jobs;
    }catch(error){await client.query("ROLLBACK").catch(()=>{});throw error;}
    finally{client.release();}
  }
  async function execute(job){
    try{
      const system=job.agent_name
        ? "You are "+job.agent_name+". "+String(job.agent_instructions||"Complete the assigned task carefully.")
        : "You are an ATLAS project task worker. Complete the task carefully and report concrete results.";
      const output=await providerRequest([
        {role:"system",content:system+" Do not claim external actions, file changes, deployments, or tool calls unless they were actually performed."},
        {role:"user",content:"TASK: "+job.title+"\n\nDETAILS:\n"+String(job.description||"No additional details.")}
      ]);
      const saved=await pool.query(`
        UPDATE atlas_tasks SET status='completed',result=$1,completed_at=NOW(),
          next_run_at=NULL,last_error=NULL,updated_at=NOW()
        WHERE id=$2 AND status='running' RETURNING id
      `,[JSON.stringify({output,agent:job.agent_name||null}),job.id]);
      await pool.query(`
        UPDATE atlas_task_runs SET status=$1,output=$2,finished_at=NOW()
        WHERE id=$3
      `,[saved.rowCount?"completed":"cancelled",String(output).slice(0,50000),job.run_id]);
      if(saved.rowCount&&recordUserUsage){
        await recordUserUsage(job.user_id,Math.ceil((job.title.length+String(job.description||"").length)/4),Math.ceil(String(output).length/4));
      }
    }catch(error){
      const message=String(error?.message||"Task failed").slice(0,1000);
      const retry=job.attempt_count<job.max_attempts;
      const delay=Math.min(60,2**Math.min(job.attempt_count,6));
      await pool.query(`
        UPDATE atlas_tasks SET status=$1,last_error=$2,
          next_run_at=CASE WHEN $1='pending' THEN NOW()+($3*INTERVAL '1 minute') ELSE NULL END,
          completed_at=CASE WHEN $1='failed' THEN NOW() ELSE NULL END,updated_at=NOW()
        WHERE id=$4 AND status='running'
      `,[retry?"pending":"failed",message,delay,job.id]).catch(()=>{});
      await pool.query(`
        UPDATE atlas_task_runs SET status='failed',error=$1,finished_at=NOW()
        WHERE id=$2
      `,[message,job.run_id]).catch(()=>{});
      logger.error("ATLAS task worker failed:",job.id,message);
    }
  }
  async function tick(){
    if(running||stopped)return;
    running=true;
    try{const jobs=await claim();await Promise.all(jobs.map(execute));}
    catch(error){logger.error("ATLAS task queue error:",error.message);}
    finally{running=false;}
  }
  function start(){
    if(timer||stopped)return;
    timer=setInterval(tick,Math.max(1000,Number(pollIntervalMs)||5000));
    timer.unref?.();tick();logger.info("ATLAS durable task worker started.");
  }
  function stop(){stopped=true;if(timer)clearInterval(timer);timer=null;}
  return {start,stop,tick,claim};
}
module.exports={createTaskWorker};
