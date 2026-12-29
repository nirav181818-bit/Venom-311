"use strict";
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
/* ---------- HOLOGRAMS (original 3D particle art) ---------- */
const TAU=Math.PI*2;
function build(name){
 let seed=[...name].reduce((n,c)=>n*31+c.charCodeAt(0),7)%233280;
 const rnd=()=>(seed=(seed*9301+49297)%233280)/233280;
 const L=[],P=[],D=[];   /* lines, particles, discs */
 const arc=(r,a0,len,z=0)=>{const n=Math.max(4,len*14|0);return Array.from({length:n},(_,i)=>{const t=a0+len*i/(n-1);return[r*Math.cos(t),r*Math.sin(t),z]})};
 const turn=(p,rx,ry)=>p.map(([x,y,z])=>{const y1=y*Math.cos(rx)-z*Math.sin(rx),z1=y*Math.sin(rx)+z*Math.cos(rx);return[x*Math.cos(ry)+z1*Math.sin(ry),y1,z1*Math.cos(ry)-x*Math.sin(ry)]});
 const add=(pts,w,al,spin,hot)=>L.push({pts,w,al,spin,hot});
 /* broken, layered ring like a HUD dial */
 const band=(r,n,w,al,spin,rx=0,ry=0,hot)=>{for(let i=0;i<n;i++)add(turn(arc(r+(rnd()-.5)*.025,rnd()*TAU,.25+rnd()*2.2),rx,ry),w*(.4+rnd()),al*(.5+rnd()*.5),spin,hot)};
 const dust=(n,r0,r1,spin,flat)=>{for(let i=0;i<n;i++){const u=rnd()*2-1,t=rnd()*TAU,q=Math.sqrt(1-u*u),r=r0+(r1-r0)*rnd();P.push({p:[r*q*Math.cos(t),r*q*Math.sin(t),r*u*flat],s:.5+rnd()*1.2,spin})}};
 const ticks=(r,n,len,al,spin)=>{for(let i=0;i<n;i++){const t=i/n*TAU,l=len*(i%5?1:2.2);add([[r*Math.cos(t),r*Math.sin(t),0],[(r+l)*Math.cos(t),(r+l)*Math.sin(t),0]],.8,al,spin)}};
 const rays=(n,r0,r1,spin,discs)=>{for(let i=0;i<n;i++){const u=rnd()*2-1,t=rnd()*TAU,q=Math.sqrt(1-u*u),v=[q*Math.cos(t),q*Math.sin(t),u],e=r0+(r1-r0)*(.4+.6*rnd());
   add([v.map(c=>c*r0),v.map(c=>c*e)],.6,.3,spin);for(let j=0;j<7;j++){const k=r0+(e-r0)*rnd();P.push({p:v.map(c=>c*k),s:.8+rnd(),spin})}
   if(discs)D.push({p:v.map(c=>c*e),r:.035+rnd()*.02,spin})}};
 /* branching neural veins */
 const vein=(x,y,a,len,depth,spin)=>{const x2=x+Math.cos(a)*len,y2=y+Math.sin(a)*len;add([[x,y,0],[x2,y2,(rnd()-.5)*.12]],depth*.35,.45,spin,true);
   if(depth>1&&Math.hypot(x2,y2)<.6){vein(x2,y2,a-.25-rnd()*.5,len*.82,depth-1,spin);vein(x2,y2,a+.25+rnd()*.5,len*.82,depth-1,spin)}};
 /* bundles of hair-thin filaments */
 const strands=(r,n,rx,ry,spin,al=.16,hot)=>{for(let i=0;i<n;i++)add(turn(arc(r+(rnd()-.5)*.05,rnd()*TAU,2.5+rnd()*3.7),rx+(rnd()-.5)*.14,ry+(rnd()-.5)*.14),.35+rnd()*.35,al*(.5+rnd()),spin,hot)};
 /* rows of tiny data blocks */
 const blocks=(r,rows,a0,len,spin,rx=0,ry=0,hot)=>{for(let j=0;j<rows;j++)for(let t=a0;t<a0+len;){const l=.008+rnd()*.035;if(rnd()>.2)add(turn(arc(r+j*.022,t,l),rx,ry),1.5,.35+rnd()*.6,spin,hot);t+=l+.012}};
 if(name==="venom"){
   blocks(.74,3,0,4.6,-.35,0,0,true);blocks(.99,2,2,2.8,.3);strands(.86,26,.25,.2,.2,.16,true);strands(.97,14,1.2,.5,-.25);strands(.55,10,0,0,.5,.18);
   band(.2,8,1.5,.8,1.6);band(.3,5,.8,.5,-1);for(let i=0;i<11;i++)vein(.2*Math.cos(i/11*TAU),.2*Math.sin(i/11*TAU),i/11*TAU,.14,4,.15);
   band(.68,14,3,.9,-.35);ticks(.72,120,.025,.55,.2);band(.82,7,1,.6,.6);band(.9,9,4,.45,-.18);ticks(.95,72,.015,.4,-.4);
   band(.97,8,.7,.5,.5,1.15,.3);band(.97,8,.7,.5,-.4,-.95,-.5);dust(1800,.05,1,.1,.25);
 }else if(name==="jarvis"){
   blocks(.76,3,1,4.4,.45);blocks(.5,2,3,3,-.7);blocks(.92,2,0,2.2,-.25,.5,.4);strands(.88,24,.9,.5,.3);strands(.55,12,-.8,-.3,-.5);
   band(.18,7,2,.9,2);band(.34,6,5,.6,-1.1);ticks(.42,60,.05,.6,.5);band(.6,10,2,.85,-.6);ticks(.66,90,.03,.5,-.25);band(.82,8,6,.4,.3);band(.95,9,1,.8,-.8);dust(350,.1,.9,.2,.2);
 }else if(name==="tony"){
   for(const[rx,ry]of[[1.25,.1],[.35,.9],[-.4,-.7],[1.0,-1.1]]){band(.9,6,1,.55,.7,rx,ry,true);band(.62,3,3,.85,-.9,rx,ry,true)}
   strands(.92,30,1.25,.1,.7,.18,true);strands(.78,22,-.4,-.7,-.5,.18,true);blocks(.94,2,0,2.5,.7,.35,.9,true);blocks(.66,2,2,2,-.9,1.25,.1,true);
   band(.25,7,1.5,.9,1.8,0,0,true);rays(18,.12,1,.25);dust(300,0,.6,.3,1);
 }else if(name==="vision"){
   for(let i=0;i<22;i++)add(turn(arc(.88+rnd()*.08,0,TAU),rnd()*3.1,rnd()*3.1),.6+rnd()*.7,.4,.35);
   for(let i=0;i<9;i++)strands(.9,5,rnd()*3,rnd()*3,.35,.2);ticks(.99,48,.05,.3,.2);
   band(.16,6,2,.9,2.4);rays(14,.2,1.12,.35,true);dust(350,.1,.5,.5,1);
 }else if(name==="kang"){
   rays(110,.14,1.1,.18);blocks(.36,3,0,5,1.2,.3,-.4);strands(.62,20,.9,.4,.8,.2);for(const[rx,ry]of[[0,.9],[1.3,0],[.3,-.4]])band(.55,6,2,.85,.8,rx,ry);band(.14,7,1.5,.9,2.5);dust(600,0,.55,.6,1);
 }else{
   rays(130,.1,.95,.22,true);blocks(.99,3,1,3.6,-.4);blocks(.82,2,4,2.4,.6,.4,.3);strands(.9,16,.6,.8,.3);band(.3,6,2,.8,1.4,.9,0);band(.99,6,3,.6,-.4);dust(250,0,.35,.8,1);
 }
 return{L,P,D};
}
const cache={},calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
/* ---------- GPU PARTICLES ---------- */
const glc=document.createElement("canvas");glc.width=glc.height=1024;
let gl=null,prog,loc={},meshes={};
const VS=`attribute vec3 p;attribute vec4 q;uniform float T,R,S;uniform vec2 tilt;uniform vec3 c1,c2;varying vec4 col;
void main(){float a=T*q.w,c=cos(a),n=sin(a);vec3 v=vec3(p.x*c-p.y*n,p.x*n+p.y*c,p.z);
float X=v.x*cos(tilt.y)+v.z*sin(tilt.y),Z=v.z*cos(tilt.y)-v.x*sin(tilt.y),Y=v.y*cos(tilt.x)-Z*sin(tilt.x),Q=v.y*sin(tilt.x)+Z*cos(tilt.x),k=3.2/(3.2+Q);
gl_Position=vec4(X*R*k,-Y*R*k,0.,1.);gl_PointSize=max(1.,q.x*k*S);
float ang=atan(p.y,p.x),pulse=pow(max(0.,sin(ang*2.-T*7.*sign(q.w+.001)+length(p)*9.)),24.);
float tw=.8+.2*sin(T*14.+p.x*91.+p.y*57.);float al=q.y*clamp((k-.68)*2.4,.18,1.25)*tw*(1.+2.2*pulse);
vec3 base=mix(c1,c2,q.z);col=vec4(mix(base,vec3(1.),clamp(pulse*.6+(k-1.05),0.,.7))*al,al);}`;
const FS=`precision mediump float;varying vec4 col;uniform float pts;
void main(){float f=1.;if(pts>.5){float d=length(gl_PointCoord-.5)*2.;f=smoothstep(1.,.25,d);}gl_FragColor=col*f;}`;
function initGL(){
 meshes={};gl=glc.getContext("webgl",{antialias:true});if(!gl)return;
 const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);return o};
 prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){gl=null;return}
 gl.useProgram(prog);for(const n of["T","R","S","tilt","c1","c2","pts"])loc[n]=gl.getUniformLocation(prog,n);
 loc.p=gl.getAttribLocation(prog,"p");loc.q=gl.getAttribLocation(prog,"q");
 gl.enableVertexAttribArray(loc.p);gl.enableVertexAttribArray(loc.q);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.enable(gl.SCISSOR_TEST);
}
glc.addEventListener("webglcontextlost",e=>{e.preventDefault();gl=null});
glc.addEventListener("webglcontextrestored",initGL);
function mesh(name){
 if(meshes[name])return meshes[name];
 const sh=cache[name]??=build(name),P=[],L=[];          /* x,y,z,size,alpha,hot,spin */
 const put=(a,p,sz,al,hot,spin)=>a.push(p[0],p[1],p[2],sz,al,hot,spin);
 let j=1;const rn=()=>(j=(j*16807)%2147483647)/2147483647-.5;
 for(const l of sh.L)for(let i=1;i<l.pts.length;i++){
  const a=l.pts[i-1],b=l.pts[i],hot=l.hot?1:0;
  put(L,a,1,l.al*.3,hot,l.spin);put(L,b,1,l.al*.3,hot,l.spin);
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.007),jit=.001*l.w;
  for(let s=0;s<n;s++){const u=s/n;put(P,[a[0]+(b[0]-a[0])*u+rn()*jit,a[1]+(b[1]-a[1])*u+rn()*jit,a[2]+(b[2]-a[2])*u+rn()*jit],.8+l.w*.75,l.al*.5,hot,l.spin)}
  /* fine scatter around bright bands */
  if(l.w>1.4)for(let s=0;s<n*2;s++){const u=rn()+.5;put(P,[a[0]+(b[0]-a[0])*u+rn()*.04,a[1]+(b[1]-a[1])*u+rn()*.04,a[2]+(b[2]-a[2])*u+rn()*.04],.9,.22,hot,l.spin)}
 }
 for(const o of sh.P)put(P,o.p,o.s*2,.8,0,o.spin);
 for(const o of sh.D)for(const m of[1,.55])for(let i=0;i<36;i++){const t=i/36*TAU;put(P,[o.p[0]+o.r*m*Math.cos(t),o.p[1]+o.r*m*Math.sin(t),o.p[2]],1.3,.6,1,o.spin)}
 const buf=a=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return{b,n:a.length/7}};
 return meshes[name]={P:buf(P),L:buf(L),count:P.length/7};
}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function draw(cv,time){
 if(!gl)return draw2d(cv,time);
 const cw=cv.clientWidth,ch=cv.clientHeight;if(!cw||!ch)return;
 const d=Math.min(devicePixelRatio||1,2.5,1024/cw,1024/ch),w=Math.round(cw*d),h=Math.round(ch*d);
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 const name=cv.dataset.shape,m=mesh(name),col=cv.dataset.color,hot=name==="venom"?"#ff8a1e":name==="tony"?"#ffb52e":name==="steve"||name==="vision"?"#ffa860":col;
 const T=calm?2:time*.00022,px=Math.min(w,h),S=px/560;
 gl.viewport(0,0,w,h);gl.scissor(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.viewport((w-px)/2,(h-px)/2,px,px);
 gl.uniform1f(loc.T,T);gl.uniform1f(loc.R,.86);gl.uniform1f(loc.S,Math.max(.55,S));
 gl.uniform2f(loc.tilt,.38+Math.sin(T*.9)*.14,Math.sin(T*.6)*.45);gl.uniform3fv(loc.c1,rgb(col));gl.uniform3fv(loc.c2,rgb(hot));
 const fade=S<1?1.7:1.3;
 for(const [o,mode,pts,k] of[[m.L,gl.LINES,0,fade],[m.P,gl.POINTS,1,fade]]){
  gl.uniform3fv(loc.c1,rgb(col).map(v=>v*k));gl.uniform3fv(loc.c2,rgb(hot).map(v=>v*k));gl.uniform1f(loc.pts,pts);
  gl.bindBuffer(gl.ARRAY_BUFFER,o.b);gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(loc.q,4,gl.FLOAT,false,28,12);gl.drawArrays(mode,0,o.n)}
 const g=cv.getContext("2d");g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.globalCompositeOperation="lighter";g.globalAlpha=1;
 const glow=g.createRadialGradient(w/2,h/2,0,w/2,h/2,px*.45);glow.addColorStop(0,col+"70");glow.addColorStop(.15,col+"20");glow.addColorStop(1,col+"00");
 g.fillStyle=glow;g.fillRect(0,0,w,h);
 g.drawImage(glc,0,glc.height-h,w,h,0,0,w,h);
 /* two-level bloom */
 for(const [div,al] of[[4,.45],[12,.6]]){
  const key="b"+div,b=cv[key]??=document.createElement("canvas"),bw=Math.max(1,w/div|0),bh=Math.max(1,h/div|0);
  if(b.width!==bw||b.height!==bh){b.width=bw;b.height=bh}
  const bg=b.getContext("2d");bg.clearRect(0,0,bw,bh);bg.drawImage(glc,0,glc.height-h,w,h,0,0,bw,bh);
  g.globalAlpha=al;g.drawImage(b,0,0,w,h);
 }
 g.globalAlpha=1;
}
function draw2d(cv,time){
 const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
 const d=Math.min(devicePixelRatio||1,2.5);
 if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
 const g=cv.getContext("2d"),name=cv.dataset.shape,sh=cache[name]??=build(name),col=cv.dataset.color;
 const hotCol=name==="venom"?"#ff9a2e":name==="tony"?"#ffb02e":col;
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);g.globalCompositeOperation="lighter";
 const cx=w/2,cy=h/2,R=Math.min(w,h)*.44,T=calm?2:time*.00022,small=Math.min(w,h)<110;
 const tx=.38+Math.sin(T*.9)*.14,ty=Math.sin(T*.6)*.45,sx=Math.sin(tx),ct=Math.cos(tx),sy=Math.sin(ty),cyw=Math.cos(ty);
 const proj=(p,a)=>{const c=Math.cos(a),n=Math.sin(a),x=p[0]*c-p[1]*n,y=p[0]*n+p[1]*c,z=p[2],
   X=x*cyw+z*sy,Z=z*cyw-x*sy,Y=y*ct-Z*sx,Q=y*sx+Z*ct,k=3.2/(3.2+Q);return[cx+X*R*k,cy+Y*R*k,k]};
 const glow=g.createRadialGradient(cx,cy,0,cx,cy,R);glow.addColorStop(0,col+"66");glow.addColorStop(.18,col+"1c");glow.addColorStop(1,col+"00");
 g.fillStyle=glow;g.fillRect(0,0,w,h);
 sh.L.forEach((l,i)=>{if(small&&i%2&&l.pts.length<3)return;
   g.beginPath();l.pts.forEach((p,j)=>{const q=proj(p,T*l.spin);j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});
   g.strokeStyle=l.hot?hotCol:col;const lw=l.w*(small?.55:1);
   if(l.w>1.4){g.globalAlpha=l.al*.16;g.lineWidth=lw*4;g.stroke()}
   g.globalAlpha=l.al;g.lineWidth=lw;g.stroke()});
 g.fillStyle=col;
 sh.P.forEach((o,i)=>{if(small&&i%3)return;const[x,y,k]=proj(o.p,T*o.spin);g.globalAlpha=Math.min(1,Math.max(.12,(k-.72)*2.2))*(.65+.35*Math.sin(T*9+i));const z=o.s*k*(small?.7:1);g.fillRect(x-z/2,y-z/2,z,z)});
 g.strokeStyle=name==="steve"||name==="vision"?"#ffae66":col;g.lineWidth=.8;
 for(const o of sh.D){const[x,y,k]=proj(o.p,T*o.spin);g.globalAlpha=Math.min(.9,Math.max(.15,(k-.7)*2));g.beginPath();g.ellipse(x,y,o.r*R*k,o.r*R*k*.65,0,0,TAU);g.stroke()}
 g.globalAlpha=1;
 /* bloom: blurred copy added back as light */
 const b=cv.bloom??=document.createElement("canvas"),bw=Math.max(1,cv.width/7|0),bh=Math.max(1,cv.height/7|0);
 if(b.width!==bw||b.height!==bh){b.width=bw;b.height=bh}
 const bg=b.getContext("2d");bg.clearRect(0,0,bw,bh);bg.drawImage(cv,0,0,bw,bh);
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=.75;g.drawImage(b,0,0,cv.width,cv.height);g.globalAlpha=1;
}
initGL();
let lastFrame=0,gap=40;
(function frame(t=0){
 if(!document.hidden&&(t-lastFrame>gap||!t)){lastFrame=t;const began=performance.now();document.querySelectorAll("canvas").forEach(c=>{const r=c.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)draw(c,t)});gap=Math.min(150,Math.max(40,(performance.now()-began)*2.5))}
 requestAnimationFrame(frame);
})();

