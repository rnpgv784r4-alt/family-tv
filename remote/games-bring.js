// Games that were added to the TV also come to this phone by themselves, so they can be played here without the TV. Straight from the TV over the home Wi-Fi, never over the internet line, and kept on this phone
window.bringGames=(link,o)=>{
const GAMES=new URL('../games/',location.href).href,NO='family-tv-games-no',mine=id=>/^(dad|cart)-my-/.test(id),key=id=>id.startsWith('dad-')?['family-tv-dad',GAMES+'dad/'+id.slice(7)]:['family-tv-carts',GAMES+'mine/'+id.slice(8)],art=id=>GAMES+'dad-art/'+id.slice(7)
let have=null,now=null,no=new Set,first='',stuck='',wait=0,drawn=new Map;try{no=new Set(JSON.parse(localStorage.getItem(NO))||[])}catch{}
const keep=()=>{try{localStorage.setItem(NO,JSON.stringify([...no]))}catch{}}
async function count(){const s=new Set;try{for(const [b,p] of [['family-tv-dad','dad-my-'],['family-tv-carts','cart-my-']])for(const r of await (await caches.open(b)).keys())s.add(p+r.url.split('/').pop());{const c=await caches.open('family-tv-dad-art');for(const r of await c.keys())drawn.set('dad-my-'+r.url.split('/').pop(),(await c.match(r)).headers.get('x-from')||'')}}catch{}have=s}
count()
// Which picture the TV has: its size in bytes and its color tell two apart
const from=g=>String(g.pv).split('-')[0]+JSON.stringify(g.pl||0)
const tvs=()=>(link.state?.games||[]).filter(g=>g.own&&mine(g.id)),missing=()=>have?tvs().filter(g=>!have.has(g.id)&&!no.has(g.id)):[]
const free=()=>link.ok&&link.state?.gives&&!link.far&&!document.hidden&&!o.busy()&&have
function next(){
 if(now&&Date.now()-now.at>20000){now=null;wait=Date.now()+15000}
 if(now||!free()||Date.now()<wait)return;const l=missing(),g=l.find(g=>g.id===first)||l[0]
 if(g){now={id:g.id,name:g.name,parts:[],got:0,size:0,h:null,at:Date.now()};link.send({t:'cart',give:g.id});o.paint();return}
 // Then the pictures on the cards
 const p=tvs().find(g=>g.pv&&g.id.startsWith('dad-')&&have.has(g.id)&&drawn.get(g.id)!==from(g));if(p){now={id:p.id,pic:true,s:'',from:from(p),look:p.pl||null,at:Date.now()};link.send({t:'cart',art:p.id})}
}
async function heard(m){
 if(m.art){if(!now?.pic||m.art!==now.id)return;now.at=Date.now();now.s+=String(m.b);if(!m.last)return;const q=now;now=null;drawn.set(q.id,q.from);try{await (await caches.open('family-tv-dad-art')).put(art(q.id),new Response(new Blob([Uint8Array.from(atob(q.s),c=>c.charCodeAt(0))],{type:'image/jpeg'}),{headers:{'x-from':q.from,'x-look':JSON.stringify(q.look)}}));await o.reread()}catch{}o.paint();return}
 if(!now||now.pic||m.give!==now.id)return;if(m.bad){now=null;wait=Date.now()+60000;return}
 now.at=Date.now();if(m.h){now.h=m.h;now.size=m.size;now.parts=[];now.got=0}const b=Uint8Array.from(atob(String(m.b)),c=>c.charCodeAt(0));now.parts.push(b);now.got+=b.length;o.progress()
 if(!m.last)return;const q=now;now=null
 try{const u=new Uint8Array(q.got);let at=0;for(const p of q.parts){u.set(p,at);at+=p.length}
  // The name of a game is the fingerprint of its file, so a broken copy is never kept
  const sum=[...new Uint8Array(await crypto.subtle.digest('SHA-256',u))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');if(q.got!==q.size||!q.id.endsWith(sum)){wait=Date.now()+15000;return}
  const [box,url]=key(q.id);await (await caches.open(box)).put(url,new Response(u,{headers:q.h}));have.add(q.id);stuck='';navigator.storage?.persist?.().catch(()=>{});await o.reread();o.paint();if(first===q.id){first='';o.ready(q.id)}next()
 }catch{stuck='This phone has no room for more games.';wait=Date.now()+300000;o.paint()}
}
setInterval(next,1500);document.addEventListener('visibilitychange',next)
// The other way: games this phone has and the TV in use hasn't
async function load(id){const [b,u]=key(id),r=await (await caches.open(b)).match(u);if(!r)return null;const n=decodeURIComponent(r.headers.get('x-name')||'Game'),k=r.headers.get('x-kind'),p=id.startsWith('dad-')?await (await caches.open('family-tv-dad-art')).match(art(id)):null;let look=null;try{look=JSON.parse(p?.headers.get('x-look'))}catch{}
 const s64=async r=>{let s='';const u=new Uint8Array(await r.arrayBuffer());for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};return {id,name:n,file:n.replace(/[\/.]/g,' ')+(k==='snes'?'.sfc':k==='sega'?'.sms':'.bin'),b:await s64(r),pic:p?await s64(p):'',look,when:1}}
return {load,get extra(){const t=new Set((link.state?.games||[]).map(g=>g.id));return have&&link.ok&&link.state?.games?[...have].filter(id=>!t.has(id)):[]},heard,next,async cover(id,s,look){if(!have?.has(id)||!id.startsWith('dad-'))return false;const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),f=from({pv:b.length+'-',pl:look});drawn.set(id,f);await (await caches.open('family-tv-dad-art')).put(art(id),new Response(new Blob([b],{type:'image/jpeg'}),{headers:{'x-from':f,'x-look':JSON.stringify(look)}}));await o.reread();return true},gone(id){if(!mine(id))return;no.add(id);have?.delete(id);keep()},added:()=>count(),back(){no.clear();keep();next();o.paint()},want(id){first=id;wait=0;next()},
 // Games the TV has and this phone hasn't yet, for the list on the phone
 get coming(){return missing().map(g=>({...g,coming:1,pv:undefined,best:undefined}))},get refused(){return tvs().some(g=>no.has(g.id))},
 get say(){const n=missing().length;return stuck||(!n?'':!link.ok||link.far?(n===1?'One game':n+' games')+' from the TV will come over when this phone is on the TV’s Wi-Fi.':'Copying '+(n===1?'a game':n+' games')+' from the TV to this phone'+(now&&!now.pic&&now.size?': '+now.name+', '+Math.round(now.got*100/now.size)+'%':'')+'…')}}
}
