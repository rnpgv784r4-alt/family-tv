// Copies albums and songs from one TV to another, straight over the home network. The TV that gets them fetches them itself, so the phone that started it can be put away.
// Nothing changes on the TV they come from. It can stop at any moment (Wi-Fi, a restart, an update) and goes on by itself where it was
(()=>{
const KEY='family-tv-copy',good=o=>/^familytv-[0-9a-f]{24}$/.test(o?.id||'')&&/^[0-9a-f]{32}$/.test(o?.key||'')
const filesOf=k=>k==='singles'?list.filter(c=>!c.files&&!c.recent):list.find(c=>c.files&&!c.recent&&'s'+slots.get(c)===k)?.files||[]
// The same photo has the same name on both TVs, also after a restart. Two exact twins in one album get a number
const named=l=>{const n=new Map();return l.map(f=>{const k=f.name+'|'+f.size+'|'+(f.added||0),i=n.get(k)||0;n.set(k,i+1);return i?k+'#'+i:k})}
const sum=l=>l.reduce((n,f)=>n+(f.size||0),0)

// --- The TV that has the pictures
const mineSongs=()=>musicTV.songs.filter(f=>f instanceof Blob)
async function hand(o,line){
 if(o.t==='shelf'){await remembered;const one=filesOf('singles');line.say({t:'shelf',name:$('tv-name').textContent,songs:{n:mineSongs().length,size:sum(mineSongs())},list:[...list.filter(c=>c.files&&!c.recent&&c.files.length).map(c=>({k:'s'+slots.get(c),name:c.name,n:c.files.length,size:sum(c.files),own:c.songs?.length||0})),...(one.length?[{k:'singles',name:'Single pictures',n:one.length,size:sum(one),own:0}]:[])]});return}
 if(o.t==='shelf-open'){
  if(o.k==='songs'){await creditTV.ready();const l=mineSongs();line.say({t:'shelf-open',k:o.k,ok:true,total:l.length});for(const f of l){const k=musicTV.songKey(f),r=creditTV.raw(k),art=typeof r.art==='string'&&r.art.length<2e5?r.art:null;line.say({t:'shelf-items',k:o.k,l:[{key:k,size:f.size,m:{name:f.name,type:f.type},tag:musicTV.tagOf(f),rest:musicTV.resting(k),at:window.matesTV?.at(k)||0,by:r.by,title:r.name,art}]})}return}
  const c=o.k==='singles'?null:list.find(c=>c.files&&!c.recent&&'s'+slots.get(c)===o.k),l=filesOf(o.k),keys=named(l);if(!l.length)return line.say({t:'shelf-open',k:o.k,ok:false})
  line.say({t:'shelf-open',k:o.k,ok:true,total:l.length,a:{name:c?c.name:'Single pictures',from:c?.from,look:c?.look,glide:c?.glide,songs:c?.songs,loops:c?.loops,demo:c?.demo}})
  for(let i=0;i<l.length;i+=15)line.say({t:'shelf-items',k:o.k,l:l.slice(i,i+15).map((f,j)=>{/* A lighter copy of a video is a file of its own and can't travel in words; the other TV makes one itself if it needs it */const {data,light,lightRate,...m}=pack(f);return {key:keys[i+j],size:f.size,m,geo:placesTV.of(f)||undefined}})});return
 }
 if(o.t==='shelf-take'){
  const l=o.k==='songs'?mineSongs():filesOf(o.k),keys=o.k==='songs'?l.map(musicTV.songKey):named(l),f=l[keys.indexOf(o.key)],mine=line.taking=(line.taking||0)+1;if(!f)return line.say({t:'shelf-none',key:o.key})
  line.say({t:'shelf-file',key:o.key,size:f.size})
  try{for(let i=0;i<f.size;i+=1048576){const p=await f.slice(i,i+1048576).arrayBuffer();line.used=Date.now();for(let j=0;j<p.byteLength;j+=32768){if(line.taking!==mine)return;await line.bytes(p.slice(j,j+32768))}}line.say({t:'shelf-end',key:o.key})}catch{if(line.open)line.say({t:'shelf-none',key:o.key})}
 }
}

// --- The TV that gets them
let job=null,now=null,line=null,run=0,timer,tries=0,moved=Date.now();try{job=JSON.parse(localStorage.getItem(KEY))}catch{}if(job&&!good(job))job=null
const keep=()=>{try{job?localStorage.setItem(KEY,JSON.stringify(job)):localStorage.removeItem(KEY)}catch{}}
// One open line to the other TV. Questions wait for their answer; silence for 45 seconds counts as gone
async function dial(o,needs='canCopy'){
 const l=await familyLink.call(o.id,14000,o.key,9000),box=[];let ring=null,quiet,state=null;const poke=()=>{clearTimeout(quiet);quiet=setTimeout(()=>l.end(),45000)}
 const push=x=>{poke();box.push(x);ring?.();ring=null};l.onbytes=b=>{poke();l.eat?.(b)};l.onclose=()=>{clearTimeout(quiet);push({t:'gone'})}
 l.onwords=x=>{if(x.t==='state'){state=x;poke()}else push(x)}
 l.next=async(...want)=>{for(;;){while(box.length){const x=box.shift();if(x.t==='gone'){box.unshift(x);clearTimeout(quiet);throw Error('gone')}if(want.includes(x.t))return x}await new Promise(r=>ring=r)}}
 poke();l.say({t:'hello',key:o.key,tv:true});const a=await l.next('welcome','no');if(a.t==='no'){l.end();throw Error('no')}
 for(let i=0;!state&&i<50;i++)await new Promise(r=>setTimeout(r,100));if(!state?.[needs]){l.say({t:'do',do:'update'});setTimeout(()=>l.end(),500);throw Error('old')}
 return l
}
const WHY={old:'That TV is getting an update first. Try again in two minutes.',no:'That TV doesn’t know this one. Connect the phone to it once more, then try again.',blocked:'The two TVs can’t reach each other. They have to be on the same router.','tv-off':'That TV can’t be found. Switch it on and open Family TV there.',offline:'No internet right now, and the TVs need it to find each other.',quiet:'That TV isn’t answering yet.',gone:'The line to that TV broke off.'}
const why=e=>WHY[e?.message]||WHY.gone
async function look(o,phone){
 if(!good(o))return;let l;try{l=await dial(o);l.say({t:'shelf'});const s=await l.next('shelf');phone.say({t:'copy-list',id:o.id,ok:true,name:s.name,list:s.list,songs:s.songs})}catch(e){phone.say({t:'copy-list',id:o.id,ok:false,why:why(e)})}finally{l?.end()}
}
async function open(l,k){
 l.say({t:'shelf-open',k});const h=await l.next('shelf-open');if(!h.ok)return null;const items=[];while(items.length<h.total)items.push(...(await l.next('shelf-items')).l);return {a:h.a||{},items}
}
async function take(l,k,x){
 let parts=[],small=[],held=0,size=0,fed=Date.now();/* The other TV can still be talking while the file stands still */const still=setInterval(()=>{if(Date.now()-fed>(window.FAMILY_TV_STILL||4e4))l.end()},2000);l.eat=b=>{small.push(b);held+=b.byteLength;size+=b.byteLength;fed=moved=Date.now();if(now)now.part=size;if(held>4e6){parts.push(new Blob(small));small=[];held=0}}
 l.say({t:'shelf-take',k,key:x.key});try{const a=await l.next('shelf-file','shelf-none');if(a.t==='shelf-none')return null;const z=await l.next('shelf-end','shelf-none');if(z.t==='shelf-none'||size!==x.size)return null;return new File([...parts,...small],x.m.name,{type:x.m.type})}finally{clearInterval(still);l.eat=null;if(now)now.part=0}
}
// The album here that belongs to one over there: brought by this copier, or by the copy button in the other TV's own Settings (copy-tv.js), or sent to both by the same phone
const hash=t=>{let h=5381;for(const c of String(t))h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)}
const home=(k,a)=>{const l=[a.loops?'loops':a.demo?'demo':''].filter(Boolean),own='tv:'+job.id.slice(-10)+':'+k;return list.find(c=>c.files&&!c.recent&&c.from===own)||l.length&&list.find(c=>c[l[0]])||list.find(c=>c.files&&!c.recent&&c.from&&(c.from===a.from||c.from===(k==='singles'?'copy-singles':'copy-'+hash(a.name))))||null}
const EDITS=['fix','cut','zoom','glide','soft','fine','hushed','fav','snd','deep','mood','added']
// Puts what arrived into its album and saves it. False: there is no room, and everything is put back to what was saved
async function put(k,a,fresh,to){
 if(!fresh.length)return true;await remembered;const from=to?to.from:'tv:'+job.id.slice(-10)+':'+k,scene=current(),kind=a.loops?'loops':a.demo?'demo':'';let c=to?to.c:home(k,a);const had=c&&[...c.files],was=list
 if(c){c.files=[...c.files,...fresh];list=[...list]}
 else{let name=String(a.name||'Album').slice(0,40),base=name,n=2;while(list.some(c=>c.name===name))name=base+' '+n++;c={name,look:a.look,from,...(a.glide?{glide:a.glide}:{}),...(Array.isArray(a.songs)?{songs:a.songs}:{}),...(kind?{[kind]:true}:{}),files:fresh};list=[...list,c]}
 if(scene)at=list.length+scenes.indexOf(scene);await store(c);if(stored){await window.oddTV?.fromSaved(fresh).catch(()=>{});return true}
 const sc=current();if(had){c.files=had;list=[...list]}else list=list.filter(x=>x!==c);if(sc)at=list.length+scenes.indexOf(sc);stored=true;count(', saved');return false
}
// One song with all that belongs to it
async function tune(l,x){
 if(!musicTV.songs.some(f=>musicTV.songKey(f)===x.key)){const f=await take(l,'songs',x);if(!f)return false;await musicTV.add([f])}
 if(x.tag)musicTV.tag(x.key,x.tag);if(x.rest)musicTV.rest(x.key,true);if(x.by)creditTV.set(x.key,x.by);if(x.title)creditTV.name(x.key,x.title);if(x.art)await creditTV.cover(x.key,x.art);return true
}
const end=(text,ok)=>{job=null;keep();now={text,ok,over:true};line?.end();line=null}
async function go(){
 clearTimeout(timer);if(!job||now&&!now.over&&now.busy)return;const mine=++run,off=()=>mine!==run||!job;now={busy:true,n:0,of:job.n,size:0,all:job.size,part:0,name:job.name,album:'',note:''};let l,missed=0
 try{
  l=line=await dial(job);if(off())return;now.note='';await remembered
  // An album's own songs come along with it, or it would be silent here
  for(const s of job.albums){
   now.album=s.name;const got=await open(l,s.k);if(off())return;if(!got){now.n+=s.n;now.size+=s.size;continue}
   const c=home(s.k,got.a),there=new Set(named(c?.files||[])),days=new Set((c?.files||[]).filter(f=>f.added>1).map(f=>f.name+'|'+f.added)),wants=new Set(got.items.map(x=>x.key)),keysOf=c?named(c.files):[],loose=(c?.files||[]).filter((f,i)=>!wants.has(keysOf[i]));let fresh=[],big=0,touched=false
   if(Array.isArray(got.a.songs)&&!job.songs)for(const k of got.a.songs)if(!job.pick.includes(k))job.pick.push(k)
   for(const x of got.items){
    // The same one in another quality counts as the same
    if(there.has(x.key)||x.m.added>1&&days.has(x.m.name+'|'+x.m.added)){now.n++;now.size+=x.size;continue}
    // Already here, brought another way and without its changes: then only the changes are needed
    const i=loose.findIndex(f=>f.name===x.m.name&&f.size===x.size);if(i>=0){const f=loose.splice(i,1)[0];for(const k of EDITS)if(x.m[k]!==undefined&&x.m[k]!==null&&(k==='added'||f[k]===undefined))f[k]=x.m[k];if(x.geo)placesTV.set(f,x.geo);touched=true;now.n++;now.size+=x.size;continue}
    const f=await take(l,s.k,x);if(off())return;now.n++;now.size+=x.size;if(!f){missed++;continue}
    const {name,type,light,lightRate,...m}=x.m;for(const k in m)if(m[k]!==undefined&&m[k]!==null)f[k]=m[k];if(x.geo)placesTV.set(f,x.geo);fresh.push(f);big+=f.size
    if(fresh.length>=25||big>15e7){const l2=fresh;fresh=[];big=0;if(!await put(s.k,got.a,l2))return end('This TV is out of room. What was copied so far is saved.',false)}
   }
   if(!await put(s.k,got.a,fresh))return end('This TV is out of room. What was copied so far is saved.',false)
   if(c&&list.includes(c)){if(Array.isArray(got.a.songs)&&!c.songs){c.songs=got.a.songs;touched=true}if(got.a.glide&&!c.glide){c.glide=got.a.glide;touched=true}if(touched)await store(c)}
  }
  if(job.songs||job.pick.length){
   now.album='Songs';const got=await open(l,'songs');if(off())return
   for(const x of got?.items||[]){
    if(!job.songs&&!job.pick.includes(x.key))continue;const ok=await tune(l,x);if(off())return;if(!ok){missed++;continue}if(job.songs){now.n++;now.size+=x.size}
   }
  }
  tries=0;const n=now.n-missed;end(n+(n===1?' file is':' files are')+' on this TV now.'+(missed?' '+missed+' couldn’t be copied.':''),true)
 }catch(e){
  if(off())return;l?.end();const wait=e.message==='old'?90:Math.min(60,5*2**Math.min(4,tries++));now.busy=false;now.note=why(e)+' It keeps trying by itself.';timer=setTimeout(go,wait*1000)
 }finally{if(mine===run&&now)now.busy=false}
}
function begin(o){
 if(!good(o)||!Array.isArray(o.albums))return;const a=o.albums.slice(0,300).map(x=>({k:String(x.k),name:String(x.name).slice(0,60),n:+x.n||0,size:+x.size||0}));if(!a.length&&!o.songs)return
 window.matesTV?.rest();run++;line?.end();now=null;tries=0;moved=Date.now();job={id:o.id,key:o.key,name:String(o.name||'').slice(0,40),albums:a,songs:!!o.songs,pick:[],n:a.reduce((n,x)=>n+x.n,0)+(+o.sn||0),size:a.reduce((n,x)=>n+x.size,0)+(+o.ss||0)};keep();go()
}
window.copyHere={tools:{dial,open,take,tune,put,good},get busy(){return !!(job&&now&&now.busy)},get awake(){return !!job&&Date.now()-moved<18e5},
 get state(){return !now?job?{name:job.name,n:0,of:job.n,p:0}:null:now.over?{over:true,ok:now.ok,text:now.text}:{name:now.name,album:now.album,n:now.n,of:now.of,p:now.all?Math.min(99,Math.floor((now.size+now.part)/now.all*100)):0,note:now.note}},
 hear(o,l){
  if(['shelf','shelf-open','shelf-take'].includes(o.t)){if(!l.far)hand(o,l).catch(()=>{});return true}
  if(o.t==='copy-look'){look(o,l);return true}
  if(o.t==='copy-go'){begin(o);return true}
  if(o.t==='copy-stop'){run++;job=null;keep();line?.end();line=null;clearTimeout(timer);now={over:true,ok:true,text:'Stopped. What was copied so far is saved.'};return true}
  if(o.t==='copy-ok'){if(now?.over)now=null;return true}
 }}
// After a restart it goes on where it was
if(job)remembered.then(()=>timer=setTimeout(go,4000))
})()
