"use strict";
/* ===== VENOM STUDIO: Website • Contract • Project (manager.js પછી load કરો) ===== */
(()=>{
const KEY="venom_studio_v1";
const TYPES={
 web:{label:"🌐 Website",ext:"html",prompt:"You are an expert web designer and developer. Return ONLY one complete HTML file with inline CSS and JS, from <!DOCTYPE html> to </html>. Mobile first, responsive, semantic, accessible, distinctive design suited to the business, working menu and buttons. No external files, images or libraries; use CSS and inline SVG. Never invent phone numbers, prices or reviews; write [____] instead. Use the user's language for the page text."},
 contract:{label:"📜 Contract",ext:"doc",prompt:"Draft a detailed contract in the user's language: parties, scope, deliverables, timeline, payment, changes, confidentiality, ownership, termination, disputes, signatures and witnesses. Assume Indian law unless told otherwise. Write [____] for every unknown detail; never invent one. Plain text, no markdown. End with a note that a lawyer must check it, including stamp duty."},
 project:{label:"🗂️ Project",ext:"doc",prompt:"Create a complete project plan in the user's language: goal, users, features (must / later), free tools and their limits, folder structure, phases with tasks, budget, risks, testing, and the first 3 actions. Plain text, no markdown. Say when something cannot be done for free."}
};
let items=load(KEY,[]),cur=null,working=false;

const box=el("div","glass"),form=el("form"),type=el("select"),input=el("textarea"),go=el("button","btn main","✨ બનાવો"),status=el("p","muted"),output=el("div"),tools=el("div","row"),saved=el("div","row");
form.style.cssText="display:grid;gap:8px";
for(const[k,t]of Object.entries(TYPES)){const o=el("option",null,t.label);o.value=k;type.append(o)}
type.setAttribute("aria-label","પ્રકાર");input.setAttribute("aria-label","વિગત");
input.rows=4;input.style.cssText="width:100%;background:#000a;border:1px solid #2fe6ff33;border-radius:16px;padding:11px;color:inherit;font:inherit";
input.placeholder="વિગત લખો. દા.ત. મારા gym FITEX માટે website: services, સમય, સંપર્ક…";
form.append(type,input,go);
box.append(el("h3",null,"🛠️ VENOM STUDIO"),form,status,tools,output,saved);
$("command").after(box);

/* પહેલી key નિષ્ફળ જાય તો બીજી અજમાવે */
async function ask(system,content){
 let last="VENOM, TONY અથવા JARVIS ની API key નાખો.";
 for(const k of["venom","tony","jarvis"]){
  const c=secret?.keys[k];if(!c?.key)continue;
  try{return await callProvider(AGENT_PROVIDER[k],system,[{role:"user",content}],c)}
  catch(e){last=PROVIDERS[AGENT_PROVIDER[k]].name+" — "+e.message}
 }
 throw new Error(last);
}
const strip=t=>t.replace(/^\s*```\w*\n?|```\s*$/g,"").trim();
function htmlOnly(t){
 const s=t.search(/<!DOCTYPE|<html/i),e=t.toLowerCase().lastIndexOf("</html>");
 if(s<0||e<0)throw new Error("Website અધૂરી આવી. ફરી પ્રયત્ન કરો અથવા વિગત ટૂંકી કરો.");
 return t.slice(s,e+7);
}
/* એડવાન્સ: પહેલા બનાવે, પછી પોતે તપાસીને સુધારે */
async function build(kind,wish,old){
 const p=TYPES[kind].prompt;
 status.textContent=old?"સુધારો કરે છે…":"પગલું 1/2: બનાવે છે…";
 let text=await ask(p,old?"Change this as requested and return the FULL updated result.\nRequest: "+wish+"\n\n"+old:wish);
 if(kind==="web")text=htmlOnly(text);
 if(!old){
  status.textContent="પગલું 2/2: તપાસીને સુધારે છે…";
  try{
   let better=await ask(p+" You are now the strict reviewer: fix bugs, missing requirements and weak parts. Return the FULL improved result only.","Request: "+wish+"\n\nDraft:\n"+text);
   text=kind==="web"?htmlOnly(better):better;
  }catch(e){activity("Review ન થયું, પહેલું version રાખ્યું.")}
 }
 return strip(text);
}
function download(item){
 const web=item.kind==="web";
 const data=web?item.text:'<html><meta charset="utf-8"><body><pre style="white-space:pre-wrap;font-family:sans-serif">'+item.text.replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</pre></body></html>";
 const a=el("a");a.href=URL.createObjectURL(new Blob([data],{type:web?"text/html":"application/msword"}));
 a.download=web?"index.html":item.kind+".doc";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
const button=(label,fn)=>{const b=el("button","btn",label);b.type="button";b.onclick=fn;return b};
function show_(){
 output.textContent=tools.textContent=saved.textContent="";
 if(cur){
  if(cur.kind==="web"){
   const f=el("iframe");f.setAttribute("sandbox","allow-scripts");f.title="Preview";f.srcdoc=cur.text;
   f.style.cssText="width:100%;height:65vh;border:1px solid #2fe6ff55;border-radius:12px;background:#fff";output.append(f);
  }else{const p=el("pre",null,cur.text);p.style.cssText="white-space:pre-wrap;max-height:60vh;overflow:auto;font-size:13px";output.append(p)}
  tools.append(button("⬇️ Download",()=>download(cur)),button("➕ નવું",()=>{cur=null;input.value="";show_()}));
  if(cur.old)tools.append(button("↩️ Undo",()=>{cur.text=cur.old;delete cur.old;persist();show_()}));
 }
 go.textContent=cur?"✏️ સુધારો કરો":"✨ બનાવો";
 items.forEach(i=>saved.append(button(TYPES[i.kind].label+" "+i.name,()=>{cur=i;type.value=i.kind;show_()})));
}
function persist(){save(KEY,items)}
form.onsubmit=async e=>{
 e.preventDefault();
 const wish=input.value.trim();if(!wish||working)return;
 if(!secret){show("vault");msg("પહેલા Vault unlock કરો.");return}
 working=true;go.disabled=true;
 const target=cur,kind=target?target.kind:type.value;
 try{
  const text=await build(kind,wish,target?.text);
  if(target){target.old=target.text;target.text=text;cur=target}
  else{cur={kind,name:wish.slice(0,24),text};items.unshift(cur);items=items.slice(0,8)}
  persist();input.value="";status.textContent="✅ તૈયાર. બદલાવ જોઈએ તો લખો.";show_();
 }catch(err){status.textContent="❌ "+err.message}
 finally{working=false;go.disabled=false}
};
show_();
})();
