/* ATLAS NEXUS navigation and activity layer */
(() => {
  const sidebar=document.querySelector('#atlasSidebar'),header=document.querySelector('.atlasTopbar');
  if(!sidebar||!header||document.querySelector('#atlasPrimaryNav'))return;
  const groups=[
    {id:'home',label:'Genel Bakış',icon:'<svg viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>',tabs:['dashboard'],direct:'dashboard',desc:'ATLAS çalışma merkezine dön'},
    {id:'chat',label:'Sohbet',icon:'<svg viewBox="0 0 24 24"><path d="M20 11.5a8 8 0 0 1-8 8 8.5 8.5 0 0 1-4-.9L3 21l1.4-5A8 8 0 1 1 20 11.5Z"/><path d="M8 11h8M8 14h5"/></svg>',tabs:['chat','conversations','prompts','knowledge'],desc:'Sohbet, geçmiş ve kişisel bilgi alanın'},
    {id:'build',label:'Üretim',icon:'<svg viewBox="0 0 24 24"><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16v5M16.5 18.5h5"/></svg>',tabs:['projects','studio','teams','workflows','automations','memory','marketplace'],desc:'Projeler, uzman ajanlar ve otomasyonlar'},
    {id:'research',label:'Araştırma',icon:'<svg viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="7.2"/><path d="m16.2 16.2 4.3 4.3M10.8 7.5v6.6M7.5 10.8h6.6"/></svg>',tabs:['search','reports','evaluations','integrations','modelrouter','analytics'],desc:'Web araştırması, bağlantılar ve model analizi'},
    {id:'platform',label:'Platform',icon:'<svg viewBox="0 0 24 24"><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>',tabs:['apicenter','developer','codelab','admin','billing','settings'],desc:'API, geliştirici araçları ve sistem ayarları'}
  ];
  const allItems=new Map(Array.from(sidebar.querySelectorAll('.nav[data-tab]')).map(item=>[item.dataset.tab,item]));
  const nav=document.createElement('nav');nav.id='atlasPrimaryNav';nav.setAttribute('aria-label','ATLAS ana navigasyon');
  const shell=document.createElement('div');shell.className='atlasNavShell';nav.append(shell);header.insertAdjacentElement('afterend',nav);
  const closeMenus=()=>{shell.querySelectorAll('.atlasNavTrigger[aria-expanded="true"]').forEach(b=>b.setAttribute('aria-expanded','false'));shell.querySelectorAll('.atlasNavPanel').forEach(p=>p.hidden=true)};
  const activateGroup=tab=>groups.forEach(group=>{const b=shell.querySelector('[data-nav-group="'+group.id+'"]');if(b)b.classList.toggle('is-current',group.tabs.includes(tab))});
  groups.forEach(group=>{
    const wrap=document.createElement('div');wrap.className='atlasNavGroup';
    const trigger=document.createElement('button');trigger.type='button';trigger.className='atlasNavTrigger';trigger.dataset.navGroup=group.id;trigger.setAttribute('aria-expanded','false');
    trigger.innerHTML='<span class="atlasNavIcon">'+group.icon+'</span><span>'+group.label+'</span>'+(group.direct?'':'<span class="atlasNavChevron">⌄</span>');
    if(group.direct){trigger.addEventListener('click',()=>{closeMenus();const target=allItems.get(group.direct);if(target)target.click();activateGroup(group.direct)});wrap.append(trigger)}
    else{
      const panel=document.createElement('div');panel.className='atlasNavPanel';panel.hidden=true;
      panel.innerHTML='<div class="atlasNavPanelHead"><b>'+group.label+'</b><small>'+group.desc+'</small></div>';
      group.tabs.forEach(tab=>{const item=allItems.get(tab);if(item)panel.append(item)});
      trigger.addEventListener('click',event=>{event.stopPropagation();const open=trigger.getAttribute('aria-expanded')!=='true';closeMenus();trigger.setAttribute('aria-expanded',String(open));panel.hidden=!open});
      panel.addEventListener('click',event=>event.stopPropagation());wrap.append(trigger,panel);
    }
    shell.append(wrap);
  });
  document.body.classList.add('nexus-ready');
  activateGroup(document.querySelector('.view.active')?.id||'dashboard');
  document.addEventListener('click',event=>{
    if(!event.target.closest('#atlasPrimaryNav'))closeMenus();
    const item=event.target.closest('#atlasPrimaryNav .nav[data-tab]');
    if(item){closeMenus();activateGroup(item.dataset.tab)}
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenus()});
  const visual=document.querySelector('.welcomeGraphic');
  if(visual){
    visual.classList.add('atlasNeuralVisual');visual.setAttribute('aria-label','ATLAS hareketli zekâ ağı');
    visual.innerHTML='<div class="atlasNeuralCore"><div class="neuralOrbit orbitOne"></div><div class="neuralOrbit orbitTwo"></div><div class="neuralOrbit orbitThree"></div><i class="neuralNode n1"></i><i class="neuralNode n2"></i><i class="neuralNode n3"></i><i class="neuralNode n4"></i><i class="neuralParticle p1"></i><i class="neuralParticle p2"></i><i class="neuralParticle p3"></i><div class="neuralCoreCenter">A</div></div>';
  }
  const syncThinking=()=>document.body.classList.toggle('atlas-is-thinking',Boolean(document.querySelector('.msg.atlas-thinking')));
  const observer=new MutationObserver(syncThinking);observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});syncThinking();
})();