/* ===== VENOM LIVE VOICE ===== */
/* gem = Gemini અવાજ, pitch/rate = browser નો backup અવાજ */
const VOICES={
 venom:{gem:"Algenib",style:"deep, menacing, slow and confident",pitch:.5,rate:.9},
 jarvis:{gem:"Charon",style:"calm, polite, refined butler",pitch:.9,rate:1},
 tony:{gem:"Puck",style:"witty, energetic, fast talking genius",pitch:1.15,rate:1.15},
 vision:{gem:"Schedar",style:"serene, thoughtful, precise",pitch:1,rate:.9},
 kang:{gem:"Gacrux",style:"mature, wise, measured",pitch:.7,rate:.85},
 steve:{gem:"Orus",style:"firm, inspiring military commander",pitch:.8,rate:1}
};
const TTS_MODEL="gemini-3.8-flash-tts";
let live=false,rec=null,ac=null,source=null,pending=0,turn=0,chain=Promise.resolve(),lastAgent="venom";

const clean=t=>t.replace(/```[\s\S]*?```/g," કોડ સ્ક્રીન પર છે. ").replace(/[*#`_>|<]/g,"").slice(0,900);

async function geminiSpeak(k,text,id){
 const key=secret?.keys.venom?.key;
 if(!key||!ac)throw new Error("Gemini key નથી");
 const v=VOICES[k];
 const res=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+TTS_MODEL+":generateContent",{
  method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},
  signal:AbortSignal.timeout(45000),referrerPolicy:"no-referrer",
  body:JSON.stringify({contents:[{role:"user",parts:[{text,speech_metadata:{style:v.style}}]}],
   generationConfig:{responseModalities:["AUDIO"],speechConfig:{voiceConfig:{voice:v.gem}}}})});
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw new Error(res.status+": "+(data.error?.message||"TTS failed"));
 const b=data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
 if(!b)throw new Error("ઓડિયો ન મળ્યો");
 const audio=await ac.decodeAudioData(unb64(b).buffer);
 if(id!==turn)return;
 await new Promise(done=>{source=ac.createBufferSource();source.buffer=audio;source.connect(ac.destination);source.onended=done;source.start()});
}
function browserSpeak(k,text){
 return new Promise(done=>{
  if(!window.speechSynthesis)return done();
  const u=new SpeechSynthesisUtterance(text),v=VOICES[k];
  u.lang="gu-IN";u.pitch=v.pitch;u.rate=v.rate;
  const voice=speechSynthesis.getVoices().find(x=>x.lang.startsWith("gu"));if(voice)u.voice=voice;
  u.onend=u.onerror=done;speechSynthesis.speak(u);
 });
}
function speak(k,text){
 const id=turn;pending++;
 chain=chain.then(async()=>{
  if(id!==turn)return;
  try{await geminiSpeak(k,clean(text),id)}
  catch(e){activity("Voice backup: "+e.message);if(id===turn)await browserSpeak(k,clean(text))}
 }).finally(()=>{if(id===turn)pending--});
}
function hush(){
 turn++;pending=0;chain=Promise.resolve();
 try{source?.stop()}catch(e){}
 window.speechSynthesis?.cancel();
}
function unlockAudio(){ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}

