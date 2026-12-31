// "Make it crisper": redraws the close-up of a photo with a model that has learned what sharp photos look like. Once per close-up, on this device; the photo itself isn't changed.
// What was never recorded is guessed, so small things can come out a little different
(()=>{
const MODEL='ui/fine/sharp.onnx?v=1',MOST=230400,db=()=>new Promise((ok,no)=>{const q=indexedDB.open('family-tv-fine',1);q.onupgradeneeded=()=>q.result.createObjectStore('p');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})
const act=async(mode,f)=>{const d=await db();try{return await new Promise((ok,no)=>{const t=d.transaction('p',mode),r=f(t.objectStore('p'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}}
const urls=new Map(),fails=new Map(),jobs=[];let worker=null,note='',at=null,noteOf=null
const whose=f=>f.name+'|'+f.size+'|',lit=f=>!!window.cutTV?.wants(f),key=(f,b)=>whose(f)+[b.x,b.y,b.w,b.h].map(n=>n.toFixed(3))+(lit(f)?JSON.stringify([f.fix.p,f.fix.off]):'')
const keep=(k,blob)=>{const u=URL.createObjectURL(blob);urls.set(k,u);while(urls.size>8){const [q,x]=urls.entries().next().value;urls.delete(q);setTimeout(()=>URL.revokeObjectURL(x),60000)}return u}
async function open_(){
 let wasm,model;try{wasm=await deepTV.file('wasm');model=await deepTV.file(MODEL)}catch{throw Error('The TV couldn’t download what this needs. It tries again the next time this photo comes up.')}
 const w=new Worker('ui/fine/worker.mjs',{type:'module'}),r=await new Promise(ok=>{setTimeout(()=>ok({why:'too slow'}),90000);w.onerror=e=>ok({why:e.message||'did not start'});w.onmessage=e=>ok(e.data);try{w.postMessage({wasm,model},[wasm,model])}catch(e){ok({why:String(e?.message||e)})}});if(!r.ready){w.terminate();throw Error('This TV couldn’t start it. ('+String(r.why).slice(0,80)+')')}worker=w
}
async function redraw({f,b,k}){
 at=0;note='';noteOf=f;let u=null,pic;try{
  // With "Just the people", the colors are already in
  const i=new Image();i.src=lit(f)?await cutTV.picture(f):u=URL.createObjectURL(f);await i.decode();const w=b.w*i.naturalWidth,h=b.h*i.naturalHeight,q=Math.min(1,Math.sqrt(MOST/(w*h))),W=Math.max(8,Math.round(w*q)),H=Math.max(8,Math.round(h*q)),c=document.createElement('canvas'),g=c.getContext('2d');c.width=W;c.height=H;g.imageSmoothingQuality='high';g.drawImage(i,b.x*i.naturalWidth,b.y*i.naturalHeight,w,h,0,0,W,H);pic=await createImageBitmap(c)
  const big=Math.min(4*W,Math.round(innerWidth*Math.min(2,devicePixelRatio||1)));try{if(!worker)await open_()}catch(e){moodTV.rest();deepTV.rest();await deepTV.forget(MODEL);await open_()}
  const blob=await new Promise((ok,no)=>{let t;const alive=()=>{clearTimeout(t);t=setTimeout(()=>no(Error('It took too long.')),240000)};alive();worker.onerror=e=>no(Error(e.message||'It stopped.'));worker.onmessage=e=>{const m=e.data;if(m.p){at=m.p;alive();return}clearTimeout(t);m.why?no(Error(m.why)):ok(m.r)};worker.postMessage({id:1,pic,W:big,H:Math.round(big*H/W)},[pic])})
  await act('readwrite',s=>{s.delete(IDBKeyRange.bound(whose(f),whose(f)+'\uffff'));return s.put(blob,k)}).catch(()=>{});keep(k,blob);note='The close-up is crisper now.'
 }finally{if(u)URL.revokeObjectURL(u);at=null}
}
let busy=false,idle
async function run(){
 if(busy)return;busy=true;clearTimeout(idle);while(jobs.length){const j=jobs[0];try{if(j.f.fine)await redraw(j)}catch(e){fails.set(j.k,(fails.get(j.k)||0)+1);noteOf=j.f;note='The close-up stays as it was. '+(e?.message||'');worker?.terminate();worker=null}jobs.shift();if(urls.has(j.k))fineShown(j.f)}
 busy=false;idle=setTimeout(()=>{if(!busy){worker?.terminate();worker=null}},60000)
}
// A full-screen close-up of a video is the video itself. The crisper picture lies on top of it, so when this TV can't keep up it is made smaller and then taken away, and the video just goes on
let glass=null,brush=null,had=null,size=1,late=0,count=0,last=0,slow=new WeakSet()
function film(f,x,y,w,h){
 if(!f||!f.fine||slow.has(f)||crisp.off){if(glass?.isConnected)glass.remove();return}
 if(had!==f){had=f;late=count=last=0;size=1}
 if(!glass){glass=document.createElement('canvas');glass.id='glass';glass.setAttribute('aria-hidden','true');brush=crisp(glass,true)}if(!brush||v.readyState<2)return
 const now=performance.now(),k=Math.min(1,1280/innerWidth)*size,W=Math.round(innerWidth*k),H=Math.round(innerHeight*k),q=v.getVideoPlaybackQuality?.();if(glass.width!==W||glass.height!==H){glass.width=W;glass.height=H}
 try{if(!brush(v,v.videoWidth,v.videoHeight,x,y,w,h,false))throw 0}catch{slow.add(f);glass.remove();return}
 if(!glass.isConnected)$('wall').append(glass)
 if(q){if(!last)last={t:q.totalVideoFrames,d:q.droppedVideoFrames,at:now};else if(now-last.at>2500){const t=q.totalVideoFrames-last.t,d=q.droppedVideoFrames-last.d;last={t:q.totalVideoFrames,d:q.droppedVideoFrames,at:now};if(!document.hidden&&t>20&&d/t>.2&&++late>1){late=0;size*=.7;if(size<.45){slow.add(f);glass.remove();noteOf=f;note='This video is too much work for this TV, so it plays as it is.'}}}}
}
window.fineTV={film,tooSlow:f=>slow.add(f),
 // The crisper version of this part, or null. When there is none yet it is made, and the photo is laid out again when it's done
 async part(f,b){if(!f.fine||!window.Worker||!window.OffscreenCanvas)return null;const k=key(f,b);if(urls.has(k)){const u=urls.get(k);urls.delete(k);urls.set(k,u);return u}const old=await act('readonly',s=>s.get(k)).catch(()=>null);if(old)return keep(k,old);if(!jobs.some(j=>j.k===k)&&(fails.get(k)||0)<2){for(let i=jobs.length;--i>0;)if(jobs[i].f===f)jobs.splice(i,1);jobs.push({f,b:{...b},k});run()}return null},
 state(f){return {on:!!f?.fine,p:at!==null&&noteOf===f?Math.floor(at*20)*5:null,note:noteOf===f?note:''}},get busy(){return busy}}
})()
