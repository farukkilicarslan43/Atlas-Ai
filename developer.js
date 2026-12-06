(() => {
  const $=s=>document.querySelector(s);
  const status=(s)=>{const e=$('#playgroundStatus');if(e)e.textContent=s};
  async function loadModels(){
    const key=$('#playgroundKey')?.value.trim();const select=$('#playgroundModel');if(!select)return;
    if(!key){select.innerHTML='<option value="default">default</option>';return;}
    try{const r=await fetch('/v1/models',{headers:{Authorization:`Bearer ${key}`}});const d=await r.json();if(!r.ok)throw Error(d.error?.message||d.error||'Model listesi alınamadı.');
      select.replaceChildren();(d.data||[]).forEach(m=>{const o=document.createElement('option');o.value=m.id;o.textContent=m.id;select.append(o)});if(!select.options.length){const o=document.createElement('option');o.value='default';o.textContent='default';select.append(o)}status('API anahtarı doğrulandı.');
    }catch(e){status(e.message)}
  }
  async function run(){
    const key=$('#playgroundKey')?.value.trim(),prompt=$('#playgroundPrompt')?.value.trim(),out=$('#playgroundOutput');
    if(!key||!prompt){status('API anahtarı ve mesaj gerekli.');return;}
    const button=$('#runPlayground');button.disabled=true;status('İstek gönderiliyor…');if(out)out.textContent='ATLAS yanıtı bekleniyor…';
    try{const response=await fetch('/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`},body:JSON.stringify({model:$('#playgroundModel')?.value||'default',messages:[{role:'user',content:prompt}]})});
      const data=await response.json();if(!response.ok)throw Error(data.error?.message||data.error||`API hatası: ${response.status}`);
      if(out)out.textContent=JSON.stringify(data,null,2);status('İstek başarılı. Kullanım API anahtarının kotasına işlendi.');
    }catch(e){if(out)out.textContent=e.message;status('İstek başarısız.');}finally{button.disabled=false;}
  }
  $('#playgroundKey')?.addEventListener('change',loadModels);$('#playgroundKey')?.addEventListener('blur',loadModels);$('#runPlayground')?.addEventListener('click',run);
})();
