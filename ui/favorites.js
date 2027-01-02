// Favorites: a heart on any photo or video. The album Favorites shows everything with a heart, from all albums. Nothing is copied, so it takes no room, and a change or a deletion counts in both places.
// And the screen saver: which albums it shows. One, several together, or the last album that was on
(()=>{
const key=f=>f.name+'|'+f.size,now=()=>extrasTV.now(),album=()=>list.find(c=>c.recent==='fav'),all=()=>list.flatMap(c=>c.recent?[]:c.files||[c])
function join(c){const scene=current();list=[...list,c];if(scene)at=list.length+scenes.indexOf(scene)}
// Hearts can come from another TV as well, together with their pictures
function tidy(){if(album()||!stored||!all().some(f=>f.fav))return false;const c=makeRecent({recent:'fav'});join(c);store(c);return true}
// Every heart given or taken is written down with its moment, so that TVs in one home can agree: the latest one counts (remote/mates.js)
const LOG='family-tv-hearts';let log={};try{const o=JSON.parse(localStorage.getItem(LOG));if(o&&typeof o==='object'&&!Array.isArray(o))log=o}catch{}
const keepLog=()=>{const l=Object.entries(log);if(l.length>6000)log=Object.fromEntries(l.sort((a,b)=>b[1][1]-a[1][1]).slice(0,5000));try{localStorage.setItem(LOG,JSON.stringify(log))}catch{}},idOfFile=f=>matesTV.idOf(f.name,f.size)
function written(){let more=false;for(const f of all())if(f.fav&&!log[idOfFile(f)]?.[0]){const id=idOfFile(f);if(!log[id]){log[id]=[1,1];more=true}}if(more)keepLog();return log}
// What another TV knows. Changes the hearts here where that one is newer
async function merge(o){
 written();const news=new Map();for(const [id,x] of Object.entries(o||{}).slice(0,6000)){if(!/^[0-9a-z]{1,14}$/.test(id)||!Array.isArray(x)||!Number.isFinite(x[1])||x[1]>Date.now()+864e5)continue;const on=x[0]?1:0;if(!log[id]||x[1]>log[id][1]){log[id]=[on,x[1]];news.set(id,on)}}
 if(!news.size)return;keepLog();for(const on of [1,0]){const l=all().filter(f=>{const q=news.get(idOfFile(f));return q===on&&!!f.fav!==!!on});if(l.length)await heart(l,!!on,true)}
}
async function heart(files,on,told){
 const keys=new Set(files.filter(Boolean).map(key)),l=all().filter(f=>keys.has(key(f)));if(!l.length)return {ok:false,why:'gone'}
 const c=album(),playing=c&&list[at]===c&&!s.hidden&&!isScene(),cur=playing?c.files[place.get(c)||0]:null;for(const f of l)if(on)f.fav=true;else delete f.fav
 if(!told){for(const f of l)log[idOfFile(f)]=[on?1:0,Date.now()];keepLog()}
 if(c){c.at_=0;if(playing){if(!c.files.length)show(at);else place.set(c,Math.max(0,c.files.indexOf(cur)))}}
 const made=!c&&on;if(made)join(makeRecent({recent:'fav'}));await store([...new Set([...l.map(f=>homeOf(null,f)),...(made?[album()]:[])])].filter(Boolean));return {ok:stored,n:keys.size,why:'full'}
}
window.favTV={heart,tidy,merge,get log(){return written()},get on(){return !!now()?.fav},
 // For what is on the screen: takes the heart away when it has one
 async now(){const f=now();if(!f)return null;const on=!f.fav,r=await heart([f],on);if(r.ok)message(on?'♥ Added to Favorites':'Taken out of Favorites');return r}}
// On the television: a small heart when a favorite comes up, with the album's name when Favorites starts. It fades after a few seconds
{const css=document.createElement('style');css.textContent='#favSign{position:fixed;z-index:60;right:5.5%;bottom:8%;display:flex;align-items:center;gap:.5em;padding:.45em .7em;border-radius:2em;background:#0c0b0a99;color:#fff6e4;font:700 clamp(16px,2.1vw,34px)/1 "DM Sans",system-ui,sans-serif;opacity:0;transition:opacity .5s;pointer-events:none}#favSign.on{opacity:1}#favSign svg{width:1.25em;height:1.25em;fill:#e5484d}#favSign span:empty{display:none}';document.head.append(css)
 const b=document.createElement('div');b.id='favSign';b.setAttribute('aria-hidden','true');b.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 20.300C5.200 15.700 3 12.400 3 9a4.800 4.800 0 0 1 9-2.300A4.800 4.800 0 0 1 21 9c0 3.400-2.200 6.700-9 11.300z"/></svg><span></span>';document.body.append(b);let was=null,had=false,inFav=false,off=0
 setInterval(()=>{const on=!s.hidden&&powered&&!isScene()&&!window.tvGames?.on,f=on?now():null,mine=on&&list[at]?.recent==='fav';if(!f){was=null;had=inFav=false;b.classList.remove('on');return}
  const fresh=f!==was,hot=!!f.fav;if(hot&&(fresh||!had||mine&&!inFav)){b.lastChild.textContent=mine&&!inFav?'Favorites':'';b.classList.add('on');clearTimeout(off);off=setTimeout(()=>b.classList.remove('on'),mine&&!inFav?7000:4500)}else if(!hot)b.classList.remove('on');was=f;had=hot;inFav=mine},400)}
// --- The screen saver
const KEY='family-tv-saver-albums';let pick=[];const read=()=>{try{const l=JSON.parse(localStorage.getItem(KEY));pick=Array.isArray(l)?l.filter(x=>typeof x==='string').slice(0,200):[]}catch{pick=[]}};read()
const idOf=c=>c.recent?c.recent==='fav'?'fav':'recent':'s'+slots.get(c),can=c=>c.files&&!c.demo&&c.recent!=='mix'&&(c.recent||slots.has(c))
const choices=()=>{const l=list.filter(can).map(c=>({id:idOf(c),name:c.name,n:c.files.length}));if(!l.some(x=>x.id==='fav'))l.unshift({id:'fav',name:'Favorites',n:0});return l.sort((a,b)=>(b.id==='fav')-(a.id==='fav'))}
const picked=()=>list.filter(c=>can(c)&&pick.includes(idOf(c))&&c.files.length)
const QUIET='family-tv-saver-quiet';let loud_=true;const ears=()=>{try{loud_=localStorage.getItem(QUIET)!=='on'}catch{}return loud_}
window.saverTV={
 get sound(){return ears()},set sound(x){try{x?localStorage.removeItem(QUIET):localStorage.setItem(QUIET,'on')}catch{}if(location.hash==='#saver'&&v.muted===!!x)$('mute').onclick()},
 get state(){if(!window.FamilyTVApp)return undefined;const l=choices();return {sound:ears(),all:l,pick:pick.filter(x=>l.some(c=>c.id===x))}},
 set(l){read();pick=[...new Set((Array.isArray(l)?l:[]).filter(x=>typeof x==='string'))].slice(0,200);try{localStorage.setItem(KEY,JSON.stringify(pick))}catch{}if(location.hash==='#saver')saverTV.go()},
 // Starts with the chosen albums. Answers false when none is chosen or all of them are empty: then it's the last album that was on
 go(){read();const l=picked();list=list.filter(c=>c.recent!=='mix');if(!l.length)return false;let c=l[0];if(l.length>1){c=makeRecent({recent:'mix',look:l.find(x=>x.look)?.look});Object.defineProperty(c,'from_',{value:l,enumerable:false});list=[...list,c]}startChannel(list.indexOf(c));return true}}
setTimeout(tidy,6000);setInterval(tidy,30000)
// On the television itself, in Settings
if(window.FamilyTVApp&&$('saverNote')){
 const css=document.createElement('style');css.textContent='#saverPick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:8px 0 6px}#saverPick button{text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#saverPick button[aria-pressed=true]{outline:2px solid #d5a13f;outline-offset:-4px}';document.head.append(css)
 const box=document.createElement('div');box.innerHTML='<button type="button" id="saverLoud"></button><p class="small" id="saverWhat"></p><div id="saverPick" role="group" aria-labelledby="saverWhat"></div><p class="small">To fill Favorites: while a picture or video is on, hold OK on the TV’s remote, or tap the heart in the phone app.</p>';$('saverNote').after(box);let drew=''
 const draw=()=>{const q=saverTV.state,x=JSON.stringify(q);if(x===drew)return;drew=x;$('saverLoud').textContent=q.sound?'Sound: on':'Sound: off';$('saverLoud').setAttribute('aria-pressed',String(q.sound));$('saverWhat').textContent=q.pick.length?'The screen saver shows '+(q.pick.length>1?'these '+q.pick.length+' albums together.':'this album.'):'The screen saver shows the last album you watched. Or choose one or more:'
  const had=[...$('saverPick').children];if(had.length!==q.all.length||had.some((b,i)=>b.dataset.id!==q.all[i].id))$('saverPick').replaceChildren(...q.all.map(c=>{const b=document.createElement('button');b.type='button';b.dataset.id=c.id;b.onclick=()=>{const p=saverTV.state.pick;saverTV.set(p.includes(c.id)?p.filter(x=>x!==c.id):[...p,c.id]);draw()};return b}))
  q.all.forEach((c,i)=>{const b=$('saverPick').children[i],on=q.pick.includes(c.id);b.setAttribute('aria-pressed',String(on));b.textContent=(on?'✓ ':'')+(c.id==='fav'?'♥ ':'')+c.name+(c.n?' ('+c.n+')':' (empty)')})}
 $('saverLoud').onclick=()=>{saverTV.sound=!saverTV.sound;draw()}
 setInterval(()=>{if(!$('panel-settings').hidden&&$('home-panel').open)draw()},600);draw()}
})()
