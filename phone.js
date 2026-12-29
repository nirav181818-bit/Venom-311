"use strict";
/* ===== VENOM PHONE AGENT (manager.js પછી load કરો) =====
   VENOM તૈયારી કરે છે, છેલ્લું Send / Call બટન તમે દબાવો. */
(()=>{
const PROMPT=`You are VENOM, a phone assistant. Reply ONLY with JSON:
{"reply":"answer, plan or advice in the user's language","document":"full contract/plan/email draft if asked, else empty","actions":[{"type":"whatsapp|call|sms|email|youtube|maps|directions|calendar|mylocation","label":"","to":"name, phone or email exactly as the user gave it","subject":"","text":"","query":"","start":"YYYY-MM-DDTHH:MM","minutes":60}]}
Never invent phone numbers, emails, prices or bookings. You only prepare actions; never say something was sent, called or booked. For event planning give schedule, budget heads, checklist, and a call/message script for each vendor. A contract is a draft that needs a lawyer's check. Current time: `;

const box=el("div","glass"),form=el("form","line"),input=el("input"),mic=el("button","btn","🎤"),go=el("button","btn main","➤"),out=el("div");
input.placeholder="દા.ત. રમેશને WhatsApp કર કે કાલે 5 વાગે મળીએ";
input.setAttribute("aria-label","ફોનનું કામ");
mic.type="button";mic.setAttribute("aria-label","બોલીને લખો");
out.style.cssText="display:grid;gap:8px;margin-top:10px;overflow-wrap:anywhere;font-size:14px";
form.append(input,mic,go);
box.append(el("h3",null,"📱 PHONE AGENT"),form,out);
$("command").after(box);

const enc=encodeURIComponent;
/* 10 અંકના નંબર આગળ ભારતનો 91 */
const phone=v=>{const d=String(v||"").replace(/\D/g,"");return d.length===10?"91"+d:d.length>10?d:""};

function link(label,href){
 const a=el("a","btn",label);a.href=href;a.target="_blank";a.rel="noopener noreferrer";
 a.style.cssText="display:block;text-align:center;text-decoration:none;color:inherit";
 return a;
}
function download(name,text,type){
 const a=el("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function button(label,fn){const b=el("button","btn",label);b.type="button";b.onclick=fn;return b}

/* WhatsApp / Call / SMS: નંબર ન હોય તો contact માંથી પસંદ કરો (નંબર AI ને જતો નથી) */
function contactCard(a){
 const card=el("div","prov"),num=el("input"),open=el("div");
 num.type="tel";num.placeholder=(a.to||"")+" નો નંબર";num.value=phone(a.to);
 const draw=()=>{
  open.textContent="";const n=phone(num.value);if(!n)return;
  const href=a.type==="whatsapp"?"https://wa.me/"+n+"?text="+enc(a.text||""):a.type==="call"?"tel:+"+n:"sms:+"+n+"?body="+enc(a.text||"");
  open.append(link(a.type==="call"?"📞 Call કરો":"✉️ ખોલો અને Send દબાવો",href));
 };
 num.oninput=draw;
 card.append(el("b",null,a.label||a.type),el("div",null,a.text||""),num);
 if(navigator.contacts?.select)card.append(button("👤 Contact પસંદ કરો",async()=>{
  try{const[c]=await navigator.contacts.select(["tel"]);if(c?.tel?.[0]){num.value=c.tel[0];draw()}}catch(e){}
 }));
 card.append(open);draw();return card;
}
function calendar(a){
 const s=new Date(a.start);if(isNaN(s))return el("p","bad","તારીખ અને સમય ફરી લખો.");
 const f=d=>d.toISOString().replace(/[-:]|\.\d{3}/g,""),t=v=>String(v||"").replace(/[\\;,]/g,"\\$&").replace(/\r?\n/g,"\\n");
 const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//VENOM//GU","BEGIN:VEVENT","UID:"+Date.now()+"@venom","DTSTAMP:"+f(new Date()),
  "DTSTART:"+f(s),"DTEND:"+f(new Date(+s+(a.minutes||60)*60000)),"SUMMARY:"+t(a.label||a.subject),"DESCRIPTION:"+t(a.text),"END:VEVENT","END:VCALENDAR"].join("\r\n");
 return button("📅 Calendar માં ઉમેરો: "+(a.label||""),()=>download("event.ics",ics,"text/calendar"));
}
function card(a){
 if(["whatsapp","call","sms"].includes(a.type))return contactCard(a);
 const q=enc(a.query||a.to||"");
 if(a.type==="email")return link("📧 Email તૈયાર: "+(a.subject||""),"mailto:"+enc(a.to?.includes("@")?a.to:"")+"?subject="+enc(a.subject||"")+"&body="+enc(a.text||""));
 if(a.type==="youtube")return link("▶️ YouTube: "+(a.query||""),"https://www.youtube.com/results?search_query="+q);
 if(a.type==="maps")return link("🗺️ Map: "+(a.query||""),"https://www.google.com/maps/search/?api=1&query="+q);
 if(a.type==="directions")return link("🧭 રસ્તો: "+(a.query||""),"https://www.google.com/maps/dir/?api=1&destination="+q);
 if(a.type==="calendar")return calendar(a);
 if(a.type==="mylocation"){
  const wrap=el("div");
  wrap.append(button("📍 મારું location લો",()=>navigator.geolocation.getCurrentPosition(p=>{
   const url="https://maps.google.com/?q="+p.coords.latitude+","+p.coords.longitude;
   wrap.append(link("Map ખોલો",url),link("WhatsApp પર મોકલો","https://wa.me/?text="+enc(url)));
  },()=>wrap.append(el("p","bad","Location permission આપો.")))));
  return wrap;
 }
 return el("p","muted","આ કામ હજુ થઈ શકતું નથી: "+a.type);
}

/* YouTube link આપો તો Gemini વીડિયો જોઈને summary આપે (ફક્ત public વીડિયો) */
async function summary(url,c){
 const model=c.model||await autoModel("gemini",c.key,false);
 const res=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+enc(model)+":generateContent",{
  method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":c.key},referrerPolicy:"no-referrer",signal:AbortSignal.timeout(180000),
  body:JSON.stringify({contents:[{parts:[{file_data:{file_uri:url}},{text:"આ વીડિયોની મુખ્ય વાતો સરળ ગુજરાતીમાં ટૂંકમાં આપો."}]}]})});
 const d=await res.json().catch(()=>({}));
 if(!res.ok)throw new Error(res.status+": "+(d.error?.message||"Request failed"));
 const text=d.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("");
 if(!text)throw new Error("ખાલી જવાબ મળ્યો.");
 return text;
}

const past=[];
form.onsubmit=async e=>{
 e.preventDefault();
 const goal=input.value.trim();if(!goal||go.disabled)return;
 if(!secret?.keys.venom?.key){show("vault");msg("Vault unlock કરો અને VENOM ની Gemini key નાખો.");return}
 const c=secret.keys.venom;
 go.disabled=true;out.textContent="VENOM તૈયારી કરે છે…";
 try{
  const yt=goal.match(/https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\/\S+/);
  let data;
  if(yt)data={reply:await summary(yt[0],c)};
  else{
   const call=typeof rawCall==="function"?rawCall:callProvider;
   past.push({role:"user",content:goal});
   const raw=await call("gemini",PROMPT+new Date().toString(),past.slice(-7),c,false);
   past.push({role:"assistant",content:raw});
   try{data=JSON.parse(raw.slice(raw.indexOf("{"),raw.lastIndexOf("}")+1))}catch(x){data={reply:raw}}
  }
  input.value="";out.textContent="";
  const text=el("div",null,data.reply||"");text.style.whiteSpace="pre-wrap";out.append(text);
  if(data.document){
   const pre=el("pre",null,data.document);pre.style.cssText="white-space:pre-wrap;max-height:300px;overflow:auto";
   out.append(pre,button("⬇️ Document save કરો",()=>download("venom-document.txt",data.document,"text/plain")));
  }
  (Array.isArray(data.actions)?data.actions:[]).forEach(a=>out.append(card(a)));
  activity("Phone Agent: તૈયાર.");
 }catch(err){out.textContent="❌ "+err.message}
 finally{go.disabled=false}
};

/* બોલીને આદેશ */
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
if(!Speech)mic.classList.add("hidden");
else mic.onclick=()=>{
 const r=new Speech();r.lang="gu-IN";
 r.onresult=e=>{input.value=e.results[0][0].transcript;form.requestSubmit()};
 r.onerror=()=>activity("Mic ચાલ્યું નહીં.");
 r.start();
};
/* Vault પૂરું lock થાય તો આ પણ સાફ */
$("lockNow").addEventListener("click",()=>{past.length=0;out.textContent=""});
})();
