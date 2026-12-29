// More games of our own, in the spirit of the old arcade ones, with their own names, rules and drawings. games.js hands over its tools in k.
window.moreGames=k=>{
const {rand,pick,clamp,mix,text,box,disc,beep,tune,over}=k,TAU=Math.PI*2,DIR={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}
const path=(c,...p)=>{const g=k.g;g.fillStyle=c;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.fill()}
const oval=(x,y,a,b,c,r=0)=>{const g=k.g;g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,TAU);g.fill()}
const line=(c,w,...p)=>{const g=k.g;g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
const lives=(n,draw,y=28)=>{if(n>0)box(k.W-22-n*36,y-20,n*36+12,38,19,'#0c1020b0');for(let i=0;i<n;i++)draw(k.W-34-i*36,y)}
const heart=(x,y,s=1,c='#ff6b5e')=>{const g=k.g;g.fillStyle=c;g.beginPath();g.moveTo(x,y+9*s);g.bezierCurveTo(x-18*s,y-3*s,x-8*s,y-14*s,x,y-5*s);g.bezierCurveTo(x+8*s,y-14*s,x+18*s,y-3*s,x,y+9*s);g.fill()}
const at=(x,y,f,r=0,s=1)=>{const g=k.g;g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);f(g);g.restore()}
// Little bursts, shared by all of them
let bits=[];const burst=(x,y,c,n=10,v=170)=>{for(let i=0;i<n;i++){const a=rand(TAU),s=v*(.4+rand(.6));bits.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:.45+rand(.3),c,r:2+rand(4)})}}
const say=(x,y,t,c='#fff4dd')=>bits.push({x,y,vx:0,vy:-46,l:1,c,t}),fly=t=>{for(const b of bits){b.x+=b.vx*t;b.y+=b.vy*t;b.l-=t}bits=bits.filter(b=>b.l>0)}
const showBits=()=>{const g=k.g;for(const b of bits){g.globalAlpha=Math.min(1,b.l*2.2);b.t?text(b.t,b.x,b.y,24,b.c):disc(b.x,b.y,b.r,b.c)}g.globalAlpha=1}
const move=(o,a,b,v,t)=>{o.x=clamp(o.x+((k.held.right?1:0)-(k.held.left?1:0))*v*t,a,b)}

const G={}
// ---------------------------------------------------------------- Burgers to order
const FOOD=['bun','patty','cheese','lettuce','tomato','onion','top'],NAME={bun:'Bun',patty:'Patty',cheese:'Cheese',lettuce:'Lettuce',tomato:'Tomato',onion:'Onion',top:'Top bun'},TALL={bun:16,patty:15,cheese:6,lettuce:9,tomato:9,onion:7,top:26}
function food(f,x,y,s=1,burnt=0){at(x,y,g=>{
 if(f==='bun'){box(-44,-16,88,16,7,'#d98f42');box(-44,-16,88,5,3,'#f3cf93')}
 if(f==='top'){g.fillStyle='#d98f42';g.beginPath();g.moveTo(-45,0);g.quadraticCurveTo(-46,-28,0,-29);g.quadraticCurveTo(46,-28,45,0);g.closePath();g.fill();oval(-12,-20,20,5,'#eeb56b',-.2);for(const [a,b] of [[-20,-15],[-4,-22],[12,-17],[25,-12],[2,-12]])oval(a,b,3,1.8,'#fff3d2',.5)}
 if(f==='patty'){const c=burnt?'#2a2320':'#7a4128';box(-46,-15,92,15,7,c);for(let i=-34;i<40;i+=17)box(i,-12,8,3,1.5,burnt?'#1a1513':'#5b2d1a')}
 if(f==='cheese'){path('#ffc63d',[-46,-6],[46,-6],[46,-1],[30,-1],[20,10],[8,-1],[-18,-1],[-28,7],[-37,-1],[-46,-1])}
 if(f==='lettuce'){g.fillStyle='#6fbf4b';g.beginPath();g.moveTo(-50,-5);for(let i=0;i<=10;i++)g.quadraticCurveTo(-50+i*10-5,-11,-50+i*10,-5);for(let i=10;i>=0;i--)g.quadraticCurveTo(-50+i*10+5,6,-50+i*10,-1);g.fill()}
 if(f==='tomato'){for(const a of[-24,0,24]){box(a-19,-9,38,9,4,'#e0452f');box(a-14,-6,28,2.5,1,'#ff9476')}}
 if(f==='onion'){for(const a of[-26,0,26]){box(a-18,-7,36,7,3.500,'#f4ecf7');box(a-12,-4.500,24,2,1,'#c79bd3')}}
},0,s)}
const pile=(l,x,y,s=1)=>{let h=0;for(const f of l){food(f,x,y-h*s,s);h+=TALL[f]}return h}
G.burger={name:'Burger Rush',how:'Build each burger just like its ticket, bottom bun first',sky:['#ffdfae','#f6b26b'],pad:'Swipe to pick, tap to add',flow:'swipe',tapA:true,ink:'#4a2413',keys:()=>({left:'Left',right:'Right',a:'Add',b:'Bin it'}),
 start(){Object.assign(this,{i:0,plate:[],hearts:3,served:0,t:0,next:0,guests:[null,null,null],grill:[{t:3},{t:1.4},{t:0}],shake:0});bits=[]},
 order(){const n=Math.min(4,1+Math.floor(this.served/3)+(rand(1)<.4?1:0)),m=['patty'];for(let i=1;i<n;i++)m.push(pick(['cheese','lettuce','tomato','onion',this.served>6?'patty':'cheese']));const l=mix(m);if(l[0]!=='patty'&&rand(1)<.7){l.splice(l.indexOf('patty'),1);l.unshift('patty')}return ['bun',...l,'top']},
 press(q){if(q==='left')this.i=(this.i+6)%7;if(q==='right')this.i=(this.i+1)%7;if(q==='left'||q==='right')return beep(330,.03)
  if(q==='b'){if(this.plate.length){this.plate=[];beep(170,.15,'sawtooth',.15,80)}return}
  if(q!=='a')return;const f=FOOD[this.i];if(!this.plate.length&&f!=='bun'){this.shake=.3;say(k.W/2,350,'Start with a bun','#8c2f1d');return beep(150,.12,'square',.12)}
  if(f==='patty'){const p=this.grill.filter(p=>p.t>=2.6&&p.t<8).sort((a,b)=>b.t-a.t)[0];if(!p){this.shake=.3;say(k.W/2,350,'Still cooking','#8c2f1d');return beep(150,.12,'square',.12)}p.t=0}
  if(this.plate.length>=8)return;this.plate.push(f);beep(420+this.plate.length*50,.07);if(f==='top')this.serve()},
 serve(){const s=this.plate.join(),i=this.guests.map((q,i)=>[q,i]).filter(([q])=>q&&!q.gone&&q.o.join()===s).sort((a,b)=>a[0].p-b[0].p)[0];if(i){const [q,n]=i,tip=10+Math.round(q.p/q.full*15)+q.o.length*2;k.score+=tip;this.served++;q.gone=.8;q.happy=true;tune(660,880,1100);say(this.gx(n),190,'+$'+tip,'#1f7a3d');burst(k.W/2,380,'#ffc63d',14)}else{this.lose('No one ordered that')}this.plate=[]},
 lose(t){this.hearts--;say(k.W/2,340,t,'#a3261a');beep(140,.35,'sawtooth',.22,60);if(this.hearts<=0)over('Served '+this.served+(this.served===1?' burger':' burgers'))},
 gx(n){return k.W*(.2+.3*n)},
 step(t){this.t+=t;fly(t);this.shake=Math.max(0,this.shake-t);for(const p of this.grill)p.t=p.t>9.5?0:p.t+t
  this.next-=t;if(this.next<=0){const e=this.guests.indexOf(null);if(e>=0){const full=Math.max(16,34-this.served*1.1);this.guests[e]={o:this.order(),p:full,full,in:0,c:pick(['#e07a5f','#5f8fb8','#7fae6b','#b884c4','#d9a441']),h:pick(['#3a2418','#c98a3c','#1d1d22','#a8482b']),s:pick(['#f3c9a2','#c98d62','#8a5a3c','#f7d9bd'])}}this.next=Math.max(3.2,7-this.served*.25)}
  this.guests.forEach((q,n)=>{if(!q)return;q.in=Math.min(1,q.in+t*3);if(q.gone){q.gone-=t;if(q.gone<=0)this.guests[n]=null;return}q.p-=t;if(q.p<=0&&this.hearts>0){q.gone=.7;this.lose('Too slow!')}})},
 draw(){const g=k.g,W=k.W;for(let x=0;x<W;x+=64)box(x,0,32,58,0,'#fff3d8');for(let x=0;x<W;x+=64){path('#d8482f',[x+32,0],[x+64,0],[x+64,58],[x+32,58]);disc(x+16,58,16,'#fff3d8');disc(x+48,58,16,'#d8482f')}
  this.guests.forEach((q,n)=>{if(!q)return;const x=this.gx(n),y=250+(1-q.in)*90;oval(x-62,y-50,30,34,q.s);box(x-108,y-20,92,80,26,q.c);g.fillStyle=q.h;g.beginPath();g.arc(x-62,y-58,32,Math.PI,TAU);g.fill();disc(x-73,y-50,3.500,'#2a1a12');disc(x-51,y-50,3.500,'#2a1a12');g.strokeStyle='#2a1a12';g.lineWidth=3;g.beginPath();const sad=q.p<q.full*.3&&!q.happy;g.arc(x-62,y-(sad?28:40),9,sad?Math.PI*1.15:.3,sad?Math.PI*1.85:Math.PI-.3);g.stroke()
   box(x-12,84,118,146,10,'#fffdf5');path('#fffdf5',[x-12,150],[x-28,170],[x-12,176]);pile(q.o,x+47,196,.78);const r=clamp(q.p/q.full,0,1);box(x-2,210,98,10,5,'#e9dfc9');box(x-2,210,98*r,10,5,r>.5?'#4fae62':r>.25?'#f0a63a':'#e4573d')})
  box(0,292,W,308,0,'#a4552c');box(0,292,W,14,0,'#c9743f');for(let x=20;x<W;x+=170)line('#8f4824',2,[x,330],[x+110,330])
  // the grill
  box(26,322,236,104,12,'#3a3d44');for(let i=0;i<9;i++)box(38+i*25,332,5,84,2,'#23252a');this.grill.forEach((p,i)=>{const x=74+i*70,y=392,raw=p.t<2.6,b=p.t>=8;at(x,y,()=>{oval(0,-8,30,19,raw?'#d2725f':b?'#241d1a':'#7a4128');oval(0,-11,24,13,raw?'#e08b78':b?'#312824':'#8f5135')});if(!raw&&!b)disc(x+22,y-30,8,'#7ddb6b');for(let s=0;s<2;s++){g.globalAlpha=.3;disc(x-6+s*12,y-38-((this.t*30+s*20+i*13)%34),5+s*2,'#fff');g.globalAlpha=1}})
  // the plate
  const sx=W/2+(this.shake?Math.sin(this.t*70)*6:0);oval(sx,440,120,17,'#00000033');oval(sx,434,112,15,'#f4f4f0');oval(sx,431,86,9,'#dcdcd4');pile(this.plate,sx,432,1.05)
  // the trays
  const w=(W-60)/7;FOOD.forEach((f,i)=>{const x=30+i*w,on=i===this.i;box(x+5,472,w-10,110,14,on?'#fff4d6':'#e7c08c');if(on){g.strokeStyle='#d8482f';g.lineWidth=6;g.beginPath();g.roundRect(x+5,472,w-10,110,14);g.stroke()}food(f,x+w/2,535,Math.min(1,w/125));text(NAME[f],x+w/2,564,19,'#5a2f17')})
  lives(this.hearts,(x)=>heart(x,30,1.1));showBits()}}

