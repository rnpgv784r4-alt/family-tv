// More of the phone's wishes: Recents, which loops play, the demo's settings, 3D for one photo, and adding what's on now to Loops or Demo
(()=>{
const id=x=>albumTV.idOf(x),key=f=>f.name+'|'+f.size,now=()=>s.hidden||isScene()||!list[at]?null:list[at].files?list[at].files[place.get(list[at])||0]:list[at]
const find=n=>{for(const c of list){if(c.recent)continue;const f=c.files?c.files.find(f=>id(f)===n):id(c)===n?c:null;if(f)return f}}
async function add(f,to){
 if(!f)return {ok:false,why:'gone'};if(to==='loops'&&!movieFile(f))return {ok:false,why:'photo'};const c=homeOf(null,f);if(!c)return {ok:false,why:'gone'};if(c[to])return {ok:true,had:1}
 return albumTV.shift({from:c.files?id(c):'singles',files:[id(f)],copy:true,[to]:true})
}
// Taking something out of Loops or Demo never deletes the only one there is: that one goes to an album called Other videos
async function drop(f,from){
 const c=list.find(c=>c[from]),other=f&&list.find(x=>x!==c&&!x.recent&&!x.loops&&!x.demo&&x.files?.some(y=>key(y)===key(f)));if(!c||!c.files.includes(f))return {ok:false,why:'gone'};if(!other){const o=list.find(x=>x.files&&!x.recent&&!x.loops&&!x.demo&&x.name==='Other videos'),r=await albumTV.shift({from:id(c),to:o?id(o):0,name:'Other videos',files:[id(f)]});return {...r,put:r.name}}
 return albumTV.shift({from:id(c),to:id(other),files:[id(f)]})
}
// A slow pan or zoom for the photo that's on, or for its whole album
async function glide(o){
 const f=now(),c=list[at];if(!f||!photoFile(f))return {ok:false};const num=(x,a,b,d)=>Math.max(a,Math.min(b,Number.isFinite(+x)?+x:d)),g={kind:GLIDES.includes(o.kind)?o.kind:'none',far:num(o.far,1,100,40),secs:num(o.secs,6,30,12)}
 if(o.all!==undefined&&c.files&&!c.recent){if(o.all){c.glide=g.kind==='none'?undefined:g;for(const x of c.files)delete x.glide}else{delete c.glide;f.glide=g}}else f.glide=g
 if(powered)fillScreen(c,f,false,true);clearTimeout(glideT);await new Promise(r=>glideT=setTimeout(r,500));await store(o.all!==undefined&&!c.recent?c:homeOf(c,f));return {ok:stored}
}
let glideT
async function deep(files,on){const l=files.map(find).filter(f=>f&&photoFile(f));for(const f of l)if(on)f.deep=true;else delete f.deep;if(l.includes(now())&&powered)load();await store([...new Set(l.map(f=>homeOf(null,f)))]);return {ok:stored&&l.length>0}}
function recent(h){h=Math.max(1,Math.min(24*60,Math.round(h)||24));let c=list.find(c=>c.recent>0);if(c){if(c.recent!==h){c.recent=h;store(c)}}else{if(!list.some(c=>!c.files||c.files.length))return null;const scene=current();c=makeRecent({recent:h});list=[...list,c];if(scene)at=list.length+scenes.indexOf(scene);store(c)}return c}
const demo=()=>({t:'demo',...demoTV.settings,parts:demoTV.parts,suggest:suggest()})
let skip=0
// A few videos and photos that aren't in the demo yet, one from each album in turn
function suggest(){
 const c=list.find(c=>c.demo),had=new Set((c?.files||[]).map(key)),fresh=f=>!had.has(key(f))&&!!had.add(key(f)),l=list.filter(x=>x.files&&!x.demo&&!x.recent&&!x.loops).map(x=>({name:x.name,files:[...x.files.filter(movieFile),...x.files.filter(f=>!movieFile(f)).slice(0,6)].filter(fresh)})),out=[]
 for(let i=0;l.some(x=>x.files[i]);i++)for(const x of l)if(x.files[i])out.push({f:id(x.files[i]),name:x.name,movie:movieFile(x.files[i])});if(!out.length)return [];const from=skip*6%out.length;return [...out.slice(from),...out.slice(0,from)].slice(0,6)
}
// Where else the video on now lives: its place in Loops, and the album it came from
function where(){
 const f=now();if(!f)return {};const same=c=>c.files?.find(x=>x===f)||c.files?.find(x=>key(x)===key(f)),l=list.find(c=>c.loops),i=l&&same(l),at_=list[at],home=[at_,...list].find(c=>c&&!c.recent&&!c.loops&&!c.demo&&c.files&&same(c))
 return {inLoops:i?id(i):0,home:home?{id:id(home),f:id(same(home))}:null}
}
window.extrasTV={now,where,recent,
 hear(o,line,tell){
  const back=(p,x)=>{Promise.resolve(p).catch(()=>({ok:false})).then(r=>{tell();line.say({...x,...r})});return true}
  if(o.t==='fav')return back(favTV.heart([].concat(o.files||[]).map(find),!!o.on),{t:'faved',files:o.files||[],on:!!o.on})
  if(o.t==='add')return back(add(o.now?now():find(o.f),o.to==='demo'?'demo':'loops').then(async r=>{if(o.page)setTimeout(()=>line.say(demo()),0);return r}),{t:'added',to:o.to})
  if(o.t==='drop')return back(drop(list.find(c=>c[o.from])?.files.find(f=>id(f)===o.f),o.from==='demo'?'demo':'loops').then(r=>{if(o.page)setTimeout(()=>line.say(demo()),0);return r}),{t:'dropped',from:o.from})
  if(o.t==='glide'){glide(o).then(r=>{tell();line.say({t:'glided',ok:!!r.ok})}).catch(()=>{});tell();return true}
  if(o.t==='deep')return back(deep(o.now?[id(now()||{})]:[].concat(o.files||[]),!!o.on),{t:'deepened',files:o.files||[],on:!!o.on})
  if(o.t==='mood'){const f=now();if(f&&(o.kind===''||moodTV.KINDS.includes(o.kind))){if(o.kind)f.mood=o.kind;else delete f.mood;moodAgain();store(homeOf(list[at],f))}tell();return true}
  if(o.t==='loop-set'){const c=list.find(c=>c.loops);if(c){if(o.files)setLoops(c,c.files.filter(f=>[].concat(o.files).includes(id(f))));if(o.play&&(s.hidden||!powered||list[at]!==c||demoTV.on)){if(!powered)power(true);place.delete(c);const i=list.indexOf(c);s.hidden?startChannel(i):show(i)}else if(o.play&&v.paused)play()}tell();return true}
  if(o.t==='demo-page'){if(o.more)skip++;line.say(demo());return true}
  if(o.t==='demo-set'){demoTV.set(o);line.say(demo());return true}
  if(o.t==='demo-move'){const c=list.find(c=>c.demo),i=c?.files.findIndex(f=>id(f)===o.f)??-1,j=i+(o.d<0?-1:1);if(i>=0&&c.files[j]){const l=[...c.files];[l[i],l[j]]=[l[j],l[i]];c.files=l;store(c)}tell();return true}
  if(o.t==='recent'){const c=recent(o.hours);if(c&&o.play){if(!powered)power(true);place.delete(c);const i=list.indexOf(c);s.hidden?startChannel(i):show(i)}tell();return true}
  if(o.t==='smooth'){const f=find(o.f);if(f){if(o.back){smoothTV.back(f);store(homeOf(null,f));if(now()===f)load()}else smoothTV.ask(f)}tell();return true}
  return false
 }}
})()
