// Smooth videos. Counts the pictures a video skips on this device. A heavy video that skips gets a lighter copy, made here and kept beside the original
(()=>{
const KEY='family-tv-smooth-1',LONG=1280,SHORT=720,key=f=>f.name+'|'+f.size+(f.light?'|L'+(f.lightRate||0):'')
let notes={};try{notes=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
let t;const keep=()=>{clearTimeout(t);t=setTimeout(()=>{const k=Object.keys(notes);for(const x of k.slice(0,Math.max(0,k.length-800)))delete notes[x];try{localStorage.setItem(KEY,JSON.stringify(notes))}catch{}},1500)}
let last=null,worst=null,v,all=()=>[],ready=()=>{},now=null,base=null,worker=null,job=null,n=0
const able=()=>location.protocol!=='file:'&&!!window.Worker&&'VideoEncoder'in window&&'VideoDecoder'in window
const note=f=>notes[key(f)]||{}
function count(){
 if(!now||!v||v.hidden||v.paused||document.hidden||v.seeking||!v.getVideoPlaybackQuality)return base=null
 const q=v.getVideoPlaybackQuality(),x={t:q.totalVideoFrames,d:q.droppedVideoFrames,at:performance.now()};if(!base||x.t<base.t){base=x;return}
 // The first moments and the moment it starts over always skip a little, so those don't count
 const dt=x.t-base.t,dd=x.d-base.d,secs=(x.at-base.at)/1000;base=x;if(v.currentTime<2.5||secs>4)return
 const k=key(now),o=notes[k]||={};/* What really reached the screen, for the phone's Settings, About and updates */last={name:now.name,fps:Math.max(0,Math.round((dt-dd)/secs)),of:Math.round(dt/secs),W:v.videoWidth,H:v.videoHeight,mb:Math.round(now.size/1e6),secs:Math.round(v.duration)||0,light:!!now.light,tint:getComputedStyle(v).filter!=='none',glass:!!$('glass')?.isConnected,copying:!!window.matesTV?.busy||!!window.copyHere?.busy};worst=!worst||worst.name!==last.name||last.fps/last.of<worst.fps/worst.of?last:worst;o.W=v.videoWidth;o.H=v.videoHeight;o.seen=(o.seen||0)+dt;o.lost=(o.lost||0)+dd;o.secs=+((o.secs||0)+secs).toFixed(1);if(o.seen>4000){o.seen/=2;o.lost/=2;o.secs/=2}keep()
}
const skips=o=>o.secs>=5&&o.seen?o.lost/o.seen:null
const big=o=>o.W*o.H>1920*1088*1.05
// What to make next for this video: nothing, a lighter copy, or a lighter copy with 30 pictures a second
function need(f){const o=note(f),k=skips(o);if(o.bad||f.size>9e8)return null;if(!f.light)return big(o)||k!==null&&k>.03?{fps:0}:null;return !f.lightRate&&k!==null&&k>.05?{fps:30}:null}
function make(f,fps,mine){
 if(job||!able())return false;const id=++n,o=notes[key(f)]||={};job={f,id,part:0,mine};if(!worker){worker=new Worker('ui/smooth/worker.mjs',{type:'module'});worker.onerror=()=>end('gone')}
 worker.onmessage=async e=>{const m=e.data;if(!job||m.id!==job.id)return;if(m.part){job.part=m.part;return}if(m.why)return end(m.why)
  if(m.done.size<2000)return end('empty');const old=[f.light,f.lightRate];f.light=new File([m.done],f.name,{type:'video/mp4'});f.lightRate=fps;job.part=100;const good=await ready(f);if(!good){[f.light,f.lightRate]=old;if(!f.light)delete f.light;return end('full')}job=null;stopWorker()}
 const end=why=>{const j=job;job=null;stopWorker();if(j?.stopped)return;o.bad=why==='full'?'full':'no';keep()}
 worker.postMessage({id,file:f,long:LONG,short:SHORT,fps});return true
}
let rest;const stopWorker=()=>{clearTimeout(rest);rest=setTimeout(()=>{if(!job){worker?.terminate();worker=null}},8000)}
// A paused video still holds that chip, and has to be able to go on at once
const playing=()=>!!window.tvGames?.on||!!now&&v&&!v.hidden&&!document.hidden&&!s.hidden&&powered
setInterval(()=>{count();
 // Making a copy uses the same chip as playing a video, so it waits for photos, a living picture, the menu or picture off. A game needs the whole machine, so it waits then too
 if(job&&!job.mine&&playing()){job.stopped=true;job=null;worker?.terminate();worker=null;return}
 if(!job&&!playing()&&able()){const f=all().find(f=>need(f));if(f)make(f,need(f).fps,false)}},2000)
window.smoothTV={get facts(){const x=worst;return x?x.fps+' of '+x.of+' pictures a second, '+x.W+' x '+x.H+(x.secs?', '+(x.mb*8/x.secs).toFixed(0)+' Mbit':'')+(x.light?', lighter copy':'')+(x.tint?', colors changed':'')+(x.glass?', crisper':'')+(x.copying?', while copying':''):undefined},start(video,files,done){v=video;all=files;ready=done},play(f){now=f;base=null;if(f&&job&&!job.mine){job.stopped=true;job=null;worker?.terminate();worker=null}},drop(){if(job){job.stopped=true;job=null;worker?.terminate();worker=null}},source:f=>f.light||f,
 ask(f){const x=need(f)||(!f.light?{fps:0}:!f.lightRate?{fps:30}:null);if(!x)return false;delete (notes[key(f)]||={}).bad;return make(f,x.fps,true)},
 back(f){delete f.light;delete f.lightRate;(notes[key(f)]||={}).bad='kept'},
 get busy(){return !!job},need,note,
 say(f){const o=note(f),k=skips(o);return {W:o.W||0,H:o.H||0,lost:k===null?null:+(k*100).toFixed(1),light:!!f.light,bad:o.bad||'',able:able(),wants:!!need(f),part:job?.f===f?job.part:null,more:!f.light||!f.lightRate}}}
})()
