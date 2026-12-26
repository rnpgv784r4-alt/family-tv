import {street} from './street.mjs'
import {outdoors,sprites} from './woodland.mjs'
import {glContext} from './gl.js'
import {Pace} from './pace.mjs'
import {Turn,gesture,photoView,Ambient,hands} from './turn.mjs'
const turn=new Turn(),ambient=new Ambient()

const canvas=document.querySelector('canvas'),ctx=glContext(canvas)||canvas.getContext('2d',{alpha:false}),pace=new Pace()
const msg=document.querySelector('output'),depth={value:78},reach={value:50}
const video=document.querySelector('video')
const channel=location.hash.slice(1)
const notify=detail=>parent.postMessage(detail,location.origin)
let x=0,y=0,u=0,v=0,drag=false,mode='demo',tracker,ready=0,last=0,epoch=0,art,woods
let paused=false,disposed=false,raf=0,lastCaption='',previous=0,startAt=0,started=false
const clamp=n=>Math.max(-1,Math.min(1,n))
function resize(){
 const scale=Math.min(1,1024/innerWidth,700/innerHeight)*pace.detail
 canvas.width=Math.round(innerWidth*scale)
 canvas.height=Math.round(innerHeight*scale)
}
resize();addEventListener('resize',resize)
function release(t){
 if(!t)return
 t.stream?.getTracks().forEach(s=>s.stop())
 if(video.srcObject===t.stream)video.srcObject=null
 try{t.pose?.close()}catch{}
 t.pose=null
 if(t.files)URL.revokeObjectURL(t.files.wasm)
}
let notice
function cameraOff(note=''){
 ++epoch;release(tracker);tracker=null;mode='demo';turn.clear();x=y=0
 clearTimeout(notice);msg.value=note
 if(note)notice=setTimeout(()=>msg.value='',5000)
 notify({camera:false})
}
async function camera(){
 if(mode!=='demo'){cameraOff();return}
 if(disposed||paused||document.hidden)return
 const token=++epoch
 mode='loading';msg.value='Allow camera access to track your movement.'
 notify({camera:true})
 let t
 try{
  const {Tracker}=await import('./tracker.js')
  if(epoch!==token)return
  t=tracker=new Tracker(video)
  await t.openCamera()
  if(token!==epoch){release(t);return}
  t.stream.getVideoTracks()[0].onended=()=>{if(token===epoch)cameraOff('Camera stopped. Drag to look around.')}
  await t.load(p=>{if(epoch===token)msg.value='Starting tracker '+Math.round(p*100)+'%'})
  if(token!==epoch){release(t);return}
  mode='live';ready=performance.now()+4000
 }catch(e){
  if(token===epoch)cameraOff('Camera unavailable. Drag to look around or use Slow pan.')
  else release(t)
 }
}
function dispose(){
 if(disposed)return
 disposed=true;cancelAnimationFrame(raf);cameraOff();ambient.stop();ctx.free?.();canvas.width=canvas.height=1
}
window.living={
 dispose,camera,
 pause(value){paused=value;cancelAnimationFrame(raf);if(paused){cameraOff();this.since=performance.now()}else{startAt+=performance.now()-(this.since||performance.now());if(started)raf=requestAnimationFrame(frame)}},
 move(dx,dy,active){if(mode==='demo'){drag=active;x=active?clamp(dx*3):0;y=active?clamp(dy*3):0;if(!active)turn.clear()}},
 pan(){if(ambient.active)ambient.stop();else ambient.active=true;turn.clear()},
 behind(){ambient.stop();turn.clear();turn.yaw=(turn.yaw+180)%360},
 center(){turn.clear();x=y=0;if(tracker){tracker.zero=null;ready=performance.now()+2000}}
}
addEventListener('pagehide',dispose)
function track(now){
 const t=tracker
 if(now-last>60){t.poll(now);last=now}
 if(t.error){cameraOff('Tracking interrupted. You can still drag.');return}
 if(innerHeight>innerWidth){msg.value='Turn sideways';t.zero=null;ready=now+2000;return}
 if(!t.visible(now)){msg.value='Step into view with both shoulders visible';ready=Math.max(ready,now+1300);return}
 if(!t.zero){
 if(now<ready){msg.value='Stand centered • '+Math.ceil((ready-now)/1000);return}
 t.center()
 }
 msg.value=''
 x=clamp((t.head.x-t.zero.x)/.8);y=clamp((t.zero.y-t.head.y)/.28);return now-t.lastSeen<170 && t.lastSeen===t.frames.at(-1)
}