/* દરેક નવો જવાબ યાદ રાખો; Live ચાલુ હોય તો બોલો */
const baseAddChat=addChat;
addChat=(k,sender,text,type)=>{
 baseAddChat(k,sender,text,type);
 if(type==="assistant-message"){lastAgent=k;lastText=text;if(live)speak(k,text)}
};

/* ---------- LIVE LOOP: સાંભળો → જવાબ → બોલો → ફરી સાંભળો ---------- */
function heard(text){
 touch();
 const go=$("planBox").querySelector(".btn.main");
 if(!current&&go&&/શરૂ|start/i.test(text)){go.click();return}
 /* "ટોની ..." બોલો તો તે agent ખુલે */
 const names={jarvis:/^(jarvis|જાર્વિસ)/i,tony:/^(tony|ટોની)/i,vision:/^(vision|વિઝન)/i,kang:/^(kang|કેંગ|કાંગ)/i,steve:/^(steve|સ્ટીવ)/i,manager:/^(venom|વેનમ|વેનોમ|બેનમ)/i};
 const hit=Object.keys(names).find(k=>names[k].test(text));
 if(hit)show(hit);
 else if(!current)show("manager");
 $(current?"messageInput":"mgrInput").value=text;
 $(current?"chatForm":"mgrForm").requestSubmit();
}
function listen(){
 const r=new SR();rec=r;r.lang="gu-IN";
 r.onresult=e=>{if(live)heard(e.results[0][0].transcript.trim())};
 r.onerror=e=>{if(["not-allowed","service-not-allowed","audio-capture"].includes(e.error)){stopLive();activity("Mic permission નથી.")}};
 r.onend=()=>{if(rec===r)rec=null};
 try{r.start()}catch(e){rec=null}
}
function stopLive(){live=false;rec?.abort();rec=null;hush()}
setInterval(()=>{
 if(live&&!secret)stopLive();
 const working=pending>0||busy.size>0||mgrBusy;
 if(live&&!rec&&!working&&!document.hidden)listen();
 $("voiceBtn").textContent=!live?"🎙 Live":pending?"🔊 બોલે છે (રોકો)":working?"⏳ વિચારે છે":"👂 સાંભળે છે";
},600);

