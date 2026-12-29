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
// The most worthwhile part of a picture without people: where big shapes meet, like mountains, sky and water. Fine texture such as leaves hardly counts.
// d: pixels of a small copy, W x H. main: the picture's own shape
function sceneBox(d,W,H,main,shape){
 const R=2,soft=new Float32Array(W*H*3),E=new Float32Array(W*H);let all=0
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let k=0;k<3;k++){let t=0,n=0;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const a=x+i,b=y+j;if(a<0||b<0||a>=W||b>=H)continue;t+=d[(b*W+a)*4+k];n++}soft[(y*W+x)*3+k]=t/n}
 const dif=(p,q)=>Math.abs(soft[p]-soft[q])+Math.abs(soft[p+1]-soft[q+1])+Math.abs(soft[p+2]-soft[q+2])
 for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const e=dif(((y-2)*W+x)*3,((y+2)*W+x)*3)+.6*dif((y*W+x-2)*3,(y*W+x+2)*3);E[y*W+x]=e;all+=e}
 const mean=all/(W*H)||1,most=Math.min(1,main/shape);let best=null
 for(const s of [.7,.8,.9]){const h=most*s,w=h*shape/main;for(let cy=h/2;cy<=1-h/2+1e-6;cy+=.02)for(let cx=w/2;cx<=1-w/2+1e-6;cx+=.05){
  let t=0,n=0;for(let y=Math.floor((cy-h/2)*H);y<(cy+h/2)*H-.5;y++)for(let x=Math.floor((cx-w/2)*W);x<(cx+w/2)*W-.5;x++){t+=E[y*W+x]||0;n++}
  // The strongest line sits best a third of the way down, or in the middle, not on the edge
  const score=t/n/mean*Math.sqrt(s)-Math.abs(cy-.45)*.5-Math.abs(cx-.5)*.4;if(!best||score>best.score)best={score,cx,cy,h}}}
 return boxAt(best.cx,best.cy,best.h,main,shape)
}
// Which part of a photo the screen shows when the photo fills it. It moves just enough to keep box b in view
function seenPart(main,wide,b){const w=Math.min(1,wide/main),h=Math.min(1,main/wide),at=(s,a,n)=>{let p=(1-s)/2;if(n<=s){p=Math.min(p,a);p=Math.max(p,a+n-s)}else p=a+n/2-s/2;return Math.max(0,Math.min(1-s,p))};return {x:at(w,b.x,b.w),y:at(h,b.y,b.h),w,h}}
// A photo bigger than the screen drifts. This says how far it may go, so that no head is ever cut: [start, end] of the shown part, as fractions of the photo.
// n: how much of the photo the screen shows in that direction. When the heads can't all fit at once, it goes from the first to the last
function keepHeads(people,pw,ph,n,down){
 const free=Math.max(0,1-n),l=people.map(p=>({size:Math.max(p.w*pw,p.h*ph),s:p.s??1,body:!!p.body,a:down?p.y-p.h*.45:p.x-p.w*.22,b:down?p.y+p.h*1.15:p.x+p.w*1.22}));if(!l.length)return [0,free]
 const sure=Math.max(...l.map(q=>q.s)),real=l.filter(q=>q.body||q.s>=sure-.18),top=Math.max(...real.map(q=>q.size)),main=real.filter(q=>q.size>=top*.35),a=Math.max(0,Math.min(...main.map(q=>q.a))),b=Math.min(1,Math.max(...main.map(q=>q.b))),fit=x=>Math.max(0,Math.min(free,x))
 for(const room of [.035,.015,0]){const lo=fit(b+room-n),hi=fit(a-room);if(lo<=hi)return [lo,hi]}
 return [fit(a),fit(b-n)]
}
// A slow pan or zoom over a photo. Answers the part shown at the start and at the end, both in the shape of the screen and always inside the photo.
// o: {kind:'in','out','right','left','down','up', far:1..100}. base: the part placed by hand, if any. Zooming never cuts off a head when they all fit
const GLIDES=['in','out','right','left','down','up']
function glidePath(o,people,pw,ph,wide,base){
 const main=pw/ph,most=Math.min(1,main/wide),far=Math.max(1,Math.min(100,o.far||40))/100,sure=people.length?Math.max(...people.map(p=>p.s??1)):0,real=people.filter(p=>p.body||(p.s??1)>=sure-.18),top=Math.max(0,...real.map(p=>p.h)),l=real.filter(p=>p.h>=top*.35),clip=x=>Math.max(0,Math.min(1,x))
 const heads=l.length?[clip(Math.min(...l.map(p=>p.x-p.w*.25))),clip(Math.min(...l.map(p=>p.y-p.h*.5))),clip(Math.max(...l.map(p=>p.x+p.w*1.25))),clip(Math.max(...l.map(p=>p.y+p.h*1.2)))]:null,cx=heads?(heads[0]+heads[2])/2:base?base.x+base.w/2:.5,cy=heads?(heads[1]+heads[3])/2:base?base.y+base.h/2:.5
 if(o.kind==='in'||o.kind==='out'){
  const big=base?boxAt(base.x+base.w/2,base.y+base.h/2,base.h,main,wide):boxAt(cx,cy,most,main,wide),fits=!!heads&&heads[0]>=big.x-.01&&heads[1]>=big.y-.01&&heads[2]<=big.x+big.w+.01&&heads[3]<=big.y+big.h+.01
  let h=big.h/(1+far*1.2);if(fits)h=Math.min(big.h*.96,Math.max(h,(heads[3]-heads[1])*1.06,(heads[2]-heads[0])*1.06*main/wide))
  const mx=fits||!base?cx:base.x+base.w/2,my=fits||!base?cy:base.y+base.h/2,small=boxAt(mx,my,h,main,wide);small.x=Math.max(big.x,Math.min(big.x+big.w-small.w,small.x));small.y=Math.max(big.y,Math.min(big.y+big.h-small.h,small.y));return o.kind==='in'?[big,small]:[small,big]
 }
 // A pan needs room to travel, so a photo that just fits is brought a little closer
 const side=o.kind==='left'||o.kind==='right',go=.06+far*.5;let h=base?Math.min(base.h,most):most;const w=h*wide/main;if((side?w:h)>1-go)h*=(1-go)/(side?w:h)
 const b=boxAt(cx,cy,h,main,wide),k=side?'x':'y',e=side?b.w:b.h,from=Math.max(0,Math.min(1-e-go,(side?cx:cy)-e/2-go/2)),a={...b,[k]:from},z={...b,[k]:Math.min(1-e,from+go)};return o.kind==='right'||o.kind==='down'?[a,z]:[z,a]
}
root.glidePath=glidePath;root.GLIDES=GLIDES;root.keepHeads=keepHeads;root.seenPart=seenPart;root.closeup=closeup;root.sceneBox=sceneBox;root.zoomAt=zoomAt;root.boxAt=boxAt;root.fullAt=fullAt
})(typeof module==='object'&&module.exports?module.exports:window)
