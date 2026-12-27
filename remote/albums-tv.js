// TV side of the phone's album screen: small pictures of what's in an album, moving and copying between albums, and trimming videos.
(()=>{
const ids=new WeakMap();let last=0
const idOf=x=>{if(!ids.has(x))ids.set(x,++last);return ids.get(x)}
const channel=id=>list.find(c=>idOf(c)===id),filesIn=id=>id==='singles'?list.filter(c=>!c.files):channel(id)?.files||[]
const small=new WeakMap();let job=Promise.resolve()
const queue=f=>job=job.then(f,f)
function draw(el,w,h,box,cover){
 const c=document.createElement('canvas'),k=cover?Math.max(box/w,box/h):Math.min(box/w,box/h);c.width=cover?box:Math.round(w*k);c.height=cover?box:Math.round(h*k)
 c.getContext('2d').drawImage(el,(c.width-w*k)/2,(c.height-h*k)/2,w*k,h*k);return c.toDataURL('image/jpeg',cover?.6:.7)
}
const until=(el,good,ms=6000)=>new Promise(ok=>{const end=x=>{clearTimeout(t);el.removeEventListener(good,yes);el.removeEventListener('error',no);ok(x)},yes=()=>end(true),no=()=>end(false),t=setTimeout(no,ms);el.addEventListener(good,yes);el.addEventListener('error',no)})
// One hidden player for looking inside videos. It closes by itself, so the tablet isn't left decoding two videos
let film=null,filmTimer
function closeFilm(){clearTimeout(filmTimer);if(!film)return;film.el.removeAttribute('src');film.el.load();URL.revokeObjectURL(film.u);film=null}
async function openFilm(f){
 clearTimeout(filmTimer);filmTimer=setTimeout(()=>queue(closeFilm),20000);if(film?.f===f)return film
 closeFilm();const el=document.createElement('video'),u=URL.createObjectURL(f);el.muted=true;el.playsInline=true;el.preload='auto';film={f,el,u,good:false};const ready=until(el,'loadeddata',12000);el.src=u;film.good=await ready&&el.videoWidth>0&&Number.isFinite(el.duration);return film
}
async function still(f,t,box,cover){
 const x=await openFilm(f);if(!x.good)return ''
 t=Math.max(0,Math.min(x.el.duration-.05,t));if(Math.abs(x.el.currentTime-t)>.01){const there=until(x.el,'seeked');x.el.currentTime=t;if(!await there)return ''}
 return draw(x.el,x.el.videoWidth,x.el.videoHeight,box,cover)
}
async function thumb(f){
 if(small.has(f))return small.get(f);let pic=''
 try{
  if(movieFile(f)){await openFilm(f);pic=await still(f,f.cut?f.cut.from+.1:Math.min(1,(film.el.duration||0)/3),140,true)}
  else{const i=new Image(),u=URL.createObjectURL(f);i.src=u;try{await i.decode();pic=draw(i,i.naturalWidth,i.naturalHeight,140,true)}finally{URL.revokeObjectURL(u)}}
 }catch(e){}
 if(pic)small.set(f,pic);return pic
}
const copyOf=f=>{const c=new File([f],f.name,{type:f.type});if(f.fix)c.fix={...f.fix};if(f.cut)c.cut={...f.cut};return c}
// Puts the picture and the counters right after files came or went
function settle(scene,playing,cur,file){
 if(scene)at=list.length+scenes.indexOf(scene);else{const i=list.indexOf(cur);at=i>=0?i:Math.min(at,list.length+scenes.length-1)}
 if(playing&&!scene&&(!list.includes(cur)||(cur.files&&!cur.files.includes(file))))load()
}
async function shift(o){
 const src=o.from==='singles'?null:channel(o.from),all=filesIn(o.from),files=all.filter(f=>o.files.includes(idOf(f)));if(!files.length)return {ok:false,why:'gone'}
 let to=o.to?channel(o.to):null;if(o.to&&(!to?.files||to===src))return {ok:false,why:'gone'}
 const scene=current(),playing=!s.hidden,cur=list[at],file=cur?.files?cur.files[place.get(cur)||0]:cur
 const old={list,src:src&&[...src.files],to:to&&[...to.files],spot:src&&place.get(src)}
 const fresh=!to;if(fresh){let name=String(o.name||'New album').trim().slice(0,40)||'New album',base=name,n=2;while(list.some(c=>c.name===name))name=base+' '+n++;to={name,look:'collage',files:[]}}
 const add=files.filter(f=>!to.files.some(x=>x.name===f.name&&x.size===f.size)).map(f=>o.copy?copyOf(f):f)
 to.files=[...to.files,...add];let gone=[]
 if(!o.copy){
  if(src){const seen=src.files[place.get(src)||0];src.files=src.files.filter(f=>!files.includes(f));if(!src.files.length)gone=[src];else place.set(src,Math.max(0,src.files.includes(seen)?src.files.indexOf(seen):Math.min(place.get(src)||0,src.files.length-1)))}
  else gone=files
 }
 const mine=list=[...list.filter(c=>!gone.includes(c)),...(fresh?[to]:[])];settle(scene,playing,cur,file)
 await store([src,to].filter(c=>c&&list.includes(c)),gone)
 if(stored)return {ok:true,n:files.length,had:files.length-add.length,name:to.name,copy:!!o.copy}
 if(list===mine){ // no room: put everything back the way it was, which is what is still saved
  const c2=list[at],f2=c2?.files?c2.files[place.get(c2)||0]:c2,sc=current();list=old.list;if(src){src.files=old.src;if(old.spot!==undefined)place.set(src,old.spot)}if(!fresh)to.files=old.to;settle(sc,playing,c2,f2);stored=true;count(', saved')
 }
 return {ok:false,why:'full'}
}
async function cut(o){
 const c=list.find(c=>c.files?c.files.some(f=>idOf(f)===o.f):idOf(c)===o.f),f=c&&(c.files?c.files.find(f=>idOf(f)===o.f):c);if(!f||!movieFile(f))return {ok:false,why:'gone'}
 const before=f.cut;if(o.to-o.from>=.5&&o.from>=0)f.cut={from:+o.from,to:+o.to};else delete f.cut
 small.delete(f);if(!s.hidden&&!isScene()&&list[at]===c&&(!c.files||c.files[place.get(c)||0]===f))load()
 await store(c);if(stored)return {ok:true,cut:f.cut||null};if(before)f.cut=before;else delete f.cut;return {ok:false,why:'full'}
}
let wantFrame=0,wantAlbum=0
window.albumTV={idOf,
 // Returns true when the message was one of ours
 hear(o,line,tell){
  const find=id=>{for(const c of list){const f=c.files?c.files.find(f=>idOf(f)===id):idOf(c)===id?c:null;if(f)return f}}
  if(o.t==='album'){const turn=++wantAlbum;queue(async()=>{if(turn!==wantAlbum)return;const l=filesIn(o.id),items=[];for(const f of l.slice(o.at,o.at+4))items.push({f:idOf(f),name:f.name,movie:movieFile(f),cut:f.cut||null,pic:await thumb(f)});line.say({t:'album',id:o.id,at:o.at,total:l.length,items})});return true}
  if(o.t==='album-done'){wantAlbum++;wantFrame++;queue(closeFilm);return true}
  if(o.t==='film'){const f=find(o.f),turn=++wantFrame;queue(async()=>{if(turn!==wantFrame)return;if(!f||!(await openFilm(f)).good)return line.say({t:'film',f:o.f,bad:true});line.say({t:'film',f:o.f,len:film.el.duration,cut:f.cut||null})});return true}
  if(o.t==='frame'){const f=find(o.f),turn=++wantFrame;queue(async()=>{if(f&&turn===wantFrame)line.say({t:'frame',f:o.f,at:o.at,pic:await still(f,o.at,420,false)})});return true}
  if(o.t==='shift'){shift({...o,files:[].concat(o.files||[])}).catch(()=>({ok:false})).then(r=>{tell?.();line.say({t:'shifted',...r})});return true}
  if(o.t==='cut'){cut(o).catch(()=>({ok:false})).then(r=>line.say({t:'cut',f:o.f,...r}));return true}
  if(o.t==='show-file'){const i=list.findIndex(c=>c.files?c.files.some(f=>idOf(f)===o.f):idOf(c)===o.f);if(i>=0){const c=list[i];if(c.files){place.set(c,c.files.findIndex(f=>idOf(f)===o.f));shown.get(c)?.clear()}if(!powered)power(true);s.hidden?startChannel(i):show(i)}return true}
 }}
})()
