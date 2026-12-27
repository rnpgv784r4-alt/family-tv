// Chooses the close-up beside a photo. Pure arithmetic, no page access.
// people: heads (and bodies) as fractions of the photo. pw,ph: the photo in pixels. shape: width divided by height of the empty space.
// Returns {x,y,w,h} as fractions, or null when no crop shows people well. No head is ever cut: each one is fully inside or fully outside.
(root=>{
function closeup(people,pw,ph,shape,o={}){
 const most=o.most||.8,least=o.least||240
 // Work in pixels. "all" is the head with hair and chin. "want" adds room above, at the sides and down to the chest
 let l=people.map(p=>{const x=p.x*pw,y=p.y*ph,w=p.w*pw,h=p.h*ph,b=p.body,q={size:Math.max(w,h),cx:x+w/2,cy:y+h/2,all:[x-w*.22,y-h*.45,x+w*1.22,y+h*1.15],want:[x-w*.75,y-h*.75,x+w*1.75,y+h*2.1]}
  if(b){const x0=b.x0*pw,x1=b.x1*pw;q.want[0]=Math.min(q.want[0],Math.max(x0,x-w*1.3));q.want[2]=Math.max(q.want[2],Math.min(x1,x+w*2.3))}
  q.s=p.s??1;q.body=!!b;const fit=r=>[Math.max(0,r[0]),Math.max(0,r[1]),Math.min(pw,r[2]),Math.min(ph,r[3])];q.all=fit(q.all);q.want=fit(q.want);return q})
 if(!l.length)return null
 const sure=Math.max(...l.map(q=>q.s)),real=l.filter(q=>q.body||q.s>=sure-.18),top=Math.max(...real.map(q=>q.size)),main=real.filter(q=>q.size>=top*.42).sort((a,b)=>a.cx-b.cx).slice(0,8)
 const maxH=Math.min(ph,pw/shape),limit=Math.min(maxH,Math.max(ph,pw/Math.max(shape,pw/ph))*most),minH=Math.min(limit,Math.max(least,least/shape))
 const cuts=(r,q)=>{const a=q.all,out=a[2]<=r[0]||a[0]>=r[2]||a[3]<=r[1]||a[1]>=r[3],inn=a[0]>=r[0]-.5&&a[2]<=r[2]+.5&&a[1]>=r[1]-.5&&a[3]<=r[3]+.5;return out?0:inn?2:1}
 let best=null
 for(let i=0;i<main.length;i++)for(let j=i;j<main.length;j++){
  const g=main.slice(i,j+1),u=k=>[Math.min(...g.map(q=>q[k][0])),Math.min(...g.map(q=>q[k][1])),Math.max(...g.map(q=>q[k][2])),Math.max(...g.map(q=>q[k][3]))],a=u('all'),w=u('want')
  const needs=b=>Math.max(b[3]-b[1],(b[2]-b[0])/shape),tight=Math.max(needs(a),minH),nice=Math.max(needs(w),minH);if(tight>limit)continue
  for(let s=0;s<=8;s++){
   const h=Math.min(limit,tight+(Math.min(limit,nice*1.25)-tight)*s/8),wd=h*shape,cx=(a[0]+a[2])/2,eyes=g.reduce((t,q)=>t+q.cy,0)/g.length
   for(const dx of [0,-.08,.08,-.18,.18,-.3,.3])for(const line of [.38,.3,.46,.22,.55]){
    const x=Math.max(0,Math.min(pw-wd,cx-wd/2+dx*wd)),y=Math.max(0,Math.min(ph-h,eyes-line*h)),r=[x,y,x+wd,y+h],state=l.map(q=>cuts(r,q));if(state.includes(1))continue
    const inside=l.filter((q,n)=>state[n]===2&&main.includes(q));if(!g.every(q=>inside.includes(q)))continue
    const biggest=Math.max(...inside.map(q=>q.size)),face=biggest/h
    const cost=(main.length-inside.length)*.5+Math.abs(dx)*1.6+Math.abs(line-.38)*1.2+Math.max(0,.2-face)*4+Math.max(0,face-.42)*3+Math.abs(h-Math.min(limit,nice))/ph*1.2+(top-biggest)/top*.4
    if(!best||cost<best.cost)best={cost,x,y,w:wd,h}
   }
  }
 }
 return best&&{x:best.x/pw,y:best.y/ph,w:best.w/pw,h:best.h/ph}
}
// A box around a middle point, in the asked shape and always inside the picture. main: the picture's own shape
function boxAt(cx,cy,h,main,shape){h=Math.max(.05,Math.min(1,main/shape,h));const w=h*shape/main;return {x:Math.max(0,Math.min(1-w,cx-w/2)),y:Math.max(0,Math.min(1-h,cy-h/2)),w,h}}
// Hand-placed close-ups. points: [{t,x,y,w,h,full}] as fractions of the whole picture file, sorted by t. "full" fills the whole screen from halfway after the point before it to halfway before the next
const nearest=(l,t)=>l.reduce((a,b)=>Math.abs(b.t-t)<Math.abs(a.t-t)?b:a),fullAt=(points,t)=>!!nearest(points,t).full
// Where the box is at time t. It moves steadily from one point to the next, unless one is full screen and the other isn't.
// The answer is in fractions of "cut" (the file without black bars)
function zoomAt(points,t,cut,pw,ph,shape){
 const l=points;let i=l.findIndex(p=>p.t>=t);if(i<0)i=l.length-1;let b=l[i],a=l[Math.max(0,i-1)];if(!a.full!==!b.full)a=b=nearest(l,t);const k=b.t>a.t?Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t))):1,mix=f=>f(a)+(f(b)-f(a))*k
 return boxAt((mix(p=>p.x+p.w/2)-cut.x)/cut.w,(mix(p=>p.y+p.h/2)-cut.y)/cut.h,mix(p=>p.h)/cut.h,pw*cut.w/(ph*cut.h),shape)
}
root.closeup=closeup;root.zoomAt=zoomAt;root.boxAt=boxAt;root.fullAt=fullAt
})(typeof module==='object'&&module.exports?module.exports:window)
