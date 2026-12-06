(() => {
  const $ = s => document.querySelector(s);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const request = async (url, options={}) => {
    const response = await fetch(url, {headers:{'Content-Type':'application/json',...(options.headers||{})},...options});
    const data = await response.json().catch(()=>({}));
    if(!response.ok || data.success===false) throw new Error(data.error || `HTTP ${response.status}`);
    return data;
  };
  let providers=[], profiles=[], suites=[];
  const say=(selector,message)=>{const el=$(selector);if(el)el.textContent=message||''};
  async function loadModelRouter(){
    try{
      const [catalog,p]=await Promise.all([request('/api/models/catalog'),request('/api/models/profiles')]);
      providers=catalog.providers||[];profiles=p.profiles||[];
      const cards=$('#providerCards');cards.replaceChildren();
      providers.forEach(provider=>{
        const card=document.createElement('div');card.className='metricCard providerCard';
        const title=document.createElement('small');title.textContent=provider.id.toUpperCase();
        const status=document.createElement('b');status.textContent=provider.configured?'Yapılandırıldı':'Anahtar eksik';status.className=provider.configured?'providerReady':'providerMissing';
        const model=document.createElement('span');model.textContent=provider.defaultModel||'Model tanımlanmamış';
        card.append(title,status,model);cards.append(card);
      });
      const list=$('#modelProfileList');list.replaceChildren();
      if(!profiles.length)list.textContent='Henüz model profili oluşturmadın.';
      profiles.forEach(profile=>{
        const row=document.createElement('article');row.className='workspaceItem';
        row.innerHTML=`<div><strong>${esc(profile.name)}</strong><small>${esc(profile.provider)} · ${esc(profile.model)} · sıcaklık ${esc(profile.temperature)} · ${Number(profile.max_output_tokens).toLocaleString('tr-TR')} token ${profile.is_default?'· Varsayılan':''}</small></div><div class="workspaceItemActions"><button data-use="${esc(profile.id)}">Sohbette kullan</button><button data-delete="${esc(profile.id)}">Sil</button></div>`;
        row.querySelector('[data-use]').addEventListener('click',()=>{const select=$('#chatModelProfile');if(select){select.value=profile.id;document.querySelector('[data-tab="chat"]')?.click();}});
        row.querySelector('[data-delete]').addEventListener('click',async()=>{if(!confirm('Bu model profili silinsin mi?'))return;try{await request(`/api/models/profiles/${profile.id}`,{method:'DELETE'});await loadModelRouter();}catch(e){say('#modelProfileMessage',e.message)}});
        list.append(row);
      });
      const options='<option value="">Varsayılan model</option>'+profiles.map(x=>`<option value="${esc(x.id)}">${esc(x.name)} · ${esc(x.provider)}</option>`).join('');
      if($('#chatModelProfile')){const current=$('#chatModelProfile').value;$('#chatModelProfile').innerHTML=options;$('#chatModelProfile').value=current||(profiles.find(x=>x.is_default)?.id||'');}
      if($('#evalModelProfile'))$('#evalModelProfile').innerHTML=options;
      const providerSelect=$('#modelProvider');if(providerSelect){const previous=providerSelect.value;providerSelect.innerHTML=providers.map(x=>`<option value="${esc(x.id)}" ${x.configured?'':'disabled'}>${esc(x.id.toUpperCase())}${x.configured?'':' · yapılandırılmadı'}</option>`).join('');if(providers.some(x=>x.id===previous&&x.configured))providerSelect.value=previous;updateModelPlaceholder();}
    }catch(e){say('#modelProfileMessage',e.message);say('#modelProfileList','Model profilleri için giriş yapmalısın.');}
  }
  function updateModelPlaceholder(){const provider=providers.find(x=>x.id===$('#modelProvider')?.value);if($('#modelName'))$('#modelName').value=provider?.defaultModel||'';}
  $('#modelProvider')?.addEventListener('change',updateModelPlaceholder);
  $('#modelTemperature')?.addEventListener('input',()=>say('#temperatureValue',$('#modelTemperature').value));
  $('#saveModelProfile')?.addEventListener('click',async()=>{
    try{
      const payload={name:$('#modelProfileName').value,provider:$('#modelProvider').value,model:$('#modelName').value,temperature:Number($('#modelTemperature').value),maxOutputTokens:Number($('#modelMaxTokens').value),isDefault:$('#modelIsDefault').checked};
      await request('/api/models/profiles',{method:'POST',body:JSON.stringify(payload)});say('#modelProfileMessage','Model profili kaydedildi. Sohbet ekranında seçebilirsin.');$('#modelProfileName').value='';$('#modelIsDefault').checked=false;await loadModelRouter();
    }catch(e){say('#modelProfileMessage',e.message)}
  });
  async function loadEvaluations(){
    try{
      const [s,r]=await Promise.all([request('/api/evaluations/suites'),request('/api/evaluations/runs')]);suites=s.suites||[];
      const select=$('#evalSuiteSelect'),previous=select.value;select.innerHTML='<option value="">Test seti seç</option>'+suites.map(x=>`<option value="${esc(x.id)}">${esc(x.name)} (${x.case_count})</option>`).join('');if(suites.some(x=>x.id===previous))select.value=previous;
      const root=$('#evalSuiteList');root.replaceChildren();if(!suites.length)root.textContent='Henüz test seti yok.';
      suites.forEach(x=>{const row=document.createElement('article');row.className='workspaceItem';row.innerHTML=`<div><strong>${esc(x.name)}</strong><small>${esc(x.description)} · ${x.case_count} test durumu</small></div><button data-select="${esc(x.id)}">Seç</button>`;row.querySelector('button').addEventListener('click',()=>{select.value=x.id;loadSuiteCases(x.id)});root.append(row)});
      const history=$('#evalRunHistory');history.replaceChildren();if(!(r.runs||[]).length)history.textContent='Henüz çalıştırma yok.';
      (r.runs||[]).forEach(run=>{const row=document.createElement('article');row.className='workspaceItem';row.innerHTML=`<div><strong>${esc(run.model)} · ${esc(run.status)}</strong><small>${esc(run.provider)} · ${new Date(run.started_at).toLocaleString('tr-TR')} · ${(run.results||[]).length} test</small></div>`;history.append(row)});
    }catch(e){say('#evalSuiteMessage',e.message);say('#evalSuiteList','Değerlendirme alanı için giriş yapmalısın.');}
  }
  async function loadSuiteCases(id){
    if(!id)return;try{const d=await request(`/api/evaluations/suites/${id}`);const root=$('#evalRunResults');root.replaceChildren();if(!d.cases.length){root.textContent='Bu sette henüz test durumu yok.';return;}d.cases.forEach((c,i)=>{const row=document.createElement('article');row.className='workspaceItem';row.innerHTML=`<div><strong>${i+1}. ${esc(c.input.slice(0,130))}</strong><small>Beklenen: ${esc(c.expected||'Belirtilmedi')}</small></div><button data-remove="${esc(c.id)}">Sil</button>`;row.querySelector('button').addEventListener('click',async()=>{await request(`/api/evaluations/cases/${c.id}`,{method:'DELETE'});loadSuiteCases(id);loadEvaluations()});root.append(row)});}catch(e){say('#evalRunMessage',e.message)}
  }
  $('#createEvalSuite')?.addEventListener('click',async()=>{try{const d=await request('/api/evaluations/suites',{method:'POST',body:JSON.stringify({name:$('#evalSuiteName').value,description:$('#evalSuiteDescription').value})});$('#evalSuiteName').value='';$('#evalSuiteDescription').value='';say('#evalSuiteMessage','Test seti oluşturuldu.');await loadEvaluations();$('#evalSuiteSelect').value=d.suite.id;}catch(e){say('#evalSuiteMessage',e.message)}});
  $('#addEvalCase')?.addEventListener('click',async()=>{try{const id=$('#evalSuiteSelect').value;if(!id)throw Error('Önce test seti seç.');await request(`/api/evaluations/suites/${id}/cases`,{method:'POST',body:JSON.stringify({input:$('#evalInput').value,expected:$('#evalExpected').value,rubric:$('#evalRubric').value})});$('#evalInput').value='';$('#evalExpected').value='';$('#evalRubric').value='';say('#evalRunMessage','Test durumu eklendi.');await loadSuiteCases(id);await loadEvaluations();}catch(e){say('#evalRunMessage',e.message)}});
  $('#evalSuiteSelect')?.addEventListener('change',()=>loadSuiteCases($('#evalSuiteSelect').value));
  $('#runEvalSuite')?.addEventListener('click',async()=>{try{const id=$('#evalSuiteSelect').value;if(!id)throw Error('Çalıştırmak için test seti seç.');say('#evalRunMessage','Testler sırayla çalıştırılıyor…');const d=await request(`/api/evaluations/suites/${id}/run`,{method:'POST',body:JSON.stringify({modelProfileId:$('#evalModelProfile').value||null})});const root=$('#evalRunResults');root.replaceChildren();d.run.results.forEach((r,i)=>{const item=document.createElement('article');item.className='evalResult';const h=document.createElement('h4');h.textContent=`Test ${i+1}`;const input=document.createElement('p');input.textContent='Girdi: '+r.input;const output=document.createElement('pre');output.textContent=r.output;item.append(h,input,output);root.append(item)});say('#evalRunMessage',`${d.run.results.length} test tamamlandı · ${d.run.provider} / ${d.run.model}`);await loadEvaluations();}catch(e){say('#evalRunMessage',e.message)}});
  $('#refreshModelRouter')?.addEventListener('click',loadModelRouter);$('#refreshEvaluations')?.addEventListener('click',loadEvaluations);
  document.querySelectorAll('.nav').forEach(button=>button.addEventListener('click',()=>{if(button.dataset.tab==='modelrouter')loadModelRouter();if(button.dataset.tab==='evaluations')loadEvaluations()}));
  loadModelRouter();loadEvaluations();
})();