// ---------------------------------------------------------------- A rover on a bumpy moon
G.rover={name:'Moon Hopper',how:'Jump the craters and zap the boulders',sky:['#120f2e','#4b2a63'],pad:'Tap to jump',flow:'swipe',tapA:true,keys:()=>({a:'Jump',b:'Zap',left:'Slower',right:'Faster'}),
 start(){Object.assign(this,{x:0,y:0,vy:0,v:300,lives:3,things:[],far:900,z:[],cool:0,safe:0,boom:0,mark:1000,t:0});bits=[];this.stars=Array.from({length:60},()=>({x:rand(1),y:rand(300),r:.6+rand(1.6)}))},
 ground(x){return 470+Math.sin(x*.004)*14+Math.sin(x*.013)*6},
 press(q){if(this.boom)return;if(q==='a'&&this.y===0){this.vy=-690;beep(300,.18,'triangle',.25,620)}if(q==='b'&&this.cool<=0){this.cool=.28;this.z.push({x:this.x+215,y:this.ground(this.x+150)-46+this.y});beep(900,.08,'square',.09,350)}},
 step(t){this.t+=t;fly(t);if(this.boom){this.boom-=t;if(this.boom<=0){this.boom=0;this.things=this.things.filter(o=>o.x>this.x+520||o.x<this.x-50);this.safe=1.5;this.y=this.vy=0}return}
  const want=(k.held.right?430:k.held.left?230:310)+Math.min(130,this.x/240);this.v+=clamp(want-this.v,-420*t,420*t);this.x+=this.v*t;this.safe-=t;this.cool-=t
  if(this.y<0||this.vy<0){this.vy+=1500*t;if(k.held.a&&this.vy<0)this.vy-=520*t;this.y+=this.vy*t;if(this.y>=0){this.y=this.vy=0;beep(120,.05)}}
  while(this.far<this.x+k.W+300){const hard=Math.min(1,this.x/14000),r=rand(1);if(r<.5)this.things.push({k:'hole',x:this.far,w:80+rand(50+hard*60)});else if(r<.85)this.things.push({k:'rock',x:this.far,w:44+rand(22),hp:1});else this.things.push({k:'big',x:this.far,w:78,hp:2});this.far+=430+rand(380)-hard*110}
  for(const z of this.z){z.x+=820*t+this.v*t;for(const o of this.things)if(o.k!=='hole'&&!o.off&&z.x>o.x-o.w/2&&z.x<o.x+o.w/2&&z.y>this.ground(o.x)-o.w){z.off=1;if(!--o.hp){o.off=1;k.score+=25;say(o.x-this.x,this.ground(o.x)-70,'+25','#ffd77a');burst(o.x-this.x,this.ground(o.x)-24,'#b7a3c9',12);beep(140,.2,'sawtooth',.2,50)}else beep(260,.06)}}
  this.z=this.z.filter(z=>!z.off&&z.x<this.x+k.W+40);const me=this.x+155
  for(const o of this.things){if(o.off||this.safe>0)continue;const d=Math.abs(o.x-me);if(o.k==='hole'?d<o.w/2-6&&this.y>-8:d<o.w/2+44&&this.y>-(o.w*.8)){this.lives--;this.boom=1.1;burst(155,this.ground(me)-30+this.y,'#ffb347',26,260);beep(110,.5,'sawtooth',.3,35);if(!this.lives)over('You drove '+Math.floor(this.x/10)+' yards');return}
   if(!o.past&&o.x<me-60){o.past=1;k.score+=10}}
  this.things=this.things.filter(o=>o.x>this.x-160);if(this.x/10>this.mark/10){k.score+=100;say(k.W/2,170,this.mark/10+' yards!','#ffd77a');tune(660,880);this.mark+=2000}},
 draw(){const g=k.g,W=k.W;for(const q of this.stars)disc(q.x*W,q.y,q.r,'#ffffffaa');disc(W-150,120,58,'#7fb8d8');oval(W-172,108,22,12,'#a7d7a0',.4);oval(W-128,140,18,9,'#a7d7a0',-.3);g.save();g.beginPath();g.arc(W-150,120,58,0,TAU);g.clip();g.globalAlpha=.28;disc(W-118,142,62,'#0b1030');g.restore()
  for(const [sp,h,c] of [[.12,120,'#382354'],[.3,64,'#2b1b45']]){g.fillStyle=c;g.beginPath();g.moveTo(0,H_);for(let x=0;x<=W+20;x+=20){const q=x+this.x*sp;g.lineTo(x,452-h*(.5+.5*Math.sin(q*.006)*Math.sin(q*.0023+1)))}g.lineTo(W+20,H_);g.fill()}
  g.fillStyle='#b99bc4';g.beginPath();g.moveTo(0,H_);for(let x=0;x<=W+12;x+=12)g.lineTo(x,this.ground(x+this.x));g.lineTo(W+12,H_);g.fill();g.fillStyle='#9c7dab';g.beginPath();g.moveTo(0,H_);for(let x=0;x<=W+12;x+=12)g.lineTo(x,this.ground(x+this.x)+26+8*Math.sin((x+this.x)*.02));g.lineTo(W+12,H_);g.fill()
  for(const o of this.things){if(o.off)continue;const x=o.x-this.x,y=this.ground(o.x);if(o.k==='hole'){oval(x,y+4,o.w/2+9,13,'#d3b9dc');oval(x,y+6,o.w/2,11,'#2a1740');box(x-o.w/2+3,y+6,o.w-6,40,16,'#2a1740')}else{const r=o.w/2;path('#6e5a80',[x-r,y+4],[x-r*.8,y-r*.9],[x-r*.1,y-r*1.4],[x+r*.7,y-r],[x+r,y+4]);path('#8f79a3',[x-r*.62,y-r*.75],[x-r*.1,y-r*1.25],[x+r*.25,y-r*.8],[x-r*.2,y-r*.4])}}
  for(const z of this.z)box(z.x-this.x-16,z.y-3,32,6,3,'#7dffd0')
  if(!this.boom&&(this.safe<=0||Math.sin(this.t*34)>0)){const gy=this.ground(this.x+155),tilt=(this.ground(this.x+190)-this.ground(this.x+120))/70*(this.y?0:1);at(155,gy+this.y,()=>{box(-46,-42,92,20,9,'#f2c14e');box(-30,-60,46,24,12,'#bfe9f5');box(-30,-60,46,24,12,'#ffffff44');disc(-8,-48,7,'#f7d9bd');box(44,-40,18,7,3,'#d8582f');line('#e8e8f0',3,[-38,-42],[-44,-72]);disc(-44,-74,4,'#ff6b5e');for(const a of[-34,0,34]){const b=this.y?6:Math.abs(Math.sin(this.x*.03+a))*3;disc(a,-12-b+3,14,'#26222e');disc(a,-12-b+3,6,'#8d8798')}},tilt)}
  lives(this.lives,(x,y)=>{box(x-13,y-8,26,10,4,'#f2c14e');disc(x-7,y+5,4,'#26222e');disc(x+7,y+5,4,'#26222e')});text(Math.floor(this.x/10)+' yards',W/2,28,22,'#e9ddf5');showBits()}}
