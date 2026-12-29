"use strict";
/* ===== config ===== */
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};

/* કયું Character કઈ API વાપરે — બદલવું હોય તો ફક્ત અહીં */
const AGENT_PROVIDER={venom:"gemini",jarvis:"groq",tony:"openrouter",vision:"sambanova",kang:"pollinations",steve:"cloudflare"};

const agents={
 jarvis:{name:"JARVIS",role:"Personal Intelligence Assistant",color:"#38DDF5",dark:"#07414d",prompt:"You are JARVIS, a helpful personal assistant."},
 tony:{name:"TONY",role:"Chief Coding Engineer",color:"#FF625C",dark:"#4d1417",prompt:"You are TONY, an expert coding engineer. Give working code."},
 vision:{name:"VISION",role:"Research Intelligence",color:"#B68CFF",dark:"#2e1a55",prompt:"You are VISION, a research assistant. You cannot browse the web; say so when current facts are needed."},
 kang:{name:"KANG",role:"Memory Intelligence",color:"#42E6A4",dark:"#0b4430",prompt:"You are KANG. Organise and recall details from this conversation."},
 steve:{name:"STEVE",role:"Strategic Task Commander",color:"#6CA9FF",dark:"#112f5c",prompt:"You are STEVE, a planner. Turn goals into clear steps."}
};

const PROVIDERS={
 gemini:{name:"Gemini"},
 groq:{name:"Groq",url:"https://api.groq.com/openai/v1/chat/completions",list:"https://api.groq.com/openai/v1/models"},
 openrouter:{name:"OpenRouter",url:"https://openrouter.ai/api/v1/chat/completions",model:"openrouter/free"},
 sambanova:{name:"SambaNova",url:"https://api.sambanova.ai/v1/chat/completions",list:"https://api.sambanova.ai/v1/models"},
 pollinations:{name:"Pollinations AI",url:"https://gen.pollinations.ai/v1/chat/completions",model:"openai"},
 cloudflare:{name:"Cloudflare Workers AI",model:"@cf/openai/gpt-oss-120b"}
};

/* ===== vault (PBKDF2 + AES-256-GCM) ===== */
const VAULT="venom_v3_vault";
let secret=null,draft=null,cryptoKey=null,salt=null,idle=null;
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

