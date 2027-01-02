// Games on the TV, played with the phone. The phone sends which button is down; each game says which buttons it answers to right now,
// and only those light up on the phone. Scores and photos stay on this TV.
window.tvGames=(()=>{
const css=document.createElement('style');css.textContent='.gaming #home,.gaming #screen{visibility:hidden!important}.gaming :is(#home,#screen) *{animation:none!important;visibility:hidden!important}#gameRoom{position:fixed;inset:0;z-index:60;background:#0d1220;overflow:hidden;touch-action:none}#gameRoom canvas,#gameRoom iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}#gameLeave{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);z-index:3;min-height:60px;padding:0 30px;border:2px solid #e8ce93;border-radius:14px;background:#211b15ee;color:#f4e8d2;font:700 22px "DM Sans",sans-serif}#gameSay{position:absolute;left:50%;top:24px;transform:translateX(-50%);z-index:3;padding:12px 20px;border-radius:12px;background:#211b15ee;color:#f4e8d2;font:600 20px "DM Sans",sans-serif;text-align:center;max-width:90%}#gameRoom [hidden]{display:none!important}';document.head.append(css)
const room=document.createElement('div');room.id='gameRoom';room.hidden=true;room.innerHTML='<div id="gameStage"></div><div id="gameSay" role="status" hidden></div><button type="button" id="gameLeave" hidden>Leave the game</button>';document.body.append(room)
const stage=room.querySelector('#gameStage'),sayBox=room.querySelector('#gameSay'),leave=room.querySelector('#gameLeave')
const rand=n=>Math.random()*n,pick=a=>a[Math.floor(rand(a.length))],clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=a=>{for(let i=a.length;i>1;){const j=Math.floor(rand(i--));[a[i],a[j]]=[a[j],a[i]]}return a}
const BEST='family-tv-best';let best={};try{best=JSON.parse(localStorage.getItem(BEST))||{}}catch{}
const keepBest=()=>{try{localStorage.setItem(BEST,JSON.stringify(best))}catch{}}
let sayT;function say(t,ms=5000){clearTimeout(sayT);sayBox.textContent=t;sayBox.hidden=!t;if(t&&ms)sayT=setTimeout(()=>sayBox.hidden=true,ms)}

// --- Sound, made here, at the TV's own volume
let ac,out,spk,raw;const level=()=>v.muted?0:Math.pow(loud/100,1.15)
function audio(){try{if(!ac){ac=new AudioContext();out=ac.createGain();spk=ac.createGain();raw=ac.createGain();out.connect(spk).connect(ac.destination);out.connect(raw)}if(ac.state==='suspended')ac.resume().catch(()=>{});out.gain.value=v.muted?0:1;spk.gain.value=far()?0:level();return {ac,out}}catch{return null}}
const band=window.gameMusic(audio)
const far=()=>!!window.bigTV?.plays
function beep(f,d=.09,type='triangle',vol=.3,to){try{if(!audio())return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d)}catch{}}
const tune=(...n)=>n.forEach((f,i)=>setTimeout(()=>beep(f,.16),i*95))

// --- Shared by our own games. The picture is always 600 tall and as wide as the screen, so it fills it edge to edge
let g,cv,W=1024,H=600,game=null,phase='',held={},raf=0,last=0,paused=false,score=0,lines='',again=0
const INK='#fff4dd',GOLD='#ffc247',SKY='#13203a'
const text=(t,x,y,size=30,color=INK,align='center')=>{g.fillStyle=color;g.font='700 '+size+'px Fredoka,"DM Sans",sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillText(t,x,y)}
const box=(x,y,w,h,r,color)=>{g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
const disc=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
const over=(t,low)=>{phase='over';again=performance.now()+500;lines=t;const b=best[game.id];if(score>0&&(b===undefined||(low?score<b:score>b))){best[game.id]=score;keepBest();lines+='|New best!'}tune(...(low?[523,659,784,1047]:[440,370,330]));tell()}

// Photos from the TV's own albums, cut to fill. They are only drawn on this screen
async function photos(n,w,h){
 const all=mix([...new Set(list.flatMap(c=>c.demo?[]:mediaFiles(c)).filter(photoFile))]),got=[]
 for(const f of all.slice(0,n*4)){if(got.length>=n)break;try{const b=await createImageBitmap(f),c=document.createElement('canvas');c.width=w;c.height=h;const k=Math.max(w/b.width,h/b.height);c.getContext('2d').drawImage(b,(w-b.width*k)/2,(h-b.height*k)*.3,b.width*k,b.height*k);b.close();got.push(c)}catch{}}
 return got
}
const SHAPES=[['#e4573d',3],['#f0a63a',4],['#4fae62',5],['#3f8fd0',6],['#9a63c9',8],['#e07ba8',40]]
function drawn(n,w,h){return Array.from({length:n},(_,i)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),[col,k]=SHAPES[i%6];x.fillStyle='#f7ecd6';x.fillRect(0,0,w,h);x.fillStyle=col;x.beginPath();for(let q=0;q<k;q++){const a=q/k*2*Math.PI-Math.PI/2;x.lineTo(w/2+Math.cos(a)*h*.36,h/2+Math.sin(a)*h*.36)}x.fill();return c})}
const cover=(c,x,y,w,h)=>g.drawImage(c,x,y,w,h)

const OWN={
// Paddle and bricks
bricks:{name:'Brick Bounce',how:'Bounce the ball and clear the bricks',pad:'Slide to move',flow:'slide',keys:()=>held_ball()?{left:'Left',right:'Right',a:'Launch'}:{left:'Left',right:'Right'},
 start(){Object.assign(this,{x:W/2,lives:3,wave:1,age:1.5,chips:[]});this.wall();this.rest()},
 wall(){this.b=[];const n=11,w=(W-112)/n,rows=Math.min(7,3+this.wave);for(let r=0;r<rows;r++)for(let i=0;i<n;i++)if((r+i*this.wave)%5||this.wave===1)this.b.push({x:56+i*w,y:84+r*43,w,h:33,n:r})},
 rest(){this.stuck=true;this.q={x:this.x,y:530,vx:0,vy:0}},
 press(k){if(k==='a'&&this.stuck){this.stuck=false;const s=330+this.wave*30;this.q.vx=(rand(1)<.5?-1:1)*s*.45;this.q.vy=-s;beep(520);tell()}},
 slide(dx){this.x=clamp(this.x+dx,75,W-75)},
 smash(b){for(let i=0;i<11;i++){const a=rand(7),v=70+rand(190),L=.45+rand(.3);this.chips.push({x:b.x+b.w*(.15+rand(.7)),y:b.y+b.h*rand(1),vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,a:rand(7),s:(rand(1)-.5)*14,r:3+rand(5),c:b.n%4,l:L,L})}},
 step(t){this.age+=t;for(const c of this.chips){c.x+=c.vx*t;c.y+=c.vy*t;c.vy+=520*t;c.a+=c.s*t;c.l-=t}this.chips=this.chips.filter(c=>c.l>0);this.x=clamp(this.x+((held.right?1:0)-(held.left?1:0))*720*t,75,W-75);const q=this.q;if(this.stuck){q.x=this.x;return}
  for(let n=0;n<3;n++){const d=t/3;q.x+=q.vx*d;if(q.x<10||q.x>W-10){q.vx=q.x<10?Math.abs(q.vx):-Math.abs(q.vx);beep(300,.04)}q.y+=q.vy*d;if(q.y<46){q.vy=Math.abs(q.vy);beep(300,.04)}
   if(q.vy>0&&q.y>540&&q.y<562&&Math.abs(q.x-this.x)<84){const s=Math.min(760,Math.hypot(q.vx,q.vy)*1.02),a=clamp((q.x-this.x)/84,-1,1)*1.05;q.vx=Math.sin(a)*s;q.vy=-Math.cos(a)*s;beep(420,.05)}
   const i=this.b.findIndex(b=>q.x>b.x-9&&q.x<b.x+b.w+9&&q.y>b.y-9&&q.y<b.y+b.h+9);if(i>=0){const b=this.b[i],side=Math.min(Math.abs(q.x-b.x),Math.abs(q.x-b.x-b.w))<Math.min(Math.abs(q.y-b.y),Math.abs(q.y-b.y-b.h));if(side)q.vx*=-1;else q.vy*=-1;this.b.splice(i,1);this.smash(b);score+=10;beep(620+rand(200),.06)}}
  if(!this.b.length){this.wave++;tune(523,659,784);this.wall();this.rest();tell()}
  else if(q.y>H+20){this.lives--;if(!this.lives)over('Out of balls');else{beep(180,.3,'sawtooth',.2,70);this.rest();tell()}}}},
// A train that picks up presents and grows a wagon each time
train:{cross:'Steer',name:'Long Train',how:'Pick up presents. Don’t hit your own wagons',pad:'Swipe to steer',flow:'swipe',keys:()=>({up:'Up',down:'Down',left:'Left',right:'Right'}),
 start(){this.c=Math.floor(W/40);this.r=this.rows;this.t=[{x:6,y:6},{x:5,y:6},{x:4,y:6}];this.d={x:1,y:0};this.turns=[];this.w=0;this.gift();if(phase==='play')band.whistle()},
 gift(){do this.g={x:Math.floor(rand(this.c)),y:Math.floor(rand(this.r)),c:pick(['#e4573d','#4fae62','#3f8fd0','#b064c9'])};while(this.t.some(p=>p.x===this.g.x&&p.y===this.g.y))},
 press(k){const d={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}}[k],now=this.turns.at(-1)||this.d;if(d&&!d.x===!!now.x&&this.turns.length<3)this.turns.push(d)},
 step(t){this.w+=t;const wait=Math.max(.075,.17-this.t.length*.0022);if(this.w<wait)return;this.w=0;this.d=this.turns.shift()||this.d
  const h={x:(this.t[0].x+this.d.x+this.c)%this.c,y:(this.t[0].y+this.d.y+this.r)%this.r};if(this.t.slice(0,-1).some(p=>p.x===h.x&&p.y===h.y))return over('You ran into your train')
  this.t.unshift(h);if(h.x===this.g.x&&h.y===this.g.y){score++;score%5?tune(660,880):band.whistle();this.gift()}else this.t.pop()}},
// Your family photos, face down in pairs
match:{cross:'Pick a card',name:'Photo Match',how:'Find the pairs of your own photos',pad:'Swipe to move, tap to turn over',flow:'swipe',low:true,unit:'tries',keys:()=>({up:'Up',down:'Down',left:'Left',right:'Right',a:'Turn over'}),
 async load(){const p=await photos(6,320,240);this.pics=p.length>=6?p:[...p,...drawn(6-p.length,320,240)]},
 start(){this.k=mix([0,1,2,3,4,5,0,1,2,3,4,5]).map(n=>({n,up:0,show:false,done:false}));this.at=0;this.open=[];this.w=0},
 press(k){const x=this.at%4,y=this.at>>2;if(k==='left')this.at=y*4+(x+3)%4;if(k==='right')this.at=y*4+(x+1)%4;if(k==='up')this.at=(y+2)%3*4+x;if(k==='down')this.at=(y+1)%3*4+x;if(k!=='a')return beep(260,.03)
  const c=this.k[this.at];if(c.show||c.done||this.open.length>1)return;c.show=true;this.open.push(c);beep(440,.07);if(this.open.length===2){score++;this.w=this.open[0].n===this.open[1].n?.45:1.15}},
 step(t){for(const c of this.k)c.up+=clamp((c.show||c.done?1:0)-c.up,-t*5,t*5);if(this.w&&(this.w-=t)<=0){this.w=0;const [a,b]=this.open;this.open=[];if(a.n===b.n){a.done=b.done=true;tune(660,880);if(this.k.every(c=>c.done))over('All matched in '+score+' tries',true)}else a.show=b.show=false}}},
// One family photo in mixed-up squares. Pick two and they trade places. A piece that is where it belongs stays put
slide:{cross:'Choose',name:'Photo Puzzle',how:'Swap the mixed-up pieces to fix your photo',pad:'Swipe to choose, tap to pick',flow:'swipe',low:true,unit:'swaps',keys:()=>OWN.slide.look>0?{a:'Mix it up'}:{up:'Up',down:'Down',left:'Left',right:'Right',a:OWN.slide.hand<0?'Pick up':OWN.slide.hand===OWN.slide.at?'Put back':'Swap',b:'Hold to peek'},
 async load(){this.pic=(await photos(1,1024,600))[0]||drawn(1,1024,600)[0]},
 start(){this.p=[...Array(12).keys()];this.look=3;this.hand=-1;this.at=0;this.flash=[0,0,0,0,0,0,0,0,0,0,0,0]},
 mix(){this.look=0;do mix(this.p);while(this.p.some((n,i)=>n===i));this.at=5;beep(330,.08);tell()},
 press(k){if(this.look>0){if(k==='a')this.mix();return}if(k==='b')return
  const d={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[k];if(d){let x=this.at%4,y=this.at>>2;do{x=(x+d[0]+4)%4;y=(y+d[1]+3)%3}while(0);this.at=y*4+x;return beep(260,.03)}
  if(this.hand<0){if(this.p[this.at]===this.at)return beep(160,.1);this.hand=this.at;beep(440,.06);return tell()}
  if(this.hand===this.at){this.hand=-1;beep(300,.05);return tell()}
  if(this.p[this.at]===this.at)return beep(160,.1)
  const a=this.hand,b=this.at;[this.p[a],this.p[b]]=[this.p[b],this.p[a]];this.hand=-1;score++;let good=0;for(const i of [a,b])if(this.p[i]===i){this.flash[i]=1;good=1}good?tune(660,880):beep(330,.06);if(this.p.every((n,i)=>n===i))over('Fixed in '+score+(score===1?' swap':' swaps'),true);else tell()},
 step(t){if(this.look>0&&(this.look-=t)<=0)this.mix();for(let i=0;i<12;i++)this.flash[i]=Math.max(0,this.flash[i]-t*1.6)}},
// A little ship among tumbling rocks
rocks:{cross:'Fly',name:'Rock Storm',how:'Fly through the rocks and break them up',pad:'Slide to fly',flow:'slide',keys:()=>({up:'Up',down:'Down',left:'Left',right:'Right',a:'Hold to blast'}),
 start(){Object.assign(this,{x:140,y:300,s:[],r:[],f:[],w:0,z:0,t:0,lives:3,safe:2});this.stars=Array.from({length:70},()=>({x:rand(W),y:rand(H),k:.3+rand(1)}))},
 slide(dx,dy){this.x=clamp(this.x+dx,40,W-60);this.y=clamp(this.y+dy,70,H-40)},press(){},
 step(t){this.t+=t;this.safe-=t;const v_=430*t;this.slide(((held.right?1:0)-(held.left?1:0))*v_,((held.down?1:0)-(held.up?1:0))*v_);for(const q of this.stars){q.x-=q.k*110*t;if(q.x<0)q.x=W}
  this.z-=t;if(held.a&&this.z<=0){this.z=.17;this.s.push({x:this.x+34,y:this.y});beep(900,.06,'square',.08,300)}
  this.w-=t;if(this.w<=0){this.w=Math.max(.28,.95-this.t*.009);const r=pick([22,34,48]);this.r.push({x:W+60,y:60+rand(H-90),r,v:150+rand(140)+this.t*2,d:(rand(1)-.5)*70,a:0,hp:r>40?3:r>30?2:1})}
  for(const q of this.s)q.x+=900*t;for(const q of this.r){q.x-=q.v*t;q.y=clamp(q.y+q.d*t,55,H-30);q.a+=t}
  for(const q of this.r)for(const p of this.s)if(!p.off&&!q.off&&Math.hypot(p.x-q.x,p.y-q.y)<q.r+8){p.off=1;if(!--q.hp){q.off=1;score+=q.r>40?50:q.r>30?20:10;beep(150,.18,'sawtooth',.2,50);for(let i=0;i<8;i++)this.f.push({x:q.x,y:q.y,a:rand(7),l:.4})}else beep(240,.05)}
  for(const q of this.r)if(!q.off&&this.safe<0&&Math.hypot(q.x-this.x,q.y-this.y)<q.r+16){q.off=1;this.lives--;this.safe=1.8;beep(110,.4,'sawtooth',.3,40);if(!this.lives)return over('Ship lost')}
  for(const p of this.f){p.x+=Math.cos(p.a)*150*t;p.y+=Math.sin(p.a)*150*t;p.l-=t}this.f=this.f.filter(p=>p.l>0);this.s=this.s.filter(p=>!p.off&&p.x<W+20);this.r=this.r.filter(q=>!q.off&&q.x>-70)}},
// First to seven against the TV
paddles:{cross:'Move',name:'Paddle Duel',how:'First to 7 points against the TV',pad:'Slide up and down',flow:'slide',keys:()=>OWN.paddles.hold?{up:'Up',down:'Down',a:'Serve'}:{up:'Up',down:'Down'},
 start(){Object.assign(this,{y:300,o:300,me:0,tv:0,hold:true,q:{x:70,y:300,vx:0,vy:0}})},
 press(k){if(k==='a'&&this.hold){this.hold=false;this.q.vx=430;this.q.vy=(rand(1)-.5)*300;beep(520);tell()}},slide(dx,dy){this.y=clamp(this.y+dy,112,H-104)},
 step(t){this.y=clamp(this.y+((held.down?1:0)-(held.up?1:0))*560*t,112,H-104);const q=this.q;if(this.hold){q.x=140;q.y=this.y;this.o+=clamp(H/2-this.o,-200*t,200*t);return}
  this.o+=clamp((q.vx>0?q.y:H/2)-this.o,-(235+this.me*22)*t,(235+this.me*22)*t);q.x+=q.vx*t;q.y+=q.vy*t;if(q.y<68||q.y>H-62){q.y=clamp(q.y,68,H-62);q.vy*=-1;beep(280,.04)}
  const hit=(x,y,d)=>{if(Math.abs(q.x-x)<26&&Math.abs(q.y-y)<70&&Math.sign(q.vx)===-d){const s=Math.min(1050,Math.abs(q.vx)*1.06);q.vx=d*s;q.vy=clamp((q.y-y)/60,-1,1)*s*.75;beep(d>0?460:380,.05)}};hit(108,this.y,1);hit(W-108,this.o,-1);this.o=clamp(this.o,112,H-104)
  if(q.x<56||q.x>W-56){if(q.x<W/2)this.tv++;else{this.me++;score=this.me}beep(q.x<W/2?180:700,.25);this.hold=true;if(this.me===7||this.tv===7){over(this.me===7?'You win '+this.me+' to '+this.tv+'!':'The TV wins '+this.tv+' to '+this.me)}else tell()}}}
}
const held_ball=()=>OWN.bricks.stuck
// Saturday Soccer: four a side against the TV. The match itself is the game in games/soccer, which runs out of sight in its own page. Here its picture is drawn, big, and the buttons are passed on
// The second player, on a phone that scanned the code on the first screen (remote/two-tv.js). Nobody there: the TV plays the Rockets
const p2={on:false,held:{},sx:0,sy:0,b:'',invite:null,ready:false}
OWN.soccer={two:true,cross:'Run',name:'Saturday Soccer',how:'Four a side. First to three goals wins',pad:'Slide and hold to run',flow:'stick',sky:['#18292c','#18292c'],hud(){},
 keys:()=>{const mine=OWN.soccer.own===0;return {up:'Up',down:'Down',left:'Left',right:'Right',a:mine?'Shoot':'Tackle',b:mine?'Pass':'Next player'}},
 api(){try{return this.f?.contentWindow?.SaturdaySoccer||null}catch{return null}},
 load(){return new Promise((ok,no)=>{const f=document.createElement('iframe');f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.style.cssText='opacity:0;pointer-events:none';const t=setTimeout(no,15000);f.onload=()=>{clearTimeout(t);this.f=f;this.api()?ok():no()};f.onerror=()=>{clearTimeout(t);no()};f.src=here+'soccer/index.html';stage.append(f)})},
 start(){this.sx=this.sy=0;this.own=null;this.bAs='';this.said='';this.goals='0-0';this.on=phase==='play';p2.held={};p2.sx=p2.sy=0;if(this.on)p2.on?this.api()?.start():this.api()?.startSolo()},
 stick(x=0,y=0){this.sx=clamp(x/.16,-1,1);this.sy=clamp(y/.16,-1,1)},
 press(k){if(k==='b')this.bAs=this.own===0?'pass':'switch'},
 step(){const a=this.api();if(!a||!this.on)return
  const x=(held.right?1:0)-(held.left?1:0)||this.sx||0,y=(held.down?1:0)-(held.up?1:0)||this.sy||0
  a.setInput(1,{x,y,kick:!!held.a,pass:!!held.b&&this.bAs==='pass',switch:!!held.b&&this.bAs==='switch'});if(p2.on){const h=p2.held;a.setInput(2,{x:(h.right?1:0)-(h.left?1:0)||p2.sx,y:(h.down?1:0)-(h.up?1:0)||p2.sy,kick:!!h.a,pass:!!h.b&&p2.b==='pass',switch:!!h.b&&p2.b==='switch'})}a.tick(performance.now())
  const q=a.getState(),own=q.owner,goals=q.score.join('-')
  if(q.notice!==this.said){this.said=q.notice;if(q.notice==='SHOT!')beep(240,.09,'square',.14,90);else if(q.notice==='PASS!')beep(520,.05,'triangle',.14)}
  if(goals!==this.goals){const me=q.score[0]>+this.goals.split('-')[0];this.goals=goals;me||p2.on?tune(523,659,784,1047):tune(392,330,262)}
  if(own!==this.own){this.own=own;tell()}
  if(!q.live&&q.ended){this.on=false;const [me,tv]=q.score;over(p2.on&&me!==tv?(me>tv?'Comets win ':'Rockets win ')+Math.max(me,tv)+' to '+Math.min(me,tv)+'!':me>tv?'You win '+me+' to '+tv+'!':me<tv?'The Rockets win '+tv+' to '+me:'A draw, '+me+' all')}},
 draw(){const c=this.f?.contentDocument?.querySelector('canvas');g.fillStyle='#18292c';g.fillRect(0,0,W,H);if(!c)return;const k=Math.min(W/c.width,H/c.height),s=g.imageSmoothingEnabled;g.imageSmoothingEnabled=false;g.drawImage(c,(W-c.width*k)/2,(H-c.height*k)/2,c.width*k,c.height*k);g.imageSmoothingEnabled=s}}
// The newer games are in games-more.js. They get the same tools
const kit={rand,pick,clamp,mix,text,box,disc,beep,tune,over,tell:()=>tell(),get g(){return g},get W(){return W},get held(){return held},get score(){return score},set score(x){score=x},get phase(){return phase},on(x,f){const old=g;g=x;try{f()}finally{g=old}}}
Object.assign(OWN,window.moreGames(kit));const look=kit.look=window.gamesLook(kit);for(const id in look.L)Object.assign(OWN[id],look.L[id])
// Rock Storm grew into a game with loot and bosses, see games-rocks.js
if(window.rockStorm){Object.assign(OWN.rocks,window.rockStorm(kit));if(best.rocks>26000){best.rocks=26000;keepBest()}}
if(window.monsterDiner)Object.assign(OWN.burger,window.monsterDiner(kit,{...OWN.burger}))
for(const k in OWN)OWN[k].id=k
const SNOW={id:'snow',name:'Snowball Crush',how:'Roll downhill, grow huge and smash everything'}
// Two consoles: Atari cartridges (games-carts.js) and Dad's games (games-dad.js). Both are used the same way
const carts=window.tvCarts(kit),dad=window.dadGames(),deck_=()=>game?.sega?dad:carts,every=()=>[...all,...dad.free,...dad.mine,...carts.free,...carts.mine]
const all=[SNOW,...['soccer','burger','cops','rover','garden','duck','jelly','lander','match','slide','bricks','train','rocks','paddles'].map(k=>OWN[k])]

function paint(){
 g.setTransform(cv.height/H,0,0,cv.height/H,0,0);const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,game.sky?.[0]||'#1c2f52');sky.addColorStop(1,game.sky?.[1]||SKY);g.fillStyle=sky;g.fillRect(0,0,W,H)
 if(phase==='load')return text('Getting ready…',W/2,H/2,34)
 const {words}=look
 if(phase==='title'){const c=look.cover(game.id);if(c)look.whole('c-'+game.id,game.id==='rocks');else game.draw();const v=g.createLinearGradient(0,150,0,H);v.addColorStop(0,'#14080400');v.addColorStop(.45,'#140804c0');v.addColorStop(1,'#140804f2');g.fillStyle=v;g.fillRect(0,0,W,H);words(game.name,W/2,352,92);words(game.how,W/2,428,30,'#f3dfbd');if(best[game.id]!==undefined)words('Best '+best[game.id]+(game.unit?' '+game.unit:''),W/2,472,28,GOLD);const p=1+Math.sin(performance.now()/330)*.02;g.save();g.translate(W/2,532);g.scale(p,p);box(-215,-27,430,54,27,'#d8362f');box(-215,-27,430,25,20,'#ffffff1c');words(window.tvByRemote?.()?'Press OK on the remote':'Press A on your phone',0,1,28);g.restore();if(game.alt)words(window.tvByRemote?.()?game.alt+': press down':'Press B for '+game.alt.toLowerCase(),W/2,581,24,'#d9b8ff');if(game.two)seat2(words);return}
 game.draw();if(phase==='play'&&game.id!=='paddles'&&game.id!=='slide')game.hud?game.hud(score,best[game.id]):words('Score '+score,58,game.hudY||38,34,undefined,'left')
 if(paused||phase==='over'){const peek=phase==='over'&&game.id==='slide';g.fillStyle=peek?'#14080455':'#140804b0';g.fillRect(0,0,W,H);const l=paused?['Paused']:lines.split('|'),y=peek?330:160;box(W/2-330,y,660,262,28,'#c79a4e');box(W/2-326,y+4,652,254,25,'#2b1812f5');words(l[0],W/2,y+70,Math.min(56,1050/l[0].length+16));if(l[1])words(l[1],W/2,y+134,36,GOLD);else if(!paused&&best[game.id]!==undefined)words((game.low?'':'Score '+score+'   ')+'Best '+best[game.id],W/2,y+134,32,'#f3dfbd');for(const [x,k,c,s] of [[W/2-240,'A','#d8362f',paused?'Carry on':'Play again'],[W/2+90,'B','#4a4442','Quit']]){disc(x,y+205,24,c);words(k,x,y+207,28);words(s,x+38,y+207,29,undefined,'left')}}
 if(phase==='over'&&game.two)seat2(words)
}
function size(){if(!cv)return;const k=Math.min(1.5,devicePixelRatio||1);cv.width=Math.round(innerWidth*k);cv.height=Math.round(innerHeight*k);W=H*innerWidth/innerHeight;if(phase!=='load')paint()}
addEventListener('resize',size)
function loop(t){raf=requestAnimationFrame(loop);const d=Math.min(.05,(t-last)/1000);last=t;if(phase==='play'&&!paused)game.step(d);if(phase!=='')paint();if(phase==='play'&&!paused&&!document.hidden)band.play(game.id);else band.stop()}
async function openOwn(o){
 cv=document.createElement('canvas');g=cv.getContext('2d',{alpha:false});stage.replaceChildren(cv);game=o;phase='load';size();paint();const mine=o;try{await Promise.all([o.load?.(),look.load(o.id)])}catch{if(game===mine)fail('The pictures for this game didn’t load. Try again.');return}if(game!==mine||!cv)return
 score=0;if(game.alt)game.mode=false;game.start();phase='title';last=performance.now();raf=requestAnimationFrame(loop);tell()
}
// The code for a second player: big on the first screen, small beside the result
function seat2(words){
 const big=phase==='title',w=big?224:146,x=W-w-(big?44:18),y=big?26:176,q=big?188:122
 if(p2.on){box(x,y,w,big?104:96,18,'#c79a4e');box(x+4,y+4,w-8,(big?104:96)-8,15,'#1f4d6b');words('Player 2 is in!',x+w/2,y+(big?38:34),big?28:19);words('The Rockets, in blue',x+w/2,y+(big?72:64),big?20:14,'#cfe9ff');return}
 if(!p2.invite||!p2.ready)return
 box(x,y,w,q+(big?84:62),18,'#c79a4e');box(x+4,y+4,w-8,q+(big?76:54),15,'#2b1812');g.drawImage(p2.invite,x+(w-q)/2,y+14,q,q);words('Player 2',x+w/2,y+q+(big?35:29),big?26:18,GOLD);words('Scan with a phone',x+w/2,y+q+(big?62:49),big?20:13)
}
const own2=()=>game?.two&&game.own===1,keys2=()=>phase==='load'?{}:phase==='title'?{a:'Start'}:phase==='over'?{a:'Play again'}:paused?{a:'Carry on'}:{up:'Up',down:'Down',left:'Left',right:'Right',a:own2()?'Shoot':'Tackle',b:own2()?'Pass':'Next player'}
// The second player, whoever brings the controller: a phone that scanned the code, a second PlayStation or Xbox controller here, or one paired with the phone
const sitters=new Set,duo={get can(){return !!(game?.two||game?.sega&&phase==='play')},get on(){return sitters.size>0},get held(){return game?.two?{...p2.held}:Object.fromEntries((game?.sega?dad.held2:[]).map(k=>[k,true]))},
 seat(on,who){if(sitters.has(who)===on)return;on?sitters.add(who):sitters.delete(who);if(!on)this.free();two.seat(sitters.size>0)},
 key(k,d){if(!game)return;if(game.two)return two.key(k,d);if(!game.sega)return;used=Date.now();if(k==='pause')return d?key(k,d):0;if(!d)return dad.press(k,false,2);if(paused){if(k==='a'||k==='b')key(k,d);return}if(phase==='play'&&keys()[k])dad.press(k,true,2)},
 free(){if(game?.two)two.free();else if(game?.sega)dad.free2()}}