const H_=600

// ---------------------------------------------------------------- Town chase
const TOWN=['###################','#.................#','#.###.##.#.##.###.#','#.#.............#.#','#.#.##.##.##.##.#.#','#.................#','#.#.##.##.##.##.#.#','#.#.............#.#','#.###.##.#.##.###.#','#.................#','###################']
G.cops={name:'Cops and Robbers',how:'You’re the police car. Catch the robbers before they empty the town',sky:['#3d5a45','#2f4638'],pad:'Swipe to turn',flow:'swipe',keys:()=>({up:'Up',down:'Down',left:'Left',right:'Right',...(G.cops.gas>=1?{a:'Siren: go fast'}:{})}),
 start(){this.level=1;this.lost=0;bits=[];this.set()},
 set(){this.me={x:9,y:5,d:[0,0],want:[1,0],face:0};const road=[];TOWN.forEach((r,y)=>[...r].forEach((c,x)=>{if(c==='.')road.push([x,y])}));this.bags=mix(road.filter(([x,y])=>Math.abs(x-9)+Math.abs(y-5)>3)).slice(0,Math.min(14,8+this.level)).map(([x,y])=>({x,y}));this.bad=[[1,1],[17,1],[1,9],[17,9],[9,1]].slice(0,Math.min(5,2+Math.ceil(this.level/2))).map(([x,y],i)=>({x,y,d:[0,0],c:['#e4573d','#8e6bd1','#e39a2e','#3f9fd0','#d45a9c'][i],bag:0}));this.gas=1;this.siren=0;this.wait=1.1;this.t=0;k.tell()},
 free(x,y){return TOWN[y]?.[x]==='.'},
 press(q){if(DIR[q])this.me.want=DIR[q];if(q==='a'&&this.gas>=1){this.gas=0;this.siren=2.6;k.tell()}},
 go(o,v,t,choose){let left=v*t;while(left>1e-6){const cx=Math.round(o.x),cy=Math.round(o.y),on=Math.abs(o.x-cx)<1e-4&&Math.abs(o.y-cy)<1e-4;if(on){o.x=cx;o.y=cy;choose(o,cx,cy);if(!o.d[0]&&!o.d[1])return}
   const to=[on?cx+o.d[0]:o.d[0]>0?Math.ceil(o.x-1e-6):o.d[0]<0?Math.floor(o.x+1e-6):cx,on?cy+o.d[1]:o.d[1]>0?Math.ceil(o.y-1e-6):o.d[1]<0?Math.floor(o.y+1e-6):cy],d=Math.abs(to[0]-o.x)+Math.abs(to[1]-o.y),s=Math.min(left,d);if(!d)return;o.x+=o.d[0]*s;o.y+=o.d[1]*s;if(s===d){o.x=to[0];o.y=to[1]}left-=s}},
 step(t){this.t+=t;fly(t);if((this.wait-=t)>0)return;const had=this.gas;this.siren=Math.max(0,this.siren-t);if(!this.siren&&this.gas<1){this.gas=Math.min(1,this.gas+t/7);if(this.gas>=1&&had<1)k.tell()}if(this.siren&&Math.floor(this.t*4)!==Math.floor((this.t-t)*4))beep(Math.floor(this.t*4)%2?620:470,.2,'sine',.13)
  const m=this.me;for(const q in DIR)if(k.held[q])m.want=DIR[q]
  if(m.want[0]===-m.d[0]&&m.want[1]===-m.d[1]&&(m.d[0]||m.d[1]))m.d=m.want
  this.go(m,this.siren?7.4:4.7,t,(o,x,y)=>{if(this.free(x+o.want[0],y+o.want[1]))o.d=o.want;if(!this.free(x+o.d[0],y+o.d[1]))o.d=[0,0]});if(m.d[0]||m.d[1])m.face=Math.atan2(m.d[1],m.d[0])
  for(const b of this.bad){if(b.caught)continue;this.go(b,3.3+this.level*.13+(Math.hypot(b.x-m.x,b.y-m.y)<3?.5:0),t,(o,x,y)=>{const near=Math.abs(x-m.x)+Math.abs(y-m.y),bag=this.bags.map(q=>[Math.abs(q.x-x)+Math.abs(q.y-y),q]).sort((a,c)=>a[0]-c[0])[0];let top=-1e9,to=o.d;for(const d of Object.values(DIR)){const X=x+d[0],Y=y+d[1];if(!this.free(X,Y))continue;let s=rand(1.2);if(near<5.5)s+=(Math.abs(X-m.x)+Math.abs(Y-m.y))*2.2;else if(bag)s-=(Math.abs(X-bag[1].x)+Math.abs(Y-bag[1].y))*1.4;if(d[0]===-o.d[0]&&d[1]===-o.d[1])s-=near<4?1:4;if(s>top){top=s;to=d}}o.d=to})
   const i=this.bags.findIndex(q=>Math.hypot(q.x-b.x,q.y-b.y)<.4);if(i>=0){this.bags.splice(i,1);b.bag++;this.lost++;beep(240,.12,'square',.1,150);if(this.lost>=20){over('The robbers got away');return}}
   if(Math.hypot(b.x-m.x,b.y-m.y)<.75){b.caught=true;const p=100+b.bag*50;k.score+=p;const [X,Y]=this.px(b.x,b.y);say(X,Y-20,'Caught! +'+p,'#ffe08a');burst(X,Y,b.c,16);tune(523,784)}}
  if(this.bad.every(b=>b.caught)){k.score+=this.bags.length*20;say(k.W/2,300,'Town safe! Bags saved: '+this.bags.length,'#ffe08a');tune(523,659,784,1047);this.level++;this.set()}},
 px(x,y){const w=k.W/19;return [x*w+w/2,48+y*50+25]},
 draw(){const g=k.g,W=k.W,w=W/19,h=50;TOWN.forEach((r,y)=>[...r].forEach((c,x)=>{const X=x*w,Y=48+y*h;if(c==='.'){box(X-1,Y-1,w+2,h+2,0,'#4a4d55');if(this.free(x+1,y))box(X+w-8,Y+h/2-1.5,16,3,1,'#e9d98a');if(this.free(x,y+1))box(X+w/2-1.5,Y+h-8,3,16,1,'#e9d98a')}}))
  TOWN.forEach((r,y)=>[...r].forEach((c,x)=>{if(c!=='#')return;const X=x*w,Y=48+y*h,e=x===0||y===0||x===18||y===10,n=(x*7+y*13)%5;if(e){oval(X+w/2,Y+h/2+6,w*.36,15,'#1f3327');disc(X+w/2,Y+h/2-3,17,'#4f8a55');disc(X+w/2-6,Y+h/2-9,8,'#6da86b')}else{box(X+3,Y+8,w-6,h-9,6,'#0004');box(X+3,Y+3,w-6,h-10,6,['#c96f4a','#d9a857','#7d9fb8','#b8876a','#8fae83'][n]);box(X+3,Y+3,w-6,12,6,['#a85236','#b98838','#5f8199','#966749','#6e8f63'][n]);for(let i=0;i<3;i++)box(X+11+i*(w-22)/2.6,Y+21,8,10,2,(x+y+i)%3?'#ffe9a8':'#54606b')}}))
  for(const q of this.bags){const [X,Y]=this.px(q.x,q.y);oval(X,Y+3,12,11,'#e8d9a8');box(X-5,Y-13,10,6,2,'#c9b47a');text('$',X,Y+4,15,'#3a6b3f')}
  for(const b of this.bad){if(b.caught)continue;const [X,Y]=this.px(b.x,b.y),q=Math.sin(this.t*16)*4;oval(X,Y+17,13,4,'#0005');line('#23232a',5,[X-5,Y+8],[X-6-q,Y+16]);line('#23232a',5,[X+5,Y+8],[X+6+q,Y+16]);box(X-10,Y-6,20,17,6,'#f3f0e6');for(let i=0;i<3;i++)box(X-10,Y-4+i*6,20,3,1,'#2b2b33');disc(X,Y-13,9,'#f0c8a0');box(X-10,Y-17,20,6,3,'#23232a');disc(X-3.500,Y-14,2,'#fff');disc(X+3.500,Y-14,2,'#fff');box(X-9,Y-24,18,7,4,b.c);if(b.bag)oval(X+12,Y+2,8,9,'#c9b47a')}
  const [X,Y]=this.px(this.me.x,this.me.y);at(X,Y,()=>{oval(0,3,25,14,'#0005');box(-23,-12,46,24,8,'#f4f6fa');box(-8,-12,17,24,2,'#22355e');box(9,-9,6,18,2,'#9fd2ea');box(-17,-9,5,18,2,'#9fd2ea');const f=this.siren?Math.sin(this.t*30)>0:0;box(-3,-9,7,8,2,this.siren&&f?'#ff4b4b':'#a83232');box(-3,1,7,8,2,this.siren&&!f?'#59a8ff':'#2f5f9e')},this.me.face)
  text('Level '+this.level,W/2,24,22,'#e9f0e6');text('Stolen '+this.lost+' of 20',W-20,24,22,this.lost>14?'#ff9a86':'#e9f0e6','right');box(W/2+70,17,90,13,6,'#0004');box(W/2+70,17,90*this.gas,13,6,this.gas>=1?'#6fc3ff':'#5a7f99');showBits();if(this.wait>0)text('Get ready',W/2,322,54,'#fff4dd')}}