async function deriveKey(pass,s){
 const base=await crypto.subtle.importKey("raw",new TextEncoder().encode(pass),"PBKDF2",false,["deriveKey"]);
 return crypto.subtle.deriveKey({name:"PBKDF2",salt:s,iterations:600000,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
async function writeVault(value){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const data=await crypto.subtle.encrypt({name:"AES-GCM",iv},cryptoKey,new TextEncoder().encode(JSON.stringify(value)));
 return save(VAULT,{salt:b64(salt),iv:b64(iv),data:b64(data)});
}
/* જૂના vault ની keys નવા character પ્રમાણે ગોઠવે */
function upgrade(v){
 if(v.v===4)return v;
 const old=v.keys||{},m=v.manager;
 const pick=p=>({...(old[p]||{key:"",model:""})});
 const keys={};
 for(const [a,p] of Object.entries(AGENT_PROVIDER))keys[a]=pick(p);
 if(m?.key&&m.type===AGENT_PROVIDER.venom)keys.venom={...m};
 return{v:4,keys};
}
function msg(t,good){$("vaultMsg").textContent=t;$("vaultMsg").className=good?"ok":"bad"}
/* ફક્ત screen lock: keys DOM માંથી દૂર, agents ચાલુ */
function closeVault(){draft=null;$("providers").textContent="";$("lockForm").reset();renderVault()}
/* પૂરું lock: memory પણ સાફ */
function lock(){secret=cryptoKey=salt=null;clearTimeout(idle);$("planBox").textContent="";msg("");closeVault()}
function touch(){clearTimeout(idle);if(secret)idle=setTimeout(()=>{lock();activity("Vault auto-locked.")},10*60*1000)}
["click","keydown","input"].forEach(e=>document.addEventListener(e,touch));

function renderVault(){
 const exists=!!load(VAULT,null),open=!!draft;
 $("lockForm").classList.toggle("hidden",open);
 $("vaultOpen").classList.toggle("hidden",!open);
 $("pass2").classList.toggle("hidden",exists);
 $("resetVault").classList.toggle("hidden",!exists);
 $("lockNow").classList.toggle("hidden",!secret);
 $("unlockBtn").textContent=exists?"🔓 Unlock":"🔐 નવો Vault બનાવો";
 $("vaultHelp").textContent=exists?"Keys જોવા કે બદલવા માટે પાસવર્ડ નાખો.":"પહેલી વાર: એક મજબૂત પાસવર્ડ બનાવો. એ ક્યાંય save થતો નથી.";
 $("vaultState").textContent=open?"🔓 VAULT OPEN":secret?"🔒 VAULT LOCKED • AGENTS ON":"🔒 VAULT LOCKED";
 $("keyCount").textContent=secret?Object.values(secret.keys).filter(c=>c.key).length+"/6":"🔒";
}
function field(box,label,value,type,onInput){
 const i=el("input");i.type=type;i.value=value||"";i.placeholder=label;i.autocomplete=type==="password"?"new-password":"off";
 i.setAttribute("aria-label",label);i.oninput=()=>onInput(i.value.trim());
 box.append(el("small",null,label),i);
}
function buildVaultForm(){
 $("providers").textContent="";
 for(const [a,id] of Object.entries(AGENT_PROVIDER)){
  const box=el("div","prov"),c=draft.keys[a]??={key:"",model:""},name=a==="venom"?"◈ VENOM MAIN AGENT":agents[a].name;
  box.style.borderColor=a==="venom"?"#ffcf73":agents[a].color;
  box.append(el("b",null,name+" → "+PROVIDERS[id].name));
  field(box,PROVIDERS[id].name+" API Key",c.key,"password",v=>c.key=v);
  field(box,"Model નામ (ખાલી રાખો = auto)",c.model,"text",v=>c.model=v);
  if(id==="cloudflare"){
   field(box,"Account ID",c.account,"text",v=>c.account=v);
   field(box,"Worker proxy URL (https)",c.proxy,"url",v=>c.proxy=v);
  }
  const out=el("small"),test=el("button","btn","Test");
  test.onclick=async()=>{test.disabled=true;out.textContent="Testing…";out.className="";
   try{await callProvider(id,"Reply briefly.",[{role:"user",content:"Say OK"}],c,a==="venom");out.textContent="✅ Connected";out.className="ok"}
   catch(e){out.textContent="❌ "+e.message;out.className="bad"}
   test.disabled=false};
  box.append(test,out);$("providers").append(box);
 }
}
$("lockForm").onsubmit=async e=>{
 e.preventDefault();
 if(!window.crypto?.subtle){msg("આ રીતે ખોલેલી file માં encryption ચાલતું નથી. https અથવા localhost થી ખોલો.");return}
 const pass=$("pass").value,stored=load(VAULT,null);
 $("unlockBtn").disabled=true;
 try{
  if(stored){
   const s=unb64(stored.salt),k=await deriveKey(pass,s);
   const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(stored.iv)},k,unb64(stored.data));
   secret=upgrade(JSON.parse(new TextDecoder().decode(plain)));cryptoKey=k;salt=s;
  }else{
   if(pass!==$("pass2").value){msg("બંને પાસવર્ડ સરખા નથી.");return}
   salt=crypto.getRandomValues(new Uint8Array(16));cryptoKey=await deriveKey(pass,salt);
   const fresh=upgrade({});
   if(!await writeVault(fresh)){msg("Save થઈ શક્યું નહીં.");return}
   secret=fresh;
  }
  draft=structuredClone(secret);
  $("lockForm").reset();msg("");buildVaultForm();renderVault();touch();activity("Vault unlocked.");
 }catch(err){msg("ખોટો પાસવર્ડ.")}
 finally{$("unlockBtn").disabled=false}
};
$("saveVault").onclick=async()=>{
 const value=draft;if(!value)return;
 $("saveVault").disabled=true;
 try{
  if(!await writeVault(value)){msg("Save થઈ શક્યું નહીં.");return}
  if(!secret)return;
  secret=value;closeVault();msg("✅ Save થયું અને Vault lock થઈ ગયો.",true);activity("Vault saved and locked.");
 }finally{$("saveVault").disabled=false}
};
$("closeVault").onclick=()=>{closeVault();msg("")};
$("lockNow").onclick=lock;
$("resetVault").onclick=()=>{if(confirm("બધી save કરેલી API keys કાયમ માટે delete થશે. ચાલુ રાખવું?")){localStorage.removeItem(VAULT);lock()}};

/* ===== api ===== */
const picked={};
async function autoModel(id,key,lite){
 if(PROVIDERS[id].model)return PROVIDERS[id].model;
 const tag=id+key+(lite?"lite":"");if(picked[tag])return picked[tag];
 const gem=id==="gemini";
 const res=await fetch(gem?"https://generativelanguage.googleapis.com/v1beta/models?pageSize=200":PROVIDERS[id].list,
  {headers:gem?{"x-goog-api-key":key}:{Authorization:"Bearer "+key},signal:AbortSignal.timeout(20000),referrerPolicy:"no-referrer"});
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw new Error(res.status+": "+(data.error?.message||"Model list ન મળી"));
 let found;
 if(gem){
  const ids=(data.models||[]).filter(m=>m.supportedGenerationMethods?.includes("generateContent")).map(m=>m.name.replace("models/",""))
   .filter(n=>/^gemini-[\d.]+-flash(-lite)?$/.test(n));
  const ver=n=>parseFloat(n.split("-")[1]);
  const pref=lite?ids.filter(n=>n.endsWith("-lite")):ids;
  found=(pref.length?pref:ids).sort((x,y)=>ver(y)-ver(x)||x.length-y.length)[0];
 }else{
  const ids=(data.data||[]).map(m=>m.id).filter(n=>!/whisper|tts|guard|embed|orpheus|audio/i.test(n));
  found=ids.find(n=>/gpt-oss-120b/i.test(n))||ids[0];
 }
 if(!found)throw new Error("Model ન મળ્યું. Vault માં model નામ લખો.");
 return picked[tag]=found;
}
async function callProvider(id,system,history,c,lite){
 const p=PROVIDERS[id];
 if(!c?.key)throw new Error("API key નથી.");
 const model=c.model||await autoModel(id,c.key,lite).catch(e=>{throw e instanceof TypeError?new Error("Connection ન થયું."):e});
 const headers={"Content-Type":"application/json"};
 let url=p.url,body;
 if(id==="gemini"){
  url="https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent";
  headers["x-goog-api-key"]=c.key;
  body={systemInstruction:{parts:[{text:system}]},contents:history.map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]}))};
 }else{
  if(id==="cloudflare"){
   if(!c.account)throw new Error("Account ID નાખો.");
   if(!c.proxy?.startsWith("https://"))throw new Error("Worker proxy URL (https) નાખો.");
   url=c.proxy.replace(/\/+$/,"")+"?account="+encodeURIComponent(c.account);
  }
  headers.Authorization="Bearer "+c.key;
  body={model,messages:[{role:"system",content:system},...history]};
 }
 let res;
 try{res=await fetch(url,{method:"POST",headers,body:JSON.stringify(body),signal:AbortSignal.timeout(60000),referrerPolicy:"no-referrer"})}
 catch(e){throw new Error("Connection ન થયું (network / CORS / timeout).")}
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw new Error(res.status+": "+(data.error?.message||data.errors?.[0]?.message||"Request failed"));
 const text=id==="gemini"?data.candidates?.[0]?.content?.parts?.filter(x=>!x.thought).map(x=>x.text||"").join(""):data.choices?.[0]?.message?.content;
 if(!text)throw new Error("ખાલી જવાબ મળ્યો.");
 return text;
}

