/* ATLAS AI unified workspace UI */
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const request = async (url, options = {}) => {
    const response = await fetch(url, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) throw new Error(data.error || data.message || `HTTP ${response.status}`);
    return data;
  };
  const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const say = (selector, value) => { const el = $(selector); if (el) el.textContent = value ?? ''; };
  const escapeText = (v) => String(v ?? '');
  const row = (title, detail, actions = []) => {
    const el = document.createElement('div'); el.className = 'simpleRow';
    const info = document.createElement('div'); const strong = document.createElement('strong'); strong.textContent = title;
    const small = document.createElement('small'); small.textContent = detail || ''; info.append(strong, small); el.append(info);
    actions.forEach(({ label, click }) => { const b = document.createElement('button'); b.textContent = label; b.addEventListener('click', click); el.append(b); });
    return el;
  };
  const fill = (selector, children, empty = 'Henüz kayıt yok.') => {
    const el = $(selector); if (!el) return; el.replaceChildren();
    if (!children.length) { el.textContent = empty; return; }
    children.forEach(child => el.append(child));
  };
  const showError = (selector, error) => say(selector, error?.message || String(error));

  async function loadStatus() {
    try {
      const [s, u] = await Promise.all([request('/api/status'), request('/api/health').catch(() => ({}))]);
      say('#dashStatus', s.status === 'online' ? 'ATLAS çevrimiçi' : 'Durum kontrol edildi');
      say('#dashProvider', s.engine || 'ATLAS Core');
      say('#dashModel', s.routing === 'automatic' ? 'Akıllı model yönlendirme' : 'Model motoru hazır');
      say('#dashAgents', s.agents ?? '—');
      say('#dashDatabase', s.database || (u.status === 'healthy' ? 'Sağlıklı' : 'Kontrol edilemedi'));
      const capabilityNames = Object.entries(s.capabilities || {}).filter(([, enabled]) => enabled === true).map(([name]) => name);
      say('#systemDetails', `Sürüm: ${s.version || 'bilinmiyor'}\nDurum: ${s.status || 'bilinmiyor'}\nMotor: ${s.engine || 'ATLAS Core'}\nYönlendirme: ${s.routing || 'otomatik'}\nVeritabanı: ${s.database || 'bilgi verilmedi'}\nEtkin modüller: ${capabilityNames.join(', ') || '—'}`);
      const conn = $('#connection'); if (conn) conn.textContent = `ATLAS · ${s.status || 'Kontrol edildi'}`;
    } catch (e) { say('#dashStatus', 'Sunucuya ulaşılamıyor'); say('#systemDetails', e.message); }
  }
  async function loadConversations() {
    try {
      const d = await request('/api/conversations'); const items = d.conversations || [];
      fill('#conversationList', items.map(c => row(c.title || 'Adsız sohbet', `${c.message_count || 0} mesaj · ${new Date(c.updated_at || c.created_at).toLocaleString('tr-TR')}`, [
        { label: 'Aç', click: async () => { try { const detail = await request(`/api/conversations/${encodeURIComponent(c.id)}`); const text = (detail.messages || []).map(m => `${m.role}: ${m.content}`).join('\n\n'); alert((c.title || 'Sohbet') + '\n\n' + (text || 'Bu sohbette mesaj yok.')); } catch(e) { alert(e.message); } } },
        { label: 'Sil', click: async () => { if (!confirm('Bu sohbet silinsin mi?')) return; try { await request(`/api/conversations/${encodeURIComponent(c.id)}`, { method: 'DELETE' }); loadConversations(); } catch(e) { alert(e.message); } } }
      ])), 'Sohbet geçmişi için giriş yap veya önce bir sohbet oluştur.');
      const recent = $('#dashRecent'); if (recent) fill('#dashRecent', items.slice(0, 5).map(c => row(c.title || 'Adsız sohbet', `${c.message_count || 0} mesaj`, [{label:'Görüntüle',click:()=>document.querySelector('[data-tab="conversations"]')?.click()}])), 'Henüz kayıtlı sohbet yok.');
    } catch(e) { fill('#conversationList', [], `Giriş gerekli: ${e.message}`); say('#dashRecent', 'Sohbet geçmişi için giriş yap.'); }
  }
  async function loadTeams() {
    try {
      const [td, ad] = await Promise.all([request('/api/teams'), request('/api/agents')]);
      const agents = ad.agents || [];
      const choices = $('#teamAgentChoices');
      if (choices) { choices.replaceChildren(); agents.forEach(a => { const label=document.createElement('label'); label.className='agentChoice'; const cb=document.createElement('input'); cb.type='checkbox'; cb.value=a.id; const span=document.createElement('span'); span.textContent=`${a.name} · ${a.role || 'Uzman ajan'}`; label.append(cb,span); choices.append(label); }); }
      const teams = td.teams || [];
      fill('#teamList', teams.map(t => row(t.name, `${(t.agents || []).map(a=>a.name).join(', ') || 'Üye bilgisi yok'} · ${t.description || ''}`, [{label:'Sil',click:async()=>{if(!confirm('Ekip silinsin mi?'))return;try{await request(`/api/teams/${encodeURIComponent(t.id)}`,{method:'DELETE'});loadTeams();}catch(e){say('#teamMessage',e.message);}}}])), 'Henüz ekip oluşturulmadı.');
    } catch(e) { fill('#teamList', [], `Ekipleri görmek için giriş yap: ${e.message}`); }
  }
  async function loadProjectChoices() {
    try {
      const d=await request('/api/projects'); const projects=d.projects||[];
      ['#workflowProject','#memoryProject'].forEach(sel=>{const el=$(sel);if(!el)return;el.replaceChildren();const op=document.createElement('option');op.value='';op.textContent='Proje seç';el.append(op);projects.forEach(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name;el.append(o);});});
      return projects;
    } catch(e) { say('#workflowMessage',`Proje listesi için giriş yap: ${e.message}`); return []; }
  }
  async function loadWorkflows() {
    try {
      const d=await request('/api/workflows');
      fill('#workflowList',(d.workflows||[]).map(w=>row(
        w.name,
        `${w.status} · Deneme ${w.attempt_count||0}/${w.max_attempts||3} · ${w.description||''}${w.last_error?' · Son hata: '+w.last_error:''}`,
        [
          {label:'Kuyruğa al',click:async()=>{try{await request(`/api/workflows/${encodeURIComponent(w.id)}/queue`,json('POST',{}));say('#workflowMessage','Görev arka plan kuyruğuna alındı.');loadWorkflows();}catch(e){say('#workflowMessage',e.message);}}},
          {label:'Geçmiş',click:async()=>{try{const h=await request(`/api/workflows/${encodeURIComponent(w.id)}/runs`);alert((h.runs||[]).map(x=>`#${x.attempt} · ${x.status}\\n${x.output||x.error||''}`).join('\\n\\n')||'Henüz çalışma geçmişi yok.');}catch(e){say('#workflowMessage',e.message);}}},
          {label:'İptal',click:async()=>{try{await request(`/api/workflows/${encodeURIComponent(w.id)}`,json('PATCH',{status:'cancelled'}));loadWorkflows();}catch(e){say('#workflowMessage',e.message);}}},
          {label:'Yeniden dene',click:async()=>{try{await request(`/api/workflows/${encodeURIComponent(w.id)}/retry`,json('POST',{}));loadWorkflows();}catch(e){say('#workflowMessage',e.message);}}},
          {label:'AI ile hemen çalıştır',click:async()=>{try{const result=await request(`/api/workflows/${encodeURIComponent(w.id)}/run`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({})});alert(result.output||'Görev tamamlandı.');loadWorkflows();}catch(e){say('#workflowMessage',e.message);}}},
          {label:'Sil',click:async()=>{if(!confirm('Bu görev silinsin mi?'))return;try{await request(`/api/workflows/${encodeURIComponent(w.id)}`,{method:'DELETE'});loadWorkflows();}catch(e){say('#workflowMessage',e.message);}}}
        ]
      )), 'Henüz iş akışı görevi yok.');
    } catch(e) { fill('#workflowList',[],`Giriş gerekli: ${e.message}`); }
  }
  async function loadMemory() {
    const id=$('#memoryProject')?.value; if(!id){say('#memoryOutput','Önce bir proje seç.');return;}
    try { const d=await request(`/api/projects/${encodeURIComponent(id)}/memory`); fill('#memoryOutput',(d.memory||[]).map(m=>row(m.content,new Date(m.created_at).toLocaleString('tr-TR'))),'Bu projede kayıtlı hafıza yok.'); }
    catch(e){say('#memoryOutput',e.message);}
  }
  async function loadReports() {
    try { const d=await request('/api/research/reports'); fill('#reportList',(d.reports||[]).map(r=>row(r.title,new Date(r.created_at).toLocaleString('tr-TR'),[{label:'Kaynaklar',click:()=>alert((r.sources||[]).map(x=>typeof x==='string'?x:JSON.stringify(x)).join('\n')||'Kaynak kaydı yok.')}])),'Henüz kaydedilmiş araştırma raporu yok.'); }
    catch(e){fill('#reportList',[],`Raporlar için giriş yap: ${e.message}`);}
  }
  async function loadAdmin() {
    try { const d=await request('/api/admin/overview'); fill('#adminOverview',[row('Kullanıcılar',d.users),row('Projeler',d.projects),row('Aktif API anahtarları',d.activeKeys),row('Toplam API isteği',d.requests)],'Yönetim verisi yok.'); }
    catch(e){say('#adminOverview',`Yönetici erişimi yok veya oturum açılmamış. ${e.message}`);}
  }
  async function loadUsage() { try { const d=await request('/api/usage'); say('#dashRequests',d.totals?.requests ?? '—'); } catch { say('#dashRequests','Giriş gerekli'); } }
  async function loadIntegrations() {
    const toggle=$('#useGmail');
    try {
      const d=await request('/api/integrations/google/status');
      const status=$('#gmailConnectionStatus'), rail=$('#gmailRailStatus');
      const statusText=d.connected ? `Bağlı: ${d.email}` : d.configured ? 'Google hesabı bağlı değil' : 'Google yapılandırması gerekli';
      if(status) status.textContent=d.connected ? `Bağlı hesap: ${d.email} · Salt okunur erişim etkin.` : d.configured ? 'Henüz Google hesabı bağlanmadı.' : 'Google OAuth ve şifreleme anahtarı sunucuda yapılandırılmalı.';
      if(rail) rail.textContent=statusText;
      const connect=$('#connectGmail'), disconnect=$('#disconnectGmail');
      if(connect){connect.hidden=Boolean(d.connected);connect.disabled=!d.configured;}
      if(disconnect) disconnect.hidden=!d.connected;
      if(toggle){toggle.disabled=!d.connected;if(!d.connected)toggle.checked=false;}
    } catch(e) {
      if($('#gmailConnectionStatus')) $('#gmailConnectionStatus').textContent=e.message;
      if(toggle){toggle.disabled=true;toggle.checked=false;}
    }
  }
  async function loadAccount() {
    try {
      const d = await request('/api/auth/me');
      const user = d.user || null;
      const name = user?.username || 'Giriş yap';
      const role = user?.role === 'developer' ? 'Developer hesabı' : user?.role === 'admin' ? 'Yönetici hesabı' : user ? 'Standart hesap' : 'Hesap ve oturum';
      say('#profileUserLabel', name);
      say('#profileRoleLabel', role);
      say('#profileMenuName', user?.username || 'ATLAS hesabı');
      say('#profileMenuRole', role);
      const avatars = $('.profileAvatar');
      avatars.forEach(el => { el.textContent = user?.username ? user.username.slice(0,1).toUpperCase() : 'A'; });
    } catch {
      say('#profileUserLabel', 'Hesabım');
      say('#profileRoleLabel', 'Hesap bilgisi alınamadı');
    }
  }

  async function loadAll() { await Promise.all([loadStatus(),loadUsage(),loadConversations(),loadProjectChoices(),loadIntegrations(),loadAccount()]); }

  const profileToggle = $('#profileToggle');
  const profileMenu = $('#profileMenu');
  const closeProfileMenu = () => {
    if (!profileMenu || !profileToggle) return;
    profileMenu.hidden = true;
    profileToggle.setAttribute('aria-expanded', 'false');
  };
  profileToggle?.addEventListener('click', () => {
    if (!profileMenu) return;
    const opening = profileMenu.hidden;
    profileMenu.hidden = !opening;
    profileToggle.setAttribute('aria-expanded', String(opening));
  });
  document.addEventListener('click', event => {
    if (profileMenu && !profileMenu.hidden && !event.target.closest('.profileWrap')) closeProfileMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeProfileMenu();
  });

  // Add navigation actions without changing the established chat/studio handlers.
  $$('.nav').forEach(b => b.addEventListener('click', () => {
    $('#atlasSidebar')?.classList.remove('menuOpen');
    const id=b.dataset.tab;
    if(id==='dashboard') loadAll();
    if(id==='conversations') loadConversations();
    if(id==='teams') loadTeams();
    if(id==='workflows'){loadProjectChoices();loadWorkflows();}
    if(id==='memory') loadProjectChoices();
    if(id==='reports') loadReports();
    if(id==='admin') loadAdmin();
    if(id==='integrations') loadIntegrations();
    if(id==='settings') loadStatus();
  }));
  $$('[data-go]').forEach(b=>b.addEventListener('click',()=>document.querySelector(`.nav[data-tab="${b.dataset.go}"]`)?.click()));
  $('#openMenu')?.addEventListener('click',()=>$('#atlasSidebar')?.classList.add('menuOpen'));
  $('#closeMenu')?.addEventListener('click',()=>$('#atlasSidebar')?.classList.remove('menuOpen'));
  $('#refreshConversations')?.addEventListener('click',loadConversations);
  $('#refreshWorkflows')?.addEventListener('click',loadWorkflows);
  $('#refreshReports')?.addEventListener('click',loadReports);
  $('#refreshAdmin')?.addEventListener('click',loadAdmin);
  $('#refreshStatus')?.addEventListener('click',loadStatus);
  $('#connectGmail')?.addEventListener('click',()=>{window.location.href='/api/integrations/google/connect';});
  $('#disconnectGmail')?.addEventListener('click',async()=>{if(!confirm('Gmail bağlantısı kaldırılsın mı?'))return;try{await request('/api/integrations/google/disconnect',{method:'POST'});await loadIntegrations();}catch(e){say('#gmailConnectionStatus',e.message);}});
  $('#openApiDocs')?.addEventListener('click',()=>window.open('/api/openapi.json','_blank','noopener'));
  $('#createTeam')?.addEventListener('click',async()=>{
    const name=$('#teamName')?.value.trim(); const agentIds=$$('#teamAgentChoices input:checked').map(x=>x.value);
    try { await request('/api/teams',json('POST',{name,description:$('#teamDescription')?.value||'',agentIds})); say('#teamMessage','Ekip oluşturuldu.'); $('#teamName').value='';$('#teamDescription').value='';loadTeams(); }
    catch(e){say('#teamMessage',e.message);}
  });
  $('#createWorkflow')?.addEventListener('click',async()=>{
    const projectId=$('#workflowProject')?.value; const name=$('#workflowName')?.value.trim();
    try { await request('/api/workflows',json('POST',{projectId,name,description:$('#workflowDescription')?.value||''})); say('#workflowMessage','Görev oluşturuldu.');$('#workflowName').value='';$('#workflowDescription').value='';loadWorkflows(); }
    catch(e){say('#workflowMessage',e.message);}
  });
  $('#memoryProject')?.addEventListener('change',loadMemory);
  $('#loadMemory')?.addEventListener('click',loadMemory);
  $('#saveMemory')?.addEventListener('click',async()=>{
    const id=$('#memoryProject')?.value, content=$('#memoryText')?.value.trim(); if(!id||!content){say('#memoryOutput','Proje seç ve hafıza metnini yaz.');return;}
    try{await request(`/api/projects/${encodeURIComponent(id)}/memory`,json('POST',{content}));$('#memoryText').value='';await loadMemory();}catch(e){say('#memoryOutput',e.message);}
  });
  // The API center is refreshed by app.js when its navigation item is selected.
  loadAll();
})();
