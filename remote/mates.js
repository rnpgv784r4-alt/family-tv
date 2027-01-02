// TVs that keep each other up to date: what is added to one goes to the other by itself, straight over the home network. Switched on from the phone, for each pair of TVs.
// Only what is added from then on. Nothing is ever deleted on the other TV, and something deleted here doesn't come back
(()=>{
const KEY='family-tv-mates',NOTED='family-tv-noted',{dial,open,take,tune,put,good}=copyHere.tools,GAP=window.FAMILY_TV_MATES||{poll:15*60e3,calm:8000,start:20e3}
let played=null,loved=null,mates=[],noted=null,early=true,count=-1,calls=0,line=null,now=null,run=0,ringAt=0,next=Date.now()+GAP.start;const ring=new Set()
try{mates=(JSON.parse(localStorage.getItem(KEY))||[]).filter(good)}catch{}
try{noted=new Map(Object.entries(JSON.parse(localStorage.getItem(NOTED))))}catch{}
// A video needs the drive and the line to itself, so nothing is copied while one plays. It goes on with the next photo, and after half an hour of nothing but videos anyway
const film=()=>!s.hidden&&powered&&!v.hidden&&!v.paused&&!document.hidden;let filmSince=0;setInterval(()=>{if(!film()){if(filmSince&&Date.now()-(filmSince.end||=Date.now())>15e3)filmSince=0}else if(!filmSince)filmSince={at:Date.now()};else filmSince.end=0},1000)
const calm=async off=>{while(film()&&!(filmSince&&Date.now()-filmSince.at>18e5)&&!off())await new Promise(r=>setTimeout(r,500))}
const first=!noted;noted||=new Map()
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(mates))}catch{}},keepNoted=()=>{try{localStorage.setItem(NOTED,JSON.stringify(Object.fromEntries(noted)))}catch{}}
const hash=t=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return (4294967296*(2097151&b)+(a>>>0)).toString(36)}
// The same photo has the same name and size on every TV, in whatever album it is
const idOf=(name,size)=>hash('f'+name+'|'+size),songId=k=>hash('s'+k)
const files=()=>list.flatMap(c=>c.recent?[]:c.files||[c]),songs=()=>musicTV.songs.filter(f=>f instanceof Blob)
const ids=()=>[...files().map(f=>idOf(f.name,f.size)),...songs().map(f=>songId(musicTV.songKey(f)))]
// Games and the pictures on their cards: all of them, not only new ones, because they are few and small
const games=()=>window.tvGames?[...tvGames.dad.mine,...tvGames.carts.mine].map(g=>({id:g.id,w:g.pic?g.pw||1:0,pl:g.pl||null})).sort((a,b)=>a.id<b.id?-1:1):[],gameSig=()=>JSON.stringify([games(),window.tvGames?.gone])
// Hearts: only those that are on here count for the other TV's 'did anything change'
const heartSig=()=>window.favTV?hash(Object.entries(favTV.log).map(([k,x])=>k+x[0]+x[1]).sort().join()):''
async function bytes(l,ask,is){l.say(ask);const parts=[];let h=null,n=0,t=0;for(;;){const x=await l.next('cart');if(!is(x)||x.bad)return null;if(x.h)h=x.h;const b=Uint8Array.from(atob(String(x.b)),c=>c.charCodeAt(0));parts.push(b);n+=b.length;if(n>7e6)return null;if(x.last)break}const u=new Uint8Array(n);for(const p of parts){u.set(p,t);t+=p.length}return {h,u}}
async function play(l,off){
 let got=0,bad=0;l.say({t:'mate-games'});const a=await l.next('mate-games');if(!Array.isArray(a.l)||!window.tvGames)return [0,0];await tvGames.dad.ready
 for(const g of a.l.slice(0,300)){if(off())return [got,bad];const id=String(g.id);if(tvGames.gone.includes(id))continue
  while(tvGames.on&&!off())await new Promise(r=>setTimeout(r,2000));await calm(off)
  if(!tvGames.ownIds.includes(id)){const x=await bytes(l,{t:'cart',give:id},x=>x.give===id);if(!x||!await tvGames.put(id,x.h,x.u).catch(()=>false)){bad++;continue}got++}
  const mine=games().find(x=>x.id===id);if(mine&&g.w>mine.w){const x=await bytes(l,{t:'cart',art:id},x=>x.art===id);if(!x){bad++;continue}let s='';for(let i=0;i<x.u.length;i+=8192)s+=String.fromCharCode(...x.u.subarray(i,i+8192));if(await tvGames.dad.cover(id,btoa(s),g.pl,g.w))bad++;else got++}}
 tvGames.onmates?.();return [got,bad]}
