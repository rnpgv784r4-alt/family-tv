// Light and color for only the people in a photo. The photo itself is never changed: a second version is made for the screen
(()=>{
const MOST=Math.max(innerWidth,innerHeight)*(devicePixelRatio||1)>=1800?2560:1600,db=()=>new Promise((ok,no)=>{const q=indexedDB.open('family-tv-cut',1);q.onupgradeneeded=()=>q.result.createObjectStore('m');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})
const act=async(mode,f)=>{const d=await db();try{return await new Promise((ok,no)=>{const t=d.transaction('m',mode),r=f(t.objectStore('m'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}}
const key=f=>f.name+'|'+f.size,masks=new Map(),done=new Map(),waits=new Map();let worker=null,starting=null,n=0,note=''
const PEOPLE='ui/cut/people.onnx?v=1'
async function open_(){
 let wasm,model;try{note='Getting ready, this one time…';wasm=await deepTV.file('wasm');model=await deepTV.file(PEOPLE)}catch(e){throw Error('The TV couldn’t download what this needs. Check its Wi-Fi and tap Just the people again. ('+(e?.message||e)+')')}
 const w=new Worker('ui/cut/worker.mjs',{type:'module'}),r=await new Promise(ok=>{setTimeout(()=>ok({why:'too slow'}),90000);w.onerror=e=>ok({why:e.message||'did not start'});w.onmessage=e=>{if('ready'in e.data)return ok(e.data);const f=waits.get(e.data.id);waits.delete(e.data.id);f?.(e.data)};try{w.postMessage({wasm,model},[wasm,model])}catch(e){ok({why:String(e?.message||e)})}})
 if(!r.ready){w.terminate();throw Error('The TV has it, but couldn’t start it. ('+String(r.why||'no reason given').slice(0,90)+')')}worker=w
}
// If it won't start, the other picture helpers give their memory back and its files are fetched fresh, then it gets one more go
function start(){return starting||=(async()=>{try{await open_()}catch{moodTV.rest();deepTV.rest();await deepTV.forget(PEOPLE);await deepTV.forget('wasm');await open_()}note='';return true})().catch(e=>{starting=null;note=e.message;throw e})}
let idle;const rest=()=>{clearTimeout(idle);idle=setTimeout(()=>{if(waits.size)return rest();worker?.terminate();worker=null;starting=null},180000)}
async function ask(o,...give){await start();rest();return new Promise((ok,no)=>{const id=++n,t=setTimeout(()=>{waits.delete(id);no(Error('slow'))},60000);waits.set(id,x=>{clearTimeout(t);x.why?no(Error(x.why)):ok(x.r)});worker.postMessage({...o,id},give)})}
// Who is in the photo is worked out once and kept
async function mask(f){const k=key(f);if(masks.has(k))return masks.get(k);const p=(async()=>{const old=await act('readonly',s=>s.get(k)).catch(()=>null);if(old)return old;const pic=await createImageBitmap(f),m=await ask({do:'find',pic},pic);act('readwrite',s=>s.put(m,k)).catch(()=>{});return m})();masks.set(k,p);p.catch(()=>masks.delete(k));while(masks.size>12)masks.delete(masks.keys().next().value);return p}
const wants=f=>{const p=f?.fix?.p;return !!p&&['b','c','w','s'].some(k=>p[k])}
async function make(f,most){
 const id=key(f)+JSON.stringify([f.fix.p,f.fix.off])+most;if(done.has(id)){const u=done.get(id);done.delete(id);done.set(id,u);return u}
 const m=await mask(f),pic=await createImageBitmap(f),u=URL.createObjectURL(await ask({do:'lit',pic,mask:m,off:f.fix.off,plan:colorMix(null,f.fix.p),most},pic));done.set(id,u);while(done.size>10){const [k,x]=done.entries().next().value;done.delete(k);setTimeout(()=>URL.revokeObjectURL(x),4000)}return u
}
// One at a time, and always the newest wish. While a slider moves it's a smaller, quicker version
let busy=false,next=null,late=0
async function run(){if(busy||!next)return;busy=true;const {e,f,most}=next;next=null;try{const u=await make(f,most);if(e.file===f&&wants(f)&&e.cutFrom){e.cutTo=u;e.src=u}}catch{}busy=false;run()}
window.cutTV={wants,picture:f=>make(f,MOST),get note(){return note},
 // Called whenever a photo's colors are set on the screen
 dress(e,f){
  if(e.src!==e.cutTo)e.cutFrom=e.src;if(!wants(f)){if(e.cutTo&&e.src===e.cutTo)e.src=e.cutFrom;e.cutTo=null;return}
  const id=JSON.stringify([key(f),f.fix.p,f.fix.off]);if(e.cutId===id&&e.src===e.cutTo)return;const moving=e.cutId!==undefined&&e.cutFile===f;e.cutId=id;e.cutFile=f
  if(!moving){make(f,MOST).then(u=>{if(e.file===f&&e.cutId===id){if(e.src!==e.cutTo)e.cutFrom=e.src;e.cutTo=u;e.src=u}}).catch(()=>{});return}
  next={e,f,most:900};run();clearTimeout(late);late=setTimeout(()=>{if(e.file===f&&e.cutId===id){next={e,f,most:MOST};run()}},700)
 },
 async show(f){const m=await mask(f),pic=await createImageBitmap(f),r=await ask({do:'show',pic,mask:m,off:f.fix?.off},pic);return {...r,pic:await new Promise(ok=>{const x=new FileReader();x.onload=()=>ok(x.result);x.readAsDataURL(r.pic)})}},
 async tap(f,x,y){return ask({do:'tap',mask:await mask(f),off:f.fix?.off,x,y})}}
})()
