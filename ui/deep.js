// 3D photos. The photo is drawn again and again from a slightly moving viewpoint, using a map of what is near and what is far.
// The map is worked out once per photo on this device and kept. The two big files it needs are fetched the first time 3D is used, then kept too.
(()=>{
const N=256,MAPS='|2',BIG={wasm:'ui/deep/run.wasm?v=1',model:'ui/deep/depth.onnx?v=2'},SIZE=32.3e6,TURN=7000
let worker=null,starting=null,dead=location.protocol==='file:'||!window.Worker||!window.OffscreenCanvas,note='',n=0,turn=0,raf=0
const waits=new Map(),jobs=new Map(),calm=matchMedia('(prefers-reduced-motion: reduce)')
const db=()=>new Promise((ok,no)=>{const q=indexedDB.open('family-tv-deep',1);q.onupgradeneeded=()=>{q.result.createObjectStore('files');q.result.createObjectStore('maps')};q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})
async function use(store,mode,f){const d=await db();try{return await new Promise((ok,no)=>{const t=d.transaction(store,mode),q=f(t.objectStore(store));t.oncomplete=()=>ok(q?.result);t.onabort=t.onerror=()=>no(t.error)})}finally{d.close()}}
let got=0
async function big(url){
 // A kept copy that can't be read any more is fetched again
 const old=await use('files','readonly',s=>s.get(url)).then(b=>b&&b.arrayBuffer()).catch(()=>null);if(old?.byteLength>1000){got+=old.byteLength;return old}
 for(let turn=0;;turn++){const had=got;try{
  const r=await fetch(url,turn?{cache:'reload'}:{});if(!r.ok)throw Error('missing');const parts=[],rd=r.body.getReader();let have=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);have+=value.length;got+=value.length;note='Getting 3D ready, this one time: '+Math.min(99,Math.round(got/SIZE*100))+'%'}
  const said=r.headers.get('Content-Encoding')?0:+r.headers.get('Content-Length');if(have<1000||said&&have!==said)throw Error('cut short')
  const b=new Blob(parts);await use('files','readwrite',s=>s.put(b,url)).catch(()=>{});return b.arrayBuffer()
 }catch(e){got=had;if(turn>1)throw e;await new Promise(r=>setTimeout(r,1500*(turn+1)))}}
}
const forget=n=>use('files','readwrite',s=>s.delete(BIG[n]||n)).catch(()=>{})
function start(){return starting||=(async()=>{
 got=0;const wasm=await big(BIG.wasm),model=await big(BIG.model);note='';worker=new Worker('ui/deep/worker.mjs',{type:'module'})
 const good=await new Promise(ok=>{worker.onerror=()=>ok(false);worker.onmessage=e=>{if('ready'in e.data){ok(e.data.ready);return}const f=waits.get(e.data.id);waits.delete(e.data.id);f?.(e.data.map||null)};worker.postMessage({wasm,model},[wasm,model])});if(!good){dead=true;worker.terminate();worker=null}
 return good
})().catch(()=>{note='3D needs the internet the first time. It tries again with the next photo.';starting=null;return false})}
const key=f=>f.name+'|'+f.size
function map(f){
 if(dead)return Promise.resolve(null);const k=key(f)+MAPS;if(jobs.has(k))return jobs.get(k)
 const j=(async()=>{const old=await use('maps','readonly',s=>s.get(k)).catch(()=>null);if(old)return old;if(!await start())return null
  const pic=await createImageBitmap(f,{resizeWidth:N*2,resizeHeight:N*2,resizeQuality:'medium'}),id=++n,m=await new Promise(ok=>{const t=setTimeout(()=>{waits.delete(id);ok(null)},60000);waits.set(id,x=>{clearTimeout(t);ok(x)});worker.postMessage({id,pic},[pic])});if(m)use('maps','readwrite',s=>s.put(m,k)).catch(()=>{});return m
 })().catch(()=>null);jobs.set(k,j);j.then(()=>jobs.delete(k));return j
}
// Drawing
let c,gl,u,uL,uR,texP,texD,lost=false
const VS='attribute vec2 p;varying vec2 q;void main(){q=p*.5+.5;q.y=1.-q.y;gl_Position=vec4(p,0,1);}'
const FS='precision highp float;varying vec2 q;uniform sampler2D pic,far;uniform vec2 eye;uniform float lean;uniform float room;void main(){vec2 c=q-.5,b=c/room+.5,t=b,go=eye+c*lean;float z=1.,d=0.,over=1.,zz=1.;for(int i=0;i<18;i++){t=b-go*(z-.45);d=texture2D(far,clamp(t,0.,1.)).r;if(d>=z)break;over=z-d;zz=z;z-=.0589;}float under=max(d-z,0.);z=mix(z,zz,under/max(under+over,.0001));t=b-go*(z-.45);gl_FragColor=vec4(texture2D(pic,clamp(t,.001,.999)).rgb,1.);}'
function setup(){
 if(gl&&!lost)return true;c=document.createElement('canvas');c.id='deep';c.hidden=true;gl=c.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return false;lost=false;c.addEventListener('webglcontextlost',()=>{lost=true;hide()})
 const sh=(t,x)=>{const s=gl.createShader(t);gl.shaderSource(s,x);gl.compileShader(s);return s},p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){gl=null;return false}
 gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(p,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);u=gl.getUniformLocation(p,'eye');uL=gl.getUniformLocation(p,'lean');uR=gl.getUniformLocation(p,'room')
 const tex=i=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
 texP=tex(0);texD=tex(1);gl.uniform1i(gl.getUniformLocation(p,'pic'),0);gl.uniform1i(gl.getUniformLocation(p,'far'),1);return true
}
let said='';function hide(){turn++;said='';cancelAnimationFrame(raf);if(c){c.hidden=true;c.remove()}}
// Lies exactly over the photo and copies how it is fitted, so it can only ever add movement
function place(img){const k=getComputedStyle(img);for(const x of ['left','top','width','height'])c.style[x]=img.style[x]||'';c.style.objectFit=k.objectFit;c.style.objectPosition=k.objectPosition;c.style.padding=k.padding;c.style.filter=k.filter==='none'?'':k.filter;c.style.objectViewBox=img.style.objectViewBox||''}
async function show(f,img,held){
 hide();const mine=turn;said='Working out what is near and far in this photo…';if(calm.matches){said='The tablet has animations turned off in its settings (Accessibility, Remove animations), so 3D can’t move.';return false}const m=await map(f);if(mine!==turn)return false;if(!m){said='This photo couldn’t be made 3D here.';return false}if(!setup()){said='This tablet’s browser can’t draw 3D photos.';return false}
 const w=img.naturalWidth,h=img.naturalHeight,k=Math.min(1,1152/Math.max(w,h)),W=Math.round(w*k),H=Math.round(h*k);let pic;try{pic=await createImageBitmap(f,{resizeWidth:W,resizeHeight:H,resizeQuality:'high'})}catch{return false}if(mine!==turn){pic.close();return false}
 const sized=()=>{c.width=Math.round(W*fine);c.height=Math.round(H*fine);gl.viewport(0,0,c.width,c.height)};sized();let slow=0,seen=0;gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texP);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,pic);pic.close();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texD);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,N,N,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,m)
 place(img);img.after(c);c.hidden=false;c.animate({opacity:[0,1]},600);let at=0,last=performance.now()
 const draw=now=>{if(mine!==turn)return;raf=requestAnimationFrame(draw);const d=now-last;if(d<30)return;last=now;if(held())return;/* A tablet that can't keep up gets a slightly coarser picture instead of a jumpy one */slow+=d;if(++seen===20){if(slow/20>58&&fine>.5){fine*=.8;sized()}slow=seen=0}at+=Math.min(d,100);const ease=Math.min(1,at/1500),a=at/TURN*Math.PI*2,r=ease*ease*(3-2*ease);view(Math.sin(a)*r,Math.sin(a*2+.6)*r*W/H,(.5-.5*Math.cos(a))*r);place(img);frames++}
 view(0,0,0);raf=requestAnimationFrame(draw);said='on';return true
}
let frames=0,fine=1
// How strong: how far the viewpoint moves sideways and leans in. The photo is shown a touch larger so its edges never come into view
const POWER={soft:[.026,.05],normal:[.046,.12],strong:[.066,.18]};let power='normal';try{const x=localStorage.getItem('family-tv-deep-power');if(POWER[x])power=x}catch{}
function view(x,y,l){const [side,lean]=POWER[power];gl.uniform1f(uR,1.02+side*1.15+lean*.05);gl.uniform2f(u,x*side,y*side*.24);gl.uniform1f(uL,l*lean);gl.drawArrays(gl.TRIANGLES,0,3)}
window.deepTV={file:n=>big(BIG[n]||n),forget,/* Gives its memory back while it has nothing to do */rest(){if(worker&&!waits.size){worker.terminate();worker=null;starting=null}},still(x,y=0,l=0){cancelAnimationFrame(raf);view(x,y,l)},get power(){return power},set power(x){power=x;try{localStorage.setItem('family-tv-deep-power',x)}catch{}},show,hide,map,get note(){return dead?'This device can’t show 3D photos.':note||(said==='on'?'3D is on now. Watch the TV: near things move more than far ones.':said)},get on(){return !!c&&!c.hidden},get frames(){return frames}}
})()
