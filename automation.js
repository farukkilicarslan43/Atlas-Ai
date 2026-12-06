(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const request = async (url, options={}) => {
    const response = await fetch(url, {credentials:'same-origin', ...options, headers:{'Content-Type':'application/json', ...(options.headers||{})}});
    const data = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(data.error || `İstek başarısız (${response.status})`);
    return data;
  };
  let automations = [];
  const templates = [
    {name:'Ürün ve Pazar Analisti',role:'Research Analyst',description:'Ürün fikrini, hedef kitleyi, rakipleri ve riskleri inceler.',instructions:'Bir ürün veya iş fikrini analiz et. Hedef kitleyi, müşteri problemini, rakip kategorilerini, farklılaşma fırsatlarını, riskleri ve doğrulanması gereken varsayımları ayrı başlıklarla yaz. Kaynağın yoksa gerçek veri uydurma; varsayım olduğunu belirt.'},
    {name:'Yazılım Mimarı',role:'Software Architect',description:'Teknik gereksinimleri mimariye ve uygulanabilir iş listesine çevirir.',instructions:'İstenen yazılımı analiz et. Bileşenleri, veri akışını, API sınırlarını, güvenlik ihtiyaçlarını, hata senaryolarını ve aşamalı geliştirme planını açıkla. Çalıştırmadığın kodu test edilmiş gibi sunma.'},
    {name:'Kalite ve Güvenlik Denetçisi',role:'QA & Security',description:'Gereksinimleri, hataları, güvenlik açıklarını ve testleri değerlendirir.',instructions:'Verilen tasarımı veya kodu kalite ve güvenlik açısından incele. Bulguları önem derecesine göre sırala, etkisini açıkla, düzeltme öner ve otomatik test senaryoları üret. Kanıt olmayan bulguları kesin açık diye sunma.'},
    {name:'İçerik Stratejisti',role:'Content Strategist',description:'İçerik planı, hedef, format ve ölçüm planı hazırlar.',instructions:'Verilen hedefe uygun içerik stratejisi hazırla. Hedef kitle, mesaj, içerik sütunları, format, yayın sıklığı ve başarı ölçütlerini belirle. Gerçekleşmiş performans verisi uydurma.'},
    {name:'Proje Yöneticisi',role:'Project Manager',description:'Büyük hedefleri görev, öncelik ve teslimatlara böler.',instructions:'Hedefi küçük ve doğrulanabilir görevlere böl. Her görev için çıktı, bağımlılık, öncelik, kabul kriteri ve risk yaz. Belirsiz noktaları varsayım olarak işaretle.'},
    {name:'Veri Analisti',role:'Data Analyst',description:'Verileri yorumlar, hesaplamaları açıklar ve içgörü çıkarır.',instructions:'Verilen veri kümesini analiz et. Veri kalitesi sorunlarını belirt, gerekli hesaplamaları göster, bulguları özetle ve karar önerilerini kanıt düzeyine göre ayır. Veri yoksa sayı üretme.'}
  ];
  function syncScheduleFields(){const scheduled=$('#automationTrigger')?.value==='interval';const field=$('#automationInterval');const label=$('#automationIntervalLabel');if(field)field.hidden=!scheduled;if(label)label.hidden=!scheduled;}
  function setMessage(message){ const el=$('#automationMessage'); if(el)el.textContent=message; }
  function card(title, description, meta, actions){
    const el=document.createElement('article'); el.className='workspaceItem';
    const head=document.createElement('div');head.className='workspaceItemHead';
    const text=document.createElement('div');const h=document.createElement('h4');h.textContent=title;const small=document.createElement('small');small.textContent=meta||'';text.append(h,small);head.append(text);
    const p=document.createElement('p');p.textContent=description||'';const footer=document.createElement('div');footer.className='workspaceItemActions';
    for(const action of actions){const b=document.createElement('button');b.textContent=action.label;if(action.danger)b.className='danger';b.disabled=!!action.disabled;b.addEventListener('click',action.run);footer.append(b)}
    el.append(head,p,footer);return el;
  }
  async function loadAutomations(){
    const root=$('#automationList');if(!root)return;
    try{const data=await request('/api/automations');automations=data.automations||[];root.replaceChildren();
      if(!automations.length){root.textContent='Henüz otomasyon yok. Soldaki formdan ilk otomasyonunu oluştur.';return;}
      automations.forEach(a=>root.append(card(a.name,a.description||a.instructions,`${a.enabled?'Etkin':'Devre dışı'} · ${a.trigger_type==='interval'?'Zamanlanmış ('+a.schedule_interval_minutes+' dk)':'Elle çalıştır'} · ${a.run_count||0} çalıştırma`,[
        {label:'Çalıştır',disabled:!a.enabled,run:()=>runAutomation(a)},
        {label:a.enabled?'Devre dışı bırak':'Etkinleştir',run:async()=>{try{await request(`/api/automations/${a.id}`,{method:'PATCH',body:JSON.stringify({enabled:!a.enabled})});loadAutomations()}catch(e){setMessage(e.message)}}},
        {label:'Geçmiş',run:()=>loadRuns(a)},
        {label:'Sil',danger:true,run:async()=>{if(!confirm(`“${a.name}” otomasyonu silinsin mi?`))return;try{await request(`/api/automations/${a.id}`,{method:'DELETE'});loadAutomations()}catch(e){setMessage(e.message)}}}
      ])));
    }catch(e){root.textContent=`Otomasyonları yüklemek için giriş yap: ${e.message}`;}
  }
  async function saveAutomation(){
    const name=$('#automationName')?.value.trim(),instructions=$('#automationInstructions')?.value.trim();
    if(!name||!instructions){setMessage('Otomasyon adı ve talimatları gerekli.');return;}
    try{await request('/api/automations',{method:'POST',body:JSON.stringify({name,instructions,description:$('#automationDescription')?.value.trim()||'',trigger_type:$('#automationTrigger')?.value||'manual',schedule_interval_minutes:Number($('#automationInterval')?.value||60)})});
      ['#automationName','#automationDescription','#automationInstructions'].forEach(s=>{const el=$(s);if(el)el.value=''});setMessage('Otomasyon kaydedildi.');loadAutomations();
    }catch(e){setMessage(e.message)}
  }
  async function runAutomation(a){
    const out=$('#automationOutput');if(out)out.textContent='ATLAS otomasyonu çalıştırıyor…';
    try{const data=await request(`/api/automations/${a.id}/run`,{method:'POST',body:JSON.stringify({input:$('#automationInput')?.value||''})});if(out)out.textContent=data.run?.output||'Çalıştırma tamamlandı.';loadAutomations();}
    catch(e){if(out)out.textContent=`Çalıştırma başarısız: ${e.message}`;}
  }
  async function loadRuns(a){
    try{const data=await request(`/api/automations/${a.id}/runs`);const out=$('#automationOutput');if(!out)return;
      out.textContent=(data.runs||[]).map(r=>`[${r.status}] ${new Date(r.started_at).toLocaleString('tr-TR')}\nGirdi: ${r.input}\n${r.output||r.error||''}`).join('\n\n────────────\n\n')||'Bu otomasyonun çalıştırma geçmişi yok.';
    }catch(e){const out=$('#automationOutput');if(out)out.textContent=e.message;}
  }
  function loadMarketplace(){
    const root=$('#agentMarketplace');if(!root)return;root.replaceChildren();
    templates.forEach(t=>root.append(card(t.name,t.description,t.role,[{label:'Ajanı oluştur',run:async()=>{
      try{await request('/api/agents',{method:'POST',body:JSON.stringify({name:t.name,role:t.role,description:t.description,instructions:t.instructions})});alert(`${t.name} ajanı oluşturuldu. AI Studio bölümünde bulabilirsin.`)}catch(e){alert(e.message)}
    }}])));
  }
  $('#saveAutomation')?.addEventListener('click',saveAutomation);
  $('#automationTrigger')?.addEventListener('change',syncScheduleFields);
  syncScheduleFields();
  $('#refreshAutomations')?.addEventListener('click',loadAutomations);
  document.querySelectorAll('.nav').forEach(button=>button.addEventListener('click',()=>{
    if(button.dataset.tab==='automations')loadAutomations();
    if(button.dataset.tab==='marketplace')loadMarketplace();
  }));
  loadMarketplace();
})();
