"use strict";
/* ===== VENOM WEB PRO 2: Plan → Design → Pages → Audit → Fix → Database → ZIP ===== */
(()=>{
const KEY="venom_webpro_v2";
let P=load(KEY,null),working=false,page="index.html",frame=null,runtime="";

/* ---------- 1. ભરોસાપાત્ર તૈયાર code (AI પર આધાર નહીં) ---------- */
const DATA=`"use strict";
document.addEventListener("submit",async e=>{
 const f=e.target.closest("form[data-site-form]");if(!f)return;
 e.preventDefault();
 let s=f.querySelector("[role=status]");
 if(!s){s=document.createElement("p");s.setAttribute("role","status");f.append(s)}
 const data=Object.fromEntries(new FormData(f));
 if(data.website){return}delete data.website;
 if(!window.SITE||!SITE.url){s.textContent="Form is not connected yet.";return}
 const b=f.querySelector("[type=submit]");if(b)b.disabled=true;s.textContent="…";
 try{
  const r=await fetch(SITE.url+"/rest/v1/site_records",{method:"POST",headers:{apikey:SITE.key,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({data})});
  if(!r.ok)throw new Error();
  f.reset();s.textContent="✅ Sent / મોકલાયું";
 }catch(x){s.textContent="❌ Try again / ફરી પ્રયત્ન કરો"}
 if(b)b.disabled=false;
});`;
const SQL=`create table public.site_records(
 id bigint generated always as identity primary key,
 created_at timestamptz not null default now(),
 data jsonb not null check (octet_length(data::text) < 5000));
create table public.admins(user_id uuid primary key references auth.users on delete cascade);
alter table public.site_records enable row level security;
alter table public.admins enable row level security;
grant insert on public.site_records to anon;
grant select, delete on public.site_records to authenticated;
grant select on public.admins to authenticated;
create policy "own admin row" on public.admins for select to authenticated using (user_id = auth.uid());
create policy "public insert" on public.site_records for insert to anon with check (true);
create policy "admin read" on public.site_records for select to authenticated using (exists(select 1 from public.admins where user_id = auth.uid()));
create policy "admin delete" on public.site_records for delete to authenticated using (exists(select 1 from public.admins where user_id = auth.uid()));
-- Authentication > Users માં તમારો user બનાવો, પછી નીચેની line માં email બદલી Run કરો:
-- insert into public.admins select id from auth.users where email = 'YOU@example.com';`;
const DASH=`<!DOCTYPE html><html lang="gu"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Dashboard</title>
<style>:root{color-scheme:light dark}body{font:15px system-ui;max-width:900px;margin:auto;padding:16px}input,button{font:inherit;padding:10px;margin:4px 0;border-radius:8px;border:1px solid #8886}article{border:1px solid #8886;border-radius:12px;padding:12px;margin:10px 0;white-space:pre-wrap;overflow-wrap:anywhere}</style>
<h1>Dashboard</h1><form id="login"><input id="em" type="email" placeholder="Email" required> <input id="pw" type="password" placeholder="Password" required> <button>Login</button></form>
<div id="app" hidden><h2 id="total"></h2><input id="q" type="search" placeholder="Search"> <button id="csv">CSV</button> <button id="ref">Refresh</button><div id="list"></div></div><p id="msg" role="status"></p>
<script src="config.js"></script><script>
"use strict";
var token="",rows=[],$=function(i){return document.getElementById(i)};
async function api(path,opt){opt=opt||{};opt.headers={apikey:SITE.key,"Content-Type":"application/json"};if(token)opt.headers.Authorization="Bearer "+token;
 var r=await fetch(SITE.url+path,opt);if(!r.ok)throw new Error("Error "+r.status);return r.status===204?null:r.json()}
function draw(){var q=$("q").value.toLowerCase();$("list").textContent="";$("total").textContent="Total: "+rows.length;
 rows.filter(function(r){return JSON.stringify(r).toLowerCase().includes(q)}).forEach(function(r){
  var a=document.createElement("article"),b=document.createElement("button");
  a.textContent=new Date(r.created_at).toLocaleString()+"\\n"+Object.entries(r.data).map(function(x){return x[0]+": "+x[1]}).join("\\n")+"\\n";
  b.textContent="Delete";b.onclick=async function(){if(!confirm("Delete?"))return;try{await api("/rest/v1/site_records?id=eq."+r.id,{method:"DELETE"});await get()}catch(e){$("msg").textContent=e.message}};
  a.append(b);$("list").append(a)})}
async function get(){rows=await api("/rest/v1/site_records?select=*&order=created_at.desc&limit=1000");draw()}
$("login").onsubmit=async function(e){e.preventDefault();try{token="";var d=await api("/auth/v1/token?grant_type=password",{method:"POST",body:JSON.stringify({email:$("em").value,password:$("pw").value})});
 token=d.access_token;await get();$("app").hidden=false;$("login").hidden=true;$("msg").textContent=""}catch(x){$("msg").textContent="Login failed: "+x.message}};
$("q").oninput=draw;$("ref").onclick=function(){get().catch(function(e){$("msg").textContent=e.message})};
$("csv").onclick=function(){var cell=function(v){v=String(v);if(/^[=+\\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
 var cols=Array.from(new Set(rows.flatMap(function(r){return Object.keys(r.data)})));
 var text=[["date"].concat(cols)].concat(rows.map(function(r){return [r.created_at].concat(cols.map(function(c){return r.data[c]||""}))})).map(function(l){return l.map(cell).join(",")}).join("\\n");
 var a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\\ufeff"+text],{type:"text/csv"}));a.download="records.csv";a.click()};
</script></html>`;

/* ---------- 2. UI ---------- */
const box=el("div","glass"),input=el("textarea"),style=el("select"),url=el("input"),pub=el("input"),go=el("button","btn main"),status=el("p","muted"),tools=el("div","row"),output=el("div");
input.rows=5;input.placeholder="Business નું નામ, કામ, services, ગ્રાહક કોણ, રંગ, સંપર્ક…";input.setAttribute("aria-label","Website ની વિગત");
input.style.cssText="width:100%;background:#000a;border:1px solid #2fe6ff33;border-radius:16px;padding:11px;color:inherit;font:inherit";
for(const s of["Modern & clean","Bold & energetic","Luxury & elegant","Friendly & colorful","Dark tech"])style.append(el("option",null,s));
style.setAttribute("aria-label","Design style");
url.type="url";url.placeholder="Supabase Project URL (પછી પણ ચાલે)";pub.placeholder="Supabase publishable key (sb_publishable_…)";
url.value=P?.url||"";pub.value=P?.pub||"";
box.append(el("h3",null,"⚡ WEB PRO 2"),input,style,url,pub,go,status,tools,output);
$("command").after(box);
const button=(label,fn)=>{const b=el("button","btn",label);b.type="button";b.onclick=fn;return b};
const say=t=>{status.textContent=t;activity(t)};
const persist=()=>save(KEY,P);

/* ---------- 3. AI ---------- */
async function ask(system,content){
 let last="VENOM અથવા TONY ની API key નાખો.";
 for(let round=0;round<2;round++){
  for(const k of["venom","tony","jarvis"]){
   const c=secret?.keys[k];if(!c?.key)continue;
   try{return await callProvider(AGENT_PROVIDER[k],system,[{role:"user",content}],c)}catch(e){last=e.message}
  }
  if(!round){say("Limit, 30 સેકન્ડ રાહ…");await new Promise(r=>setTimeout(r,30000))}
 }
 throw new Error(last);
}
const RULES="You are a senior web designer and front-end engineer. Return ONLY the file content. No external libraries, fonts or images; use system fonts, CSS shapes and inline SVG. WCAG AA contrast, semantic HTML, keyboard focus, mobile first, fluid type with clamp(), CSS grid, reduced-motion support, small and fast. Never invent contacts, prices, reviews or statistics; write [____]. Visible text in the user's language.";
async function code(file,task,context){
 const t=(await ask(RULES,"File: "+file+"\nTask: "+task+"\nBrief: "+P.wish+"\nPlan: "+P.plan.text+"\n"+context)).replace(/^\s*```\w*\n?|```\s*$/g,"").trim();
 if(file.endsWith(".html")&&!/<\/html>/i.test(t))throw new Error(file+" અધૂરી આવી. ફરી બટન દબાવો.");
 return t;
}
/* code ની સાચી તપાસ (browser માં, AI વગર) */
function audit(html){
 const d=new DOMParser().parseFromString(html,"text/html"),bad=[];
 if(!d.documentElement.lang)bad.push("html lang missing");
 if(!d.title)bad.push("title missing");
 if(!d.querySelector("meta[name=viewport]"))bad.push("viewport meta missing");
 if(!d.querySelector("meta[name=description]"))bad.push("meta description missing");
 if(d.querySelectorAll("h1").length!==1)bad.push("page needs exactly one h1");
 if(d.querySelector("img:not([alt])"))bad.push("img without alt");
 if(d.querySelector("[src^=http],link[rel=stylesheet][href^=http]"))bad.push("remove external files");
 for(const a of d.querySelectorAll("a[href$='.html']"))if(!P.plan.pages.some(p=>p.file===a.getAttribute("href")))bad.push("broken link "+a.getAttribute("href"));
 if([...d.querySelectorAll("form")].some(f=>!f.hasAttribute("data-site-form")))bad.push("form needs data-site-form attribute");
 return bad;
}
async function build(){
 if(!P?.plan){
  const wish=input.value.trim();if(!wish)throw new Error("પહેલા વિગત લખો.");
  say("📐 ઊંડું આયોજન…");
  const raw=await ask('Act as a web strategist. Reply ONLY with JSON: {"pages":[{"file":"index.html","purpose":"sections in order and the main call to action"}],"design":"color hex tokens, type scale, layout, one signature element","content":"audience, their questions, trust points, key messages"}. 2 to 5 pages, first index.html, never dashboard.html or 404.html.',"Style: "+style.value+"\nBrief: "+wish);
  const b=JSON.parse(raw.slice(raw.indexOf("{"),raw.lastIndexOf("}")+1));
  const pages=(b.pages||[]).filter(p=>/^[a-z0-9-]+\.html$/.test(p.file)&&!["dashboard.html","404.html","index.html"].includes(p.file));
  const home=(b.pages||[]).find(p=>p.file==="index.html")||{file:"index.html",purpose:"home"};
  const list=[home,...pages].slice(0,5);
  P={wish,url:url.value.trim(),pub:pub.value.trim(),files:{},checked:{},plan:{pages:list,text:JSON.stringify({...b,pages:list,style:style.value}).slice(0,4000)}};
  persist();
 }
 if(!P.files["style.css"]){say("🎨 Design system…");P.files["style.css"]=await code("style.css","Complete design system for all planned pages: tokens, light and dark, header with mobile menu, hero, buttons, cards, grids, forms, footer, utilities.","");persist()}
 for(const p of P.plan.pages){
  const css="style.css (use its classes):\n"+P.files["style.css"].slice(0,7000);
  if(!P.files[p.file]){
   say("⌨️ "+p.file+"…");
   P.files[p.file]=await code(p.file,p.purpose+". Link style.css; before </body> load config.js, data.js, app.js in that order. Same header and footer on all pages, SEO meta and Open Graph. Any form: attribute data-site-form, named inputs with labels, and a hidden honeypot input named website.",css+(P.files["index.html"]?"\nCopy header and footer from:\n"+P.files["index.html"].slice(0,5000):""));persist();
  }
  if(!P.checked[p.file]){
   const bad=audit(P.files[p.file]);
   say("🔍 "+p.file+" તપાસે છે ("+bad.length+" ભૂલ)…");
   P.files[p.file]=await code(p.file,"Review like a strict art director and fix: "+(bad.join("; ")||"weak hierarchy, thin content, spacing, mobile layout")+". Keep script and form rules. Return the full page.",css+"\nCurrent page:\n"+P.files[p.file]);
   P.checked[p.file]=true;persist();
  }
 }
 if(!P.files["app.js"]){say("⚙️ app.js…");P.files["app.js"]=await code("app.js","Small script for mobile menu and light interactions used by these pages. Do not handle form submission (data.js does).",P.plan.pages.map(p=>P.files[p.file]).join("\n").slice(0,9000));persist()}
 say("✅ તૈયાર. બાકી ચેતવણી: "+(P.plan.pages.flatMap(p=>audit(P.files[p.file])).join("; ")||"કોઈ નહીં"));
}
const done=()=>!!(P?.plan&&P.files["app.js"]);

/* ---------- 4. ZIP ---------- */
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
function download(){
 const u=url.value.trim().replace(/\/+$/,""),k=pub.value.trim();
 /* secret key website માં ક્યારેય નહીં */
 if(k&&!k.startsWith("sb_publishable_"))return say("❌ ફક્ત sb_publishable_ વાળી key નાખો. Secret key ક્યારેય નહીં.");
 if(u&&!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(u))return say("❌ Project URL https://xxxx.supabase.co જેવો હોવો જોઈએ.");
 P.url=u;P.pub=k;persist();
 const a=el("a");a.href=URL.createObjectURL(zip({...P.files,"config.js":"window.SITE="+JSON.stringify({url:u,key:k})+";","data.js":DATA,"dashboard.html":DASH,"schema.sql":SQL,"robots.txt":"User-agent: *\nDisallow: /dashboard.html\n"}));
 a.download="website.zip";a.click();
}
/* ---------- 5. Preview + ભૂલ પકડો ---------- */
function preview(){
 const catcher="<script>onerror=m=>parent.postMessage({webError:String(m)},'*')<\/script>";
 const html=(P.files[page]||"").replace(/<link[^>]+style\.css[^>]*>/i,()=>"<style>"+P.files["style.css"]+"</style>")
  .replace(/<script[^>]+src=[^>]*><\/script>/gi,"").replace(/<head[^>]*>/i,m=>m+catcher)
  .replace(/<\/body>/i,()=>"<script>"+(P.files["app.js"]||"")+"<\/script></body>");
 frame=el("iframe");frame.setAttribute("sandbox","allow-scripts");frame.title="Preview";frame.srcdoc=html;
 frame.style.cssText="width:100%;height:70vh;border:1px solid #2fe6ff55;border-radius:12px;background:#fff";
 return frame;
}
addEventListener("message",e=>{if(frame&&e.source===frame.contentWindow&&e.data?.webError){runtime=String(e.data.webError).slice(0,300);say("⚠️ JavaScript ભૂલ: "+runtime+" — 'ભૂલ સુધારો' દબાવો.")}});
function draw(){
 tools.textContent=output.textContent="";
 go.textContent=!P?"⚡ Powerful website બનાવો":done()?"✏️ ખુલ્લા page માં સુધારો":"▶️ બાકી કામ ચાલુ કરો";
 if(!P?.plan)return;
 for(const p of P.plan.pages)if(P.files[p.file])tools.append(button(p.file,()=>{page=p.file;draw()}));
 if(done())tools.append(button("⬇️ ZIP",download),button("🛠️ ભૂલ સુધારો",()=>work(async()=>{
  if(!runtime)return say("Preview માં કોઈ ભૂલ નોંધાઈ નથી.");
  P.files["app.js"]=await code("app.js","Fix this error: "+runtime,P.files["app.js"]+"\n"+P.files[page].slice(0,5000));runtime="";persist();say("✅ સુધાર્યું.");
 })));
 tools.append(button("🗑️ નવું",()=>{if(!working&&confirm("કાઢી નાખવું? પહેલા ZIP લઈ લો.")){P=null;localStorage.removeItem(KEY);page="index.html";draw()}}));
 if(P.files[page])output.append(preview());
}
async function work(fn){
 if(working)return;
 if(!secret){show("vault");msg("પહેલા Vault unlock કરો.");return}
 working=true;go.disabled=true;
 try{await fn()}catch(e){say("❌ "+e.message)}
 finally{working=false;go.disabled=false;draw()}
}
go.onclick=()=>work(async()=>{
 if(!done()){await build();return}
 const wish=input.value.trim();if(!wish)return say("શું સુધારવું છે તે લખો.");
 const file=/રંગ|design|style|color|font/i.test(wish)?"style.css":page;
 say("✏️ "+file+"…");
 P.files[file]=await code(file,"Apply this change and return the FULL file: "+wish,P.files[file]);persist();input.value="";say("✅ સુધારો થયો.");
});
draw();
})();