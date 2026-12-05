
require("dotenv").config();
const express=require("express"),multer=require("multer"),pdfParse=require("pdf-parse");
const fs=require("fs"),path=require("path"),os=require("os"),{spawn}=require("child_process");
const app=express(),PORT=process.env.PORT||3000;
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:15*1024*1024}});
app.use(express.json({limit:"3mb"}));app.use(express.static(path.join(__dirname,"public")));
const DATA=path.join(__dirname,"data"),PROJECTS=path.join(DATA,"projects");
fs.mkdirSync(PROJECTS,{recursive:true});
const cfg={provider:(process.env.ATLAS_PROVIDER||"openai").toLowerCase(),key:process.env.ATLAS_API_KEY||"",model:process.env.ATLAS_MODEL||"",url:process.env.ATLAS_API_URL||"",searchKey:process.env.TAVILY_API_KEY||""};
const safeName=s=>String(s||"project").toLowerCase().replace(/[^a-z0-9-_]/g,"-").slice(0,48)||"project";
function promptFor(role){return {
architect:"You are ATLAS Architect. Convert the user's request into a detailed plan, identify needed files, assumptions, milestones and risks. Never claim an action was performed unless it was.",
builder:"You are ATLAS Builder. Produce concrete implementation. For software tasks output files in this exact format: ### FILE: relative/path.ext then a fenced code block. Avoid secrets and unsafe defaults.",
auditor:"You are ATLAS Auditor. Review the plan and implementation for correctness, security, accessibility, maintainability and missing requirements. Give actionable fixes.",
assistant:"You are ATLAS, a capable multilingual assistant. Be clear, honest and practical."
}[role]||"You are ATLAS."}
async function ask(messages,system,attachmentImage){
 if(!cfg.key||!cfg.model)return {text:"DEMO MODE: ATLAS hazır ancak gerçek model bağlantısı yapılandırılmamış. Sunucu ortamına ATLAS_API_KEY ve ATLAS_MODEL ekleyin.",demo:true};
 if(cfg.provider==="gemini"){
  const parts=[{text:system+"\n\n"+messages.map(m=>m.role+": "+m.content).join("\n\n")}];
  if(attachmentImage)parts.push({inline_data:{mime_type:attachmentImage.mime,data:attachmentImage.data}});
  const u=`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.key)}`;
  const r=await fetch(u,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({contents:[{parts}],generationConfig:{temperature:.35}})});
  const j=await r.json();if(!r.ok)throw Error(j.error?.message||"Gemini API error");
  return {text:j.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("\n")||""};
 }
 if(cfg.provider==="anthropic"){
  const content=messages.map(m=>({role:m.role==="assistant"?"assistant":"user",content:m.content}));
  if(attachmentImage&&content.length)content[content.length-1].content=[{type:"image",source:{type:"base64",media_type:attachmentImage.mime,data:attachmentImage.data}},{type:"text",text:content[content.length-1].content}];
  const r=await fetch(cfg.url||"https://api.anthropic.com/v1/messages",{method:"POST",headers:{"content-type":"application/json","x-api-key":cfg.key,"anthropic-version":"2023-06-01"},body:JSON.stringify({model:cfg.model,max_tokens:5000,system,messages:content})});
  const j=await r.json();if(!r.ok)throw Error(j.error?.message||"Anthropic API error");
  return {text:j.content?.filter(x=>x.type==="text").map(x=>x.text).join("\n")||""};
 }
 const msgs=[{role:"system",content:system},...messages.map(m=>({role:m.role==="assistant"?"assistant":"user",content:m.content}))];
 if(attachmentImage&&msgs.length){const last=msgs[msgs.length-1];last.content=[{type:"text",text:last.content},{type:"image_url",image_url:{url:`data:${attachmentImage.mime};base64,${attachmentImage.data}`}}];}
 const r=await fetch(cfg.url||"https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+cfg.key},body:JSON.stringify({model:cfg.model,messages:msgs,temperature:.35})});
 const j=await r.json();if(!r.ok)throw Error(j.error?.message||"Model API error");
 return {text:j.choices?.[0]?.message?.content||""};
}
app.get("/api/status",(req,res)=>res.json({version:"5.0.0",provider:cfg.provider,model:cfg.model||null,connected:!!(cfg.key&&cfg.model),webSearch:!!cfg.searchKey,features:["agents","vision","pdf","projects","memory","voice","code-check"]}));
app.get("/api/projects",(req,res)=>{const items=fs.readdirSync(PROJECTS,{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>{const p=path.join(PROJECTS,x.name,"project.json");try{return JSON.parse(fs.readFileSync(p,"utf8"))}catch{return {id:x.name,name:x.name}}});res.json(items)});
app.get("/api/projects/:id",(req,res)=>{const id=safeName(req.params.id),p=path.join(PROJECTS,id,"project.json");if(!fs.existsSync(p))return res.status(404).json({error:"Proje bulunamadı"});res.json(JSON.parse(fs.readFileSync(p,"utf8")))});
app.post("/api/projects",(req,res)=>{const name=String(req.body.name||"Yeni Proje").slice(0,100),id=safeName(req.body.id||name),dir=path.join(PROJECTS,id);fs.mkdirSync(dir,{recursive:true});const data={id,name,updatedAt:new Date().toISOString(),files:[]};fs.writeFileSync(path.join(dir,"project.json"),JSON.stringify(data,null,2));res.json(data)});
app.post("/api/projects/:id/files",(req,res)=>{const id=safeName(req.params.id),dir=path.join(PROJECTS,id);if(!fs.existsSync(dir))return res.status(404).json({error:"Proje bulunamadı"});const rel=String(req.body.path||"").replace(/\\/g,"/");if(!rel||rel.startsWith("/")||rel.split("/").includes(".."))return res.status(400).json({error:"Geçersiz dosya yolu"});const content=String(req.body.content||"");if(content.length>500000)return res.status(413).json({error:"Dosya çok büyük"});const dest=path.join(dir,"files",rel);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,content);const metaPath=path.join(dir,"project.json"),meta=JSON.parse(fs.readFileSync(metaPath));meta.files=[...new Set([...meta.files,rel])];meta.updatedAt=new Date().toISOString();fs.writeFileSync(metaPath,JSON.stringify(meta,null,2));res.json({ok:true,path:rel})});
app.get("/api/projects/:id/files/:file(*)",(req,res)=>{const id=safeName(req.params.id),rel=String(req.params.file||"").replace(/\\/g,"/");if(rel.split("/").includes(".."))return res.status(400).end();const p=path.join(PROJECTS,id,"files",rel);if(!fs.existsSync(p))return res.status(404).json({error:"Dosya bulunamadı"});res.type("text/plain").send(fs.readFileSync(p,"utf8"))});
app.post("/api/chat",upload.single("file"),async(req,res)=>{
 try{
  const msg=String(req.body.message||"").slice(0,15000);let extra="",img=null;
  if(req.file){const mime=req.file.mimetype||"",name=req.file.originalname||"attachment";
   if(mime==="application/pdf"){const p=await pdfParse(req.file.buffer);extra=`\n\n[PDF ${name}]\n${(p.text||"").slice(0,25000)}`;}
   else if(mime.startsWith("image/"))img={mime,data:req.file.buffer.toString("base64")};
   else if(mime.startsWith("text/")||/\.(txt|md|js|jsx|ts|tsx|json|css|html|py)$/i.test(name))extra=`\n\n[FILE ${name}]\n${req.file.buffer.toString("utf8").slice(0,25000)}`;
   else return res.status(400).json({error:"Desteklenenler: görsel, PDF, metin ve kod dosyaları."});
  }
  const task=msg+extra;if(!task.trim()&&!img)return res.status(400).json({error:"Mesaj veya dosya gerekli."});
  if(req.body.mode==="quick"){const a=await ask([{role:"user",content:task||"Bu görseli analiz et."}],promptFor("assistant"),img);return res.json({answer:a.text,demo:!!a.demo});}
  const a=await ask([{role:"user",content:task||"Bu görseli analiz et."}],promptFor("architect"),img);
  const b=await ask([{role:"user",content:`USER REQUEST:\n${task}\n\nARCHITECT PLAN:\n${a.text}`}],promptFor("builder"),img);
  const c=await ask([{role:"user",content:`REQUEST:\n${task}\nPLAN:\n${a.text}\nIMPLEMENTATION:\n${b.text}\nReview it carefully.`}],promptFor("auditor"));
  res.json({plan:a.text,build:b.text,audit:c.text,demo:!!(a.demo||b.demo||c.demo)});
 }catch(e){res.status(500).json({error:e.message||"Sunucu hatası"});}
});
app.post("/api/search",async(req,res)=>{try{if(!cfg.searchKey)return res.status(400).json({error:"Web araştırması için TAVILY_API_KEY sunucuya eklenmeli."});const q=String(req.body.query||"").slice(0,500);if(!q.trim())return res.status(400).json({error:"Arama sorgusu gerekli"});const r=await fetch("https://api.tavily.com/search",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({api_key:cfg.searchKey,query:q,search_depth:"basic",max_results:5})});const j=await r.json();if(!r.ok)throw Error(j.message||"Search API error");res.json({results:(j.results||[]).map(x=>({title:x.title,url:x.url,content:x.content}))});}catch(e){res.status(500).json({error:e.message});}});
app.post("/api/check-js",(req,res)=>{const code=String(req.body.code||"");if(!code.trim())return res.status(400).json({error:"Kod gerekli"});if(code.length>200000)return res.status(413).json({error:"Kod çok büyük"});const dir=fs.mkdtempSync(path.join(os.tmpdir(),"atlas-"));const f=path.join(dir,"check.js");fs.writeFileSync(f,code);const child=spawn(process.execPath,["--check",f],{timeout:5000});let out="";child.stderr.on("data",d=>out+=d);child.stdout.on("data",d=>out+=d);child.on("close",c=>{fs.rmSync(dir,{recursive:true,force:true});res.json({valid:c===0,output:out||"Sözdizimi kontrolü başarılı.",note:"Kod çalıştırılmadı; yalnızca sözdizimi kontrol edildi."})});child.on("error",e=>{fs.rmSync(dir,{recursive:true,force:true});res.status(500).json({error:e.message})});});
app.listen(PORT,()=>console.log(`ATLAS v5.0 listening on ${PORT}`));
