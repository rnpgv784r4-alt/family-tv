// The Demo channel: takes turns between showing off something the TV can do and playing one of your own videos in full
(()=>{
let on=false,own=false,base=null,spot=0,n=0,left=0,look='',capT
const cap=document.createElement('p');cap.id='demoCap';cap.hidden=true;s.append(cap)
const say=t=>{clearTimeout(capT);cap.hidden=!t;cap.textContent=t;if(t)capT=setTimeout(()=>cap.hidden=true,7000)}
const album=()=>list.find(c=>c.demo),home=()=>base&&list.includes(base)?list.indexOf(base):Math.min(spot,list.length+scenes.length-1)
// What there is to show right now. Only pictures put in Demo are used, so nobody's other albums turn up in it
const KEY='family-tv-demo',key=f=>'clip:'+f.name+'|'+f.size
let cfg={off:[],words:'',secs:12};try{cfg={...cfg,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
const SCENE=['Living pictures, for any time of day','Your phone is the remote','Send photos, videos and songs from your phone','Photos and videos stay on this TV'],LOOK=[['spatial','Photos with depth','3D photos'],['collage','Photos that fit together','Collage'],['unpack','Or land in a pile','Pile'],['slide','Or slide in','Slide in'],['unfold','Or unfold','Unfold'],['pop','Or pop in','Pop in']]
const isOff=k=>cfg.off.includes(k)
function plan(){
 const c=album(),clip=l=>{const on=l.filter(f=>!isOff(key(f)));return on},films=clip((c?.files||[]).filter(movieFile)),photos=clip((c?.files||[]).filter(f=>!movieFile(f)))
 let places=scenes.map((x,i)=>({scene:i,id:x.id,text:SCENE[i]||x.name,secs:cfg.secs})).filter(x=>!isOff(x.id))
 let looks=LOOK.filter(l=>!isOff(l[0])&&photos.length>(l[0]==='spatial'?0:1)).map(([look,text],i)=>({file:photos[i%photos.length],look,text,secs:cfg.secs*.75}))
 if(!looks.length&&photos.length)looks=photos.map(file=>({file,look:'single',text:'',secs:cfg.secs*.7}))
 if(!places.length&&!looks.length&&!films.length)places=scenes.map((x,i)=>({scene:i,text:'',secs:cfg.secs}))
 const show=[];for(let i=0;i<Math.max(places.length,looks.length);i++){if(places[i])show.push(places[i]);if(looks[i])show.push(looks[i])}
 const all=[];for(let i=0;i<Math.max(show.length,films.length);i++){if(show.length)all.push(show[i%show.length]);if(films.length)all.push({file:films[i%films.length],look:'single',text:'',secs:Infinity})}
 if(cfg.words&&all[0])all[0]={...all[0],text:cfg.words};return all
}
function go(){
 const l=plan();if(!l.length)return stop();n=(n%l.length+l.length)%l.length;const x=l[n];left=x.secs*1000;look=x.look||'';hold=false;own=true
 try{if(x.file){at=list.indexOf(album());place.set(list[at],list[at].files.indexOf(x.file))}else at=list.length+x.scene;load()}finally{own=false}say(x.text)
}
function start(f){const c=album();if(!on){base=c||list[at]||null;spot=at}else base=c||base;on=true;n=0;if(f)n=Math.max(0,plan().findIndex(x=>x.file===f));go()}
function stop(){if(!on)return;on=false;look='';say('');at=Math.max(0,home())}
setInterval(()=>{if(!on)return;if(s.hidden)return stop();if(!powered||hold||document.hidden)return;left-=250;if(left<=0){n++;go()}},250)
window.demoTV={start,stop,next(d=1){n+=d;go()},
 // Any other channel ends the demo; its own channel starts it
 takes(i){if(own)return false;stop();if(!list[i]?.demo)return false;start();return true},
 isOff:f=>isOff(key(f)),
 // Which parts there are to pick from, and whether each is ticked
 get parts(){const n=(album()?.files||[]).filter(f=>!movieFile(f)).length;return [...scenes.map((x,i)=>({id:x.id,name:x.name,says:SCENE[i],on:!isOff(x.id)})),...LOOK.map(([id,says,name])=>({id,name,says,on:!isOff(id),needs:Math.max(0,(id==='spatial'?1:2)-n)}))]},
 get settings(){return {words:cfg.words,secs:cfg.secs}},
 set(o){if(Array.isArray(o.off))for(const k of o.off.slice(0,300)){const x=typeof k==='number'?album()?.files.find(f=>albumTV.idOf(f)===k):k,y=typeof x==='object'&&x?key(x):x;if(y&&!isOff(y))cfg.off.push(y)}
  if(Array.isArray(o.on)){const l=o.on.map(k=>typeof k==='number'?key(album()?.files.find(f=>albumTV.idOf(f)===k)||{}):k);cfg.off=cfg.off.filter(k=>!l.includes(k))}
  if(typeof o.words==='string')cfg.words=o.words.trim().slice(0,60);if([8,12,20].includes(o.secs))cfg.secs=o.secs;try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch{}},
 get on(){return on},get home(){return home()},get look(){return look},get step(){return n}}
})()
