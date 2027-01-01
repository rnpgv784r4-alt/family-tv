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
 const q=ac.createBufferSource();q.buffer=b;q.connect(gain);if(clock<ac.currentTime+.004||clock>ac.currentTime+.2)clock=ac.currentTime+.06;/* Always about the same little bit ahead, so nothing runs dry and nothing piles up */const v=1+Math.max(-.006,Math.min(.006,(clock-ac.currentTime-.06)*.15));q.playbackRate.value=v;q.start(clock);clock+=b.duration/v
}
let sheet=null,told=false;const soft=smoothPicture(cv)
function draw(){try{const w=core.narrow(),h=core.height(),p=core.pixels();if(cv.height!==h||cv.width!==w||!sheet){cv.width=w;cv.height=h;sheet=g.createImageData(w,h)}const px=new Uint8Array(core.memory.buffer,p,w*h*4);sheet.data.set(px);g.putImageData(sheet,0,0);soft.draw(px,w,h)}catch(e){if(!told){told=true;const d=document.createElement('p');d.style.cssText='position:absolute;inset:auto 8% 40%;margin:0;padding:18px;border-radius:12px;background:#a51d12;color:#fff;font:700 24px/1.3 sans-serif;text-align:center';d.textContent='The picture can’t be drawn here ('+String(e.message||e).slice(0,90)+')';document.body.append(d)}}}
// How long one step takes with its picture and without. From these two follows how many pictures this screen can have
let dear=4,cheap=0,drawn=0,since=0,shownFps=0
function pace(step){const need=n=>n===1?dear:(cheap||dear*.6)+(dear-(cheap||dear*.6))/n;let n=1;while(n<3&&need(n)>step*(n<skip?.72:.86))n++;skip=n;cost=need(n)}
function tick(t){
 raf=requestAnimationFrame(tick);if(stopped||document.hidden){last=t;rest=0;return}const step=1000/fps,dt=Math.min(90,t-(last||t));last=t
 // A screen that refreshes as often as the game does gets exactly one picture each time; the sound follows by a hair
 let n;if(Math.abs(dt-step)<step*.12&&Math.abs(rest)<step*.6){n=1;rest*=.9}else{rest+=dt;n=Math.min(5,Math.floor((rest+1)/step));if(!n)return;rest-=n*step;if(rest<-step)rest=0}
 // On a slow TV only every second or third picture is drawn. The game and its sound keep their speed
 for(let i=0;i<n;i++){const d=i===n-1&&++turn%skip===0,a=performance.now();core.skip(d?0:1);core.frame();hear();if(d){draw();drawn++}const ms=performance.now()-a;if(d)dear=dear*.94+ms*.06;else cheap=cheap?cheap*.94+ms*.06:ms}
 if(turn%30===0)pace(step);if(t-since>2000){shownFps=since&&t-since<4000?Math.round(drawn*1000/(t-since)):0;since=t;drawn=0}
}
window.deck={
 async start(u,saved){core=await engine();const p=core.room(u.length);new Uint8Array(core.memory.buffer).set(u,p);fps=core.load(p,u.length);if(!fps)throw Error('game');if(saved){const q=core.room(saved.length);new Uint8Array(core.memory.buffer).set(saved,q);core.restore(q,saved.length)}
  const A=window.AudioContext||window.webkitAudioContext;ac=new A();gain=ac.createGain();gain.gain.value=vol;gain.connect(ac.destination);stopped=false;raf=requestAnimationFrame(tick);this.wake()},
 // What the cartridge's battery would keep
 save(){const n=core?.saveSize()||0;if(!n)return null;const p=core.room(n);core.save(p);const u=new Uint8Array(core.memory.buffer).slice(p,p+n);core.drop(p);return u},
 press(k,on,who=1){if(!BIT[k])return;const h=who===2?held2:held;on?h.add(k):h.delete(k);pads();if(on)this.wake()},free(who){if(who!==2)held.clear();if(who!==1)held2.clear();pads()},get held(){return [...held]},get held2(){return [...held2]},
 pause(x){stopped=!!x;this.free();if(gain)gain.gain.value=x?0:vol;if(!x)this.wake()},
 smooth(x){soft.set(x)},get smoothed(){return soft.on},get tooSlow(){return soft.slow},level(n){vol=Math.max(0,Math.min(1,n));if(gain&&!stopped)gain.gain.value=vol},wake(){ac?.resume?.().catch(()=>{})},
 get sound(){return gain?{ctx:ac,node:gain}:null},get stopped(){return stopped},get speed(){return {cost:+cost.toFixed(1),skip,fps:shownFps}},
 end(){cancelAnimationFrame(raf);soft.end();stopped=true;held.clear();try{ac?.close()}catch{}core=ac=gain=null}}
})()
