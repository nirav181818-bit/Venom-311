"use strict";
/* ===== VENOM ONE CHAT (auto) =====
   index.html માં સૌથી છેલ્લે load કરો. એક જ chat: VENOM પોતે tool પસંદ કરે.
   કોઈ ફીચર કે data delete કરતું નથી. */
(()=>{
const home=$("managerView"),command=$("command"),form=$("mgrForm"),main=$("mgrInput");
if(!home||!command||!form||!main)return;

document.head.append(el("style",null,`
#command{display:flex;flex-direction:column;gap:10px;border-top:0}
#command>h3{margin:0}
#command #mgrLog{min-height:36vh;max-height:52vh;margin:0}
#command #planBox{margin:0}
#command>.oc-tool{border:1px solid #2fe6ff44;border-radius:18px;padding:12px;margin:0}
.oc-hide,#command>.oc-hide,.oc-tool .oc-hide{display:none!important}
#command>details>#mc,#command>details>#va{margin:8px 0 0}`));

const TITLES={phone:"PHONE AGENT",workflow:"SMART WORKFLOW",project:"PROJECT PRO",web:"WEB PRO 2",contract:"VENOM STUDIO"};
const NAMES={phone:"📱 Phone",workflow:"🧠 Workflow",project:"🚀 Project",web:"⚡ Website",contract:"📜 Contract",voice:"🎙️ Assistant"};
const field=box=>box.querySelector("textarea")||box.querySelector("input");
const action=box=>box.querySelector(".btn.main");

/* panels શોધો; બે વાર load થયેલા છુપાવો */
const panels=[...home.querySelectorAll(".glass")],boxes={};
for(const[k,title]of Object.entries(TITLES)){
 const same=panels.filter(p=>p.querySelector("h3")?.textContent.includes(title));
 same.forEach((p,i)=>{p.classList.add("oc-hide");if(!i){boxes[k]=p;p.classList.add("oc-tool")}});
}
for(const box of Object.values(boxes)){
 field(box)?.classList.add("oc-hide");
 action(box)?.classList.add("oc-hide");
}
boxes.contract?.querySelector("select")?.classList.add("oc-hide");

home.prepend(command);
for(const box of Object.values(boxes))command.append(box);
function drawer(id,title){
 const node=$(id);if(!node)return;
 const d=el("details");d.append(el("summary",null,title),node);command.append(d);return node;
}
const voice=drawer("va","🎙️ Voice");
drawer("mc","◈ Mission Control");

let last="chat",routing=false,pass=false;
function show_(key){
 for(const[k,box]of Object.entries(boxes))box.classList.toggle("oc-hide",k!==key);
}

/* ---------- કયું tool? ---------- */
function local(t){
 const make=/બનાવ|તૈયાર કર|make|create|build|banav/i.test(t);
 if(make&&/web ?site|વેબ ?સા[ઇઈ]ટ|landing page/i.test(t))return"web";
 if(make&&/contract|agreement|કોન્ટ્રાક્ટ|કરાર/i.test(t))return"contract";
 if(make&&/project|પ્રોજેક્ટ|\bapp\b|એપ /i.test(t))return"project";
 if(/workflow|વર્કફ્લો/i.test(t))return"workflow";
 if(voice&&/timer|ટાઇમર|ટાઈમર|remind|યાદ કરાવ|નોંધ|briefing/i.test(t))return"voice";
 if(/youtu\.?be|યુટ્યુબ|whats ?app|વો?ટ્સ ?એપ|વ્હોટ્સ|\bsms\b|e-?mail|ઈમેલ|ઇમેઇલ|ફોન કર|કોલ કર|\bcall\b|નકશો|\bmaps?\b|રસ્તો|લોકેશન|location|કેલેન્ડર|calendar/i.test(t))return"phone";
 if((last==="web"||last==="project"||last==="contract")&&/બદલ|સુધાર|ઉમેર|ચાલુ રાખ|change|fix|error/i.test(t))return last;
 return null;
}
async function decide(t){
 const hit=local(t);if(hit)return hit;
 try{
  const call=typeof rawCall==="function"?rawCall:callProvider;
  const raw=await call(AGENT_PROVIDER.venom,
   'Choose the tool for the user message. Reply ONLY with JSON {"tool":"chat|phone|workflow|project|web|contract"}. phone: call, message, email, map, YouTube, calendar. web: create or edit a website. project: create or edit a software project. contract: legal agreement draft. workflow: deep research plus a full report. chat: everything else, including questions and small talk. Previously used tool: '+last,
   [{role:"user",content:t}],secret.keys.venom,true);
  const k=JSON.parse(raw.slice(raw.indexOf("{"),raw.lastIndexOf("}")+1)).tool;
  return boxes[k]?k:"chat";
 }catch(e){activity("Router ન ચાલ્યું, VENOM chat વાપરી.");return"chat"}
}

/* ---------- tool ચલાવો ---------- */
const find=(box,text)=>[...box.querySelectorAll("button")].find(b=>b.textContent.includes(text));
function run(key,text){
 if(key==="voice"){voice.parentElement.open=true}
 const box=key==="voice"?voice:boxes[key],go=action(box);
 if(!go||go.disabled){mgrSay("VENOM","આ tool હજી કામમાં છે. થોડી વાર પછી ફરી મોકલો.","system-message");return}
 show_(key);
 const fresh=/(^|\s)(નવી|નવો|નવું|બીજી|બીજો|new)(\s|$)/i.test(text);
 if(fresh&&(key==="web"||key==="project")&&find(box,"🗑️")){
  find(box,"🗑️").click(); /* જૂનું કાઢતા પહેલા પૂછે છે */
  if(find(box,"🗑️"))return;
 }
 if(key==="contract"){
  const select=box.querySelector("select");
  if(fresh||select.value!=="contract")find(box,"➕")?.click();
  select.value="contract";
 }
 mgrSay("YOU",text,"user-message");
 mgrSay("VENOM",NAMES[key]+" થી કરું છું. પરિણામ આ chat ની નીચે દેખાશે.","assistant-message");
 field(box).value=text;main.value="";go.click();
}

document.addEventListener("submit",async e=>{
 if(e.target!==form||pass)return;
 const office=$("flow");if(office&&!office.classList.contains("hidden"))return;
 /* Vault lock હોય તો મૂળ VENOM જ સંદેશ બતાવે */
 if(!secret)return;
 e.preventDefault();e.stopPropagation();
 const text=main.value.trim();if(!text||routing||mgrBusy)return;
 routing=true;$("mgrSend").disabled=true;
 try{
  const key=await decide(text);
  if(!secret)return;
  if(key==="chat"){
   show_(null);main.value=text;$("mgrSend").disabled=false;
   pass=true;form.requestSubmit();pass=false;
  }else run(key,text);
  last=key;
 }finally{routing=false;$("mgrSend").disabled=mgrBusy}
},true);
main.placeholder="કંઈ પણ લખો: ફોન, website, project, સવાલ…";
})();
