(() => {
  if (!window.CodeMirror) return;
  const editors = new Map();
  const modeFor = value => {
    const ext = String(value || '').split('.').pop().toLowerCase();
    return ({js:'javascript',jsx:{name:'javascript',jsx:true},ts:'javascript',tsx:{name:'javascript',jsx:true},json:{name:'javascript',json:true},html:'htmlmixed',htm:'htmlmixed',css:'css',scss:'css',py:'python',sql:'sql',md:'markdown',yaml:'yaml',yml:'yaml'})[ext] || 'javascript';
  };
  function mount(id, mode) {
    const textarea=document.getElementById(id);
    if(!textarea || editors.has(id)) return editors.get(id);
    const editor=CodeMirror.fromTextArea(textarea,{lineNumbers:true,indentUnit:2,tabSize:2,indentWithTabs:false,matchBrackets:true,autoCloseBrackets:true,theme:'dracula',lineWrapping:false,mode:mode||'javascript',viewportMargin:20});
    editor.setSize('100%', id==='code'?'430px':'520px');
    editor.on('change',()=>editor.save());
    editors.set(id,editor);
    return editor;
  }
  function refresh(){
    const code=mount('code','javascript');
    const file=mount('fileContent',modeFor(document.getElementById('filePath')?.value));
    for(const editor of editors.values())editor.refresh();
    return {code,file};
  }
  window.ATLAS_IDE={editors,refresh,modeFor};
  window.addEventListener('load',refresh);
  document.getElementById('filePath')?.addEventListener('input',()=>{
    const editor=editors.get('fileContent');
    if(editor)editor.setOption('mode',modeFor(document.getElementById('filePath').value));
  });
  document.querySelectorAll('.nav').forEach(button=>button.addEventListener('click',()=>{
    if(['projects','codelab'].includes(button.dataset.tab))setTimeout(refresh,80);
  }));
})();