/* ===== app ===== */
function load(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch(e){return f}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){activity("Storage unavailable.");return false}}
let tasks=load("venom_v3_tasks",[]),chats=load("venom_v3_chats",{});
let current=null,lastText="";
const busy=new Set();

function activity(m){$("log").prepend(el("p",null,new Date().toLocaleTimeString("en-IN")+" • "+m));while($("log").children.length>6)$("log").lastChild.remove()}
setInterval(()=>$("clock").textContent=new Date().toLocaleTimeString("en-IN",{hour12:false}),1000);

/* ---------- CHAT ---------- */
function history(k){if(!Array.isArray(chats[k]))chats[k]=[];return chats[k]}
function addChat(k,sender,text,type){
 const h=history(k);h.push({sender,text,type,time:Date.now()});if(h.length>100)h.splice(0,h.length-100);
 save("venom_v3_chats",chats);if(current===k)renderChat();
}
function bubble(sender,text,type){
 const n=el("div","msg "+(["user-message","assistant-message"].includes(type)?type:"system-message"));
 n.append(el("strong",null,sender),el("span",null,text));$("messages").append(n);
}
function renderChat(){
 $("messages").textContent="";const h=history(current);
 if(!h.length)bubble("VENOM SYSTEM",agents[current].name+" તૈયાર છે. Vault unlock કરીને વાત શરૂ કરો.");
 h.forEach(m=>bubble(m.sender,m.text,m.type));
 if(busy.has(current))bubble("VENOM SYSTEM","વિચારી રહ્યો છે…");
 $("sendBtn").disabled=busy.has(current);
 $("messages").scrollTop=$("messages").scrollHeight;
}
const state={};
function setState(k,label,cls){state[k]=label;const n=$("st-"+k);if(n){n.textContent=label;n.className=cls||""}}
async function runAgent(k,text,from){
 const cfg=secret.keys[k],id=AGENT_PROVIDER[k];
 busy.add(k);setState(k,"● WORKING","work");addChat(k,from,text,"user-message");
 const past=history(k).filter(m=>m.type!=="system-message").slice(-20).map(m=>({role:m.type==="user-message"?"user":"assistant",content:m.text}));
 try{
  const reply=await callProvider(id,agents[k].prompt+" Reply in the user's language.",past,cfg);
  busy.delete(k);lastText=reply;setState(k,"✓ DONE","done");addChat(k,agents[k].name+" • "+PROVIDERS[id].name,reply,"assistant-message");activity(agents[k].name+" replied.");return reply;
 }catch(err){
  busy.delete(k);setState(k,"✕ FAILED","fail");addChat(k,"VENOM SYSTEM",PROVIDERS[id].name+" — "+err.message,"system-message");activity(agents[k].name+" failed.");return null;
 }
}
$("chatForm").onsubmit=async e=>{
 e.preventDefault();
 const k=current,text=$("messageInput").value.trim();
 if(!k||!text||busy.has(k))return;
 if(!secret){show("vault");msg("પહેલા Vault unlock કરો.");return}
 if(!secret.keys[k]?.key){show("vault");msg(agents[k].name+" ની API key નાખો.");return}
 $("messageInput").value="";await runAgent(k,text,"YOU");
};

