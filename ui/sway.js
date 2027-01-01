// Pictures side by side move slowly, each in its own way: one comes a little closer while the other drifts. It happens on copies laid over the still pictures,
// moved by the graphics chip alone, so nothing can ever be left empty underneath. Heads stay in view
(()=>{
const TIME=12900,ZOOM=.915,SHY=.96,PAIRS=[['in','left'],['out','right'],['up','in'],['right','out'],['in','down'],['left','up']]
const clip=(x,a,b)=>Math.max(a,Math.min(b,x));let box=null,sight=null,round=0,misfit=0
// Where a window of size q may stand on one side of the picture so that the heads [a,b] stay inside
function room(h,q,i){const most=1-q;if(!h)return i?[most*.2,most*.45]:[most*.15,most*.85];const lo=clip(h[1]-q,0,most),hi=clip(h[0],0,most);return lo<=hi?[lo,hi]:[clip((h[0]+h[1]-q)/2,0,most)].flatMap(x=>[x,x])}
// Answers the part shown at the start and at the end, [left, top, size], as shares of the picture's place
function path(kind,heads){
 const q=heads?ZOOM:SHY,X=room(heads&&[heads[0],heads[2]],q,0),Y=room(heads&&[heads[1],heads[3]],q,1),mid=(r,a,b)=>clip(heads?(a+b)/2-q/2:(r[0]+r[1])/2,r[0],r[1]),mx=mid(X,heads?.[0],heads?.[2]),my=mid(Y,heads?.[1],heads?.[3]),full=[0,0,1],near=[mx,my,q]
 const go={left:[[X[1],my,q],[X[0],my,q]],right:[[X[0],my,q],[X[1],my,q]],up:[[mx,Y[1],q],[mx,Y[0],q]],down:[[mx,Y[0],q],[mx,Y[1],q]]}[kind]
 if(go&&Math.abs(go[0][0]-go[1][0])+Math.abs(go[0][1]-go[1][1])>.022)return go;return kind==='out'||kind==='right'||kind==='down'?[near,full]:[full,near]
}
const css=([x,y,q])=>`scale(${1/q}) translate(${-x*100}%,${-y*100}%)`
// The heads of everyone who matters, as [left, top, right, bottom] in the picture's own place on the screen
function headsAt(l,e,p){
 const sure=l.length?Math.max(...l.map(q=>q.s??1)):0,real=l.filter(q=>q.body||(q.s??1)>=sure-.18),top=Math.max(0,...real.map(q=>q.h)),k=p.to[2]/p.from[2],o=e.fineBox,at=(u,n,i)=>{const v=o?(u-(i?o.y:o.x))/(i?o.h:o.w):u;return (p.to[i]+(v*n-p.from[i])*k-(i?p.y:p.x))/(i?p.h:p.w)}
 const b=real.filter(q=>q.h>=top*.35).map(q=>[at(q.x-q.w*.25,e.naturalWidth,0),at(q.y-q.h*.5,e.naturalHeight,1),at(q.x+q.w*1.25,e.naturalWidth,0),at(q.y+q.h*1.2,e.naturalHeight,1)]).filter(b=>b[2]>.03&&b[0]<.97&&b[3]>.03&&b[1]<.97)
 return b.length?[Math.min(...b.map(b=>b[0])),Math.min(...b.map(b=>b[1])),Math.max(...b.map(b=>b[2])),Math.max(...b.map(b=>b[3]))].map(x=>clip(x,0,1)):null
}
function stop(){sight?.disconnect();sight=null;box?.remove();box=null}
// l: [picture on the screen, its file]. late: they fly in first, so the copies come in softly afterwards
async function start(mine,l,late){
 stop();if(l.length<2||matchMedia('(prefers-reduced-motion: reduce)').matches||parkT)return
 const people=new Map();await Promise.race([Promise.all(l.map(async([,f])=>{if(!people.has(f))people.set(f,null);people.set(f,await peopleTV.find(f).catch(()=>null))})),new Promise(r=>setTimeout(r,late?2500:450))])
 if(mine!==turn)return;if(late)await Promise.all(l.flatMap(([e])=>e.getAnimations()).filter(a=>a.id!=='drift').map(a=>a.finished.catch(()=>{})));if(mine!==turn||s.hidden)return
 // A close-up grows a little as it comes in. Measured halfway, its copy came out too small, and the still picture showed past its edge. So everything is in its place first
 const settle=()=>{for(const [e] of l)for(const a of e.getAnimations())if(a.id!=='drift')try{a.finish()}catch{a.cancel()}};settle()
 const b=document.createElement('div'),moves=PAIRS[round++%PAIRS.length],pics=[];b.id='sway';b.setAttribute('aria-hidden','true')
 for(const [i,[e,f]] of l.entries()){
  if(!e.complete||!e.naturalWidth)return;const p=placed(e),hole=document.createElement('div'),move=document.createElement('div'),k=p.to[2]/p.from[2],d=Math.min(2,devicePixelRatio||1),fine=e.className.includes('close')?crispPart(e,...p.from,p.to[2]*d,p.to[3]*d):null;let pic
  if(fine){pic=document.createElement('canvas');pic.width=fine.width;pic.height=fine.height;pic.getContext('2d').drawImage(fine,0,0)}else{pic=new Image();pic.alt='';pic.src=e.src}
  const w=fine?p.to[2]:e.naturalWidth*k,h=fine?p.to[3]:e.naturalHeight*k,x=p.to[0]-p.x-(fine?0:p.from[0]*k),y=p.to[1]-p.y-(fine?0:p.from[1]*k)
  hole.style.cssText=`left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px`;pic.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px;filter:${p.filter}`;move.append(pic);hole.append(move);b.append(hole)
  const known=people.get(f),heads=known?.length?headsAt(known,e,p):null,[a,z]=path(late?'in':moves[(i+(i>1))%2],heads);move.animate([{transform:css(a)},{transform:css(z)}],{id:'drift',duration:TIME,fill:'both',easing:'cubic-bezier(.35,0,.65,1)'});move.dataset.path=[...a,...z].map(n=>+n.toFixed(3));pics.push([e,pic,e.src,e.style.objectViewBox+e.style.left+e.style.width])
 }
 await Promise.all(pics.map(([,x])=>x.decode?.().catch(()=>{})));if(mine!==turn||s.hidden)return;if(late)b.animate([{opacity:0},{opacity:1}],{duration:700,easing:'ease-out'});$('was').before(b);box=b
 // To be sure: a copy that doesn't lie exactly on its picture is taken away, now or later
 const fits=()=>pics.every(([e],i)=>{const p=placed(e),h=b.children[i].getBoundingClientRect();return Math.max(Math.abs(p.x-h.left),Math.abs(p.y-h.top),Math.abs(p.w-h.width),Math.abs(p.h-h.height))<1.6});for(const t of [0,1200,4000])setTimeout(()=>{if(box===b&&!fits()){stop();misfit++}},t)
 // Colors changed from the phone show here too; anything else about a picture puts the still one back
 sight=new MutationObserver(()=>{for(const [e,x,src,lay] of pics){if(e.src!==src||e.style.objectViewBox+e.style.left+e.style.width!==lay)return stop();const f=getComputedStyle(e).filter;x.style.filter=f}});for(const [e] of pics)sight.observe(e,{attributes:true,attributeFilter:['src','style']})
}
// The last picture stays on the screen until the next one is there, so it has to look the way it did after moving
function draw(g){if(box)for(const h of box.children){const r=h.getBoundingClientRect(),x=h.firstElementChild.firstElementChild,q=x.getBoundingClientRect();if(!q.width)continue;g.save();g.beginPath();g.rect(r.left,r.top,r.width,r.height);g.clip();g.filter=x.style.filter||'none';g.drawImage(x,q.left,q.top,q.width,q.height);g.restore()}}
window.swayTV={start,stop,draw,path,get on(){return !!box},get misfit(){return misfit}}
})()
