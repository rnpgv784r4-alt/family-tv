// Small pictures of what the TV shows, for the phone: the screen itself, and a cover for every album. They go straight to the phone, nowhere else
(()=>{
const watchers=new Set(),W=384,c=document.createElement('canvas');let timer,sent='',seen='',steady=0,filmAt=0,busy=false
const part=(el,w,h)=>{const m=/inset\(([\d.]+)% ([\d.]+)% ([\d.]+)% ([\d.]+)%\)/.exec(el.style.objectViewBox||'');return m?[m[4]/100*w,m[1]/100*h,w*(1-m[4]/100-m[2]/100),h*(1-m[1]/100-m[3]/100)]:[0,0,w,h]}
function put(g,el,k){
 const r=el.getBoundingClientRect(),w=el.videoWidth||el.naturalWidth||el.width,h=el.videoHeight||el.naturalHeight||el.height;if(!w||!h||!r.width||getComputedStyle(el).visibility==='hidden'&&!(el.tagName==='IMG'&&s.classList.contains('flat')))return
 let [x,y,a,b]=part(el,w,h);const fit=getComputedStyle(el).objectFit,shape=r.width/r.height;let X=r.left,Y=r.top,R=r.width,B=r.height
 if(fit==='contain'){const z=Math.min(R/a,B/b);X+=(R-a*z)/2;Y+=(B-b*z)/2;R=a*z;B=b*z}
 else if(a/b>shape){const n=b*shape;x+=(a-n)/2;a=n}else{const n=a/shape;y+=(b-n)*.4;b=n}
 const look=getComputedStyle(el).filter;g.filter=look&&look!=='none'?look:'none'
 try{g.drawImage(el,x,y,a,b,X*k,Y*k,R*k,B*k)}catch{}g.filter='none'
}
const kind=()=>s.hidden?'menu':!powered?'off':isScene()?'scene':v.hidden?'photo':'video'
function sign(){const k=kind();return JSON.stringify(k==='photo'||k==='video'?[k,at,url,[...$('wall').children].map(e=>e.src||e.className),$('info').hidden,s.classList.contains('direct')]:[k,at])}
async function shoot(){
 const k=kind(),say=o=>{for(const l of watchers)if(l.open&&l.ok)l.say(o)};if(k==='menu'||k==='off'||k==='scene')return say({t:'shot',kind:k,scene:k==='scene'?current().id:undefined})
 const z=W/innerWidth;c.width=W;c.height=Math.round(innerHeight*z);const g=c.getContext('2d');g.fillStyle='#14110e';g.fillRect(0,0,c.width,c.height)
 if(!$('haze').hidden){g.globalAlpha=.45;put(g,$('haze'),z);g.globalAlpha=1}
 for(const e of [k==='video'?v:img,...$('wall').children])put(g,e,z)
 const i=$('info');if(!i.hidden&&getComputedStyle(i).visibility!=='hidden'){const r=i.getBoundingClientRect();g.fillStyle='#211b15';g.fillRect(r.left*z,r.top*z,r.width*z,r.height*z);g.fillStyle='#e8ce93';g.font='600 '+Math.round(Math.min(46,r.width*z*.24))+'px "DM Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}).replace(/ ?[AP]M/i,''),(r.left+r.width/2)*z,(r.top+r.height/2)*z)}
 const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.72));if(!b)return
 const pic=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});if(sign()===seen)say({t:'shot',kind:k,pic})
}
// Looks twice a second for a change, and waits until the new picture has settled. A video gets a fresh still now and then, not a live feed, so the tablet can keep it smooth
async function look(){
 for(const l of watchers)if(!l.open)watchers.delete(l);if(!watchers.size){clearInterval(timer);timer=0;return}
 if(busy)return;const now=sign();if(now!==seen){seen=now;steady=0;return}
 if(++steady<(kind()==='photo'?2:3)||s.classList.contains('settling')||kind()==='video'&&v.readyState<2)return
 if(now===sent&&!(kind()==='video'&&!v.paused&&Date.now()-filmAt>10000))return
 busy=true;sent=now;filmAt=Date.now();try{await shoot()}finally{busy=false}
}
const covers=new WeakMap()
async function cover(c){
 const f=c.files?c.files.find(photoFile)||c.files[0]:c;if(!f)return '';if(covers.has(f))return covers.get(f)
 let el,u=URL.createObjectURL(f),pic='';try{
  if(movieFile(f)){el=document.createElement('video');el.muted=true;el.playsInline=true;el.preload='auto';const good=new Promise(r=>{const t=setTimeout(()=>r(false),9000);el.onseeked=()=>{clearTimeout(t);r(true)};el.onloadeddata=()=>el.currentTime=f.cut?f.cut.from+.1:Math.min(1,(el.duration||0)/3);el.onerror=()=>{clearTimeout(t);r(false)}});el.src=u;if(!await good)return ''}
  else{el=new Image();el.src=u;await el.decode()}
  const w=el.videoWidth||el.naturalWidth,h=el.videoHeight||el.naturalHeight,a=document.createElement('canvas');a.width=300;a.height=225;const q=Math.max(300/w,225/h);a.getContext('2d').drawImage(el,(300-w*q)/2,(225-h*q)*.4,w*q,h*q);pic=a.toDataURL('image/jpeg',.7);covers.set(f,pic)
 }catch{}finally{if(movieFile(f)&&el){el.removeAttribute('src');el.load()}URL.revokeObjectURL(u)}
 return pic
}
let turn=Promise.resolve()
window.previewTV={watch(line,on){on?watchers.add(line):watchers.delete(line);sent='';if(on&&!timer)timer=setInterval(look,450)},
 cover(line,id,c){turn=turn.then(async()=>{if(line.open)line.say({t:'cover',id,pic:c?await cover(c):''})}).catch(()=>{})}}
})()