const two={get can(){return !!game?.two},set invite(c){p2.invite=c},get invite(){return p2.invite},set ready(x){p2.ready=!!x},get on(){return p2.on},get held(){return {...p2.held}},
 seat(on){if(p2.on===on)return;p2.on=on;p2.held={};p2.sx=p2.sy=0;if(!game?.two)return;if(phase==='play'){game.api()?.setSolo(!on);say(on?'Player 2 is in and takes over the Rockets':'Player 2 left. The TV plays the Rockets now',3500)}if(on)tune(659,784,988);tell()},
 key(k,d){used=Date.now();if(!game?.two)return;if(!d){delete p2.held[k];return}if(!keys2()[k])return;if(phase==='title')return begin();if(phase==='over'){if(performance.now()>=again)begin();return}if(paused){paused=false;tell();return}p2.held[k]=true;if(k==='b')p2.b=own2()?'pass':'switch'},
 pad(o){used=Date.now();const n=v=>clamp((Number(v)||0)/.16,-1,1);p2.sx=o.up?0:n(o.hx);p2.sy=o.up?0:n(o.hy)},
 free(){p2.held={};p2.sx=p2.sy=0},
 get state(){return game?.two?{id:game.id,name:'Player 2',busy:phase==='load',keys:keys2(),pad:phase==='play'&&!paused?game.pad:'',cross:game.cross,pause:false,paused}:null}}