const pine=new Image(),atlas=new Image(),belt=document.createElement('canvas')
pine.src='assets/trees.png';atlas.src='assets/winter.jpg'
const span=1630,H=438
belt.width=span*2;belt.height=H
// Bake one cylindrical texture, joining the two forest margins once.
function bake(atlas,belt){
 const b=belt.getContext('2d')
 b.drawImage(atlas,72,0,span,H,0,0,span,H)
 b.drawImage(atlas,72,444,span,H,span,0,span,H)
 for(let i=0;i<2;i++){
  const join=i*span
  for(let j=-72;j<72;j++){
   const x=(join+j+2*span)%(2*span)
   b.drawImage(atlas,1702+j,(1-i)*444,1,H,x,0,1,H)
   const a=(j+72)/144
   b.globalAlpha=a*a*(3-2*a)
   b.drawImage(atlas,72+j,i*444,1,H,x,0,1,H)
   b.globalAlpha=1
  }
 }
}
const flakes=Array.from({length:150},()=>[Math.random(),Math.random(),Math.random()])
const wrap=a=>((a+540)%360+360)%360-180
function landscape(now,w,h){
 const scale=Math.max(h*1.13/H,w/1010)
 const width=span*2*scale,height=H*scale
 const pan=turn.yaw,px=u*w*.155,py=v*h*.057
 const left=w/2-(.25+pan/360)*width+px,top=(h-height)/2+py
 for(let i=0;i<=1;i++){
  const edge=left+i*width
  if(edge>w||edge+width<0)continue
  ctx.drawImage(belt,edge,top,width+.65,height)
 }
 // A flock glides along the high ridgeline, behind the nearer boughs.
 const phase=now*.000023%1
 ctx.strokeStyle='rgba(44,46,72,'+(.8*Math.min(1,phase*10,(1-phase)*10))+')'
 ctx.lineWidth=Math.max(1,h*.002);ctx.lineCap='round'
 for(let k=0;k<7;k++){
  const side=k%2?1:-1
  const bx=w/2+wrap(126+phase*108-pan)*width/360+px-k*height*.035
  const by=top+height*(.146+.038*Math.sin(phase*7)+side*k*.011+.006*Math.sin(k+now*.001))
  const s=height*(.009+.002*Math.sin(k)),flap=Math.sin(now*.006+k*2)*s*.48
  ctx.beginPath();ctx.moveTo(bx-s,by-flap);ctx.quadraticCurveTo(bx-s*.5,by-flap-2,bx,by);ctx.quadraticCurveTo(bx+s*.5,by-flap-2,bx+s,by-flap);ctx.stroke()
 }
 // Join paired branch cutouts at the trunks. Smaller clusters frame the trail.
 for(const [angle,wide,tall,depth,flip] of [[-43,1.42,1.43,.019,-1],[45,1.36,1.35,.032,1],[136,1.12,1.18,.059,-1],[225,1.22,1.3,.037,1],[90,.76,1.15,.078,1],[270,.8,1.1,.071,-1]]){
  const cx=w/2+wrap(angle-pan)*width/360+u*w*depth
  const tw=height*wide,th=height*tall
  if(cx+tw*.5<0||cx-tw*.5>w)continue
  ctx.save();ctx.translate(cx,(h-th)/2+v*h*depth*.35);ctx.scale(flip,1)
  ctx.drawImage(pine,836,0,836,941,-tw*.5,0,tw*.5+1,th)
  ctx.drawImage(pine,0,0,836,941,0,0,tw*.5,th)
  ctx.restore()
 }
}
function frame(now){
 if(disposed||paused)return
 if(!pace.due(now)){raf=requestAnimationFrame(frame);return}
 if(pace.changed)resize()
 if(ctx.begin){if(!ctx.working){raf=requestAnimationFrame(frame);return}ctx.begin()}
 const live=mode==='live'&&track(now)
 const manual=mode==='demo'&&drag
 const pose=live?hands(tracker.marks,tracker.width,tracker.height):'unknown'
 const limit=180
 ambient.update(now,pose,turn,limit)
 const caption=ambient.active?'Stop pan':'Slow pan'
 if(caption!==lastCaption){lastCaption=caption;notify({caption})}
 const arm=live?gesture(tracker.marks,tracker.width,tracker.height,turn.arm):0
 turn.update(now,x*.8,!!(live||manual)&&!ambient.active&&pose!=="above"&&pose!=="lifting",+reach.value/100,arm)
 if(ambient.active){msg.value="";x=y=0}
 const a=+depth.value/100,blend=1-Math.exp(-(now-previous)/76);previous=now
 u+=(x*a-u)*blend;v+=(y*a-v)*blend
 const w=canvas.width,h=canvas.height

 if(channel==='winter'||!art||(channel==='river'&&!woods))landscape(now,w,h)
 else if(channel==='street')street(ctx,w,h,Math.max(0,now-startAt),turn.yaw,u,v,art)
 else {
  const porch=channel==='porch',ring=porch?belt:woods
  const width=Math.max(h,w*.45)*8.5,height=h*1.12
  const left=w/2-(.25+((turn.yaw+(porch?180:0))%360)/360)*width+u*w*.124
  const top=(h-height)/2+v*h*.05
  for(let i=0;i<=1;i++)ctx.drawImage(ring,left+i*width,top,width+.6,height)
  outdoors(ctx,w,h,now,turn.yaw,u,v,art,{pine,map:riverImage},porch)
 }
 ctx.fillStyle='white'
 if(channel!=='photo')for(const [i,j,z] of flakes){
 const fx=((i+now*.000009+Math.sin(now*.0008+j*50)*.014+u*.11*(1-z)-turn.yaw/90+5)%1)*w
 const fy=((j+now*(.00003+z*.00009)+v*.08*(1-z)+1)%1)*h
 ctx.globalAlpha=.25+z*.52;ctx.beginPath();ctx.arc(fx,fy,.5+z*z*2,0,7);ctx.fill()
 }
 ctx.globalAlpha=1
 if(ambient.progress>0||(turn.side&&turn.progress<1)){
  const cx=ambient.progress?w/2:turn.side>0?w-28:28,cy=ambient.progress?42:h/2
  ctx.lineWidth=3;ctx.strokeStyle='#13263880';ctx.beginPath();ctx.arc(cx,cy,12,0,7);ctx.stroke()
  ctx.strokeStyle='#fff6d9';ctx.beginPath();ctx.arc(cx,cy,12,-Math.PI/2,Math.PI*((ambient.progress||turn.progress)*2-.5));ctx.stroke()
 }
 ctx.flush?.()
 raf=requestAnimationFrame(frame)
}

const scenery=new Image(),riverImage=new Image()
scenery.src='assets/shops.webp';riverImage.src='assets/river.jpg'
const required=channel==='winter'?[pine,atlas]:channel==='river'?[pine,riverImage,scenery]:channel==='porch'?[atlas,scenery]:[scenery,riverImage]
Promise.all(required.map(i=>i.decode())).then(()=>{
 if(disposed)return
 if(required.includes(atlas))bake(atlas,belt)
 if(required.includes(scenery)){art=sprites(scenery);if(required.includes(riverImage))art.forest=riverImage}
 if(channel==='river'){woods=document.createElement('canvas');woods.width=belt.width;woods.height=belt.height;bake(riverImage,woods)}
 startAt=performance.now();started=true
 if(!paused)raf=requestAnimationFrame(frame)
 notify({ready:true})
}).catch(()=>notify({failed:true}))
