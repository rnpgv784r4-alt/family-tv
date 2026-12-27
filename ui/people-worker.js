// Finds people in a picture, away from the main page so nothing stutters. Everything runs on this device. No picture is sent anywhere.
// Answers with people as fractions of the picture: head {x,y,w,h}, and body {x0,y0,x1,y1} when a body was found.
const at=p=>new URL(p,self.location.href).href,V='../living/vendor/'
// The finder's maker built in a usage report to Google. Block it, and anything else that isn't this app's own files
const own=u=>{const x=new URL(u?.url||u,self.location.href);return x.origin===self.location.origin||x.protocol==='blob:'||x.protocol==='data:'}
const realFetch=self.fetch.bind(self);self.fetch=(u,o)=>own(u)?realFetch(u,o):Promise.reject(new TypeError('blocked'))
const realOpen=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u,...r){if(!own(u))throw new Error('blocked');return realOpen.call(this,m,u,...r)}
let ready
function load(){return ready||=(async()=>{
 const {FaceDetector,PoseLandmarker}=await import(at(V+'vision_bundle.mjs')),files={wasmLoaderPath:at(V+'vision_wasm_internal.js'),wasmBinaryPath:at(V+'vision_wasm_internal.wasm')}
 const face=m=>FaceDetector.createFromOptions(files,{baseOptions:{modelAssetPath:at(V+m),delegate:'CPU'},runningMode:'IMAGE',minDetectionConfidence:.5})
 const near=await face('face_near.tflite'),far=await face('face_far.tflite')
 const pose=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:at(V+'pose_landmarker_lite.task'),delegate:'CPU'},runningMode:'IMAGE',numPoses:5,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5}).catch(()=>null)
 return {near,far,pose}
})()}
const over=(a,b)=>{const w=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),h=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);return w>0&&h>0?w*h/Math.min(a.w*a.h,b.w*b.h):0}
async function find(pic,quick){
 const {near,far,pose}=await load(),W=pic.width,H=pic.height,faces=[]
 const look=(det,x,y,w,h,min)=>{
  const c=new OffscreenCanvas(Math.min(384,Math.round(w)),0|0);const k=c.width/w;c.height=Math.max(1,Math.round(h*k));c.getContext('2d',{willReadFrequently:true}).drawImage(pic,x,y,w,h,0,0,c.width,c.height)
  for(const d of det.detect(c).detections){const b=d.boundingBox,s=d.categories[0].score,px=b.originX/k,py=b.originY/k,pw=b.width/k,ph=b.height/k
   // A face cut by the edge of a piece is left for a neighboring piece
   const inner=x>0&&px<w*.01||y>0&&py<h*.01||x+w<W-1&&px+pw>w*.99||y+h<H-1&&py+ph>h*.99
   if(s>=min&&!inner)faces.push({x:x+px,y:y+py,w:pw,h:ph,s})}
 }
 look(near,0,0,W,H,.55);look(far,0,0,W,H,.55)
 const long=Math.max(W,H),grid=n=>{const side=Math.min(W,H,long/n*1.35),nx=Math.max(1,Math.ceil((W-side)/(side*.7))+1),ny=Math.max(1,Math.ceil((H-side)/(side*.7))+1);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)look(far,nx>1?(W-side)*i/(nx-1):0,ny>1?(H-side)*j/(ny-1):0,Math.min(W,side),Math.min(H,side),n>2?.7:.62)}
 if(!quick){grid(2);grid(3)}
 faces.sort((a,b)=>b.s-a.s);const kept=[];for(const f of faces)if(!kept.some(k=>over(k,f)>.4))kept.push(f)
 const people=kept.map(f=>({x:f.x/W,y:f.y/H,w:f.w/W,h:f.h/H,s:+f.s.toFixed(2)}))
 if(pose){
  const c=new OffscreenCanvas(Math.round(W*Math.min(1,512/long)),Math.round(H*Math.min(1,512/long)));c.getContext('2d',{willReadFrequently:true}).drawImage(pic,0,0,c.width,c.height)
  let r=null;pose.detect(c,x=>{r=x.landmarks.map(l=>l.map(p=>({x:p.x,y:p.y,v:p.visibility??1})))})
  for(const l of r||[]){
   const head=l.slice(0,11).filter(p=>p.v>.5),core=[11,12,23,24].map(i=>l[i]),seen=l.filter(p=>p.v>.5&&p.x>-.05&&p.x<1.05&&p.y>-.05&&p.y<1.05);if(head.length<5||seen.length<9||l[11].v<.5||l[12].v<.5)continue
   const mid=[head.reduce((s,p)=>s+p.x,0)/head.length,head.reduce((s,p)=>s+p.y,0)/head.length],body={x0:Math.min(...seen.map(p=>p.x)),y0:Math.min(...seen.map(p=>p.y)),x1:Math.max(...seen.map(p=>p.x)),y1:Math.max(...seen.map(p=>p.y))}
   const torso=Math.hypot((core[0].x+core[1].x-core[2].x-core[3].x)/2*W,(core[0].y+core[1].y-core[2].y-core[3].y)/2*H),shoulders=Math.hypot((l[11].x-l[12].x)*W,(l[11].y-l[12].y)*H),size=Math.max(torso*.36,shoulders*.45,(Math.max(...head.map(p=>p.x))-Math.min(...head.map(p=>p.x)))*W*1.1)
   const own=people.find(p=>mid[0]>p.x-p.w*.5&&mid[0]<p.x+p.w*1.5&&mid[1]>p.y-p.h*.5&&mid[1]<p.y+p.h*1.5)
   if(own){if(!own.body)own.body=body}else if(size/H<.6)people.push({x:mid[0]-size/2/W,y:mid[1]-size*.6/H,w:size/W,h:size*1.1/H,s:.5,body})
  }
 }
 return people.slice(0,14)
}
let line=Promise.resolve()
onmessage=e=>{const {id,pic,quick}=e.data;line=line.then(async()=>{let people=[],bad='';try{people=await find(pic,quick)}catch(x){bad=String(x?.message||x).slice(0,200)}finally{pic.close?.()}postMessage({id,people,bad})})}
