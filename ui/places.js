// Keeps pictures taken near each other together, in collages and in the mixed order. Where each was taken stays on this TV
(()=>{
const KEY='family-tv-where',SET='family-tv-places';let at={},cfg={on:true,km:25};try{at=JSON.parse(localStorage.getItem(KEY))||{}}catch{}try{const x=JSON.parse(localStorage.getItem(SET)||'{}');cfg={on:x.on!==false,km:[2,8,25,80].includes(x.km)?x.km:25}}catch{}
const key=f=>f.name+'|'+f.size,of=f=>at[key(f)]||null;let keepT,turn=0;const keep=()=>{turn++;clearTimeout(keepT);keepT=setTimeout(()=>{const k=Object.keys(at);for(const x of k.slice(0,Math.max(0,k.length-8000)))delete at[x];try{localStorage.setItem(KEY,JSON.stringify(at))}catch{}},800)}
const set=(f,g)=>{if(!g&&of(f))return;at[key(f)]=Array.isArray(g)&&g.length===2&&g.every(Number.isFinite)&&Math.abs(g[0])<=90&&Math.abs(g[1])<=180?g:0;keep()}
const near=(a,b,km=cfg.km)=>!!a&&!!b&&kmApart(a,b)<=km
// 0: nearby, 1: nobody knows, 2: somewhere else
const rank=(f,x)=>{const a=cfg.on&&of(f);if(!a)return 0;const b=of(x);return !b?1:near(a,b)?0:2}
// Goes through a mixed list and pulls everything near the first one up beside it, then does the same inside each group on a smaller scale
function gather(l,km){const left=[...l],out=[];while(left.length){const f=left.shift(),a=of(f);if(!a){out.push([f]);continue}const g=[f];for(let i=0;i<left.length;)if(near(a,of(left[i]),km))g.push(left.splice(i,1)[0]);else i++;out.push(g)}return out}
const order=(l,c)=>!cfg.on||c?.loops||c?.demo||!l.some(of)?l:gather(l,cfg.km).flatMap(g=>g.length<4?g:gather(g,cfg.km/12).flat())
const all=()=>{const s=new Map();for(const c of list)if(!c.recent)for(const f of c.files||[c])s.set(key(f),f);return s}
const regroup=()=>{for(const c of list)if(c.files)decks.delete(c)}
// Videos, and photos picked on the TV itself, still have their place in the file
let busy=false;async function scan(){if(busy)return;busy=true;try{let found=0;for(const [k,f] of all())if(!(k in at)){const g=await whereIs(f);set(f,g);if(g)found++;await new Promise(r=>setTimeout(r,40))}if(found)regroup()}finally{busy=false}}
setTimeout(()=>remembered.then(scan),6000);setInterval(scan,20000)
// The phone picked a photo again to say where it was taken. Found by its name, checked by how it looks, or by looks alone
const prints=new WeakMap(),print=async f=>{if(!prints.has(f))prints.set(f,await printOf(f));return prints.get(f)},base=n=>String(n).replace(/\.[^.]+$/,'').toLowerCase()
async function match(o){
 const l=[...all().values()];if(o.movie){const f=l.find(f=>f.size===o.size&&movieFile(f));return f?[f]:[]}
 const pics=l.filter(photoFile),named=pics.filter(f=>base(f.name)===base(o.name)),hits=[];for(const f of named)if(unlike(await print(f),o.print)<=12)hits.push(f);if(hits.length)return hits
 let best=null,least=7;for(const f of pics){const n=unlike(await print(f),o.print);if(n<least){least=n;best=f}}return best?[best]:[]
}
let seen='',sum={have:0,all:0}
window.placesTV={of,set,print,rank,order,near,scan,
 change(o){if('on'in o)cfg.on=!!o.on;if([2,8,25,80].includes(o.km))cfg.km=o.km;try{localStorage.setItem(SET,JSON.stringify(cfg))}catch{}regroup()},
 get state(){const now=turn+'|'+list.length+'|'+list.reduce((n,c)=>n+(c.recent?0:c.files?.length||1),0);if(now!==seen){seen=now;const l=[...all().values()];sum={have:l.filter(of).length,all:l.length}}return {...cfg,...sum}},
 hear(o,line,tell){if(o.t!=='place')return false;match(o).then(l=>{for(const f of l)set(f,o.geo);line.say({t:'placed',id:o.id,ok:l.length>0})}).catch(()=>line.say({t:'placed',id:o.id,ok:false}));if(o.last)setTimeout(()=>{regroup();tell?.()},1500);return true}}
})()
