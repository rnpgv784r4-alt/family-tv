// Rock Storm, the big version. The rules are the owner's son's own design: loot boxes in five rarities, four bosses with their own strength and health,
// a power-up for every boss, a time bonus for the last one, and 26,000 as the highest score there is
window.rockStorm=k=>{
const {rand,pick,clamp,text,box,disc,beep,tune,over}=k,TAU=Math.PI*2,H=600,TOP=26000
const LOOT=[['Common',50,'#c9d1d8',45],['Uncommon',100,'#5fd16a',27],['Rare',150,'#4aa8ff',16],['Epic',200,'#b872ff',9],['Legendary',350,'#ffc02e',3]]
const TIMES=[[120,5200],[180,3400],[240,2000],[300,1500]],clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'),nice=n=>n.toLocaleString('en-US')
const BOSS=[
 {name:'Pebble Pete',hp:70,r:88,hurts:1,gift:'Double blaster!'},
 {name:'Frosty Fang',hp:130,r:92,hurts:1,gift:'Shield!'},
 {name:'Magma Max',hp:250,r:100,hurts:2,gift:'Triple blaster!'},
 {name:'The Rock King',hp:1650,r:122,hurts:2}]
const FLY=[50,60,65,65]
const bonus=s=>(TIMES.find(([t])=>s<=t)||[0,0])[1]
const chance=()=>{let n=rand(100);return LOOT.findIndex(l=>(n-=l[3])<0)}
return {name:'Rock Storm',how:'Crack rocks, find loot, beat 4 bosses',pad:'Slide to fly',TOP,LOOT,BOSS,bonus,
 start(){Object.assign(this,{x:140,y:300,s:[],r:[],f:[],e:[],loot:[],pops:[],w:0,z:0,t:0,lives:3,safe:2,stage:0,fly:0,b:null,time:0,next:2+Math.floor(rand(2)),power:0,shield:false,cool:0,sign:null,gift:null,won:0,shake:0,capped:false})
  this.stars=Array.from({length:70},()=>({x:rand(k.W),y:rand(H),k:.3+rand(1)}));this.say('Stage 1','Boss ahead: '+BOSS[0].name,'#2f7d4a')},
 say(a,b,c,l=2.2){this.sign={a,b,c,l}},
 slide(dx,dy){this.x=clamp(this.x+dx,40,k.W-60);this.y=clamp(this.y+dy,78,H-40)},press(){},
 add(n){const s=Math.min(TOP,k.score+n);k.score=s;if(s===TOP&&!this.capped){this.capped=true;this.say('Max score!','26,000. Nobody can beat that.','#c98a12',3);tune(784,988,1175,1568)}},
 pop(x,y,t,c,size=34){this.pops.push({x:clamp(x,150,k.W-170),y:clamp(y,110,H-60),t,c,size,l:1.5})},
 bits(x,y,n,c){for(let i=0;i<n;i++)this.f.push({x,y,a:rand(TAU),v:90+rand(200),l:.35+rand(.35),c:c||(rand(2)>1?'#ffb02e':'#f07a2a')})},
 hurt(n){if(this.safe>0||this.won)return;if(this.shield){this.shield=false;this.cool=10;this.safe=1.2;beep(500,.25,'sine',.25,200);return}
  this.lives=Math.max(0,this.lives-n);this.safe=2.2;this.shake=.35;beep(110,.4,'sawtooth',.3,40);if(!this.lives)over(this.b?this.b.name+' got you':'Ship lost')},
 rock(o={}){const r=o.r||pick([22,34,48]),c=!o.plain&&--this.next<0;if(c)this.next=3+Math.floor(rand(3))
  this.r.push({x:o.x||k.W+60,y:o.y||78+rand(H-120),r:c?Math.max(34,r):r,v:o.v||150+rand(130)+Math.min(130,this.stage*30+this.fly*.7),d:o.d??(rand(1)-.5)*70,a:rand(6),hp:r>40?3:c||r>30?2:1,loot:c?chance():-1})},
 shoot(b,a,v,r=12){this.e.push({x:b.x-b.r*.6,y:b.y+b.r*.15,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r,i:b.i})},
 // Every boss fights in its own way, and each hits harder than the one before
 fight(b,t){
  const aim=Math.atan2(this.y-(b.y+b.r*.15),this.x-(b.x-b.r*.6)),left=b.hp/b.max,mad=b.i===3?left<.34?2:left<.67?1:0:0;if(mad>b.mad){b.mad=mad;this.say(mad===1?'He’s getting angry!':'He’s furious!','','#a5281f',1.6);this.shake=.5;beep(90,.5,'sawtooth',.3,50)}
  b.y=H/2+20+Math.sin(b.t*[.8,1.05,.9,.7+b.mad*.12][b.i])*[150,170,150,130][b.i]
  // Magma Max and the Rock King also charge. They shake first, so there is time to move
  if(b.i>=2&&(b.i===2||b.mad)){b.rush-=t;if(b.rush<=0&&b.rush>-1)b.wob=1;else if(b.rush<=-1&&b.rush>-1.55){b.wob=0;b.x-=t*(b.home-250)/.55}else if(b.rush<=-1.55){b.x+=t*330;if(b.x>=b.home){b.x=b.home;b.rush=b.i===2?6.5:8}}}
  b.z-=t;if(b.z>0||b.wob||b.x<b.home-20)return
  const fan=(n,w,v,r)=>{for(let i=0;i<n;i++)this.shoot(b,aim+(i-(n-1)/2)*w,v,r)};b.n++
  if(b.i===0){b.z=1.6;fan(1,0,240,13)}else if(b.i===1){b.z=1.9;fan(b.n%2?3:2,.36,240,12)}else if(b.i===2){b.z=1.75;b.n%3?fan(3,.32,280,12):fan(6,.36,230,11)}
  else if(b.mad===0){b.z=1.7;b.n%4?fan(3,.32,285,13):this.rock({r:48,x:b.x-90,y:b.y,v:300,plain:true})}
  else if(b.mad===1){b.z=.46;this.shoot(b,Math.PI+Math.sin(b.n*.6)*.85,260,12)}
  else{b.z=1.5;b.n%3?fan(4,.32,300,13):[-1,0,1].forEach(q=>this.rock({r:34,x:b.x-80,y:b.y+q*60,v:310,d:q*70,plain:true}))}
  beep([300,520,200,170][b.i],.1,'square',.09,120)},
 beaten(b){
  this.bits(b.x,b.y,46);this.shake=.7;beep(80,.9,'sawtooth',.35,35);this.e=[];tune(523,659,784,1047)
  if(b.i<3){this.gift={x:b.x,y:b.y,i:b.i,t:0};this.b=null;return}
  const n=bonus(b.t);this.b=null;this.won=3.4;this.time=b.t;this.r=[];this.add(n);this.say('You beat the Rock King!',clock(b.t)+(n?'  ·  Time bonus +'+nice(n):''),'#2f7d4a',3.4);for(let i=0;i<5;i++)setTimeout(()=>this.won&&this.f&&this.bits(150+rand(k.W-300),120+rand(360),18),i*380)},
 unwrap(i){this.power=i+1;this.lives=Math.min(5,this.lives+1);if(i===1)this.shield=true;this.say(BOSS[i].gift,'and one more heart. Next boss: '+BOSS[i+1].name,'#2f7d4a',2.8);this.stage=i+1;this.fly=0;this.w=1.5;tune(659,784,988,1319)},
 step(t){
  this.t+=t;this.safe-=t;this.shake=Math.max(0,this.shake-t);if(this.sign&&(this.sign.l-=t)<=0)this.sign=null
  const h=k.held,v_=430*t;this.slide(((h.right?1:0)-(h.left?1:0))*v_,((h.down?1:0)-(h.up?1:0))*v_);for(const q of this.stars){q.x-=q.k*110*t;if(q.x<0)q.x=k.W}
  if(this.power>1&&!this.shield&&(this.cool-=t)<=0){this.shield=true;beep(700,.15,'sine',.15,1000)}
  if(this.won){this.won-=t;if(this.won<=0){const s=k.score;over(s>=TOP?'Perfect! 26,000':'You beat the Rock King!');return tune(523,659,784,1047,1319)}}
  // Blaster: one, two or three shots at a time
  this.z-=t;if(h.a&&this.z<=0&&!this.won){this.z=this.power>2?.14:.17;const y=this.power>2?[-16,0,16]:this.power?[-10,10]:[0];for(const d of y)this.s.push({x:this.x+34,y:this.y+d,vy:this.power>2?d*3.2:0});beep(900,.06,'square',.08,300)}
  // Rocks on the way to the boss, and a few while it is there
  if(!this.b&&!this.gift&&!this.won){this.fly+=t;if(this.fly>=FLY[this.stage]&&!this.r.length){const q=BOSS[this.stage];this.b={...q,i:this.stage,max:q.hp,x:k.W+190,y:H/2+20,home:k.W-q.r-78,t:0,z:1,n:0,rush:5,mad:0,hit:0,in:true};this.say('Boss: '+q.name,this.stage===3?'Beat him fast for bonus points!':'Strength '+'★'.repeat(this.stage+1)+'☆'.repeat(3-this.stage),'#a5281f',2.6);beep(130,.8,'sawtooth',.25,70)}}
  if((!this.b&&!this.gift&&this.fly<FLY[this.stage]||this.b&&!this.b.in)&&!this.won){this.w-=t;if(this.w<=0){this.w=this.b?3:Math.max(.46,.92-this.stage*.12-this.fly*.004);this.rock(this.b?{r:pick([22,34]),y:pick([95+rand(70),H-60-rand(70)])}:{})}}
  const b=this.b;if(b){b.hit-=t;if(b.in){b.x-=170*t;if(b.x<=b.home){b.x=b.home;b.in=false}}else{b.t+=t;this.fight(b,t);if(this.safe<0&&Math.hypot((b.x-this.x)*.95,b.y-this.y)<b.r+14)this.hurt(b.hurts)}}
  for(const q of this.s){q.x+=900*t;q.y+=q.vy*t;if(b&&!b.in&&!q.off&&Math.hypot(q.x-b.x,q.y-b.y)<b.r+6){q.off=1;b.hit=.07;this.bits(q.x,q.y,1,'#ffe06b');if(--b.hp<=0&&this.b){this.beaten(b);break}}}
  for(const q of this.r){q.x-=q.v*t;q.y=clamp(q.y+q.d*t,70,H-30);q.a+=t}
  for(const q of this.r)for(const p of this.s)if(!p.off&&!q.off&&Math.hypot(p.x-q.x,p.y-q.y)<q.r+8){p.off=1;if(!--q.hp){q.off=1;this.add(q.r>40?50:q.r>30?20:10);beep(150,.18,'sawtooth',.2,50);this.bits(q.x,q.y,8);if(q.loot>=0)this.loot.push({x:q.x,y:q.y,i:q.loot,t:0})}else beep(240,.05)}
  for(const q of this.r)if(!q.off&&this.safe<0&&Math.hypot(q.x-this.x,q.y-this.y)<q.r+16){q.off=1;if(q.loot>=0)this.loot.push({x:q.x,y:q.y,i:q.loot,t:0});this.hurt(1)}
  for(const q of this.e){q.x+=q.vx*t;q.y+=q.vy*t;if(this.safe<0&&Math.hypot((q.x-this.x)*.8,q.y-this.y)<q.r+10){q.off=1;this.hurt(1)}}
  // A box floats free for a moment, then comes to the ship by itself and opens
  for(const q of this.loot){q.t+=t;if(q.t<.45){q.y-=26*t;continue}const a=Math.atan2(this.y-q.y,this.x-q.x),v=Math.min(900,300+q.t*420)*t;q.x+=Math.cos(a)*v;q.y+=Math.sin(a)*v;if(Math.hypot(this.x-q.x,this.y-q.y)<34){q.off=1;const [n,p,c]=LOOT[q.i];this.add(p);this.pop(this.x+90,this.y-46,n+' +'+p,c,q.i===4?52:q.i>2?42:34);this.bits(q.x,q.y,6+q.i*7,c);tune(...[[660],[660,784],[660,784,988],[660,784,988,1175],[784,988,1175,1568,1976]][q.i])}}
  const o=this.gift;if(o){o.t+=t;if(o.t>.7){const a=Math.atan2(this.y-o.y,this.x-o.x),v=Math.min(700,220+o.t*200)*t;o.x+=Math.cos(a)*v;o.y+=Math.sin(a)*v;if(Math.hypot(this.x-o.x,this.y-o.y)<40){this.gift=null;this.bits(o.x,o.y,24,'#ffe06b');this.unwrap(o.i)}}}
  for(const p of this.f){p.x+=Math.cos(p.a)*p.v*t;p.y+=Math.sin(p.a)*p.v*t;p.l-=t}for(const p of this.pops){p.y-=34*t;p.l-=t}
  this.f=this.f.filter(p=>p.l>0);this.pops=this.pops.filter(p=>p.l>0);this.loot=this.loot.filter(q=>!q.off);this.s=this.s.filter(p=>!p.off&&p.x<k.W+20);this.e=this.e.filter(q=>!q.off&&q.x>-30&&q.x<k.W+40&&q.y>-30&&q.y<H+30);this.r=this.r.filter(q=>!q.off&&q.x>-70)},

 hud(score){
  const {words,hearts}=k.look,b=this.b,W=k.W;words('Score '+nice(score),58,38,34,score>=TOP?'#ffc247':undefined,'left');hearts(this.lives)
  if(b){const x=W/2-150,w=300,p=Math.max(0,b.hp/b.max);words(b.name,W/2,25,25);box(x-3,41,w+6,20,10,'#fff1d6');box(x,44,w,14,7,'#3a2030');if(p>0)box(x,44,Math.max(14,w*p),14,7,p>.5?'#57c96b':p>.25?'#ffb02e':'#ff5140')
   if(b.i===3&&!b.in){const n=TIMES.find(([t])=>b.t<=t);words(clock(b.t),W/2,86,34,'#ffc247');words(n?'Before '+clock(n[0])+': +'+nice(n[1]):'No time bonus left',W/2,114,21)}}
  else if(!this.won&&!this.gift)words('Stage '+(this.stage+1)+' of 4',W/2,36,26)
  // In the middle of a fight the message stays small and high up, so it never hides what is flying at you
  const s=this.sign;if(s){const g=k.g,small=!s.b,w=small?380:660,h=small?52:116,y=small?152:b?230:200;g.save();g.globalAlpha=Math.min(1,s.l*4);box(W/2-w/2,y-h/2,w,h,small?18:24,'#1a0f0a');box(W/2-w/2+5,y-h/2+5,w-10,h-10,small?14:20,s.c);words(s.a,W/2,y-(small?-2:16),small?30:Math.min(54,900/s.a.length+14));if(s.b)words(s.b,W/2,y+28,Math.min(29,1080/s.b.length));g.restore()}},
 draw(){
  const g=k.g,L=k.look,{path,line,oval,at,star,eyes,spr}=L;L.still('rocks',()=>L.whole('sky-rocks'),false);for(const q of this.stars)if(q.k>.75)disc(q.x,q.y,q.k*1.500,'#fff1d6aa')
  g.save();if(this.shake)g.translate((rand(2)-1)*14*this.shake,(rand(2)-1)*14*this.shake)
  for(const p of this.s){const t=g.createLinearGradient(p.x-46,0,p.x+12,0);t.addColorStop(0,'#ffb42e00');t.addColorStop(1,'#ffd23f');path(t,[p.x-46,p.y],[p.x+4,p.y-5],[p.x+4,p.y+5]);oval(p.x+4,p.y,11,5,'#ffe06b')}
  const chest=(x,y,c,s=1)=>at(x,y,()=>{box(-19,-13,38,28,5,'#20130c');box(-16,-10,32,22,4,c);box(-16,-10,32,8,4,'#ffffff55');box(-3,-12,6,26,2,'#fff1d6');box(-6,-3,12,9,3,'#20130c');disc(0,1,2.2,'#ffe06b')},0,s)
  const glow=(x,y,r,c)=>{const q=g.createRadialGradient(x,y,2,x,y,r);q.addColorStop(0,c+'aa');q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
  for(const p of this.f)at(p.x,p.y,()=>path(p.c,[-6,-4],[6,-3],[3,6]),p.a+p.l*9)
  for(const q of this.r){if(q.loot>=0)glow(q.x,q.y,q.r*2,LOOT[q.loot][2]);spr(q.r>40?'rock1':q.r>30?'rock3':'rock4',q.x,q.y,q.r*2.300,{r:q.a*.7});if(q.loot>=0)chest(q.x,q.y,LOOT[q.loot][2],1)}
  if(this.b)this.face(this.b)
  for(const q of this.e){const c=[['#fff0c9','#e08a3a'],['#d8f6ff','#4cb9ee'],['#ffe06b','#f0541e'],['#e6c6ff','#8b45dc']][q.i];glow(q.x,q.y,q.r*2.4,c[1]);disc(q.x,q.y,q.r+2,c[1]);disc(q.x-1,q.y-1,q.r*.62,c[0])}
  for(const q of this.loot){glow(q.x,q.y,56+q.i*8,LOOT[q.i][2]);chest(q.x,q.y+Math.sin(q.t*9)*2,LOOT[q.i][2],1.15)}
  if(this.gift){const o=this.gift;glow(o.x,o.y,110,'#ffe06b');for(let i=0;i<8;i++){const a=o.t*1.4+i*TAU/8;line('#ffe06baa',4,[o.x+Math.cos(a)*42,o.y+Math.sin(a)*42],[o.x+Math.cos(a)*62,o.y+Math.sin(a)*62])}chest(o.x,o.y,'#ff8a2e',1.8)}
  if(this.safe<0||this.won||Math.sin(this.t*30)>0){const f=.8+rand(.45);for(const [l,h,c] of [[62,12,'#f0541e'],[46,8,'#ff9a2e'],[30,5,'#ffe98a']])path(c,[this.x-34,this.y-h],[this.x-34,this.y+h],[this.x-34-l*f,this.y]);if(this.power)for(const s of this.power>2?[-1,1]:[-1,1])box(this.x+4,this.y+s*17-3,30,6,3,this.power>2?'#ffc02e':'#dfe6ee');spr('ship',this.x+4,this.y,92)}
  if(this.shield){g.strokeStyle='#8fe3ff';g.lineWidth=4;g.globalAlpha=.55+.25*Math.sin(this.t*5);g.beginPath();g.ellipse(this.x+2,this.y,64,46,0,0,TAU);g.stroke();g.globalAlpha=.12;g.fillStyle='#8fe3ff';g.fill();g.globalAlpha=1}
  for(const p of this.pops){g.globalAlpha=Math.min(1,p.l*2);if(p.size>50)for(let i=0;i<3;i++)star(p.x-150+i*150,p.y-34+Math.sin(this.t*6+i*2)*8,13,p.c);L.words(p.t,p.x,p.y,p.size,p.c);g.globalAlpha=1}
  g.restore()},
 // The bosses: the game's own rocks, grown big, each with a face and something of its own
 face(b){
  const g=k.g,{path,line,oval,at,eyes,spr}=k.look,R=b.r,x=b.x+(b.wob?(rand(2)-1)*7:0),y=b.y,lx=clamp((this.x-x)/300,-1,1),ly=clamp((this.y-y)/200,-1,1),low=b.hp/b.max<.34
  const brow=(c,w,a)=>{for(const s of[-1,1])line(c,w,[x-10+s*46,y-44-a],[x-10+s*13,y-30+a*.4])},mouth=(w,h,c,teeth)=>{const X=x-10,Y=y+30;box(X-w/2,Y,w,h,h*.45,'#2a0f12');box(X-w/2+5,Y+h*.55,w-10,h*.35,h*.17,c);for(let i=0;i<teeth;i++){const q=X-w/2+9+i*(w-18)/(teeth-1);path('#fff6e4',[q-6,Y+1],[q+6,Y+1],[q,Y+h*.45])}}
  if(b.i===0){for(let i=0;i<4;i++){const a=this.t*.9+i*TAU/4;spr('rock4',x+Math.cos(a)*(R+22),y+Math.sin(a)*(R+8),36,{r:a})}spr('rock1',x,y,R*2.35);brow('#2a2220',9,6);eyes(x-10,y-14,17,lx,ly);mouth(52,low?30:18,'#c4574a',3)}
  if(b.i===1){for(let i=0;i<9;i++){const a=-.4+i*TAU/9,c=Math.cos(a),s=Math.sin(a);path(i%2?'#9fe4ff':'#5cc3f2',[x+c*R*.8-s*17,y+s*R*.8+c*17],[x+c*R*.8+s*17,y+s*R*.8-c*17],[x+c*(R+38),y+s*(R+38)])}spr('rock3',x,y,R*2.3,{tint:'#7fd8ff8c'});path('#ffffff66',[x-50,y-58],[x+2,y-74],[x-20,y-46]);brow('#175a86',9,9);eyes(x-10,y-14,17,lx,ly);mouth(74,26,'#4cb9ee',5)}
  if(b.i===2){const q=g.createRadialGradient(x,y,R*.5,x,y,R*1.7);q.addColorStop(0,'#ff5a1ecc');q.addColorStop(1,'#ff5a1e00');g.fillStyle=q;g.fillRect(x-R*1.7,y-R*1.7,R*3.4,R*3.4);for(let i=0;i<5;i++){const f=30+rand(26),X=x-60+i*32;path('#ff8a1e',[X-15,y-R*.72],[X+15,y-R*.72],[X+4,y-R*.72-f]);path('#ffe06b',[X-7,y-R*.72],[X+7,y-R*.72],[X+2,y-R*.72-f*.6])}spr('rock1',x,y,R*2.3,{tint:'#8c1a0ca8'});const p=.6+.4*Math.sin(this.t*6),c='rgba(255,'+Math.round(130+80*p)+',50,.95)';line(c,5,[x+60,y-62],[x+44,y-30],[x+66,y-6],[x+50,y+26]);line(c,5,[x-78,y+12],[x-58,y+34],[x-66,y+58]);line(c,5,[x+16,y+78],[x+32,y+58],[x+58,y+62]);brow('#2a0a06',11,12);eyes(x-10,y-14,18,lx,ly);mouth(80,34,'#ffb02e',5)}
  if(b.i===3){for(let i=0;i<6;i++){const a=this.t*(.7+b.mad*.35)+i*TAU/6;spr(i%2?'rock4':'rock3',x+Math.cos(a)*(R+34),y+Math.sin(a)*(R+20),46,{r:a*2,tint:'#7a3fd06e'})}spr('rock1',x,y,R*2.35,{tint:['#6a3fb07a','#9c2f8c86','#c4242499'][b.mad]})
   const t=y-R*.98,w=74;path('#b8780c',[x-w-4,t+38],[x-w,t-16],[x-w*.45,t+10],[x,t-34],[x+w*.45,t+10],[x+w,t-16],[x+w+4,t+38]);path('#ffc93c',[x-w+3,t+32],[x-w+5,t-4],[x-w*.45,t+18],[x,t-20],[x+w*.45,t+18],[x+w-5,t-4],[x+w-3,t+32]);for(const [q,c] of [[-w,'#ff5a4a'],[0,'#4ad0ff'],[w,'#ff5a4a']])disc(x+q,t+(q?-18:-36),9,c);for(const q of[-42,0,42])disc(x+q,t+24,6,q?'#7fe08a':'#ff5a4a')
   brow('#1d0b2c',13,8+b.mad*5);eyes(x-10,y-14,23,lx,ly);mouth(98,[24,34,46][b.mad],'#c053e0',6)}
  if(b.hit>0){g.globalAlpha=.28;disc(x,y,R*.98,'#fff');g.globalAlpha=1}
 }}
}