const me=()=>{try{return JSON.parse(localStorage.getItem('family-tv-link'))}catch{return null}},myName=()=>$('tv-name').textContent
// Everything that turns up here is noted with the moment it did, and stays noted when it's deleted. That tells new from old, and keeps deleted things away
function look(){
 const h=heartSig();if(h!==loved){if(loved!==null)ringAt=Date.now()+GAP.calm;loved=h}
 const q=gameSig();if(q!==played){if(played!==null)ringAt=Date.now()+GAP.calm;played=q}
 const n=files().length+songs().length;if(n===count)return;const more=n>count;count=n;if(!more)return;let fresh=0
 for(const i of ids())if(!noted.has(i)){noted.set(i,first&&early?1:Date.now());fresh++}
 if(fresh){keepNoted();if(!(first&&early))ringAt=Date.now()+GAP.calm}
}
async function hello(m){const l=await dial(m,'canMate');if(!m.told){const x=me();l.say({t:'mate-hi',id:x.id,key:x.key,name:myName(),since:m.since});await l.next('mate-hi');m.told=true;keep()}return l}
// Which album here is the one over there? The same one if it ever went from one to the other, otherwise the one with the same name
function home(id,k,a){
 const own=list.filter(c=>c.files&&!c.recent),kind=a.loops?'loops':a.demo?'demo':'',mine=/^tv:([0-9a-f]{10}):s(\d+)$/.exec(a.from||'')
 return kind?own.find(c=>c[kind])||null:a.from&&own.find(c=>c.from===a.from)||own.find(c=>!c.loops&&!c.demo&&c.name===a.name)||own.find(c=>c.from==='tv:'+id.slice(-10)+':'+k)||mine&&me()?.id.endsWith(mine[1])&&own.find(c=>slots.get(c)===+mine[2])||null
}
async function round(m){
 const mine=++run,off=()=>mine!==run||!mates.includes(m);let got_=0,missed=0;const quit=(why,wait)=>{m.why=why;m.next=Date.now()+wait}
 try{
  const l=line=await hello(m);if(off())return;l.say({t:'mate-ask',id:me().id});const a=await l.next('mate-ask');if(off())return
  if(a.film&&!m.waited){/* The other one is showing a video */m.waited=1;return quit('',6e4)}m.waited=0
  if(!a.on){mates=mates.filter(x=>x!==m);keep();return}
  if(a.name)m.name=String(a.name).slice(0,40)
  if(a.sig!==m.sig){
   // Hearts first. A favorite comes along even when it's older than the day the two TVs met
   const loves=new Set();if(a.hearts&&window.favTV){l.say({t:'mate-hearts'});const o=await l.next('mate-hearts');if(off())return;await favTV.merge(o.l);for(const [id,x] of Object.entries(o.l||{}))if(x?.[0]&&favTV.log[id]?.[0])loves.add(id)}
   l.say({t:'shelf'});const s=await l.next('shelf'),want=[],here=new Set(ids()),need=new Set();if(off())return
   // First everything is compared, so the phone can say how many there are
   for(const x of s.list){const got=await open(l,x.k);if(off())return;if(!got)continue;const l2=got.items.filter(i=>{const id=idOf(i.m.name,i.size);if((i.m.added||0)<m.since&&!loves.has(id)||here.has(id)||noted.has(id))return false;here.add(id);return true});if(l2.length)want.push([x.k,got.a,l2])}
   const tunes=s.songs?.n?(await open(l,'songs'))?.items||[]:[];if(off())return
   for(const [,ab] of want)if(Array.isArray(ab.songs)&&!list.some(c=>c.files&&!c.recent&&c.name===ab.name))for(const k of ab.songs)need.add(k)
   const have=new Set(songs().map(musicTV.songKey)),bring=tunes.filter(x=>!have.has(x.key)&&(need.has(x.key)||(x.at||0)>=m.since&&!noted.has(songId(x.key))))
   now={name:m.name,n:0,of:want.reduce((n,w)=>n+w[2].length,0)+bring.length}
   for(const [k,ab,items] of want){
    let fresh=[],big=0;const save=async()=>{if(!fresh.length)return true;const l3=fresh;fresh=[];big=0;if(!await put(k,ab,l3,{c:home(m.id,k,ab),from:ab.from||'tv:'+m.id.slice(-10)+':'+k}))return false;for(const f of l3)noted.set(idOf(f.name,f.size),Date.now());keepNoted();got_+=l3.length;return true}
    for(const x of items){
     await calm(off);if(off())return save();const f=await take(l,k,x);if(off())return save();now.n++;if(!f){missed++;continue}
     const {name,type,light,lightRate,...e}=x.m;for(const q in e)if(e[q]!==undefined&&e[q]!==null)f[q]=e[q];if(x.geo)placesTV.set(f,x.geo);fresh.push(f);big+=f.size
     if((fresh.length>=25||big>15e7)&&!await save())return quit('full',36e5)
    }
    if(!await save())return quit('full',36e5)
   }
   for(const x of bring){await calm(off);if(off())return;if(!await tune(l,x)){missed++;continue}if(off())return;now.n++;noted.set(songId(x.key),Date.now());keepNoted();got_++}
   const [g1,g2]=await play(l,off);if(off())return;got_+=g1;missed+=g2
   if(!missed)m.sig=a.sig
  }
  m.at=Date.now();quit('',missed?6e4:GAP.poll);keep()
  // A third TV may be waiting for these
  if(got_)for(const x of mates)if(x!==m)ring.add(x.id)
 }catch(e){if(!off()){const old=e.message==='old';quit(old?'old':'away',old?12e4:now?15e3:GAP.poll)}}
 finally{if(mine===run){line?.end();line=null;now=null}}
}
async function call(m){let l;try{l=await hello(m);l.say({t:'mate-ring',id:me().id});await l.next('mate-ring')}catch{}finally{l?.end()}}
let working=false
async function tick(){
 look();if(working||!mates.length||!me())return;const t=Date.now()
 if(ringAt&&t>ringAt){ringAt=0;for(const m of mates)ring.add(m.id)}
 working=true;try{
  for(const id of [...ring]){ring.delete(id);const m=mates.find(m=>m.id===id);if(m)await call(m)}
  if(t>next&&!copyHere.busy&&!film()){const m=mates.find(m=>!(m.next>Date.now()));if(m)await round(m)}
 }finally{working=false}
}
Promise.all([remembered,window.tvGames?.dad.ready,window.tvGames?.carts.ready]).then(()=>{setTimeout(()=>early=false,6e4);setInterval(tick,GAP.tick||3000);look()})
for(const m of mates)m.next=0
const drop=id=>{const m=mates.find(m=>m.id===id);if(!m)return;mates=mates.filter(x=>x!==m);keep();if(now||line){run++;line?.end();line=null;now=null}return m}
window.matesTV={idOf,get busy(){return !!now},ids,
 get state(){return {l:mates.map(m=>({id:m.id,name:m.name,at:m.at||0,why:m.why||''})),now}},
 at:k=>noted.get(songId(k))||0,
 // Copying by hand goes first
 rest(){run++;line?.end();line=null;now=null;next=Date.now()+3e4},
 hear(o,l){
  if(!String(o.t).startsWith('mate-'))return false;if(l.far)return true
  if(o.t==='mate-set'){if(!good(o)||o.id===me()?.id)return true;look();early=false
   if(o.on){if(!mates.some(m=>m.id===o.id)&&mates.length<8){mates.push({id:o.id,key:o.key,name:String(o.name||'').slice(0,40),since:Date.now(),told:false,next:0});keep();next=0}}
   else{const m=drop(o.id);if(m)dial(m,'canMate').then(l2=>{l2.say({t:'mate-bye',id:me().id});setTimeout(()=>l2.end(),800)}).catch(()=>{})}}
  if(o.t==='mate-hi'){if(good(o)&&o.id!==me()?.id){look();early=false;const m=mates.find(m=>m.id===o.id);if(m){m.key=o.key;m.told=true}else if(mates.length<8)mates.push({id:o.id,key:o.key,name:String(o.name||'').slice(0,40),since:Math.min(Date.now(),+o.since||Date.now()),told:true,next:0});keep()}l.say({t:'mate-hi'})}
  if(o.t==='mate-bye')drop(o.id)
  if(o.t==='mate-ask')l.say({t:'mate-ask',film:film(),on:mates.some(m=>m.id===o.id),name:myName(),hearts:!!window.favTV,sig:hash(ids().sort().join()+JSON.stringify(games())+heartSig())})
  if(o.t==='mate-hearts')l.say({t:'mate-hearts',l:window.favTV?favTV.log:{}})
  // A phone that was with another TV brings that one's hearts along
  if(o.t==='mate-love'&&window.favTV)favTV.merge(o.l).catch(()=>{})
  if(o.t==='mate-games')l.say({t:'mate-games',l:games()})
  if(o.t==='mate-ring'){const m=mates.find(m=>m.id===o.id);if(m){m.next=0;next=0}l.say({t:'mate-ring'})}
  return true
 }}
})()