// ---------------------------------------------------------------- A hungry caterpillar in the garden
G.garden={name:'Garden Guard',how:'Spray the crawler before it reaches your vegetables',sky:['#bfe3a0','#7fbb6b'],pad:'Slide to move',flow:'slide',ink:'#234a22',keys:()=>({left:'Left',right:'Right',up:'Up',down:'Down',a:'Hold to spray'}),
 start(){this.C=Math.floor(k.W/36);this.w=k.W/this.C;Object.assign(this,{x:k.W/2,y:556,lives:3,wave:1,s:[],bug:null,bt:6,z:0,safe:0,t:0});bits=[];this.sh=new Map();for(let i=0;i<34;i++)this.sh.set(Math.floor(rand(this.C))+','+(1+Math.floor(rand(11))),3);this.hatch()},
 hatch(){const n=Math.min(16,8+this.wave);this.seg=Array.from({length:n},(_,i)=>({x:-i,y:0,d:1,p:0,ox:-i-1,oy:0,head:i===0}));this.beat=0},
 slide(dx,dy){this.x=clamp(this.x+dx,20,k.W-20);this.y=clamp(this.y+dy,470,574)},press(){},
 px(c,r){return [c*this.w+this.w/2,48+r*36+18]},
 step(t){this.t+=t;fly(t);this.safe-=t;const v=520*t;this.slide(((k.held.right?1:0)-(k.held.left?1:0))*v,((k.held.down?1:0)-(k.held.up?1:0))*v)
  this.z-=t;if(k.held.a&&this.z<=0){this.z=.2;this.s.push({x:this.x,y:this.y-30});beep(700,.05,'sine',.1,420)}
  const speed=Math.min(15,7+this.wave*.8);this.beat+=t*speed;while(this.beat>=1){this.beat--;for(let i=0;i<this.seg.length;i++){const q=this.seg[i];q.ox=q.x;q.oy=q.y;if(q.head||!this.seg[i-1]){q.head=true;const nx=q.x+q.d;if(nx<0&&q.d>0){q.x=nx;continue}if(nx<0||nx>=this.C||this.sh.has(nx+','+q.y)){q.d=-q.d;if(q.up){q.y--;if(q.y<=11)q.up=false}else if(q.y>=14){q.up=true;q.y--}else q.y++}else q.x=nx}else{const f=this.seg[i-1];q.x=f.ox;q.y=f.oy;q.d=f.d;q.up=f.up}}}
  for(const p of this.s){p.y-=880*t;const c=Math.floor(p.x/this.w),r=Math.floor((p.y-48)/36),key=c+','+r;if(p.y<40){p.off=1;continue}
   const i=this.seg.findIndex(q=>{const [X,Y]=this.px(q.x,q.y);return Math.abs(X-p.x)<20&&Math.abs(Y-p.y)<20});if(i>=0){const q=this.seg[i];p.off=1;k.score+=q.head?50:10;const [X,Y]=this.px(q.x,q.y);burst(X,Y,'#8ad14a',9);beep(520,.08,'triangle',.25,200);if(q.x>=0&&q.x<this.C&&q.y<14)this.sh.set(q.x+','+q.y,3);this.seg.splice(i,1);if(this.seg[i])this.seg[i].head=true;if(!this.seg.length){this.wave++;k.score+=100;say(k.W/2,280,'Garden saved! Wave '+this.wave,'#234a22');tune(523,659,784);this.hatch()}continue}
   if(this.bug&&Math.hypot(this.bug.x-p.x,this.bug.y-p.y)<28){p.off=1;k.score+=150;say(this.bug.x,this.bug.y,'+150','#234a22');burst(this.bug.x,this.bug.y,'#e4573d',14);this.bug=null;this.bt=7+rand(6);beep(300,.2,'sawtooth',.2,90);continue}
   if(this.sh.has(key)){p.off=1;const n=this.sh.get(key)-1;n?this.sh.set(key,n):(this.sh.delete(key),k.score++);beep(200,.03)}}
  this.s=this.s.filter(p=>!p.off)
  if(this.bug){const b=this.bug;b.x+=b.vx*t;b.y+=b.vy*t;if(b.y<440||b.y>572)b.vy=(b.y<440?1:-1)*(120+rand(150));if(rand(1)<t*1.2)b.vy*=-1;const q=Math.floor(b.x/this.w)+','+Math.floor((b.y-48)/36);if(rand(1)<t*4)this.sh.delete(q);if(b.x<-40||b.x>k.W+40){this.bug=null;this.bt=6+rand(6)}}else if((this.bt-=t)<=0){const l=rand(1)<.5;this.bug={x:l?-30:k.W+30,y:480,vx:(l?1:-1)*(120+this.wave*10),vy:140}}
  if(this.safe<=0&&(this.seg.some(q=>{const [X,Y]=this.px(q.x,q.y);return Math.hypot(X-this.x,Y-this.y)<30})||this.bug&&Math.hypot(this.bug.x-this.x,this.bug.y-this.y)<36)){this.lives--;burst(this.x,this.y,'#4f8fd0',22);beep(110,.5,'sawtooth',.3,40);if(!this.lives)return over('The garden got eaten');this.safe=2.2;this.hatch();this.bug=null;this.bt=5}},
 draw(){const g=k.g,W=k.W;for(let i=0;i<16;i+=2)box(0,48+i*36,W,36,0,'#ffffff12');box(0,552,W,48,0,'#8a5a36');for(let x=24;x<W;x+=62){path('#e8862e',[x-7,566],[x+7,566],[x,592]);for(const a of[-6,0,6])line('#3f8a3a',3,[x,566],[x+a,552])}
  for(const [q,n] of this.sh){const [c,r]=q.split(',').map(Number),[X,Y]=this.px(c,r),s=.55+n*.15;at(X,Y,()=>{box(-5,0,10,15,4,'#f5ead0');k.g.fillStyle='#d9584a';k.g.beginPath();k.g.arc(0,2,16,Math.PI,TAU);k.g.fill();disc(-7,-5,3,'#fff3e0');disc(5,-8,3.500,'#fff3e0');disc(10,-1,2,'#fff3e0')},0,s)}
  for(let i=this.seg.length-1;i>=0;i--){const q=this.seg[i],f=this.beat,X=(q.ox+(q.x-q.ox)*f)*this.w+this.w/2,Y=48+(q.oy+(q.y-q.oy)*f)*36+18+Math.sin(this.t*12+i)*2;oval(X,Y+15,13,3,'#0002');line('#4d7d27',3,[X-7,Y+10],[X-9,Y+18]);line('#4d7d27',3,[X+7,Y+10],[X+9,Y+18]);disc(X,Y,16.500,q.head?'#e8c33a':i%2?'#7fc241':'#9bd65a');disc(X-4,Y-5,5,'#ffffff44');if(q.head){disc(X+q.d*5-4,Y-3,4.500,'#fff');disc(X+q.d*5+6,Y-3,4.500,'#fff');disc(X+q.d*7-4,Y-3,2.200,'#222');disc(X+q.d*7+6,Y-3,2.200,'#222');line('#5b4a12',2.500,[X-5,Y-14],[X-10,Y-25]);line('#5b4a12',2.500,[X+5,Y-14],[X+10,Y-25])}}
  if(this.bug){const b=this.bug;for(const a of[-1,1])for(let i=0;i<3;i++)line('#3a2320',3,[b.x+a*12,b.y-6+i*7],[b.x+a*25,b.y-12+i*10+Math.sin(this.t*20+i)*4]);oval(b.x,b.y,19,15,'#c23b2c');line('#3a2320',2,[b.x,b.y-14],[b.x,b.y+14]);for(const [u,v] of[[-9,-4],[9,-4],[-8,6],[8,6]])disc(b.x+u,b.y+v,3,'#3a2320');disc(b.x,b.y-15,8,'#3a2320')}
  for(const p of this.s){oval(p.x,p.y,4,9,'#3f9fe0');disc(p.x-1,p.y+2,2,'#d5f0ff')}
  if(this.safe<=0||Math.sin(this.t*30)>0)at(this.x,this.y,()=>{oval(0,16,22,5,'#0003');box(-17,-10,34,27,7,'#4f8fd0');box(-17,-10,34,8,5,'#79b2e6');line('#386fa8',6,[0,-10],[0,-26]);box(-9,-33,18,8,4,'#386fa8');k.g.strokeStyle='#386fa8';k.g.lineWidth=5;k.g.beginPath();k.g.arc(18,3,9,-1.4,1.4);k.g.stroke()})
  lives(this.lives,(x)=>{box(x-10,20,20,16,5,'#4f8fd0');line('#386fa8',4,[x,20],[x,13])});text('Wave '+this.wave,W/2,26,22,'#234a22');showBits()}}

