"use strict";
/* ===== VENOM PROACTIVE: VENOM + KANG + STEVE (research.js પછી load કરો) =====
   બધું chat માં. "હા" લખ્યા વગર VENOM કોઈ કામ કરતો કે બદલતો નથી. */
(()=>{
const KEY="venom_proactive_v1",form=$("mgrForm"),input=$("mgrInput");
if(!form||!input)return;
let S={reminders:[],greeted:0,later:{},...load(KEY,{})};
let ask=null,replay=false;
const persist=()=>save(KEY,S);
const say=text=>{addChat("venom","VENOM",text,"assistant-message");renderManager()};
const digits=t=>t.replace(/[૦-૯]/g,d=>d.charCodeAt(0)-0xAE6).replace(/[०-९]/g,d=>d.charCodeAt(0)-0x966);
const when=t=>new Date(t).toLocaleString("gu-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});

/* ---------- મંજૂરી: એક સમયે એક જ સવાલ ---------- */
function propose(question,run){
 ask={run,until:Date.now()+5*60000};
 say(question+'\n\nમંજૂરી માટે "હા", રદ કરવા "ના" લખો.');
}

/* ---------- KANG: બધી જગ્યાએથી બાકી કામ ---------- */
function scan(){
 const open=tasks.filter(t=>!t.done),out=[];
 for(const t of open){
  const days=t.id>1e12?Math.floor((Date.now()-t.id)/864e5):0;
  out.push({key:"t"+t.id,text:t.text,task:t,score:10+days,note:days?days+" દિવસથી બાકી":"To-do"});
 }
 const p=load("venom_project_v1",null);
 if(p?.tasks?.length){
  const left=p.tasks.filter(t=>!t.done),done=p.tasks.length-left.length;
  if(left.length)out.push({key:"project",text:p.name+": "+left[0].text,score:9,note:"Project "+done+"/"+p.tasks.length+" ("+Math.round(done/p.tasks.length*100)+"%)"});
 }
 const w=load("venom_workflow_v1",null);
 if(w?.steps?.some(s=>!s.result))out.push({key:"workflow",text:"અધૂરો workflow: "+w.goal,score:12,note:w.steps.filter(s=>s.result).length+"/"+w.steps.length+" પગલાં"});
 const m=load("venom_v4_missions",[]).at(-1);
 if(m&&m.missionStatus!=="Completed")out.push({key:m.missionId,text:"અધૂરું mission: "+m.userCommand,score:11,note:m.missionStatus});
 return out.filter(x=>(S.later[x.key]||0)<Date.now()).sort((a,b)=>b.score-a.score);
}

/* ---------- STEVE: આગળનું પગલું અને સૂચન ---------- */
function briefing(){
 const list=scan(),next=S.reminders.slice().sort((a,b)=>a.at-b.at)[0];
 const reminder=next?"\n⏰ આગળનું reminder: "+next.text+" — "+when(next.at):"";
 if(!list.length)return say("કોઈ કામ બાકી નથી. ✅"+reminder);
 const top=list[0];
 const sensitive=/delete|કાઢ|payment|પૈસા|send|મોકલ|\bcall\b|ફોન|publish|deploy/i.test(top.text);
 const report="📋 "+list.length+" કામ બાકી:\n"+list.slice(0,5).map((x,i)=>(i+1)+". "+x.text.slice(0,90)+" ("+x.note+")").join("\n")+reminder+
  "\n\n👉 STEVE નું સૂચન: પહેલા \""+top.text.slice(0,90)+"\" કરો, કારણ કે તે સૌથી અગત્યનું / જૂનું લાગે છે."+(sensitive?"\n⚠️ આ સંવેદનશીલ કામ છે. હું ફક્ત તૈયારી કરીશ, મોકલવું કે delete કરવું તમારા હાથમાં.":"");
 propose(report+"\n\nઆ કામ માટે agents પાસે પગલાં તૈયાર કરાવું?",()=>{
  input.value="આ કામ પૂરું કરવા માટે પગલાં અને તૈયારી આપ (કંઈ મોકલવું કે delete કરવું નહીં): "+top.text;
  setTimeout(()=>{replay=true;form.requestSubmit();replay=false}); /* submit પૂરું થયા પછી */
 });
}

/* ---------- Reminders ---------- */
function parseTime(text){
 const t=digits(text);
 const rel=t.match(/(\d+)\s*(સેકન્ડ|sec\w*|મિનિટ|min\w*|કલાક|hours?|દિવસ|days?)/i);
 if(rel&&/પછી|બાદ|\bin\b|after|later/i.test(t)){
  const u=rel[2].toLowerCase(),ms=/સેક|sec/.test(u)?1e3:/મિ|min/.test(u)?6e4:/કલા|hour/.test(u)?36e5:864e5;
  return Date.now()+rel[1]*ms;
 }
 const clock=t.match(/(\d{1,2})(?:[:.](\d\d))?\s*(વાગ|am\b|pm\b)/i);
 if(!clock)return null;
 let h=+clock[1];const min=+(clock[2]||0);if(h>23||min>59)return null;
 if(h<12&&/બપોર|સાંજ|રાત|pm/i.test(t))h+=12;
 if(h===12&&/am/i.test(t))h=0;
 const d=new Date();d.setHours(h,min,0,0);
 if(/પરમ ?દિવસ/.test(t))d.setDate(d.getDate()+2);
 else if(/કાલ|tomorrow/i.test(t))d.setDate(d.getDate()+1);
 else if(d<=new Date())d.setDate(d.getDate()+1);
 return d.getTime();
}
function fire(){
 const due=S.reminders.filter(r=>r.at<=Date.now());if(!due.length)return;
 S.reminders=S.reminders.filter(r=>r.at>Date.now());persist();
 for(const r of due){
  say("🔔 Reminder"+(Date.now()-r.at>6e4?" (ચૂકી ગયેલું, "+when(r.at)+")":"")+": "+r.text);
  navigator.vibrate?.([300,100,300]);
  try{if(window.Notification?.permission==="granted")new Notification("VENOM",{body:r.text})}catch(e){}
 }
}

/* ---------- chat ના આદેશ ---------- */
function handle(q){
 if(ask&&Date.now()<ask.until){
  if(/^(હા|હાં|yes|ok|ઓકે|મંજૂર)[\s.!]*$/i.test(q)){const run=ask.run;ask=null;return()=>run()}
  if(/^(ના|no|રદ|cancel)[\s.!]*$/i.test(q)){ask=null;return()=>say("બરાબર, કંઈ કર્યું નથી.")}
 }
 ask=null;
 if(/(reminder|રિમાઇન્ડર).*(કાઢ|રદ|delete|cancel)/i.test(q))return()=>propose("બધાં "+S.reminders.length+" reminders કાઢી નાખું?",()=>{S.reminders=[];persist();say("Reminders કાઢી નાખ્યાં.")});
 if(/યાદ કરાવ|યાદ અપાવ|remind|રિમાઇન્ડર/i.test(q))return()=>{
  const at=parseTime(q);if(!at)return say('ક્યારે યાદ કરાવું? દા.ત. "10 મિનિટ પછી પાણી પીવાનું યાદ કરાવ" અથવા "કાલે સવારે 9 વાગે…"');
  S.reminders.push({at,text:q});persist();
  try{if(window.Notification?.permission==="default")Notification.requestPermission()}catch(e){}
  say("⏰ "+when(at)+" વાગ્યે યાદ કરાવીશ. App ખુલ્લી રાખજો.");
 };
 const add=q.match(/^(?:task|કામ) (?:ઉમેર|add)[\s:,-]+(.+)/i);
 if(add)return()=>{tasks.push({id:Date.now(),text:add[1],done:false});save("venom_v3_tasks",tasks);renderTasks();say("To-do માં ઉમેર્યું: "+add[1])};
 const done=q.match(/^(.+?)\s+(?:પૂરું|પૂરો|પતી) (?:થઈ )?(?:ગયું|ગયો|ગયુ)/);
 const hit=done&&tasks.find(t=>!t.done&&t.text.toLowerCase().includes(done[1].toLowerCase()));
 if(hit)return()=>propose('"'+hit.text+'" ને પૂરું mark કરું?',()=>{hit.done=true;save("venom_v3_tasks",tasks);renderTasks();say("✅ પૂરું mark કર્યું.")});
 if(/શું બાકી|બાકી કામ|pending|હવે શું કર|આગળ શું કર|next (step|action)|progress|પ્રગતિ/i.test(q))return briefing;
 return null;
}
addEventListener("submit",e=>{
 if(e.target!==form||e.defaultPrevented||replay)return;
 const q=input.value.trim(),action=q&&handle(q);
 if(!action)return;
 e.preventDefault();e.stopPropagation();
 input.value="";addChat("venom","YOU",q,"user-message");renderManager();action();
},true);

/* ---------- પોતે ધ્યાન રાખે ---------- */
function greet(){
 if(Date.now()-S.greeted<6*36e5||!scan().length)return;
 S.greeted=Date.now();persist();briefing();
}
setInterval(fire,5000);
setInterval(()=>{if(!document.hidden&&!mgrBusy&&!ask&&document.activeElement!==input)greet()},15*60000);
setTimeout(()=>{fire();greet()},2500);
window.venomProactive={scan,parseTime};
})();
