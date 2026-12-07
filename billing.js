(() => {
  const $ = (s) => document.querySelector(s);
  const escape = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const request = async (url, options={}) => {
    const res = await fetch(url,{credentials:'same-origin',...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});
    const data = await res.json().catch(()=>({}));
    if(!res.ok) throw new Error(data.error || `İstek başarısız (${res.status})`);
    return data;
  };
  const money = n => n == null ? 'Özel fiyat' : n === 0 ? 'Ücretsiz' : `₺${Number(n).toLocaleString('tr-TR')} / ay`;
  let plans=[];
  function renderPlans(current='free') {
    const root=$('#billingPlans'); if(!root) return;
    root.innerHTML=plans.map(p=>{
      const features=[p.monthlyRequests == null ? 'Sınırsız mesaj' : `${p.monthlyRequests.toLocaleString('tr-TR')} istek / ay`,`${p.projects} proje`,`${p.agents} ajan`,`Dosya başına ${p.fileMb} MB`,p.webResearch?'Web araştırması':'Temel sohbet',p.multiAgent?'Çoklu ajan sistemi':'Tekli ajan kullanımı',p.apiAccess?'API erişimi':'API erişimi yok'];
      return `<article class="planCard ${p.id==='pro'?'featured':''} ${p.id===current?'selected':''}"><div class="planTop"><span>${escape(p.name)}</span>${p.id==='pro'?'<b>POPÜLER</b>':''}</div><h3>${money(p.priceMonthly)}</h3><p class="planDescription">${p.id==='free'?'Başlamak ve temel kullanım için':p.id==='plus'?'Daha fazla üretkenlik ve araştırma için':p.id==='pro'?'Gelişmiş AI çalışma alanı için':'Takımlar ve kurumlar için'}</p><ul>${features.map(f=>`<li>${escape(f)}</li>`).join('')}</ul><button data-plan="${p.id}" ${p.id===current?'disabled':''}>${p.id===current?'Mevcut paket':p.id==='free'?'Free pakete geçiş talebi': 'Paketi talep et'}</button></article>`;
    }).join('');
    root.querySelectorAll('[data-plan]').forEach(btn=>btn.addEventListener('click',async()=>{
      const plan=btn.dataset.plan;
      if(!confirm(`${plan.toUpperCase()} paketi için talep oluşturulsun mu? Şu an ödeme alınmayacak.`)) return;
      btn.disabled=true;
      try { const d=await request('/api/billing/requests',{method:'POST',body:JSON.stringify({plan})}); alert(d.message); load(); }
      catch(e){alert(e.message);btn.disabled=false;}
    }));
  }
  async function load(){
    try {
      const [catalog,me]=await Promise.all([request('/api/billing/plans'),request('/api/billing/me')]);
      plans=catalog.plans||[]; const s=me.subscription; const p=s.details;
      $('#billingCurrent').innerHTML=`<small>MEVCUT PAKET</small><strong>${escape(p.name)}</strong><span>${escape(s.status==='active'?'Etkin':'Etkin değil')}</span>`;
      $('#billingUsageText').textContent=p.monthlyRequests == null ? `${s.usage.toLocaleString('tr-TR')} mesaj kullanıldı` : `${s.usage.toLocaleString('tr-TR')} / ${p.monthlyRequests.toLocaleString('tr-TR')}`;
      $('#billingUsageSub').textContent=p.monthlyRequests == null ? 'Mesaj sınırı yok · sağlayıcı kullanım koşulları geçerlidir' : `${s.remaining.toLocaleString('tr-TR')} istek kaldı · aylık yenilenir`;
      $('#billingUsageBar').style.width=p.monthlyRequests == null ? '0%' : `${Math.min(100,(s.usage/p.monthlyRequests)*100)}%`;
      renderPlans(s.plan);
      $('#billingRequests').innerHTML=(me.requests||[]).length?me.requests.map(r=>`<div class="billingRequest"><b>${escape(r.requested_plan.toUpperCase())}</b><span>${escape(r.status==='pending'?'İnceleniyor':r.status==='approved'?'Onaylandı':r.status==='rejected'?'Reddedildi':'İptal edildi')}</span><small>${new Date(r.created_at).toLocaleString('tr-TR')}</small></div>`).join(''):'Henüz paket talebin yok.';
      try {
        const admin=await request('/api/admin/subscription-requests');
        $('#billingAdminPanel').hidden=false;
        $('#billingAdminRequests').innerHTML=(admin.requests||[]).map(r=>`<div class="billingRequest"><b>${escape(r.username)} · ${escape(r.requested_plan.toUpperCase())}</b><span>${escape(r.status)}</span><small>${escape(r.email||'')}</small>${r.status==='pending'?`<button data-review="approved" data-id="${escape(r.id)}">Onayla</button><button data-review="rejected" data-id="${escape(r.id)}">Reddet</button>`:''}</div>`).join('')||'Bekleyen talep yok.';
        $('#billingAdminRequests').querySelectorAll('[data-review]').forEach(btn=>btn.addEventListener('click',async()=>{btn.disabled=true;try{await request(`/api/admin/subscription-requests/${encodeURIComponent(btn.dataset.id)}/review`,{method:'POST',body:JSON.stringify({decision:btn.dataset.review})});load();}catch(e){alert(e.message);btn.disabled=false;}}));
      } catch { $('#billingAdminPanel').hidden=true; }
    } catch(e) {
      $('#billingCurrent').textContent='Giriş gerekli'; $('#billingUsageSub').textContent=e.message;
      if(!plans.length) { try {const d=await request('/api/billing/plans');plans=d.plans||[];renderPlans('');}catch{} }
    }
  }
  document.addEventListener('click',e=>{if(e.target.closest('.nav[data-tab="billing"]'))load();});
  load();
})();