function begin(){kit.hush?.();score=0;held={};paused=false;phase='play';game.start();tune(523,784);tell()}

// --- Snowball Crush, our own game too. It's fetched from beside this app, so it is always the newest one.
// It runs shut in: nothing in it can reach any other company, so its shared score table and its tip about sharing stay off
let fr=null;const w_=()=>fr?.contentWindow,snowNow=()=>{try{return w_()?.tvSnow?.()||null}catch{return null}}
const HOME=new URL('../snow-rush/',location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')).href,here=new URL('games/',location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')).href
function shutIn(t){
 const lib=/<script src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js"><\/script>/;if(!lib.test(t)||!/<head[^>]*>/.test(t)||!t.includes('</body>')&&!t.includes('</html>'))throw Error('changed')
 const top='<base href="'+HOME+'"><meta http-equiv="Content-Security-Policy" content="default-src \'self\' data: blob: \'unsafe-inline\';connect-src \'self\' data: blob:;form-action \'none\'"><style>@font-face{font-family:"Bebas Neue";src:url("'+here+'bebas.woff2")}@font-face{font-family:Kanit;font-style:italic;font-weight:900;src:url("'+here+'kanit.woff2")}#share,#share2,#a2hs,#news,#board{display:none!important}</style><script>navigator.getGamepads=()=>[];{const A=window.AudioContext;if(A)window.AudioContext=class extends A{constructor(...a){super(...a);const g=this.createGain(),d=this.destination;g.connect(d);const r=this.createGain();r.gain.value=1;window.tvRaw=r;window.tvIn=this.createGain();window.tvIn.connect(r);window.tvIn.connect(g);g.gain.value=parent.tvGames.level;Object.defineProperty(this,"destination",{value:window.tvIn});window.tvGain=g;window.tvAudio=this}}}<\/script>'
 const end='<script>window.tvSnow=()=>({state,arena:!!arena,aim:!!aim,cut:!!cut,cart:cartRun?cartRun.pin?"pin":cartRun.sky?"sky":cartRun.coast?"coast":"cart":"",easy:!!save.easy,locked:state==="home"&&isLocked(level),name:COURSES[level].n,win:state==="win"&&nextCourse()!==null});window.tvPause=()=>{if(state==="play")mode("pause")}<\/script>'
 t=t.replace(/<link[^>]+fonts\.googleapis\.com[^>]*>/g,'').replace(lib,'<script src="'+here+'three-r128.min.js"><\/script>').replace(/<head[^>]*>/,m=>m+top)
 const at=t.lastIndexOf('</body>')>=0?t.lastIndexOf('</body>'):t.lastIndexOf('</html>');return t.slice(0,at)+end+t.slice(at)
}
let snowT=0,trouble='';const fail=t=>{trouble=t;close();message(t);setTimeout(()=>{trouble='';ear()},9000)}
// On the phone itself it is played with its own buttons and swipes, on the whole screen. Only a way out is added to its row of buttons
function byHand(){const out=api.leave5,w=w_();if(!out||!w)return;const d=w.document,row=d.getElementById('btns');w.addEventListener('pointerdown',()=>{used=Date.now();try{w.tvAudio?.resume()}catch{}},true)
 if(!row||d.getElementById('leave5'))return;const b=d.createElement('button');b.id='leave5';b.type='button';b.setAttribute('aria-label','Quit, back to the games');b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';for(const n of ['pointerdown','pointerup','touchstart','touchend'])b.addEventListener(n,e=>e.stopPropagation());b.addEventListener('click',e=>{e.stopPropagation();out()});row.append(b)}
async function openSnow(){
 game=SNOW;phase='load';stage.replaceChildren();say('Getting Snowball Crush…',0);const mine={};openSnow.now=mine
 try{const c=new AbortController(),q=setTimeout(()=>c.abort(),20000),r=await fetch(HOME+'index.html',{signal:c.signal});clearTimeout(q);if(!r.ok)throw Error('missing');const t=shutIn(await r.text());if(openSnow.now!==mine||game!==SNOW)return
  fr=document.createElement('iframe');fr.title='Snowball Crush';fr.allow='autoplay';fr.srcdoc=t;stage.replaceChildren(fr);const since=Date.now()
  clearInterval(snowT);let was='';snowT=setInterval(()=>{const x=snowNow();if(phase==='load'){if(x){phase='play';say('');byHand();tell()}else if(Date.now()-since>45000){fail('Snowball Crush didn’t start. Try again.')}return}
   if(w_()?.tvGain)w_().tvGain.gain.value=far()?0:level();if(w_()?.tvAudio?.state==='suspended'&&!openSnow.told){openSnow.told=true;say('Touch the TV screen once for sound',9000)}const y=JSON.stringify(x);if(y!==was){was=y;lift();tell()}},100)
 }catch(e){if(openSnow.now===mine&&game===SNOW){fail(e.message==='changed'?'Snowball Crush has changed and needs a Family TV update.':'Snowball Crush needs the internet the first time.')}}
}
const CODE={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown'},down_=new Set()
function snowKey(k,on){const w=w_();if(!w||on===down_.has(k))return;on?down_.add(k):down_.delete(k);w.document.body.dispatchEvent(new w.KeyboardEvent(on?'keydown':'keyup',{code:CODE[k],key:CODE[k],bubbles:true,cancelable:true}))}
const lift=()=>{for(const k of [...down_])snowKey(k,false)}
const tapOn=id=>w_()?.document.getElementById(id)?.click()
function snowKeys(){
 const x=snowNow();if(!x)return {};if(x.cut)return {a:'Skip'};if(x.state==='home')return {left:'Previous',right:'Next',...(x.locked?{}:{a:'Roll out'}),b:x.easy?'Not easy':'Easy'}
 if(x.state==='pause')return {a:'Carry on',b:'Courses'};if(x.state==='over')return {a:'Try again',b:'Courses'};if(x.state==='win')return {a:x.win?'Next course':'Roll again',b:'Courses'}
 if(x.state==='cart')return x.cart==='pin'?{left:'Left flipper',right:'Right flipper'}:x.cart==='coast'?{a:'Jump, flip',down:'Slow'}:x.cart==='sky'?{left:'Left',right:'Right'}:{a:'Jump'}
 if(x.aim)return {a:'Launch'};return x.arena?{up:'Up',down:'Down',left:'Left',right:'Right'}:{left:'Left',right:'Right'}
}
function snowPress(k,on){
 const x=snowNow();if(!x)return;const can=snowKeys();if(on&&!can[k])return
 if(k in CODE){snowKey(k,on);return}if(!on){if(k==='a')snowKey('up',false);return}
 if(x.cut){w_().document.getElementById('view').onpointerdown({pointerId:-9,clientX:0,clientY:0});return}
 if(x.state==='home')return tapOn(k==='a'?'go':x.easy?'noteasy':'easy');if(['pause','over','win'].includes(x.state))return tapOn(k==='a'?'go':'courses')
 if(k==='a'){snowKey('up',true)}
}

// --- Cartridges, see games-deck_().js
async function openCart(o){
 game=o;phase='load';stage.replaceChildren();say('Putting the cartridge in…',0)
 try{if(!await deck_().open(o,stage,level)||game!==o)return;phase='play';say('');if(!navigator.userActivation?.hasBeenActive&&!openCart.told&&!window.FamilyTVApp&&parent===window){openCart.told=true;say('Touch the TV screen once for sound',9000)}tell()}catch{if(game===o)fail(o.name+' didn’t start on this TV.')}
}
const cartPause=x=>{paused=x;held={};deck_().lift();x?deck_().pause():deck_().resume();say(x?'Paused':'',0);tell()}

// --- The room. Whatever was playing is put away first, and comes back after
let back=null,used=0,lock=null,idleT=0
const on=()=>!!game
async function awakeNow(){try{if(on()&&!lock&&!document.hidden){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null;setTimeout(awakeNow,1800)})}}catch{lock=null}}
function open(id,again=false){
 const o=every().find(x=>x.id===id);/* Asked for before the owner's own games were read: then a moment later */if(!o){if(!again&&/^(dad|cart)-my-/.test(id))Promise.all([dad.read(),carts.read()]).then(()=>{if(!game)open(id,true)});return}if(game)shut();else{back=s.hidden?null:{at,nap};if(!s.hidden)$('exit').onclick()}
 for(const d of document.querySelectorAll('dialog[open]'))d.close();window.steerTV?.hide?.();held={};paused=false;score=0;used=Date.now();room.hidden=false;/* Nothing behind a game has to be drawn */document.body.classList.add('gaming');leave.hidden=true;say('')
 o===SNOW?openSnow():o.cart?openCart(o):openOwn(o);awakeNow();clearInterval(idleT);idleT=setInterval(()=>{if(Date.now()-used>6e5)close()},5000);tell()
}
function shut(){cancelAnimationFrame(raf);band.stop();if(game?.cart)deck_().shut();clearInterval(snowT);openSnow.now=null;down_.clear();if(fr){try{w_()?.tvAudio?.close()}catch{}fr.remove();fr=null}stage.replaceChildren();for(const k of ['pics','pic','r','s','f'])if(game&&k in game)game[k]=null;cv=g=null;game=null;look.drop();phase='';held={};paused=false;say('',0)}
// Ten minutes without a press also ends the game, so the pictures come back by themselves
function close(resume=true){if(!game)return;shut();room.hidden=true;document.body.classList.remove('gaming');clearInterval(idleT);lock?.release().catch(()=>{});lock=null;if(ac)ac.suspend().catch(()=>{});const b=back;back=null;if(resume&&b){startChannel(b.at);if(b.nap>Date.now())nap=b.nap}tell()}
function keys(){
 if(!game||phase==='load')return {};if(game===SNOW)return snowKeys()
 if(game.cart)return paused?{a:'Carry on',b:'Quit'}:{up:'Up',down:'Down',left:'Left',right:'Right',a:game.sega?game.a||'Button 1':'Fire',b:game.sega?game.b||'Button 2':'Start',...(game.buttons||{})}
 if(phase==='title')return {a:'Start',...(game.alt?{b:game.alt}:{})};if(phase==='over')return {a:'Play again',b:'Quit'};if(paused)return {a:'Carry on',b:'Quit'};return game.keys()
}
const padNow=()=>{if(!game||phase==='load')return '';if(game===SNOW){const k=snowKeys();return k.up&&k.left?'Slide and hold to roll':k.left&&snowNow()?.state!=='home'?'Slide and hold to steer':''}if(game.cart)return paused||game.snes?'':'Slide and hold to move';return phase==='play'&&!paused?game.pad:''}
const canPause=()=>game===SNOW?['play','pause'].includes(snowNow()?.state):phase==='play'
function key(k,d){
 used=Date.now();if(!game)return
 if(k==='pause'){if(!d||!canPause())return;if(game===SNOW)snowNow().state==='play'?w_().tvPause():tapOn('go');else if(game.cart)cartPause(!paused);else{paused=!paused;held={}}tell();return}
 if(k==='tap'){if(!d)return;if(game.cart){if(!paused&&phase==='play'&&!game.snes){deck_().press('a',true);setTimeout(()=>deck_().press('a',false),120)}return}if(game!==SNOW&&phase==='play'&&!paused&&game.pad.includes('tap'))game.press('a');return}
 if(!['up','down','left','right','a','b'].includes(k)&&!(game.buttons&&Object.hasOwn(game.buttons,k)))return
 if(game===SNOW){snowPress(k,d);setTimeout(tell,30);return}
 if(game.cart){if(!d){if(!paused)deck_().press(k,false);return}if(!keys()[k])return;if(paused)return k==='b'?close():k==='a'?cartPause(false):0;return deck_().press(k,true)}
 if(!d){delete held[k];return}if(!keys()[k])return
 if(phase==='title'){if(game.alt)game.mode=k==='b';return begin()}if(phase==='over'){if(performance.now()<again)return;return k==='b'?close():begin()}if(paused){if(k==='b')return close();paused=false;tell();return}
 held[k]=true;game.press(k)
}
// The track pad. x and y are how far the finger went, as a share of the pad's height; hx and hy how far it is from where it came down
let ax=0,ay=0
function pad(o){
 used=Date.now();const n=x=>clamp(Number(x)||0,-2,2),x=n(o.x),y=n(o.y),hx=n(o.hx),hy=n(o.hy);if(!game)return
 if(game===SNOW){const st=snowNow(),can=snowKeys();if(!st||st.state==='home')return;for(const [k,hit] of [['left',hx<-.09],['right',hx>.09],['up',hy<-.09],['down',hy>.09]])if(can[k]||!hit)snowKey(k,!o.up&&hit&&!!can[k]);return}
 if(phase!=='play'||paused)return
 if(game.cart)return o.up?deck_().lift():deck_().steer(hx,hy)
 if(game.flow==='stick')return game.stick(o.up?0:hx,o.up?0:hy);if(o.up){ax=ay=0;return}if(game.flow==='slide')return game.slide(x*700,y*700)
 ax+=x;ay+=y;const q=.11;if(Math.max(Math.abs(ax),Math.abs(ay))>q){game.press(Math.abs(ax)>Math.abs(ay)?ax>0?'right':'left':ay>0?'down':'up');ax=ay=0}
}
// All fingers off, also when a phone drops out. The game waits instead of running on by itself
function let_(gone){held={};if(game?.stick)game.stick(0);lift();deck_().lift();if(gone&&game){if(game===SNOW)w_()?.tvPause?.();else if(game.cart){if(phase==='play'&&!paused)cartPause(true)}else if(phase==='play')paused=true;tell()}}
// The top knob works too: turning it goes left and right, pressing it is A
addEventListener('keydown',e=>{
 if(!game)return;const k={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',' ':'a',Enter:'a',b:'b',Escape:'quit'}[e.key];if(!k)return;e.preventDefault();e.stopImmediatePropagation();if(k==='quit')return close();if(!e.repeat){key(k,true);clearTimeout(knob[k]);if(game&&game.flow==='slide'&&phase==='play'&&!paused)game.slide(k==='left'?-26:k==='right'?26:0,k==='left'&&game.id==='paddles'?-26:k==='right'&&game.id==='paddles'?26:0)}
},true);const knob={}
addEventListener('keyup',e=>{const k={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',' ':'a',Enter:'a',b:'b'}[e.key];if(!game||!k)return;e.preventDefault();e.stopImmediatePropagation();knob[k]=setTimeout(()=>key(k,false),game===SNOW?150:0)},true)
// A touch on the screen brings up a way out, for when the phone isn't there. Snowball Crush keeps its own touch controls
let leaveT;const showLeave=()=>{used=Date.now();leave.hidden=false;clearTimeout(leaveT);leaveT=setTimeout(()=>leave.hidden=true,5000)}
room.addEventListener('pointerdown',showLeave,true);leave.onclick=e=>{e.stopPropagation();close()}
let ear=()=>{};let told='';function tell(){const x=JSON.stringify(api.state);if(x!==told){told=x;ear()}}
// A game file of the owner's, for a phone that wants to play it on its own
async function give(id){const x=[...dad.mine,...carts.mine].find(x=>x.id===id);if(!x)return null;const r=await (await caches.open(String(id).startsWith('dad-')?'family-tv-dad':'family-tv-carts')).match(x.cart);if(!r)return null;const h={};for(const k of ['x-name','x-kind','x-title'])if(r.headers.get(k))h[k]=r.headers.get(k);return {h,b:new Uint8Array(await r.arrayBuffer())}}
// Games that were taken off this TV stay off, also when another TV or a phone still has them. Adding one by hand brings it back
const GONE='family-tv-games-gone',ownIds=()=>[...dad.mine,...carts.mine].map(g=>g.id);let gone=[];try{gone=(JSON.parse(localStorage.getItem(GONE))||[]).filter(x=>typeof x==='string')}catch{}
const keepGone=()=>{try{localStorage.setItem(GONE,JSON.stringify(gone))}catch{}},ungone=id=>{if(gone.includes(id)){gone=gone.filter(x=>x!==id);keepGone()}}
// A game from another TV, exactly as it is kept there. Its name is the fingerprint of the file, so a broken copy is turned away
async function put(id,h,b){const m=/^(dad|cart)-my-([0-9a-f]{16})$/.exec(id);if(!m||b.length>6291456)return false;const sum=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');if(sum!==m[2])return false;const q={};for(const k of ['x-name','x-kind','x-title'])if(typeof h?.[k]==='string')q[k]=h[k].slice(0,300)
 await (await caches.open(m[1]==='dad'?'family-tv-dad':'family-tv-carts')).put(here+(m[1]==='dad'?'dad/':'mine/')+m[2],new Response(b,{headers:q}));await api.reread();tell();return true}
let ran='';setInterval(()=>api.speed,3000)
const api={give,/* A game that is running on the phone goes on here, or the other way round */pack:()=>game?.snes?dad.pack():Promise.resolve(''),async carry(id,b){id=String(id);await dad.ready;if(!dad.mine.some(x=>x.id===id))return 'That game isn’t here.';dad.going(id,b);open(id);return ''},reread:async()=>{await dad.read();await carts.read()},band,two,duo,get on(){return on()},get note(){return trouble},get level(){return level()},get sound(){if(game?.sega)return dad.sound;const w=game===SNOW?w_():null;return w?.tvAudio?{ctx:w.tvAudio,node:w.tvRaw}:game&&!w&&ac?{ctx:ac,node:raw}:null},open:id=>open(id),close,key,pad,wake(){audio();try{w_()?.tvAudio?.resume()}catch{}},free:let_,set onchange(f){ear=f},
 carts,dad,async addGame(name,b){const had=new Set(ownIds()),bad=await (/\.(sms|sfc|smc)$/i.test(name)?dad:carts).add(name,b);for(const id of ownIds())if(!had.has(id))ungone(id);tell();return bad},async removeGame(id){id=String(id);if(ownIds().includes(id)){gone=[...gone.filter(x=>x!==id),id].slice(-300);keepGone()}await (id.startsWith('dad-')?dad:carts).remove(id);tell()},
 get speed(){const x=game?.snes&&phase==='play'&&!paused?dad.box?.speed:null;if(x?.fps)ran=game.name+': '+x.fps+' pictures a second, '+x.cost+' ms of work for each of 60 steps';return ran},
 get gone(){return gone},get ownIds(){return ownIds()},put,
 get list(){return every().map(x=>({id:x.id,name:x.name,how:x.how,best:best[x.id],unit:x.unit,...(x.own?{own:1}:{}),...(x.art?{art:x.art}:{}),...(x.tint?{tint:x.tint}:{}),...(x.pv?{pv:x.pv,...(x.pl?{pl:x.pl}:{})}:{})}))},
 get state(){return game?{id:game.id,name:game.name,...(game.snes?{six:1}:{}),...(game.cart?{old:1}:{}),...(duo.can?{duo:1}:{}),busy:phase==='load',keys:keys(),pad:padNow(),cross:game.cross||(game===SNOW?'Steer':''),pause:canPause(),paused:game===SNOW?snowNow()?.state==='pause':paused}:null},
 // For the tests
 get peek(){return {game,phase,score,paused,held:{...held},snow:snowNow(),W,carts,dad,band}}}
return api
})()
