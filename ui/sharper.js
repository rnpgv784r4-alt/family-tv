// Photos used to be sent small. When the phone sends one again in better quality it takes the old one's place, and everything done to it stays: its album, close-up, colors, place and date
(()=>{
const sizes=new WeakMap(),sizeOf=async f=>{if(!sizes.has(f)){const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();sizes.set(f,[i.naturalWidth,i.naturalHeight])}catch{sizes.set(f,[0,0])}finally{URL.revokeObjectURL(u)}}return sizes.get(f)}
const base=n=>String(n).replace(/\.[^.]+$/,'').toLowerCase(),every=()=>{const l=new Set();for(const c of list)if(!c.recent)for(const f of c.files||[c])if(photoFile(f)&&!movieFile(f))l.add(f);return [...l]}
// The same photo, never just a similar one: same shape, and same name and look, or else a look that only one photo here has
async function match(o,among){
 if(!Array.isArray(o.print)&&typeof o.print!=='string'||!(o.w>0&&o.h>0))return [];const l=among||every(),shape=async f=>{const [w,h]=await sizeOf(f);return w>0&&Math.abs(Math.log(w/h/(o.w/o.h)))<.03},hits=[]
 for(const f of l)if(base(f.name)===base(o.file??o.name)&&unlike(await placesTV.print(f),o.print)<=10&&await shape(f))hits.push(f);if(hits.length||among)return hits
 const near=[];for(const f of l){const n=unlike(await placesTV.print(f),o.print);if(n<=8)near.push([n,f])}near.sort((a,b)=>a[0]-b[0]);const best=near.filter(([n])=>n===near[0][0]).map(x=>x[1]);const one=new Set(best.map(f=>f.name+'|'+f.size)).size===1;return near.length&&near[0][0]<=2&&one&&!near.some(([n,f])=>!best.includes(f)&&n<8)&&await shape(best[0])?best:[]
}
const smaller=async(o,l)=>{const r=[];for(const f of l){const [w,h]=await sizeOf(f);if(o.w*o.h>w*h*1.2)r.push(f)}return r}
let waiting=new Map(),done=0
// Saved a few at a time. When there's no room everything goes back to how it was
async function commit(){
 if(!waiting.size)return true;const m=waiting;waiting=new Map();for(const [f,g] of m){const p=placesTV.of(f);if(p)placesTV.set(g,p);g.added=f.added}
 const back=new Map([...m].map(([f,g])=>[g,f])),of=x=>list.filter(c=>!c.recent&&(c.files?c.files.some(f=>x.has(f)):x.has(c)));oddTV.swap(m);const l=of(back);await store(l);if(stored){done+=m.size;await oddTV.fromSaved([...m.values()]).catch(()=>{});return true}
 oddTV.swap(back);stored=true;count(', saved');return false
}
async function add(l,file){
 for(const f of l)if(!waiting.has(f)&&every().includes(f)){const g=new File([file],f.name,{type:file.type});waiting.set(f,g)}
 return waiting.size<12||commit()
}
window.sharperTV={match,smaller,add,commit,
 // How many dots this screen can show, so the phone knows how large to send
 get dots(){return Math.round(Math.max(innerWidth,innerHeight)*(devicePixelRatio||1))},
 hear(o,line,tell){
  if(o.t==='better'){(async()=>{await remembered;const l=await match(o),s=await smaller(o,l);line.say({t:'better',id:o.id,ok:l.length>0,want:s.length>0})})().catch(()=>line.say({t:'better',id:o.id,ok:false}));return true}
  if(o.t==='better-end'){commit().then(ok=>{line.say({t:'better',id:o.id,ok,n:done});done=0;if(!s.hidden&&!isScene()&&v.hidden){const c=list[at],f=c.files?c.files[place.get(c)||0]:c;if(f)load()}tell?.()});return true}
  return false
 }}
})()