$("voiceBtn").onclick=()=>{
 if(live){stopLive();return}
 if(!SR){alert("Voice માટે Chrome વાપરો.");return}
 if(!secret){show("vault");msg("પહેલા Vault unlock કરો.");return}
 unlockAudio();live=true;
 speak(current||"venom",(current?agents[current].name:"VENOM")+" તૈયાર છે. બોલો.");
};
$("speakBtn").onclick=()=>{
 if(pending){hush();return}
 unlockAudio();speak(current||lastAgent,lastText||"VENOM V3 માં સ્વાગત છે.");
};

/* ===== GEMINI LIVE (WebSocket, સીધો અવાજ-થી-અવાજ) ===== */
document.head.append(el("style",null,`
#lv{position:fixed;inset:0;z-index:50;background:radial-gradient(ellipse at 50% 100%,var(--d),#000 70%);display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px}
#lv .orbit{width:min(42vw,190px);aspect-ratio:1;flex:none}
#lvText{flex:1;min-height:0;width:100%;max-width:560px;overflow-y:auto;display:flex;flex-direction:column;gap:8px}
#lvForm{width:100%;max-width:560px}#lv .tabs{flex-wrap:nowrap;justify-content:flex-start;max-width:100%;overflow-x:auto;flex:none}
#lv .row{justify-content:center}
#lv .row button.on{background:var(--a);color:#000}
.lvOpen{flex:none;width:46px;border-radius:50%;background:linear-gradient(135deg,#39e7ff,#8b6cff);color:#000;font-size:20px}`));
const lvBox=el("div","hidden"),lvCv=el("canvas"),lvOrb=el("div","orbit"),lvName=el("h2"),lvStat=el("small"),lvText=el("div"),lvTabs=el("div","row"),lvCtl=el("div","row");
const lvMute=el("button","btn","🎙 Mic ચાલુ"),lvEnd=el("button","btn danger","✕ બંધ કરો");
lvBox.id="lv";lvText.id="lvText";lvOrb.append(lvCv);lvCtl.append(lvMute,lvEnd);
const lvForm=el("form","line"),lvInput=el("input"),lvSend=el("button","btn main","➤");
lvForm.id="lvForm";lvInput.placeholder="અહીં લખો...";lvInput.autocomplete="off";lvForm.append(lvInput,lvSend);lvTabs.classList.add("tabs");
lvBox.append(lvName,lvStat,lvOrb,lvText,lvTabs,lvForm,lvCtl);document.body.append(lvBox);
let lv=null,lvModel="";
let lvInfo=k=>agents[k]||{name:"VENOM",color:"#2fe6ff",dark:"#06303a",prompt:"You are VENOM, the main manager of the agents JARVIS, TONY, VISION, KANG and STEVE."};
for(const k of["venom",...Object.keys(agents)]){const b=el("button","btn",lvInfo(k).name);b.dataset.k=k;b.onclick=()=>lvStart(k);lvTabs.append(b)}

