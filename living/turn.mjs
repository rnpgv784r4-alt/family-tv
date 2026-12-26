// MediaPipe uses anatomical left/right. The raw front camera is unmirrored.
export function gesture(m,w,h,previous=0){
 if(!m)return 0
 const sure=i=>m[i]&&(m[i].visibility??1)>.6
 if(!sure(11)||!sure(12))return 0
 const span=Math.abs(m[11].x-m[12].x)*w
 if(span<.065*w)return 0
 function raised(i,sign){
  if(!sure(i+2)||!sure(i+4))return false
  const loose=previous===sign
  const a=m[i],b=m[i+2],c=m[i+4]
  const along=p=>(a.x-p.x)*w*sign/span
  const height=p=>Math.abs(p.y-a.y)*h/span
  const depth=p=>Math.abs((p.z??0)-(a.z??0))*w/span
  return along(b)>(loose?.32:.43)&&along(c)>(loose?.8:1.02)&&along(c)-along(b)>.23
    && height(b)<(loose?.47:.32)&&height(c)<(loose?.73:.49)&&depth(c)<(loose?1.45:1.15)
 }
 const left=raised(11,-1),right=raised(12,1)
 return left&&right?2:left?-1:right?1:0
}
export class Turn {
 yaw=0;side=0;progress=0;last=0;arm=0
 clear(){this.side=this.progress=this.arm=0}
 update(now,offset,valid,reach,arm=0){
  const elapsed=now-this.last
  this.last=now
  if(!valid||elapsed>250||arm===2){this.clear();return}
  if(this.arm!==arm){this.clear();this.arm=arm;if(!arm)return}
  const ratio=arm||offset/reach
  if(this.side*ratio<.84){this.side=this.progress=0}
  if(!this.side&&Math.abs(ratio)>=1){this.side=Math.sign(ratio);this.start=now}
  if(!this.side)return
  const held=now-this.start,delay=arm?1000:2000
  this.progress=Math.min(1,held/delay)
  if(held>=delay){
   const speed=23*Math.min(1,(held-delay+30)/650)
   this.yaw=(this.yaw+360+this.side*speed*Math.min(elapsed,80)/1000)%360
  }
 }
}
export function photoView(yaw,full,w,h,iw,ih,lean){
 const width=Math.max(w*1.22,h*1.14*iw/ih,full?w*3.5:0),height=width*ih/iw
 const limit=180*(1-w/width)
 const clamp=v=>Math.max(-limit,Math.min(limit,v))
 const angle=full?yaw:clamp(yaw>180?yaw-360:yaw)
 return {yaw:(angle+360)%360,width,height,left:(w-width)/2-width/360*(full?angle-lean*18*w/width:clamp(angle-lean*18*w/width))}
}

export function hands(m,w,h){
 if(!m||![0,15,16,11,12].every(i=>m[i]&&(m[i].visibility??1)>.6))return 'unknown'
 const span=Math.abs(m[11].x-m[12].x)*w/h
 if(span<.05)return 'unknown'
 const heights=[15,16].map(i=>(m[0].y-m[i].y)/span)
 if(heights.every(d=>d>.43))return 'above'
 if(heights.every(d=>d<0))return 'down'
 return heights.some(d=>d>.3)?'lifting':'other'
}
export class Ambient{
 active=false;armed=true;start=null;last=0;dir=1;progress=0
 stop(){this.active=false;this.start=null;this.progress=0;this.dir=1}
 update(now,pose,turn,limit=180){
  const dt=now-this.last;this.last=now
  if(dt>250||pose!=='above'){this.start=null;this.progress=0}
  if(pose==='down')this.armed=true
  if(this.armed&&pose==='above'){
   this.start??=now;this.progress=(now-this.start)/3000
   if(this.progress>=1){
    this.active=!this.active;this.armed=false;this.start=null;this.progress=0;turn.clear();return
   }
  }
  if(this.active){
   let a=(turn.yaw>180?turn.yaw-360:turn.yaw)+this.dir*4*Math.min(dt,100)/1000
   if(limit<180&&Math.abs(a)>=limit){this.dir=-Math.sign(a);a=-this.dir*limit}
   turn.yaw=(a+360)%360
  }
 }
}
