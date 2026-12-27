// The Demo channel: takes turns between showing off something the TV can do and playing one of your own videos in full
(()=>{
let on=false,own=false,base=null,spot=0,n=0,left=0,look='',capT
const cap=document.createElement('p');cap.id='demoCap';cap.hidden=true;s.append(cap)
const say=t=>{clearTimeout(capT);cap.hidden=!t;cap.textContent=t;if(t)capT=setTimeout(()=>cap.hidden=true,7000)}
const album=()=>list.find(c=>c.demo),home=()=>base&&list.includes(base)?list.indexOf(base):Math.min(spot,list.length+scenes.length-1)
// What there is to show right now. Only pictures put in Demo are used, so nobody's other albums turn up in it
function plan(){
 const c=album(),films=(c?.files||[]).filter(movieFile),photos=(c?.files||[]).filter(f=>!movieFile(f)),places=scenes.map((x,i)=>({scene:i,text:['Living pictures, for any time of day','Your phone is the remote','Send photos, videos and songs from your phone','Photos and videos stay on this TV'][i]||x.name,secs:12}))
 const looks=photos.length>1?[['spatial','Photos with depth'],['collage','Photos that fit together'],['unpack','Or land in a pile'],['slide','Or slide in'],['unfold','Or unfold'],['pop','Or pop in']].map(([look,text],i)=>({file:photos[i%photos.length],look,text,secs:9})):photos.map(file=>({file,look:'single',text:'',secs:8}))
 const show=[];for(let i=0;i<Math.max(places.length,looks.length);i++){if(places[i])show.push(places[i]);if(looks[i])show.push(looks[i])}
 const all=[];for(let i=0;i<Math.max(show.length,films.length);i++){if(show.length)all.push(show[i%show.length]);if(films.length)all.push({file:films[i%films.length],look:'single',text:'',secs:Infinity})}
 return all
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
 get on(){return on},get home(){return home()},get look(){return look},get step(){return n}}
})()
