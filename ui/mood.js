// Music that fits the picture. Each photo or video is looked at once, on this device, and gets a kind: city, nature, little kids or something else.
// A rule turns the kind into a song tag, and the music then picks from the songs with that tag
(()=>{
const KEY='family-tv-kinds-1',SET='family-tv-moods',KINDS=['city','nature','kids','other'],TAGS=['intense','upbeat','soft']
let seen={},cfg={on:true,rules:{city:'intense',nature:'soft',kids:'soft',other:''}};try{seen=JSON.parse(localStorage.getItem(KEY))||{}}catch{}try{const x=JSON.parse(localStorage.getItem(SET)||'{}');cfg={on:x.on!==false,rules:{...cfg.rules,...x.rules}}}catch{}
const key=f=>f.name+'|'+f.size;let keepT;const keep=()=>{clearTimeout(keepT);keepT=setTimeout(()=>{const k=Object.keys(seen);for(const x of k.slice(0,Math.max(0,k.length-4000)))delete seen[x];try{localStorage.setItem(KEY,JSON.stringify(seen))}catch{}},1000)}
let worker=null,starting=null,dead=location.protocol==='file:'||!window.Worker||!window.OffscreenCanvas,n=0,note='',turn=0,now=null,shown=null;const waits=new Map(),jobs=new Map()
// Little kids come before places, and a picture that is mostly green counts as nature
const judge=r=>r.kids>=.45?'kids':r.city>=.35&&r.city>=r.nature?'city':r.nature>=.35||r.green>=.42&&r.city<.2?'nature':'other'
function start(){return starting||=(async()=>{note='Getting ready to recognize pictures, this one time…';const wasm=await deepTV.file('wasm'),model=await deepTV.file('ui/mood/scene.onnx?v=1'),words=await(await fetch('ui/mood/words.json')).json();note='';worker=new Worker('ui/mood/worker.mjs',{type:'module'})
 const ok=await new Promise(ok=>{worker.onerror=()=>ok(false);worker.onmessage=e=>{if('ready'in e.data)return ok(e.data.ready);const f=waits.get(e.data.id);waits.delete(e.data.id);f?.(e.data.r||null)};worker.postMessage({wasm,model,words},[wasm,model])});if(!ok){dead=true;note='This device can’t recognize pictures.'}return ok})().catch(()=>{note='This needs the internet the first time. It tries again with the next picture.';starting=null;return false})}
async function ask(pic){if(!await start()){pic.close();return null}const id=++n;return new Promise(ok=>{const t=setTimeout(()=>{waits.delete(id);ok(null)},40000);waits.set(id,x=>{clearTimeout(t);ok(x)});worker.postMessage({id,pic},[pic])})}
const wanted=()=>cfg.on&&!dead&&musicTV.songs?.some(f=>musicTV.tagOf(f))
const kindOf=f=>f.mood||(seen[key(f)]&&judge(seen[key(f)]))||''
function photo(f){const k=key(f);if(seen[k]||f.mood)return Promise.resolve();if(jobs.has(k))return jobs.get(k);const j=(async()=>{const r=await ask(await createImageBitmap(f,{resizeWidth:224,resizeHeight:224,resizeQuality:'medium'}));if(r){seen[k]=r;keep()}})().catch(()=>{}).finally(()=>jobs.delete(k));jobs.set(k,j);return j}
// A video is looked at twice while it plays, and the clearer of the two counts
async function film(v,f,mine){const k=key(f);if(seen[k]||f.mood)return;let best=null;for(const wait of [900,3500]){await new Promise(r=>setTimeout(r,wait));if(mine!==turn||v.readyState<2)break;const r=await ask(await createImageBitmap(v,{resizeWidth:224,resizeHeight:224})).catch(()=>null);if(r&&(!best||r.other<best.other)){best=r;seen[k]=r;keep();if(mine===turn)apply()}}}
function apply(){const k=shown&&wanted()?kindOf(shown):'';musicTV.mood?.(k?cfg.rules[k]||'':'')}
window.moodTV={KINDS,TAGS,rest(){if(worker&&!waits.size){worker.terminate();worker=null;starting=null}},
 // Called for every picture, before the music gets its turn, so a picture that is already known only changes the song once
 show(f,v,next){const mine=++turn;shown=f;apply();if(!f||!wanted())return;if(v)film(v,f,mine);else photo(f).then(()=>{if(mine===turn)apply();for(const x of next||[])photo(x)})},
 none(){turn++;shown=null;musicTV.mood?.('')},apply,
 set(o){if('on'in o)cfg.on=!!o.on;if(KINDS.includes(o.kind)&&(o.tag===''||TAGS.includes(o.tag)))cfg.rules[o.kind]=o.tag;try{localStorage.setItem(SET,JSON.stringify(cfg))}catch{}window.moodAgain?.()},
 kindOf,auto:f=>seen[key(f)]?judge(seen[key(f)]):'',raw:f=>seen[key(f)],get rules(){return cfg.rules},get on(){return cfg.on},get wanted(){return !!wanted()},get note(){return wanted()?note:''},look:photo}
})()