// ---------------------------------------------------------------- Setting down gently
G.lander={name:'Soft Landing',how:'Set the ship down gently on a lit pad',sky:['#0b1230','#26406b'],pad:'Slide and hold to steer',flow:'stick',keys:()=>({left:'Left',right:'Right',a:'Engine'}),
 start(){this.level=1;this.lives=3;this.set()},
 set(){const n=18;this.land=Array.from({length:n+1},(_,i)=>400+rand(150)*(i%2?1:.5));const p=mix([2,3,5,6,8,9,11,12,14,15]).filter((q,i,l)=>!l.slice(0,i).some(z=>Math.abs(z-q)<3)).slice(0,Math.max(1,4-Math.ceil(this.level/2)));this.pads=p.map(i=>{this.land[i+1]=this.land[i];return {i,m:pick([1,2,3])}});Object.assign(this,{x:k.W*.5,y:70,vx:(rand(1)-.5)*90,vy:0,a:0,fuel:100,done:0,t:0,st:0});bits=[];this.stars=this.stars||Array.from({length:70},()=>({x:rand(1),y:rand(400),r:.5+rand(1.5)}))},
 press(){},stick(x){this.st=clamp(x*2.6,-1,1)},
 floor(x){const w=k.W/18,i=clamp(Math.floor(x/w),0,17),f=x/w-i;return this.land[i]*(1-f)+this.land[i+1]*f},
 step(t){this.t+=t;fly(t);if(this.done){this.done-=t;if(this.done<=0){if(this.ok){this.level++;this.set()}else if(this.lives)this.set();else over('No ships left')}return}
  const s=clamp((k.held.right?1:0)-(k.held.left?1:0)+(this.st||0),-1,1);this.a+=clamp(s*.55-this.a,-2.6*t,2.6*t);const on=k.held.a&&this.fuel>0,G_=62+this.level*5;this.vy+=G_*t;if(on){this.fuel=Math.max(0,this.fuel-9.5*t);this.vy-=Math.cos(this.a)*190*t;this.vx+=Math.sin(this.a)*230*t;if(rand(1)<t*40)bits.push({x:this.x-Math.sin(this.a)*24,y:this.y+24,vx:-Math.sin(this.a)*150+rand(40)-20,vy:140,l:.35,c:pick(['#ffb347','#ffe08a','#ff7a4b']),r:4+rand(4)});if(Math.floor(this.t*12)!==Math.floor((this.t-t)*12))beep(80+rand(20),.09,'sawtooth',.07)}
  this.x+=this.vx*t;this.y+=this.vy*t;if(this.x<20||this.x>k.W-20){this.x=clamp(this.x,20,k.W-20);this.vx*=-.4}if(this.y<30){this.y=30;this.vy=Math.max(0,this.vy)}
  const w=k.W/18,f=Math.min(this.floor(this.x-16),this.floor(this.x+16));if(this.y+25>=f){const p=this.pads.find(p=>this.x>p.i*w+8&&this.x<(p.i+1)*w-8),soft=this.vy<74&&Math.abs(this.vx)<42&&Math.abs(this.a)<.3;this.ok=!!p&&soft;this.done=1.7;if(this.ok){this.y=f-25;this.a=0;const s=(100+Math.round(this.fuel)*2)*p.m;k.score+=s;say(this.x,this.y-60,'Perfect! +'+s,'#ffe08a');tune(523,659,784,1047)}else{this.lives--;burst(this.x,this.y,'#ff9a4b',34,260);say(this.x,this.y-50,!p?'Missed the pad':'Too fast!','#ff9a86');beep(100,.6,'sawtooth',.3,30)}}},
 draw(){const g=k.g,W=k.W,w=W/18;for(const q of this.stars)disc(q.x*W,q.y,q.r,'#ffffffaa');disc(120,130,44,'#f0e2b8');disc(106,118,9,'#d8c793');disc(134,146,6,'#d8c793')
  for(const [d,c] of [[-46,'#1d3157'],[0,'#7387a8'],[22,'#5c7093']]){g.fillStyle=c;g.beginPath();g.moveTo(0,600);this.land.forEach((y,i)=>g.lineTo(i*w+(d<0?w/2:0),y+d));g.lineTo(W,600);g.fill()}
  for(const p of this.pads){const y=this.land[p.i],b=Math.sin(this.t*6)>0;box(p.i*w+4,y-4,w-8,10,4,'#2c3850');box(p.i*w+8,y-4,w-16,4,2,b?'#7dffb0':'#3fae74');text('x'+p.m,p.i*w+w/2,y+24,19,'#eaf6ff')}
  if(!this.done||this.ok)at(this.x,this.y,()=>{line('#c9d3e2',4,[-12,8],[-20,24]);line('#c9d3e2',4,[12,8],[20,24]);line('#c9d3e2',5,[-26,24],[-14,24]);line('#c9d3e2',5,[14,24],[26,24]);if(k.held.a&&this.fuel>0&&!this.done)path('#ffd36b',[-7,14],[7,14],[0,30+rand(14)]);box(-16,-4,32,17,5,'#e0a63e');oval(0,-8,17,15,'#eef2f8');oval(0,-10,9,8,'#5fb0d8');oval(-3,-13,3,2.500,'#fff')},this.a)
  text('Fuel',W/2-120,26,20,'#cfe0f5','right');box(W/2-108,18,200,16,8,'#0006');box(W/2-108,18,200*this.fuel/100,16,8,this.fuel>30?'#6fd08c':'#ff7a5c');const fast=this.vy>=74;text(fast?'Slow down':'Good speed',W/2+112,26,20,fast?'#ff9a86':'#8ff0b0','left');lives(this.lives,(x)=>{oval(x,24,9,8,'#eef2f8');box(x-9,27,18,8,3,'#e0a63e')});showBits()}}

