// Three lots make one 24 m repeat. Advancing the camera by one repeat
// reindexes identical geometry. All projections use one fixed eye.
export function phase(ms){return (ms%15000)/15000*24}
export function street(c,w,h,time,yaw,lean,rise,art){
 const a=yaw*Math.PI/180,co=Math.cos(a),si=Math.sin(a)
 const eye=1.62-.32*rise,mid=h*.496+h*rise*.055,center=w*(.5+lean*.115)
 const f=Math.min(w*.63,h*1.12),camX=lean*.75*co,camZ=phase(time)-lean*.75*si
 const fog='#a4aec2'
 function project(x,y,z){
  const dx=x-camX,dz=z-camZ,d=dx*si+dz*co
  return {x:center+(dx*co-dz*si)*f/d,y:mid+(eye-y)*f/d,d,s:f/d}
 }
 function polygon(points,color){
  let prev=points.at(-1),started=false
  c.beginPath()
  const add=([x,y,z])=>{let p=project(x,y,z);if(started)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y);started=true}
  for(const p of points){
   let d=project(...p).d,e=project(...prev).d
   if((d>.24)!=(e>.24))add(p.map((q,i)=>q+(prev[i]-q)*(.24-d)/(e-d)))
   if(d>.24)add(p)
   prev=p
  }
  c.closePath();c.fillStyle=color;c.fill()
 }
 function pool(x,y,rx,ry,rgba){
  if(rx<=0||ry<=0)return
  c.save();c.translate(x,y);c.scale(rx,ry)
  let g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,rgba);g.addColorStop(1,'transparent')
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 const sky=c.createLinearGradient(0,0,0,mid)
 sky.addColorStop(0,'#687e9d');sky.addColorStop(.72,'#eec8c0');sky.addColorStop(1,fog)
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 
 // A misty treeline beyond both rows of shops.
 if(art.forest){
  c.globalAlpha=.63
  const left=w/2-(yaw/90+.5)*w
  for(let i=0;i<6;i++){
   const edge=left+i*w
   if(edge>w||edge+w<0)continue
   c.save();c.translate(edge+(i%2?w:0),0);c.scale(i%2?-1:1,1)
   c.drawImage(art.forest,0,445,1774,333,0,0,w+1,mid)
   c.restore()
  }
  c.globalAlpha=1
 }
 const snow=c.createLinearGradient(0,mid,0,h)
 snow.addColorStop(0,fog);snow.addColorStop(.3,'#cdd4e0');snow.addColorStop(1,'#f5edea')
 c.fillStyle=snow;c.fillRect(0,mid,w,h-mid)
 const lane=c.createLinearGradient(0,mid,0,h)
 lane.addColorStop(0,fog);lane.addColorStop(.24,'#81889a');lane.addColorStop(.75,'#706d78');lane.addColorStop(1,'#9e96a1')
 function band(x1,x2,color){
  polygon([[x1,0,-180],[x1,0,210],[x2,0,210],[x2,0,-180]],color)
 }
 band(-2.35,2.35,lane)
 for(const s of [-1,1]){
  band(s*2.26,s*2.45,'#d8d7df');band(s*2.4,s*2.48,'#b1b3c2')
  band(s*1.05,s*1.24,'#46445730');band(s*1.28,s*1.32,'#d0cfdb3a')
 }
 
 // Scattered flecks in the icy road repeat with the paving.
 for(let tile=-1;tile<=2;tile++){
  for(let i=0;i<174;i++){
   const x=2.33*Math.sin(i*79.82),z=tile*24+i*24/174
   const p=project(x,.005,z)
   if(p.d<.55||p.d>20||p.y>h+5||p.x<0||p.x>w)continue
   c.fillStyle=i%3?'#e8eeff20':'#ffe1a82a'
   c.fillRect(p.x,p.y,Math.min(24,p.s*.084),Math.max(.55,p.s*.006))
  }
 }
 const items=[]
 function enqueue(x,z,r,draw){
  const p=project(x,0,z)
  if(p.d+r<.25||p.d>63||Math.abs((x-camX)*co-(z-camZ)*si)>r*2+Math.max(0,p.d)*w/f)return
  items.push({d:p.d,draw})
 }
 function sprite(id,x,z,size,light=false){
  enqueue(x,z,1,()=>{
   let p=project(x,0,z)
   if(p.d<=.3)return
   const height=p.s*size,image=art[id],width=image.width/image.height*height
   if(p.x+width/2<0||p.x-width/2>w)return
   pool(p.x,p.y,width*.65,height*.045,'#38335288')
   c.drawImage(image,p.x-width/2,p.y-height,width,height)
   if(light)pool(p.x,p.y-height*.825,height*.32,height*.32,'#ffb541bd')
  })
 }
 function house(s,z,k){
  const x=s*5.65,height=[6.7,6.15,6.9][k],r=3.72
  const image=art[k]
  const near=z+(camZ>z?r:-r)*.91
  enqueue(x,z,5,()=>{

   // Inset backing behind the eaves keeps the building solid at oblique angles.
   polygon([[x,0,z-r*.93],[x,height*.62,z-r*.93],[x,height*.62,z+r*.93],[x,0,z+r*.93]],['#657689','#7a4641','#50332c'][k])
   if(Math.abs(camZ-z)>r*.91){
    const back=x+s*5
    polygon([[x,0,near],[x,height*.67,near],[back,height*.67,near],[back,0,near]],['#55667c','#713f42','#533838'][k])
    polygon([[x,height*.65,near],[x+s*2.4,height*.96,near],[back,height*.65,near]],'#464256')
    polygon([[x,height*.67,near],[x+s*2.4,height*.98,near],[back,height*.67,near],[back,height*.64,near],[x+s*2.4,height*.94,near],[x,height*.64,near]],'#dee4ef')
    for(let j=1;j<5;j+=1.65)for(let y of [1,3]){
     const left=x+s*j,right=left+s*.68
     polygon([[left,y,near],[left,y+.92,near],[right,y+.92,near],[right,y,near]],'#e4a266')
     polygon([[left,y+.4,near],[left,y+.48,near],[right,y+.48,near],[right,y+.4,near]],'#402d2b')
    }
   }
   // Adapt strip count to projected width. Endpoints share pixel boundaries.
   const a=project(x,0,z-r),b=project(x,0,z+r)
   const n=Math.min(144,Math.max(12,Math.ceil((a.d*b.d<=0?w:Math.abs(b.x-a.x))/5)))
   const step=2*r/n
   for(let i=0;i<n;i++){
    const p=project(x,0,z-r+i*step),q=project(x,0,z-r+(i+1)*step)
    if(p.d<.15||q.d<.15||Math.max(p.x,q.x)<0||Math.min(p.x,q.x)>w)continue
    const s0=(p.s+q.s)/2
    c.drawImage(image,(s>0?n-1-i:i)*image.width/n,0,image.width/n,image.height,
     Math.min(p.x,q.x),mid+(eye-height)*s0,Math.abs(q.x-p.x)+.8,height*s0+1)
   }
  })
 }
 for(let j=-8;j<=11;j++){
  const z=j*8
  for(const s of [-1,1]){
   const idx=((j+(s===1?1:0))%3+3)%3
   const zz=z+(s===1?1.45:0)
   house(s,zz,idx)
   if(idx!==1)sprite(4,s*4.25,zz-3.27,idx===0?4.4:2.74)
   const p=project(s*2.95,0,zz+1.8)
   if(p.d>1&&p.d<45){
    pool(p.x,p.y,p.s*2,p.s*.43,'#ffb24099')
    const reflection=project(s*1.64,0,zz+1.8)
    if(reflection.d>1)pool(reflection.x,reflection.y,p.s*.45,p.s*1.45,'#ffc3719a')
   }
   sprite(3,s*2.95,zz+1.8,3.23,true)
  }
  if(j%3===0){
   for(let j=0;j<=24;j++){
    const x=(j-12)*.42,y=4.55+.049*x*x
    enqueue(x,z,.25,()=>{
     const p=project(x,y,z),q=project(x+.42,4.55+.049*(x+.42)**2,z)
     if(p.d<.5||q.d<.5)return
     c.strokeStyle='#392f32';c.lineWidth=Math.max(1,p.s*.012);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke()
     pool(p.x,p.y,p.s*.18,p.s*.18,'#ffbf63d9')
     c.fillStyle='#fff1bd';c.beginPath();c.arc(p.x,p.y,Math.max(.85,p.s*.038),0,7);c.fill()
    })
   }
  }
 }
 items.sort((a,b)=>b.d-a.d)
 for(const item of items){c.globalAlpha=Math.min(1,Math.max(0,(61-item.d)/44));item.draw()}
 c.globalAlpha=1
}