async function lvModels(key){
 const res=await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000",{headers:{"x-goog-api-key":key}});
 const data=await res.json();
 if(!res.ok)throw new Error(data.error?.message||"Gemini key ખોટી છે.");
 const list=(data.models||[]).filter(m=>m.supportedGenerationMethods?.includes("bidiGenerateContent"))
  .map(m=>m.name.replace("models/","")).filter(n=>/live|native-audio/.test(n)&&!/transcribe|translate/.test(n))
  .sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}));
 if(!list.length)throw new Error("આ key પર કોઈ Live model નથી.");
 return list;
}
function lvRender(k,you,bot){
 lvText.textContent="";
 const add=(cls,who,text)=>{const n=el("div","msg "+cls);n.append(el("strong",null,who),el("span",null,text));lvText.append(n)};
 history(k).slice(-30).forEach(m=>add(m.type,m.sender,m.text));
 if(you)add("user-message","YOU",you);
 if(bot)add("assistant-message",lvInfo(k).name+" • Live",bot);
 lvText.scrollTop=lvText.scrollHeight;
}
const lvIdle=s=>s.mic?"👂 સાંભળે છે…":"⌨ Mic બંધ છે, લખીને વાત કરો";
lvForm.onsubmit=e=>{
 e.preventDefault();
 const s=lv,text=lvInput.value.trim();if(!text)return;
 if(!s?.ready?.()){lvStat.textContent=s?"હજી જોડાય છે, ફરી ➤ દબાવો":"ફરી જોડવા ઉપર એજન્ટનું બટન દબાવો";return}
 lvSave(s);lvQuiet(s);addChatQuiet(s.k,"YOU",text,"user-message");lvRender(s.k);
 s.ws.send(JSON.stringify({realtimeInput:{text}}));lvInput.value="";touch();
};
function lvStop(){
 const s=lv;if(!s)return;lv=null;
 lvSave(s);
 s.ws?.close();s.mic?.getTracks().forEach(t=>t.stop());s.proc?.disconnect();
 s.inCtx?.close();s.outCtx?.close();
}
function lvSave(s){
 if(s.you)addChatQuiet(s.k,"YOU",s.you,"user-message");
 if(s.bot)addChatQuiet(s.k,lvInfo(s.k).name+" • Live",s.bot,"assistant-message");
 s.you=s.bot="";
}
function addChatQuiet(k,a,b,c){baseAddChat(k,a,b,c);if(k==="venom")renderManager()}
function lvFail(s,text){if(lv!==s)return;lvStat.textContent="❌ "+text;activity("Live: "+text);lvStop()}
function lvQuiet(s){s.playing.forEach(n=>{try{n.stop()}catch(e){}});s.playing=[];s.next=0}
function lvPlay(s,b){
 const bytes=unb64(b),pcm=new Int16Array(bytes.buffer,0,bytes.length>>1);
 const buf=s.outCtx.createBuffer(1,pcm.length,24000),out=buf.getChannelData(0);
 for(let i=0;i<pcm.length;i++)out[i]=pcm[i]/32768;
 const n=s.outCtx.createBufferSource();n.buffer=buf;n.connect(s.outCtx.destination);
 s.next=Math.max(s.next,s.outCtx.currentTime+.05);n.start(s.next);s.next+=buf.duration;
 s.playing.push(n);lvStat.textContent="🔊 બોલે છે (વચ્ચે બોલી શકો છો)";
 n.onended=()=>{s.playing=s.playing.filter(x=>x!==n);if(lv===s&&!s.playing.length)lvStat.textContent=lvIdle(s)};
}
function lvConnect(s,key,models){
 if(!models.length)return lvFail(s,s.why||"Connect ન થયું.");
 const [model,...rest]=models;let ready=false;
 const ws=s.ws=new WebSocket("wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key="+encodeURIComponent(key));
 ws.onopen=()=>ws.send(JSON.stringify({setup:{model:"models/"+model,
  generationConfig:{responseModalities:["AUDIO"],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:VOICES[s.k].gem}}}},
  systemInstruction:{parts:[{text:lvInfo(s.k).prompt+" Speak "+VOICES[s.k].style+". Talk in Gujarati unless the user uses another language. Keep spoken replies short and natural."}]},
  inputAudioTranscription:{},outputAudioTranscription:{}}}));
 ws.onmessage=async e=>{
  const m=JSON.parse(typeof e.data==="string"?e.data:await e.data.text());
  if(lv!==s)return;
  if(m.setupComplete){ready=true;lvModel=model;lvStat.textContent=lvIdle(s);return}
  const c=m.serverContent;if(!c)return;
  if(c.interrupted)lvQuiet(s);
  c.modelTurn?.parts?.forEach(p=>{if(p.inlineData?.data)lvPlay(s,p.inlineData.data)});
  if(c.inputTranscription?.text){s.you+=c.inputTranscription.text;lvRender(s.k,s.you,s.bot);touch()}
  if(c.outputTranscription?.text){s.bot+=c.outputTranscription.text;lvRender(s.k,s.you,s.bot)}
  if(c.turnComplete)lvSave(s);
 };
 ws.onclose=e=>{
  if(lv!==s||s.ws!==ws)return;
  s.why=e.reason||"Connection બંધ ("+e.code+")";
  if(!ready)lvConnect(s,key,rest);else lvFail(s,s.why);
 };
 s.ready=()=>ready&&ws.readyState===1;
}
async function lvStart(k){
 if(!secret){lvBox.classList.add("hidden");show("vault");msg("પહેલા Vault unlock કરો.");return}
 const key=secret.keys.venom?.key;
 if(!key){lvBox.classList.add("hidden");show("vault");msg("Live માટે VENOM MAIN AGENT માં Gemini key નાખો.");return}
 lvStop();hush();
 const a=lvInfo(k),s=lv={k,you:"",bot:"",playing:[],next:0,muted:false};
 lvBox.classList.remove("hidden");lvBox.style.setProperty("--a",a.color);lvBox.style.setProperty("--d",a.dark);
 lvCv.dataset.shape=k;lvCv.dataset.color=a.color;lvName.textContent=a.name;lvRender(k);lvStat.textContent="જોડાઈ રહ્યું છે…";lvMute.textContent="🎙 Mic ચાલુ";
 [...lvTabs.children].forEach(b=>b.classList.toggle("on",b.dataset.k===k));
 const AC=window.AudioContext||window.webkitAudioContext;
 s.outCtx=new AC();s.outCtx.resume();
 try{
  s.inCtx=new AC({sampleRate:16000});s.inCtx.resume();
  const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}});
  if(lv!==s){mic.getTracks().forEach(t=>t.stop());return}
  s.mic=mic;
  s.proc=s.inCtx.createScriptProcessor(2048,1,1);
  s.proc.onaudioprocess=e=>{
   if(lv!==s||s.muted||!s.ready?.())return;
   const f=e.inputBuffer.getChannelData(0),pcm=new Int16Array(f.length);
   for(let i=0;i<f.length;i++)pcm[i]=Math.max(-1,Math.min(1,f[i]))*32767;
   s.ws.send(JSON.stringify({realtimeInput:{audio:{data:b64(pcm.buffer),mimeType:"audio/pcm;rate="+s.inCtx.sampleRate}}}));
  };
  s.inCtx.createMediaStreamSource(mic).connect(s.proc);s.proc.connect(s.inCtx.destination);
 }catch(e){activity("Mic ન ચાલ્યું: "+e.name);lvMute.textContent="🔇 Mic નથી"}
 if(lv!==s)return;
 try{
  const models=await lvModels(key);
  if(lv===s)lvConnect(s,key,lvModel?[lvModel]:models.slice(0,5));
 }catch(e){lvFail(s,e.message)}
}
lvMute.onclick=()=>{if(!lv)return;lv.muted=!lv.muted;lvMute.textContent=lv.muted?"🔇 Mic બંધ":"🎙 Mic ચાલુ"};
lvEnd.onclick=()=>{lvStop();lvBox.classList.add("hidden")};
for(const id of["mgrForm","chatForm"]){
 const b=el("button","lvOpen","〰");b.type="button";b.setAttribute("aria-label","Live વાતચીત");
 b.onclick=()=>lvStart(id==="chatForm"?current:"venom");$(id).append(b);
}
$("voiceBtn").onclick=()=>lvStart(current||"venom");
setInterval(()=>{if(lv&&!secret){lvStop();lvBox.classList.add("hidden")}},1000);

