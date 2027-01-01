// Runs a Super Nintendo game with snes.wasm (see LICENSE.txt). It only ever gets the game handed over by the page around it, and contacts nobody
(()=>{
const cv=document.querySelector('canvas'),g=cv.getContext('2d',{alpha:false}),BIT={b:1,y:2,select:4,start:8,up:16,down:32,left:64,right:128,a:256,x:512,l:1024,r:2048},held=new Set(),held2=new Set()
let core=null,ac=null,gain=null,clock=0,vol=.8,fps=60,last=0,rest=0,raf=0,stopped=true,cost=4,turn=0,skip=1
const made=WebAssembly.compileStreaming?WebAssembly.compileStreaming(fetch('snes.wasm')).catch(()=>fetch('snes.wasm').then(r=>r.arrayBuffer()).then(b=>WebAssembly.compile(b))):fetch('snes.wasm').then(r=>r.arrayBuffer()).then(b=>WebAssembly.compile(b))
const pads=()=>{if(core){core.buttons(1,[...held].reduce((v,k)=>v|BIT[k],0));core.buttons(2,[...held2].reduce((v,k)=>v|BIT[k],0))}}
async function engine(){
 const m=await made;let x;const no=()=>0,w={};for(const i of WebAssembly.Module.imports(m))w[i.name]=no
 w.fd_write=(fd,at,n,out)=>{const d=new DataView(x.memory.buffer);let t=0;for(let i=0;i<n;i++)t+=d.getUint32(at+i*8+4,true);d.setUint32(out,t,true);return 0}
 x=(await WebAssembly.instantiate(m,{wasi_snapshot_preview1:w})).exports;x._initialize?.();return x
}
function hear(){
 const n=core.samples();if(!n||!gain||ac.state!=='running')return;const s=new Int16Array(core.memory.buffer,core.sound(),n*2),b=ac.createBuffer(2,n,32040),l=b.getChannelData(0),r=b.getChannelData(1);for(let i=0;i<n;i++){l[i]=s[i*2]/32768;r[i]=s[i*2+1]/32768}
 const q=ac.createBufferSource();q.buffer=b;q.connect(gain);if(clock<ac.currentTime||clock>ac.currentTime+.14)clock=ac.currentTime+.045;q.start(clock);clock+=b.duration
}
let sheet=null,told=false
function draw(){try{const p=core.picture(),h=core.height();if(cv.height!==h||!sheet){cv.height=h;sheet=g.createImageData(512,h)}sheet.data.set(new Uint8Array(core.memory.buffer,p,512*h*4));g.putImageData(sheet,0,0)}catch(e){if(!told){told=true;const d=document.createElement('p');d.style.cssText='position:absolute;inset:auto 8% 40%;margin:0;padding:18px;border-radius:12px;background:#a51d12;color:#fff;font:700 24px/1.3 sans-serif;text-align:center';d.textContent='The picture can’t be drawn here ('+String(e.message||e).slice(0,90)+')';document.body.append(d)}}}
function tick(t){
 raf=requestAnimationFrame(tick);if(stopped||document.hidden){last=t;rest=0;return}const step=1000/fps;rest+=Math.min(90,t-(last||t));last=t;let n=Math.min(5,Math.floor((rest+1)/step));if(!n)return;rest-=n*step;if(rest<-step)rest=0
 // On a slow TV only every second or third picture is drawn. The game and its sound keep their speed
 let shown=false;const a=performance.now();for(let i=0;i<n;i++){const last_=i===n-1,d=last_&&++turn%skip===0;core.skip(d?0:1);core.frame();hear();if(d)shown=true}if(shown)draw()
 cost=cost*.95+(performance.now()-a)/n*.05;if(turn%30===0)skip=cost*skip>step*.85&&skip<3?skip+1:cost<step*.4&&skip>1?skip-1:skip
}
window.deck={
 async start(u,saved){core=await engine();const p=core.room(u.length);new Uint8Array(core.memory.buffer).set(u,p);fps=core.load(p,u.length);if(!fps)throw Error('game');if(saved){const q=core.room(saved.length);new Uint8Array(core.memory.buffer).set(saved,q);core.restore(q,saved.length)}
  const A=window.AudioContext||window.webkitAudioContext;ac=new A();gain=ac.createGain();gain.gain.value=vol;gain.connect(ac.destination);stopped=false;raf=requestAnimationFrame(tick);this.wake()},
 // What the cartridge's battery would keep
 save(){const n=core?.saveSize()||0;if(!n)return null;const p=core.room(n);core.save(p);const u=new Uint8Array(core.memory.buffer).slice(p,p+n);core.drop(p);return u},
 press(k,on,who=1){if(!BIT[k])return;const h=who===2?held2:held;on?h.add(k):h.delete(k);pads();if(on)this.wake()},free(who){if(who!==2)held.clear();if(who!==1)held2.clear();pads()},get held(){return [...held]},get held2(){return [...held2]},
 pause(x){stopped=!!x;this.free();if(gain)gain.gain.value=x?0:vol;if(!x)this.wake()},
 level(n){vol=Math.max(0,Math.min(1,n));if(gain&&!stopped)gain.gain.value=vol},wake(){ac?.resume?.().catch(()=>{})},
 get sound(){return gain?{ctx:ac,node:gain}:null},get stopped(){return stopped},get speed(){return {cost:+cost.toFixed(1),skip}},
 end(){cancelAnimationFrame(raf);stopped=true;held.clear();try{ac?.close()}catch{}core=ac=gain=null}}
})()
