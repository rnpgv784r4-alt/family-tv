const tau=Math.PI*2, sin=Math.sin,cos=Math.cos
const wrap=a=>((a%360)+540)%360-180
function oval(c,x,y,w,h,color,a=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fill()
}
function line(c,color,r,...points){
 c.strokeStyle=color;c.lineWidth=r;c.lineCap='round';c.lineJoin='round';c.beginPath()
 for(const p of points)c.lineTo(...p)
 c.stroke()
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,'transparent')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
export function sprites(src){
 const art=[]
 for(let i=0;i<6;i++){
  const el=document.createElement('canvas')
  const [x,y,w,h]=[[38,14,441,473],[31,28,445,459],[2,14,496,473],[204,2,111,490],[39,2,405,478],[66,37,382,433]][i]
  el.width=w;el.height=h
  const g=el.getContext('2d',{willReadFrequently:true})
  g.drawImage(src,x+512*(i%3),y+512*Math.floor(i/3),w,h,0,0,w,h)
  const frame=g.getImageData(0,0,w,h),p=frame.data
  for(let j=0;j<p.length;j+=4){
   const m=Math.min(p[j],p[j+2])-p[j+1]
   if(m>32){
    p[j+3]=Math.max(0,255-2.6*(m-32))
    p[j]-=m*.75;p[j+2]-=m*.72
   }
  }
  g.putImageData(frame,0,0);art.push(el)
 }
 return art
}
function fire(c,x,y,r,t,porch){
 c.save();c.translate(x,y);c.scale(r,r)
 oval(c,0,0,1.5,.24,'#18122888')
 glow(c,0,-.26,1.85+.09*sin(t*6),'#ff8a21ad')
 if(porch){
  oval(c,0,-.15,1,.29,'#26171a')
  c.fillStyle='#48242a';c.fillRect(-1,-.48,2,.34)
  oval(c,0,-.48,1,.26,'#100e1a')
  for(let j=-9;j<=9;j++)oval(c,j*.1,-.26,.026,.04,'#ff9d43')
 }else{
  for(let j=0;j<18;j++){
   const a=tau*j/18
   oval(c,.88*cos(a),.19*sin(a)-.05,.22,.12,j%2?'#615568':'#463944',sin(a)*.2)
   oval(c,.88*cos(a),.19*sin(a)-.12,.17,.055,'#b99c96')
  }
 }
 if(porch)c.translate(0,-.37)
 oval(c,0,-.13,.74,.12,'#e55212')
 for(let i=0;i<5;i++){
  const x=.56*cos(i*2.4)
  line(c,'#351f21',.18,[x,-.11],[-x*.23,-.49])
  line(c,'#b85025',.04,[x,-.17],[-x*.23,-.54])
  oval(c,x,-.11,.086,.074,'#75402a')
 }
 c.globalCompositeOperation='lighter'
 for(let i=0;i<11;i++){
  let p=(t*(1.4+i*.035)+i*.618)%1
  let x=.54*sin(i*13.3)+.08*sin(t*5+i)
  let tall=(1-.69*Math.abs(x))*(.52+.69*sin(Math.PI*p))
  const dx=.14*sin(t*6+i)+.11*sin(t*3)
  const g=c.createLinearGradient(0,-.2,0,-.25-tall)
  g.addColorStop(0,'#ffce4aba');g.addColorStop(.48,'#fc5b0e92');g.addColorStop(1,'#d4330010')
  c.fillStyle=g;c.beginPath();c.moveTo(x-.16,-.2)
  c.bezierCurveTo(x-.26,-.63,x+dx+.12,-tall*.78,x+dx,-.25-tall)
  c.bezierCurveTo(x+dx+.18,-tall*.84,x+.24,-.4,x+.09,-.2);c.fill()
 }
 for(let i=0;i<14;i++){
  const p=(i*.32+t*(.42+.01*i))%1
  oval(c,.32*sin(i*5+p*3)+.22*p,-.38-1.36*p,.012,.019,'rgba(255,151,53,'+(1-p)+')')
 }
 c.restore()
}
function deer(c,x,y,s,time,id,dir,walk,grazing){
 c.save();c.translate(x,y);c.scale(s*dir,s)
 oval(c,0,0,46,4,'#48547340')
 const gait=time*tau
 const brown=['#593b37','#754535','#63392a'][id]
 // Hoof contact phase travels backwards relative to the shoulders.
 function leg(front,far,delay){
  const p=(time+delay)%1,k=walk*(p<.6?1-2*p/.6:-cos((p-.6)/.4*Math.PI))
  const lift=p<.6?0:walk*8*sin((p-.6)/.4*Math.PI)
  let hip=front?20:-20,ankle=hip+11*k+(front?0:-3)
  const joint=hip+k*5+(front?lift*.6:-9)
  const color=far?'#40282a':brown
  line(c,color,6,[hip,-40],[joint,-23-lift*.4])
  line(c,color,3.1,[joint,-23-lift*.4],[ankle,-5-lift],[ankle+1,-2-lift])
  oval(c,ankle+1,-2-lift,2.6,1.5,'#281e23')
 }
 leg(true,true,.5);leg(false,true,.77)
 c.save();c.translate(0,walk*sin(2*gait)*1.1)
 const shade=c.createLinearGradient(0,-62,0,-30)
 shade.addColorStop(0,'#ac7653');shade.addColorStop(.7,brown);shade.addColorStop(1,'#c5a279')
 oval(c,0,-45,30,14,shade,-.04);oval(c,-20,-45,12,14,shade)
 oval(c,-31,-45,3.5,9,'#e3ccb3',.32);oval(c,-32,-49,3,8,brown,.45)
 c.save();c.translate(21,-47);c.rotate(-1.05+grazing*2.16+.035*sin(gait))
 c.fillStyle=brown;c.beginPath();c.moveTo(-6,10);c.lineTo(35,4);c.lineTo(36,-4);c.lineTo(-3,-10);c.fill()
 line(c,'#c39977',2,[12,7],[35,3])
 c.translate(35,0);c.rotate(1.3-grazing*1.28)
 oval(c,0,0,8,6,brown);oval(c,8,3,8,3.7,brown,.4)
 oval(c,15,6,2.3,2,'#221b21');oval(c,4,-1,1.3,1.3,'#171118')
 oval(c,-5,-7,2.4,7,brown,-.67+.14*sin(time*5));oval(c,1,-8,2.2,6,brown,.34)
 if(id===0){
  for(let k of [-1,1]){
   line(c,'#42312d',1.6,[-1,-4],[-4+k*6,-14],[-9+k*10,-22])
   line(c,'#42312d',1.3,[-5+k*7,-16],[-4+k*7,-24])
   line(c,'#42312d',1.2,[-2+k*4,-12],[k*4,-17])
  }
 }
 c.restore();c.restore()
 leg(true,false,0);leg(false,false,.27);c.restore()
}
export function outdoors(c,w,h,now,pan,u,v,art,river,porch){
 const t=now*.001,unit=Math.max(h,w*.45),period=unit*8.5
 const X=(a,d=.025)=>w/2+wrap(a-pan)*period/360+u*w*d
 function prop(id,a,y,size,d=.035){
  const image=art[id],height=size*unit,width=image.width/image.height*height,x=X(a,d)
  if(x+width<0||x-width>w)return
  oval(c,x,y,width*.53,height*.05,'#271b2e60')
  c.drawImage(image,x-width/2,y-height,width,height)
 }
 if(porch){
  const base=h*.773+v*h*.03
  let g=c.createLinearGradient(0,base,0,h);g.addColorStop(0,'#4a2e2a');g.addColorStop(1,'#986046')
  c.fillStyle=g;c.fillRect(0,base,w,h-base)
  for(let i=0;i<13;i++)line(c,'#36201ea6',1.4,[0,base+i*i*.002*h],[w,base+i*i*.002*h])
  for(let i=0;i<12;i++){
   const x=X(90+i*15,.08)
   if(Math.abs(wrap(90+i*15-pan))>95)continue
   c.fillStyle='#472621';c.fillRect(x,0,period/24+1,base)
   for(let j=0;j<22;j++)line(c,'#774834',unit*.026,[x,j*unit*.037],[x+period/24,j*unit*.037])
  }
  prop(2,180,base+.015*h,1.14,.08)
  for(const a of [-70,68,127,235])prop(3,a,base,.62,.071)
  for(const a of [-48,43,90,147,214,269]){
   const x=X(a,.074)
   c.fillStyle='#39222a';c.fillRect(x-.036*h,0,h*.072,base)
   c.fillStyle='#815037';c.fillRect(x-.029*h,0,h*.048,base)
  }
  c.fillStyle='#402421';c.fillRect(0,0,w,h*.059)
  for(let i=0;i<120;i++){
   const x=X(i*3,.04)
   if(x<0||x>w)continue
   const y=h*(.069+.037*sin(i*.314)**2)
   line(c,'#311b1d',1.5,[x-period/120,h*(.069+.037*sin((i-1)*.314)**2)],[x,y])
   glow(c,x,y,h*.041,'#ffaf39df');oval(c,x,y,h*.005,h*.008,'#fff2bd')
  }
  prop(4,-27,base+.055*h,.758);prop(4,119,base+.04*h,.74)
  prop(5,33,base+.2*h,.43);prop(5,-65,base+.17*h,.49)
  prop(5,207,base+.18*h,.42)
  fire(c,X(4,.014),base+.166*h,unit*.174,t,true)
 }else{
  for(let i=0;i<3;i++){
   const cycle=36+i*7,q=((t+cycle*[.18,.71,.29][i])%cycle)/cycle
   const dir=q<.5?1:-1,p=(q*2)%1
   const walk=Math.min(1,Math.max(0,(.65-p)*16),p*16)
   const k=Math.min(1,p/.65),a=180+dir*(k-.5)*[53,42,46][i]+(i-1)*6
   const size=h*[.00155,.00194,.00252][i]
   const graze=Math.max(0,Math.min(1,(p-.66)*14,(.98-p)*14))
   deer(c,X(a,.09-i*.019),h*(.738+i*.073+v*.026),size,k*period*[53,42,46][i]/360/(size*36.66),i,dir,walk,graze)
  }
  for(const a of [-48,53,94,255,130,227]){
   const x=X(a,.05)
   if(x<-.3*h||x>w+.3*h)continue
   const tw=h*.88
   c.drawImage(river.pine,836,0,836,941,x-tw/2,-h*.12,tw/2+1,h*1.22)
   c.drawImage(river.pine,0,0,836,941,x,-h*.12,tw/2,h*1.22)
  }

  const shore=X(-7,.012),floor=h*.927+v*h*.012
  if(Math.abs(shore-w/2)<w*1.35){
   c.save();c.translate(shore,floor)
   c.beginPath();c.moveTo(-w*.85,h*.32)
   c.bezierCurveTo(-w*.6,-h*.18,-w*.26,-h*.07,-w*.1,-h*.08)
   c.bezierCurveTo(w*.17,-h*.12,w*.27,-h*.012,w*.43,-h*.018)
   c.lineTo(w*.8,h*.32);c.closePath();c.clip()
   c.drawImage(river.map,240,773,1210,110,-w*.9,-h*.13,w*1.8,h*.34)
   c.restore()
  }
  fire(c,shore,floor,unit*.197,t,false)
 }
}