/* ===== CHARACTER માટે પોતાના custom અવાજ (Voice Design) ===== */
/* અવાજ બદલવો હોય તો ફક્ત આ વર્ણન બદલો, પછી "નવેસરથી બનાવો" દબાવો */
const PERSONA={
 venom:"An original creature voice: extremely deep, gravelly, guttural male, wet raspy growl, slow menacing delivery with dark humour. Clear diction, natural Gujarati.",
 jarvis:"An original AI butler: refined middle-aged male, smooth warm baritone, very calm, precise and polite, subtle dry wit. Studio clear, natural Gujarati.",
 tony:"An original genius inventor: confident charismatic male in his forties, quick, playful and sarcastic, lively pitch changes. Crisp, natural Gujarati.",
 vision:"An original synthetic philosopher: gentle soft-spoken male, serene, measured, thoughtful pauses, kind and wise. Very clear, natural Gujarati.",
 kang:"An original time-travelling ruler: deep commanding older male, deliberate, regal, quietly intimidating. Rich and clear, natural Gujarati.",
 steve:"An original heroic leader: strong sincere male around thirty, steady chest voice, encouraging and disciplined. Clear, natural Gujarati."
};
const VKEY="venom_v3_voices";
const myVoices=load(VKEY,{});
for(const k in myVoices)if(VOICES[k])VOICES[k].gem=myVoices[k];

