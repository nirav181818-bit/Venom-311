"use strict";
/* ===== VENOM PROJECT PRO: Plan → Files → Review → Tasks → ZIP ===== */
(()=>{
const KEY="venom_project_v1";
let P=load(KEY,null),working=false;

const box=el("div","glass"),input=el("textarea"),go=el("button","btn main"),status=el("p","muted"),tools=el("div","row"),pick=el("select"),output=el("div");
input.rows=5;input.setAttribute("aria-label","Project ની વિગત");pick.setAttribute("aria-label","File પસંદ કરો");
input.placeholder="Project લખો: શું બનાવવું છે, કોણ વાપરશે, જરૂરી features…";
input.style.cssText="width:100%;background:#000a;border:1px solid #2fe6ff33;border-radius:16px;padding:11px;color:inherit;font:inherit";
box.append(el("h3",null,"🚀 PROJECT PRO"),input,go,status,tools,pick,output);
$("command").after(box);
const button=(label,fn)=>{const b=el("button","btn",label);b.type="button";b.onclick=fn;return b};
const say=t=>{status.textContent=t;activity(t)};
const persist=()=>save(KEY,P);

async function ask(system,content){
 let last="TONY અથવા VENOM ની API key નાખો.";
 for(let round=0;round<2;round++){
  for(const k of["tony","venom","jarvis"]){
   const c=secret?.keys[k];if(!c?.key)continue;
   try{return await callProvider(AGENT_PROVIDER[k],system,[{role:"user",content}],c)}catch(e){last=e.message}
  }
  if(!round){say("Limit, 30 સેકન્ડ રાહ…");await new Promise(r=>setTimeout(r,30000))}
 }
 throw new Error(last);
}
const CODE="You are a senior software engineer. Return ONLY the full content of the requested file, no explanation or markdown fence. Complete working code, no TODO stubs, input validation, error handling. Never put passwords or API keys in code. Use only free tools.";
const clean=t=>t.replace(/^\s*```\w*\n|\n?```\s*$/g,"").trim();
const context=file=>"Project: "+P.wish+"\nPlan: "+P.brief+"\nFile: "+file+"\nOther files (for matching names):\n"+Object.entries(P.files).filter(([n])=>n!==file).map(([n,t])=>"--- "+n+"\n"+t.slice(0,2500)).join("\n").slice(-12000);

async function plan(){
 const wish=input.value.trim();if(!wish)throw new Error("પહેલા project ની વિગત લખો.");
 say("📐 આયોજન…");
 const raw=await ask('Act as a software architect. Plan a small but complete first version. Reply ONLY with JSON: {"name":"","summary":"","stack":"","features":[""],"risks":[""],"files":[{"file":"path/name.ext","purpose":""}],"tasks":[""]}. At most 10 code files. summary, features, risks and tasks in the user\'s language. State in risks anything that needs money or cannot be done.',wish);
 const b=JSON.parse(raw.slice(raw.indexOf("{"),raw.lastIndexOf("}")+1));
 const list=v=>Array.isArray(v)?v:[];
 const files=list(b.files).filter(f=>/^[\w-]+(\/[\w-]+)*\.\w+$/.test(f?.file)&&f.file!=="README.md").slice(0,10);
 if(!files.length)throw new Error("Plan બરાબર ન આવ્યો. ફરી દબાવો.");
 P={wish,name:String(b.name||"project"),files:{},plan:files,tasks:list(b.tasks).slice(0,20).map(t=>({text:String(t),done:false})),brief:JSON.stringify({...b,files,tasks:undefined}).slice(0,4000),
  doc:[b.name,b.summary,"Stack: "+b.stack,"Features:\n- "+list(b.features).join("\n- "),"Risks:\n- "+list(b.risks).join("\n- ")].join("\n\n")};
 persist();
}
const jobs=()=>[...P.plan,{file:"README.md",purpose:"setup, run, test and free deployment steps in the user's language, matching the code exactly"}];
const done=()=>!!P&&jobs().every(f=>P.checked?.[f.file]);
async function build(){
 if(!P)await plan();
 P.checked??={};
 for(const{file,purpose}of jobs()){
  if(!P.files[file]){say("⌨️ "+file+"…");P.files[file]=clean(await ask(CODE,context(file)+"\nPurpose: "+purpose));persist()}
  if(!P.checked[file]){
   say("🔍 "+file+" તપાસે છે…");
   P.files[file]=clean(await ask(CODE,context(file)+"\nReview for bugs, security problems and mismatches with other files. Return the corrected full file:\n"+P.files[file]));
   P.checked[file]=true;persist();
  }
 }
 say("✅ Project files તૈયાર. હવે ચલાવીને test કરો.");
}
/* ---------- ZIP ---------- */
function crc(bytes){let c=~0;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=c>>>1^(0xEDB88320&-(c&1))}return~c>>>0}
function zip(files){
 const enc=new TextEncoder(),parts=[],dir=[];let off=0;
 const head=(size,list)=>{const v=new DataView(new ArrayBuffer(size));for(const[at,val,len]of list)len===4?v.setUint32(at,val,true):v.setUint16(at,val,true);return new Uint8Array(v.buffer)};
 for(const[name,text]of Object.entries(files)){
  const n=enc.encode(name),d=enc.encode(text),s=crc(d);
  parts.push(head(30,[[0,0x04034b50,4],[4,20,2],[6,0x800,2],[14,s,4],[18,d.length,4],[22,d.length,4],[26,n.length,2]]),n,d);
  dir.push(head(46,[[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x800,2],[16,s,4],[20,d.length,4],[24,d.length,4],[28,n.length,2],[42,off,4]]),n);
  off+=30+n.length+d.length;
 }
 const size=dir.reduce((a,x)=>a+x.length,0),count=dir.length/2;
 return new Blob([...parts,...dir,head(22,[[0,0x06054b50,4],[8,count,2],[10,count,2],[12,size,4],[16,off,4]])],{type:"application/zip"});
}
function showFile(){
 output.querySelector("pre")?.remove();
 const pre=el("pre",null,P.files[pick.value]||"");pre.style.cssText="white-space:pre-wrap;max-height:50vh;overflow:auto;font-size:12px";output.append(pre);
}
pick.onchange=showFile;
function draw(){
 const old=pick.value;
 tools.textContent=output.textContent=pick.textContent="";
 go.textContent=!P?"🚀 Project બનાવો":done()?"✏️ પસંદ કરેલી file સુધારો":"▶️ બાકી કામ ચાલુ કરો";
 pick.classList.toggle("hidden",!P);
 if(!P)return;
 const info=el("div",null,P.doc);info.style.cssText="white-space:pre-wrap;font-size:13px";output.append(info);
 P.tasks.forEach(t=>{const row=el("label","task"+(t.done?" done":"")),c=el("input");c.type="checkbox";c.checked=t.done;c.onchange=()=>{t.done=c.checked;persist();draw()};row.append(c,el("span",null,t.text));output.append(row)});
 for(const n of Object.keys(P.files))pick.append(el("option",null,n));
 if(P.files[old])pick.value=old;
 if(pick.value)showFile();
 tools.append(
  button("⬇️ ZIP",()=>{const a=el("a");a.href=URL.createObjectURL(zip({...P.files,"PROJECT-PLAN.txt":P.doc+"\n\nTasks:\n"+P.tasks.map(t=>(t.done?"[x] ":"[ ] ")+t.text).join("\n")}));a.download="project.zip";a.click()}),
  button("➕ To-do માં ઉમેરો",()=>{for(const t of P.tasks)if(!t.done&&!tasks.some(x=>x.text===t.text))tasks.push({id:Date.now()+Math.random(),text:t.text,done:false});save("venom_v3_tasks",tasks);renderTasks();say("To-do માં ઉમેર્યું.")}),
  button("🗑️ નવું",()=>{if(!working&&confirm("Project કાઢી નાખવો? પહેલા ZIP લઈ લો.")){P=null;localStorage.removeItem(KEY);draw()}}));
}
go.onclick=async()=>{
 if(working)return;
 if(!secret){show("vault");msg("પહેલા Vault unlock કરો.");return}
 working=true;go.disabled=true;
 try{
  if(!done()){await build();input.value=""}
  else{
   const wish=input.value.trim(),file=pick.value;
   if(!wish)say("File પસંદ કરો અને સુધારો અથવા error લખો.");
   else{say("✏️ "+file+"…");P.files[file]=clean(await ask(CODE,context(file)+"\nChange or error to fix: "+wish+"\nCurrent file:\n"+P.files[file]));persist();input.value="";say("✅ સુધારો થયો.")}
  }
 }catch(e){say("❌ "+e.message)}
 finally{working=false;go.disabled=false;draw()}
};
draw();
})();