/* ---------- VENOM MAIN AGENT ---------- */
let mgrBusy=false;
function renderManager(){
 const log=$("mgrLog");log.textContent="";
 history("venom").slice(-30).forEach(m=>{const n=el("div","msg "+m.type);n.append(el("strong",null,m.sender),el("span",null,m.text));log.append(n)});
 if(mgrBusy){const n=el("div","msg system-message");n.textContent="VENOM કામ કરી રહ્યો છે…";log.append(n)}
 log.scrollTop=log.scrollHeight;$("mgrSend").disabled=mgrBusy;
}
function setBusy(v){mgrBusy=v;renderManager()}
function mgrSay(sender,text,type){addChat("venom",sender,text,type);renderManager()}
async function askManager(system,content){
 const id=AGENT_PROVIDER.venom;
 try{return await callProvider(id,system,[{role:"user",content}],secret.keys.venom,true)}
 catch(e){throw new Error(PROVIDERS[id].name+" — "+e.message)}
}
function snapshot(){
 return Object.entries(agents).map(([k,a])=>{const m=history(k).filter(x=>x.type!=="system-message").slice(-2).map(x=>x.sender+": "+x.text.slice(0,200)).join(" | ");
  return k+" ("+a.role+") status="+(state[k]||"STANDBY")+" recent="+(m||"none")}).join("\n")+"\nOpen to-do: "+(tasks.filter(t=>!t.done).map(t=>t.text).join("; ")||"none");
}
function showPlan(goal,plan){
 const box=$("planBox");box.textContent="";
 plan.forEach(t=>{const p=el("p",null,agents[t.agent].name+" → "+t.task);p.style.setProperty("--a",agents[t.agent].color);box.append(p)});
 const go=el("button","btn main","▶ કામ શરૂ કરો"),no=el("button","btn","રદ કરો"),row=el("div","row");
 no.onclick=()=>box.textContent="";
 go.onclick=async()=>{
  if(mgrBusy||!secret)return;
  if(plan.some(t=>busy.has(t.agent))){mgrSay("VENOM SYSTEM","Agent હજી કામમાં છે. થોડી વાર પછી પ્રયત્ન કરો.","system-message");return}
  box.textContent="";setBusy(true);
  const results=[];
  for(const t of plan){
   if(!secret)break;
   const before=results.length?"\n\nEarlier results:\n"+results.join("\n").slice(-4000):"";
   const r=await runAgent(t.agent,t.task+before,"VENOM");
   results.push(agents[t.agent].name+": "+(r?r.slice(0,1500):"FAILED"));
  }
  if(secret){try{mgrSay("VENOM",await askManager("You are VENOM, the main manager agent. Summarise the agents' results for the user, say what failed and the next step. Reply in the user's language.","Goal: "+goal+"\n\n"+results.join("\n\n")),"assistant-message")}
   catch(e){mgrSay("VENOM SYSTEM",e.message,"system-message")}}
  setBusy(false);
 };
 row.append(go,no);box.append(row);
}
$("mgrForm").onsubmit=async e=>{
 e.preventDefault();
 const goal=$("mgrInput").value.trim();
 if(!goal||mgrBusy)return;
 if(!secret){show("vault");msg("પહેલા Vault unlock કરો.");return}
 $("mgrInput").value="";$("planBox").textContent="";
 const recent=history("venom").filter(m=>m.type!=="system-message").slice(-6).map(m=>m.sender+": "+m.text.slice(0,500)).join("\n");
 mgrSay("YOU",goal,"user-message");setBusy(true);
 try{
  const raw=await askManager('You are VENOM, the main manager of five agents. You monitor their status and plan work. Reply ONLY with JSON: {"reply":"short answer in the user\'s language","tasks":[{"agent":"jarvis|tony|vision|kang|steve","task":"clear instruction"}]}. Use an empty tasks array for status questions or small talk. At most 4 tasks.',
   "Agent status:\n"+snapshot()+"\n\nRecent conversation:\n"+recent+"\n\nUser: "+goal);
  let data;try{data=JSON.parse(raw.slice(raw.indexOf("{"),raw.lastIndexOf("}")+1))}catch(x){data={reply:raw}}
  if(!secret)return;
  const plan=(Array.isArray(data.tasks)?data.tasks:[]).filter(t=>Object.hasOwn(agents,t?.agent)&&typeof t.task==="string").slice(0,4);
  mgrSay("VENOM",String(data.reply||"આયોજન તૈયાર છે."),"assistant-message");
  if(plan.length)showPlan(goal,plan);
 }catch(err){mgrSay("VENOM SYSTEM",err.message,"system-message")}
 finally{setBusy(false)}
};
$("clearChat").onclick=()=>{if(!busy.has(current)&&confirm("આ chat delete કરવી?")){chats[current]=[];save("venom_v3_chats",chats);renderChat()}};