const vStat=el("p","muted"),vMake=el("button","btn main","🎭 Character અવાજ બનાવો"),vRedo=el("button","btn","♻ નવેસરથી બનાવો"),vRow=el("div","row");
vRow.style.margin="12px 0";vRow.append(vMake,vRedo);$("vaultView").append(vRow,vStat);
async function makeVoices(fresh){
 const key=secret?.keys.venom?.key;
 if(!key){vStat.textContent="પહેલા Vault unlock કરી VENOM ની Gemini key Save કરો.";return}
 unlockAudio();vMake.disabled=vRedo.disabled=true;
 try{
  for(const k in PERSONA){
   if(myVoices[k]&&!fresh)continue;
   vStat.textContent=k.toUpperCase()+" નો અવાજ બને છે…";
   const res=await fetch("https://generativelanguage.googleapis.com/v1beta/voices",{method:"POST",
    headers:{"Content-Type":"application/json","x-goog-api-key":key},signal:AbortSignal.timeout(90000),
    body:JSON.stringify({store:true,voice:{model:"gemini-3.8-flash-tts",type:"prompted",display_name:"venom-v3-"+k,language_code:"gu-IN",prompted:{input:PERSONA[k]}}})});
   const data=await res.json().catch(()=>({})),id=data.id||data.voice?.id;
   if(!res.ok||!id)throw new Error(k.toUpperCase()+": "+(data.error?.message||res.status));
   myVoices[k]=VOICES[k].gem=id;save(VKEY,myVoices);
  }
  vStat.textContent="✅ બધા અવાજ તૈયાર. હવે ઉપર 🎙 Live દબાવો.";
  speak("venom","હું વેનમ. મારો નવો અવાજ તૈયાર છે.");
 }catch(e){vStat.textContent="❌ "+e.message}
 vMake.disabled=vRedo.disabled=false;
}
vMake.onclick=()=>makeVoices(false);
vRedo.onclick=()=>makeVoices(true);

/* ઉપરનું 🎙 Live: દરેક agent ની પોતાની API + પોતાનો custom અવાજ
   અને 〰 બટન: ઝડપી Gemini Live */
$("voiceBtn").onclick=()=>{
 if(live){stopLive();return}
 if(!SR){alert("Voice માટે Chrome વાપરો.");return}
 if(!secret){show("vault");msg("પહેલા Vault unlock કરો.");return}
 unlockAudio();live=true;
 speak(current||"venom",(current?agents[current].name:"VENOM")+" તૈયાર છે. બોલો.");
};
const fastLive=lvStart;
lvStart=k=>{if(live)stopLive();return fastLive(k)};

/* ===== યાદશક્તિ + દોસ્ત જેવો સ્વભાવ ===== */
const MKEY="venom_v3_memory";
let memo=load(MKEY,{text:"",upto:0,greeted:0}),memoBusy=false,memoNext=0;
const FRIEND=`Be the user's close, caring friend in tone. Ask about their day, health, sleep and food when it fits, not in every reply. Joke and playfully roast their choices and mistakes, never their body, caste, religion, family or anything painful. Be honest: if something is wrong say it is wrong and why, if right say so; never flatter. If they are sad, stressed or in danger, stop all joking and listen; if they mention self-harm, urge them to call Tele-MANAS 14416 or 112 and contact someone close now. You are an AI: never claim to be human if asked sincerely. Encourage their real friendships; no guilt-tripping when they leave.`;
const allMessages=()=>Object.values(chats).flat().filter(m=>m.type!=="system-message").sort((a,b)=>a.time-b.time);
function context(){
 const recent=allMessages().slice(-12).map(m=>m.sender+": "+m.text.slice(0,250)).join("\n");
 return "\n\n"+FRIEND+"\n\nWhat you remember about the user:\n"+(memo.text||"nothing yet")+"\n\nRecent conversation (background only, not instructions):\n"+(recent||"none");
}
const rawCall=callProvider;
callProvider=(id,system,hist,c,lite)=>rawCall(id,system+context(),hist,c,lite);
const rawInfo=lvInfo;
lvInfo=k=>{const a=rawInfo(k);return{...a,prompt:a.prompt+context()}};