// ---------------------------------------------------------------- A duck and five nests
G.duck={name:'Duck Crossing',how:'Cross the road, ride the logs, fill all five nests',sky:['#8fc46d','#7db35c'],hudY:580,pad:'Swipe to hop',flow:'swipe',keys:()=>({up:'Up',down:'Down',left:'Left',right:'Right'}),
 start(){Object.assign(this,{lives:3,level:1,nests:[0,0,0,0,0],t:0});bits=[];this.lanes();this.home()},
 lanes(){const s=1+this.level*.12;this.L=[];for(let r=1;r<=5;r++){const water=[],d=r%2?1:-1,n=r%2?3:4,len=[190,130,230,150,180][r-1];for(let i=0;i<n;i++)water.push({x:i*(k.W+240)/n,w:len});this.L[r]={v:d*[70,95,60,110,80][r-1]*s,o:water}}for(let r=7;r<=11;r++){const n=[3,2,4,2,3][r-7],l=[];for(let i=0;i<n;i++)l.push({x:i*(k.W+200)/n+rand(50),w:r===8?150:84,c:pick(['#e4573d','#f0b63a','#3f8fd0','#b064c9','#f3efe4'])});this.L[r]={v:(r%2?-1:1)*[120,95,150,210,110][r-7]*s,o:l}}},
 home(){this.x=k.W/2;this.r=12;this.hop=0;this.best_=12;this.dead=0;this.face=0},
 press(q){if(this.dead||!DIR[q])return;const [dx,dy]=DIR[q];this.x=clamp(this.x+dx*52,26,k.W-26);const r=clamp(this.r+dy,0,12);if(r!==this.r)this.r=r;this.hop=1;this.face=Math.atan2(dy,dx)+Math.PI/2;beep(500,.05,'triangle',.18,680);if(this.r<this.best_){this.best_=this.r;k.score+=10}if(this.r===0)this.nest()},
 nest(){const w=k.W/5,i=Math.floor(this.x/w),c=i*w+w/2;if(Math.abs(this.x-c)<62&&!this.nests[i]){this.nests[i]=1;k.score+=50;say(c,90,'+50','#fff4dd');burst(c,70,'#ffe08a',14);tune(660,880);if(this.nests.every(Boolean)){k.score+=200;this.level++;this.nests=[0,0,0,0,0];this.lanes();say(k.W/2,300,'All home! Level '+this.level,'#fff4dd');tune(523,659,784,1047)}this.home()}else this.lose('Missed the nest')},
 lose(t){if(this.dead)return;this.lives--;this.dead=1;say(clamp(this.x,120,k.W-120),this.r*45+20,t,'#fff4dd');burst(this.x,this.r*45+34,'#fff',16);beep(160,.4,'sawtooth',.25,60)},
 step(t){this.t+=t;fly(t);this.hop=Math.max(0,this.hop-t*6);for(const l of this.L)if(l)for(const o of l.o){o.x+=l.v*t;const S=k.W+240;if(l.v>0&&o.x>k.W+20)o.x-=S;if(l.v<0&&o.x+o.w<-20)o.x+=S}
  if(this.dead){this.dead-=t;if(this.dead<=0)this.lives?this.home():over('Out of ducks');return}
  const l=this.L[this.r];if(!l)return;if(this.r<6){const on=l.o.some(o=>this.x>o.x-6&&this.x<o.x+o.w+6);if(on){this.x+=l.v*t;if(this.x<0||this.x>k.W)this.lose('Swept away')}else this.lose('Splash!')}else if(l.o.some(o=>this.x+17>o.x&&this.x-17<o.x+o.w))this.lose('Honk!')},
 draw(){const g=k.g,W=k.W,R=45,y0=12;box(0,0,W,y0+R+6,0,'#5f9a48');box(0,y0+R,W,R*5,0,'#3d8fc4');for(let i=0;i<26;i++)box((i*173+this.t*14*(i%2?1:-1)+4000)%(W+60)-30,y0+R+12+(i*47)%(R*5-20),30,3,1.5,'#7fc1e6');box(0,y0+R*7,W,R*5,0,'#53565e');for(let r=8;r<12;r++)for(let x=10;x<W;x+=74)box(x,y0+R*r-2,38,4,2,'#e8dfb0');box(0,y0+R*6,W,R,0,'#a7cf7a');box(0,y0+R*12,W,60,0,'#a7cf7a');for(let i=0;i<14;i++){const x=(i*139)%W;disc(x,y0+R*(i%2?6:12)+14+(i*7)%16,3.500,i%3?'#fff':'#ffd6e4')}
  const w=W/5;for(let i=0;i<5;i++){const c=i*w+w/2;oval(c,y0+26,56,20,'#7a5a34');oval(c,y0+23,44,13,'#a37e4c');if(this.nests[i])this.duck(c,y0+18,0,.9)}
  for(let r=1;r<=5;r++)for(const o of this.L[r].o){const y=y0+R*r+R/2;box(o.x,y-15,o.w,32,16,'#6b4423');box(o.x,y-16,o.w,28,14,'#96643a');for(let i=24;i<o.w-20;i+=38)box(o.x+i,y-7+((i*7)%9),22,3,1.5,'#7d5230');oval(o.x+o.w-9,y-2,8,13,'#d3a872');oval(o.x+o.w-9,y-2,4,7,'#b3834f')}
  for(let r=7;r<=11;r++)for(const o of this.L[r].o){const y=y0+R*r+R/2,right=this.L[r].v>0;at(o.x+o.w/2,y,()=>{const h=o.w/2;box(-h+2,-13,o.w,34,8,'#0004');for(const a of[-h+16,h-28])for(const b of[-19,13])box(a,b,16,6,2,'#1e1e24');box(-h,-16,o.w,32,o.w>100?5:11,o.c);if(o.w>100){box(-h+4,-13,o.w-46,26,3,'#ffffff55');box(h-34,-13,28,26,6,'#ffffff30');box(h-18,-11,8,22,3,'#bfe3f2')}else{box(-14,-12,30,24,6,'#ffffff40');box(14,-11,8,22,3,'#bfe3f2');box(-22,-10,6,20,2,'#bfe3f2')}disc(h-3,-9,3,'#fff6c8');disc(h-3,9,3,'#fff6c8')},right?0:Math.PI)}
  if(!this.dead)this.duck(this.x,y0+R*this.r+R/2-this.hop*9,this.face,1+this.hop*.12);lives(this.lives,(x,y)=>this.duck(x,y+1,0,.62),580);text('Level '+this.level,W/2,581,22,'#2d4a1e');showBits()},
 duck(x,y,r,s){at(x,y,()=>{oval(0,5,17,15,'#0002');oval(0,3,15,17,'#ffd84d');oval(-10,4,6,11,'#f0bd2b',.3);oval(10,4,6,11,'#f0bd2b',-.3);disc(0,-11,10,'#ffe06b');path('#f08a2c',[-6,-18],[6,-18],[0,-28]);disc(-4.500,-13,2,'#2a2118');disc(4.500,-13,2,'#2a2118')},r,s)}}