/* ---------- NAVIGATION ---------- */
function show(view){
 if(view!=="vault"&&draft)closeVault();
 current=agents[view]?view:null;
 $("managerView").classList.toggle("hidden",view!=="manager");
 $("chatView").classList.toggle("hidden",!current);
 $("vaultView").classList.toggle("hidden",view!=="vault");
 document.querySelectorAll("#nav button").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
 if(current){const a=agents[current];
  $("chatView").style.setProperty("--a",a.color);$("chatView").style.setProperty("--d",a.dark);
  $("chatCanvas").dataset.shape=view;$("chatCanvas").dataset.color=a.color;$("agentName").textContent=a.name;$("agentRole").textContent=a.role;renderChat()}
}
function navButton(view,label,color){
 const b=el("button",null,label);b.dataset.view=view;if(color)b.style.setProperty("--tab",color);b.onclick=()=>show(view);$("nav").append(b);
}
navButton("manager","VENOM");
for(const [k,a] of Object.entries(agents)){
 navButton(k,a.name,a.color);
 const c=el("button","orb");c.style.setProperty("--a",a.color);c.setAttribute("aria-label",a.name);c.onclick=()=>show(k);
 const cv=el("canvas");cv.dataset.shape=k;cv.dataset.color=a.color;
 const status=el("em",null,"STANDBY");status.id="st-"+k;
 c.append(cv,el("b",null,a.name),el("span",null,a.role),status);$("agentCards").append(c);
}
navButton("vault","🔐 API VAULT","#ffcf73");

/* ---------- TASKS ---------- */
function renderTasks(){
 const list=$("taskList");list.textContent="";
 if(!tasks.length)list.append(el("p","muted","હજુ કોઈ Task નથી."));
 tasks.forEach((t,i)=>{
  const row=el("label","task"+(t.done?" done":"")),box=el("input"),del=el("button",null,"✕");
  box.type="checkbox";box.checked=!!t.done;box.onchange=()=>{t.done=box.checked;save("venom_v3_tasks",tasks);renderTasks()};
  del.type="button";del.onclick=e=>{e.preventDefault();tasks.splice(i,1);save("venom_v3_tasks",tasks);renderTasks()};
  row.append(box,el("span",null,t.text),del);list.append(row);
 });
 $("activeCount").textContent=String(tasks.filter(t=>!t.done).length).padStart(2,"0");
}
$("taskForm").onsubmit=e=>{e.preventDefault();const text=$("taskInput").value.trim();if(!text)return;tasks.push({id:Date.now(),text,done:false});save("venom_v3_tasks",tasks);$("taskInput").value="";renderTasks()};

renderManager();renderTasks();renderVault();show("manager");activity("VENOM V3 ready.");