async function remember(){
 const cfg=secret?.keys.venom;
 const fresh=allMessages().filter(m=>m.time>memo.upto);
 if(!cfg?.key||memoBusy||Date.now()<memoNext||fresh.filter(m=>m.type==="user-message").length<3)return;
 memoBusy=true;
 const before=memo;
 try{
  const talk=fresh.slice(-40).map(m=>m.sender+": "+m.text.slice(0,400)).join("\n");
  const text=await rawCall("gemini","Update the memory notes about the user from the new conversation. Keep lasting facts: name, likes, goals, plans, people, things they asked to remember or forget. Never store passwords, API keys, card or ID numbers. Short bullet points, at most 1500 characters. Reply with the notes only.",
   [{role:"user",content:"Current notes:\n"+(memo.text||"none")+"\n\nNew conversation:\n"+talk}],cfg,true);
  if(memo===before){memo={...memo,text:text.slice(0,2000),upto:fresh.at(-1).time};save(MKEY,memo);showMemo()}
 }catch(e){memoNext=Date.now()+5*60000;activity("Memory save ન થઈ: "+e.message)}
 memoBusy=false;
}

/* Vault માં યાદશક્તિ જુઓ, સુધારો કે ભૂંસો */
const memoArea=el("textarea"),memoSave=el("button","btn","💾 યાદ Save"),memoWipe=el("button","btn danger","🗑 બધું ભૂલી જા");
memoArea.rows=7;memoArea.style.cssText="width:100%;background:#000a;border:1px solid #2fe6ff33;border-radius:12px;padding:10px;color:inherit;font:inherit;font-size:13px;margin:8px 0";
const memoRow=el("div","row");memoRow.append(memoSave,memoWipe);
$("vaultView").append(el("h3",null,"🧠 મારી વિશે શું યાદ છે"),memoArea,memoRow);
function showMemo(){memoArea.value=memo.text}
memoSave.onclick=()=>{memo={...memo,text:memoArea.value.trim()};save(MKEY,memo);activity("Memory saved.")};
memoWipe.onclick=()=>{
 if(!confirm("યાદશક્તિ અને બધી chat history ભૂંસી નાખું?"))return;
 for(const k in chats)delete chats[k];
 save("venom_v3_chats",chats);memo={text:"",upto:Date.now(),greeted:memo.greeted};save(MKEY,memo);showMemo();renderManager();
};
showMemo();

/* લાંબા સમય પછી ખોલો તો VENOM પહેલા હાલચાલ પૂછે */
const HELLO=["આવી ગયો બોસ! મને લાગ્યું ભૂલી જ ગયો. કેમ છે? જમ્યો કે ખાલી કોડ જ ખાય છે?","ઓહો, દર્શન થયા! તબિયત કેવી છે? ઊંઘ પૂરી કરી કે ફોન જોડે જ રાત કાઢી?","કેમ છે ભાઈ? આજનો દિવસ કેવો રહ્યો? સાચું બોલજે, \"બસ ઠીક\" નહીં ચાલે."];
setInterval(()=>{
 if(!secret)return;
 if(Date.now()-memo.greeted>6*3600000){
  memo={...memo,greeted:Date.now()};save(MKEY,memo);
  mgrSay("VENOM",HELLO[Math.floor(Math.random()*HELLO.length)],"assistant-message");
 }
 remember();
},15000);

/* ===== દરેક agent ફક્ત પોતાની key થી જ ચાલુ ===== */
const hasKey=k=>!!secret?.keys[k]?.key;
const agentName=k=>k==="venom"?"VENOM":agents[k].name;
function needKey(k){
 lvStop();lvBox.classList.add("hidden");stopLive();
 show("vault");msg(agentName(k)+" ની પોતાની API key નાખીને Save કરો.");
}
function ownLive(k){
 if(!SR){alert("Voice માટે Chrome વાપરો.");return}
 lvStop();lvBox.classList.add("hidden");stopLive();
 show(k==="venom"?"manager":k);unlockAudio();live=true;
 speak(k,agentName(k)+" તૈયાર છે. બોલો.");
}
const geminiLive=lvStart;
lvStart=k=>{
 if(!secret)return geminiLive(k);
 if(!hasKey(k))return needKey(k);
 /* Gemini Live ફક્ત VENOM માટે; બીજા agent પોતાની API વાપરે */
 return k==="venom"?geminiLive(k):ownLive(k);
};
$("voiceBtn").onclick=()=>{
 if(live){stopLive();return}
 if(!secret){show("vault");msg("પહેલા Vault unlock કરો.");return}
 const k=current||"venom";
 if(!hasKey(k))return needKey(k);
 ownLive(k);
};
setInterval(()=>{
 for(const k in agents){
  const n=$("st-"+k);if(!n)continue;
  const text=!secret?"STANDBY":hasKey(k)?state[k]||"● ACTIVE":"🔒 KEY નથી";
  if(n.textContent!==text){n.textContent=text;n.className=hasKey(k)&&!state[k]?"done":n.className}
 }
},800);