// ---------------------------------------------------------------- Rows of jellies from space
G.jelly={name:'Jelly Invasion',how:'Pop the space jellies before they land',sky:['#1b1140','#3f1f5e'],pad:'Slide to move',flow:'slide',keys:()=>({left:'Left',right:'Right',a:'Hold to shoot'}),
 start(){Object.assign(this,{x:k.W/2,lives:3,wave:1,s:[],z:0,t:0,safe:0,boss:null,bt:12});bits=[];this.stars=Array.from({length:60},()=>({x:rand(1),y:rand(500),r:.6+rand(1.5)}));this.set()},
 set(){this.j=[];const n=10,g=Math.min(78,(k.W-260)/n);for(let r=0;r<Math.min(5,3+Math.ceil(this.wave/2));r++)for(let i=0;i<n;i++)this.j.push({x:120+i*g,y:100+r*46,r});this.d=1;this.drops=[];this.walls=[];for(let q=0;q<4;q++)for(let a=0;a<6;a++)for(let b=0;b<3;b++)if(!(b===2&&(a===2||a===3)))this.walls.push({x:k.W*(.14+.24*q)-39+a*13,y:470+b*13})},
 slide(dx){this.x=clamp(this.x+dx,34,k.W-34)},press(){},
 step(t){this.t+=t;fly(t);this.safe-=t;move(this,34,k.W-34,560,t);this.z-=t;if(k.held.a&&this.z<=0){this.z=.34;this.s.push({x:this.x,y:530});beep(880,.07,'square',.08,440)}
  const v=(16+this.wave*5+(1-this.j.length/50)*105)*this.d*t;let turn=false;for(const q of this.j){q.x+=v;if(q.x<34||q.x>k.W-34)turn=true}if(turn){this.d*=-1;for(const q of this.j){q.x+=this.d*Math.abs(v)*2;q.y+=15}}
  if(rand(1)<t*(.55+this.wave*.14)&&this.drops.length<4+this.wave){const q=pick(this.j);this.drops.push({x:q.x,y:q.y+16,c:q.r})}
  if(this.boss){this.boss.x+=this.boss.v*t;if(this.boss.x<-60||this.boss.x>k.W+60){this.boss=null;this.bt=12+rand(8)}}else if((this.bt-=t)<=0){const l=rand(1)<.5;this.boss={x:l?-50:k.W+50,v:l?130:-130}}
  for(const p of this.s){p.y-=720*t;if(p.y<30){p.off=1;continue}const i=this.j.findIndex(q=>Math.abs(q.x-p.x)<22&&Math.abs(q.y-p.y)<18);if(i>=0){const q=this.j[i];p.off=1;this.j.splice(i,1);const s=[40,30,20,10,10][q.r];k.score+=s;burst(q.x,q.y,this.C[q.r],10);beep(420+rand(120),.1,'sine',.25,140);continue}
   if(this.boss&&Math.abs(this.boss.x-p.x)<34&&p.y<78){p.off=1;k.score+=150;say(this.boss.x,90,'+150','#ffe08a');burst(this.boss.x,64,'#ff8ab8',22);tune(880,1100,1320);this.boss=null;this.bt=14+rand(8);continue}
   const w=this.walls.findIndex(q=>Math.abs(q.x+6-p.x)<8&&Math.abs(q.y+6-p.y)<10);if(w>=0){this.walls.splice(w,1);p.off=1}}
  for(const p of this.drops){p.y+=(190+this.wave*14)*t;const w=this.walls.findIndex(q=>Math.abs(q.x+6-p.x)<9&&Math.abs(q.y+6-p.y)<10);if(w>=0){this.walls.splice(w,1);p.off=1}else if(p.y>610)p.off=1;else if(this.safe<=0&&Math.abs(p.x-this.x)<28&&p.y>530&&p.y<575){p.off=1;this.lives--;this.safe=1.8;burst(this.x,550,'#ffc247',22);beep(110,.5,'sawtooth',.3,40);if(!this.lives)return over('The jellies won')}}
  this.s=this.s.filter(p=>!p.off);this.drops=this.drops.filter(p=>!p.off);if(this.j.some(q=>q.y>505)){return over('The jellies landed')}this.walls=this.walls.filter(q=>!this.j.some(j=>Math.abs(j.x-q.x-6)<24&&Math.abs(j.y-q.y)<20))
  if(!this.j.length){this.wave++;k.score+=100;say(k.W/2,280,'Wave '+this.wave,'#ffe08a');tune(523,659,784);this.set()}},
 C:['#ff8ab8','#ffb35c','#ffe066','#7ee0a0','#6fc3ff'],
 draw(){const g=k.g,W=k.W;for(const q of this.stars)disc(q.x*W,q.y,q.r,'#ffffff99');g.fillStyle='#5b3b86';g.beginPath();g.moveTo(0,600);for(let x=0;x<=W+20;x+=20)g.lineTo(x,578+Math.sin(x*.02)*5);g.lineTo(W+20,600);g.fill()
  for(const q of this.j){const c=this.C[q.r],b=Math.sin(this.t*5+q.x*.05);g.strokeStyle=c;g.lineWidth=4;g.lineCap='round';for(const a of[-11,-4,4,11]){g.beginPath();g.moveTo(q.x+a,q.y+4);g.quadraticCurveTo(q.x+a+b*4,q.y+11,q.x+a-b*3,q.y+18);g.stroke()}g.fillStyle=c;g.beginPath();g.arc(q.x,q.y,18+b,Math.PI,TAU);g.quadraticCurveTo(q.x+18,q.y+8,q.x,q.y+7);g.quadraticCurveTo(q.x-18,q.y+8,q.x-18-b,q.y);g.fill();oval(q.x-6,q.y-10,5,3,'#ffffff77',-.5);disc(q.x-6,q.y-2,3,'#2a1740');disc(q.x+6,q.y-2,3,'#2a1740')}
  if(this.boss){const x=this.boss.x;oval(x,68,38,11,'#c9a7ff');oval(x,58,18,13,'#dff6ff');disc(x,58,6,'#7ee0a0');for(let i=-2;i<3;i++)disc(x+i*14,70,3,Math.floor(this.t*8+i)%2?'#ffe066':'#ff8ab8')}
  for(const q of this.walls)box(q.x,q.y,13,13,2,'#a78bd6');for(const p of this.s)box(p.x-2.5,p.y-10,5,20,2.500,'#ffe066');for(const p of this.drops){oval(p.x,p.y,5,8,this.C[p.c]);oval(p.x-1,p.y-2,1.5,3,'#fff9')}
  if(this.safe<=0||Math.sin(this.t*30)>0)at(this.x,552,()=>{oval(0,18,32,5,'#0004');path('#8b93a8',[-30,14],[-10,-6],[10,-6],[30,14]);box(-30,8,60,10,5,'#e8eaf2');box(-5,-22,10,20,4,'#ffc247');oval(0,0,12,9,'#6fc3ff');oval(-3,-3,4,2.500,'#fff9')});lives(this.lives,(x)=>{box(x-13,26,26,7,3,'#e8eaf2');box(x-2.5,16,5,11,2,'#ffc247')});text('Wave '+this.wave,W/2,26,22,'#e9ddf5');showBits()}}
return G
}
