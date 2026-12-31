(()=>{'use strict';
const cv=document.querySelector('canvas'),ctx=cv.getContext('2d'),$=s=>document.querySelector(s),W=512,H=300;
ctx.imageSmoothingEnabled=false;
const bg=new Image();bg.src='stadium.png';const atlas={};
for(let team=0;team<2;team++)for(let n=0;n<4;n++)for(let face of [-1,1])for(let p=0;p<4;p++){const id=`${team}-${n}-${face}-${p}`,im=new Image();im.src='p'+id+'.png';atlas[id]=im}
const field={l:47,r:464,t:73,b:249},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),norm=(x,y)=>{let l=Math.hypot(x,y);return l?[x/l,y/l]:[0,0]},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let scored=0,p=[],ball,score=[0,0],clock=90,mode='solo',live=false,ended=false,freeze=0,notice='',noticeTime=0,connected=[false,false],join=null,keys=new Set(),touch={},remote=[{},{}],prev=[{},{}],manual=[null,null],last=performance.now();
const controls=[{up:'w',down:'s',left:'a',right:'d',pass:'f',kick:'g',switch:'e'},{up:'arrowup',down:'arrowdown',left:'arrowleft',right:'arrowright',pass:'k',kick:'l',switch:'i'}];
function resetPositions(kickTeam=0){p=[];for(let team=0;team<2;team++){let s=team===0?1:-1,x=team===0?47:464;[[20,160],[105,105],[105,213],[160,160]].forEach(([off,y],i)=>p.push({team,i,x:x+s*off,y,hx:x+s*off,hy:y,face:s,move:false,cool:0}));}ball={x:256,y:161,vx:0,vy:0,owner:null,lock:0,kickTeam};manual=[null,null];prev=[{},{}];}
// After a goal the other team starts with the ball, in the middle of the field
function restart(team){resetPositions(team);const a=p.find(q=>q.team===team&&q.i===3),dir=team===0?1:-1;a.x=256-dir*10;a.y=161;a.face=dir;ball.owner=a;ball.x=256;ball.y=a.y;ball.lock=1;}
resetPositions();
function start(m){mode=m;score=[0,0];clock=90;ended=false;live=true;freeze=1;notice='KICK OFF!';noticeTime=1;resetPositions();$('#menu').classList.add('hidden');$('#menuBtn').classList.remove('hidden');$('#touch').classList.toggle('on',m==='solo'&&matchMedia('(pointer:coarse)').matches);}
function back(){live=false;keys.clear();touch={};remote=[{},{}];$('#menu').classList.remove('hidden');$('#menuBtn').classList.add('hidden');$('#touch').classList.remove('on');$('#title').innerHTML='SATURDAY<br>SOCCER';$('#desc').textContent='Four-a-side arcade football. First to three goals wins.';$('#modes').classList.remove('hidden');$('#startTv').classList.add('hidden');$('#join').style.display='none';$('#info').classList.remove('hidden');}
$('#solo').onclick=()=>start('solo');$('#duo').onclick=()=>start('duo');$('#menuBtn').onclick=back;
function tvLobby(){mode='tv';live=false;$('#title').textContent='TV MATCH';$('#desc').textContent='Use Family TV phone controllers, or start a local keyboard match.';$('#modes').classList.add('hidden');$('#info').classList.add('hidden');$('#join').style.display='block';$('#startTv').classList.remove('hidden');$('#startTv').textContent='Start match';updateLobby();}
$('#tv').onclick=tvLobby;$('#startTv').onclick=()=>start('tv');
function updateLobby(){const q=$('#qr'),a=$('#joinLink');if(join?.qr){q.src=join.qr;q.hidden=false}else q.hidden=true;if(join?.url){a.href=join.url;a.textContent='Open phone controller';a.style.display='inline'}else{a.removeAttribute('href');a.textContent='Waiting for Family TV pairing';}$('#tvstate').textContent='Comets: '+(connected[0]?'READY':'not connected')+'  ·  Rockets: '+(connected[1]?'READY':'not connected');}
addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(Object.values(controls[0]).includes(k)||Object.values(controls[1]).includes(k)||k===' '){e.preventDefault();keys.add(k)}if(k==='escape')back();});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();touch={}});
document.querySelectorAll('[data-dir],[data-act]').forEach(b=>{const k=b.dataset.dir||b.dataset.act;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch[k]=true};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>touch[k]=false});
function getInput(team){let k=controls[team],r=mode==='tv'||team===0?remote[team]:{},t=team===0?touch:{};let x=(keys.has(k.right)||t.right?1:0)-(keys.has(k.left)||t.left?1:0),y=(keys.has(k.down)||t.down?1:0)-(keys.has(k.up)||t.up?1:0);return {x:Math.abs(r.x||0)>.05?r.x:x,y:Math.abs(r.y||0)>.05?r.y:y,kick:!!(r.kick||keys.has(k.kick)||t.kick),pass:!!(r.pass||keys.has(k.pass)||t.pass),switch:!!(r.switch||keys.has(k.switch))};}
function active(team,input={}){let group=p.filter(a=>a.team===team);if(ball.owner?.team===team){manual[team]=null;return ball.owner;}let current=manual[team];if(input.switch&&!prev[team].switch){let i=current?group.indexOf(current):group.indexOf(group.slice().sort((a,b)=>dist(a,ball)-dist(b,ball))[0]);manual[team]=group[(i+1)%4];}return manual[team]||group.slice().sort((a,b)=>dist(a,ball)-dist(b,ball))[0];}
function run(a,x,y,speed,dt){const [dx,dy]=norm(x,y);a.move=Math.hypot(x,y)>.6;if(a.move){a.x=clamp(a.x+dx*speed*dt,field.l,field.r);a.y=clamp(a.y+dy*speed*dt,field.t+10,field.b);if(Math.abs(dx)>.1)a.face=Math.sign(dx);}}
function kick(a,kind){if(ball.owner!==a)return;let teammates=p.filter(b=>b.team===a.team&&b!==a),target;if(kind==='pass'){let dir=a.team===0?1:-1;target=teammates.slice().sort((b,c)=>(dist(a,b)-((b.x-a.x)*dir)*.4)-(dist(a,c)-((c.x-a.x)*dir)*.4))[0];}else target={x:a.team===0?field.r+23:field.l-23,y:161+Math.sin(clock*2)*10};const [dx,dy]=norm(target.x-a.x,target.y-a.y);ball.owner=null;ball.x=a.x+dx*11;ball.y=a.y+dy*11-1;ball.vx=dx*(kind==='pass'?155:244);ball.vy=dy*(kind==='pass'?155:244);ball.lock=.22;a.cool=.6;notice=kind==='pass'?'PASS!':'SHOT!';noticeTime=.55;}
function goal(team){score[team]++;scored=team;notice='GOAL!';noticeTime=1.7;freeze=1.7;ball.vx=ball.vy=0;if(score[team]>=3)ended=true;}
function step(dt){if(!live)return;if(freeze>0){freeze-=dt;noticeTime=Math.max(0,noticeTime-dt);if(freeze<=0){if(ended)return finish();if(notice==='GOAL!'){restart(1-scored);freeze=.8;notice=scored===0?'ROCKETS BALL':'COMETS BALL';noticeTime=.8;}}return;}
 clock=Math.max(0,clock-dt);if(clock<=0)return finish();noticeTime=Math.max(0,noticeTime-dt);ball.lock=Math.max(0,ball.lock-dt);for(let a of p)a.cool=Math.max(0,a.cool-dt);
 const inp=[getInput(0),getInput(1)],humans=[true,mode!=='solo'],act=inp.map((i,t)=>active(t,i));
 for(let a of p){let team=a.team,dir=team===0?1:-1,own=ball.owner===a,enemy=ball.owner&&ball.owner.team!==team;
  if(humans[team]&&a===act[team]){let i=inp[team];run(a,i.x,i.y,own?65:82,dt);if(own){if(i.kick&&!prev[team].kick)kick(a,'kick');else if(i.pass&&!prev[team].pass)kick(a,'pass');}else if((i.kick&&!prev[team].kick||i.pass&&!prev[team].pass)&&enemy&&dist(a,ball.owner)<19){ball.owner=a;ball.lock=.35;}}
  else if(own){run(a,dir,(161-a.y)*.025,57,dt);if((team===0?a.x>373:a.x<139)&&a.cool===0)kick(a,'kick');else if(a.cool===0&&p.some(b=>b.team!==team&&dist(a,b)<17))kick(a,'pass');}
  else{let tx=a.hx,ty=a.hy;if(a.i===0){ty=clamp(ball.y,142,180);tx=a.hx;}else if(a===act[team]||(!ball.owner&&dist(a,ball)<57)){tx=ball.x;ty=ball.y;}else{tx=clamp(a.hx+(ball.x-256)*.40,field.l+20,field.r-20);ty=clamp(a.hy+(ball.y-161)*.21,field.t+14,field.b-6);}if(Math.hypot(tx-a.x,ty-a.y)>4)run(a,tx-a.x,ty-a.y,a.i===0?59:63,dt);else a.move=false;}
 }
 for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){let a=p[i],b=p[j],d=dist(a,b);if(d<12&&d>0){let s=(12-d)*.5,x=(a.x-b.x)/d*s,y=(a.y-b.y)/d*s;a.x=clamp(a.x+x,field.l,field.r);b.x=clamp(b.x-x,field.l,field.r);a.y=clamp(a.y+y,field.t+10,field.b);b.y=clamp(b.y-y,field.t+10,field.b);}}
 if(ball.owner){let a=ball.owner;ball.x=a.x+a.face*10;ball.y=a.y;if(ball.lock===0){let opponents=p.filter(b=>b.team!==a.team&&b.cool===0&&dist(b,ball)<9);if(opponents.length){ball.owner=opponents[0];ball.lock=.45;}}}
 else{ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;let f=Math.pow(.52,dt);ball.vx*=f;ball.vy*=f;
  if(ball.y<field.t||ball.y>field.b){ball.y=clamp(ball.y,field.t,field.b);ball.vy*=-.65;}
  if(ball.x<field.l||ball.x>field.r){if(ball.y>141&&ball.y<181){goal(ball.x>field.r?0:1);return;}ball.x=clamp(ball.x,field.l,field.r);ball.vx*=-.7;}
  if(ball.lock<=0){let q=p.filter(a=>a.cool===0&&dist(a,ball)<11).sort((a,b)=>dist(a,ball)-dist(b,ball));if(q.length){ball.owner=q[0];ball.lock=.40;ball.vx=ball.vy=0;}}
 }
 if(ball.owner&&(ball.x<field.l+2||ball.x>field.r-2)&&ball.y>142&&ball.y<180){goal(ball.x>field.r-2?0:1);return;}
 prev=inp;
}
function finish(){live=false;ended=true;$('#touch').classList.remove('on');$('#menu').classList.remove('hidden');$('#title').textContent=score[0]===score[1]?'DRAW!':(score[0]>score[1]?'COMETS WIN!':'ROCKETS WIN!');$('#desc').textContent=score[0]+' – '+score[1]+'   ·   Play again?';$('#modes').classList.remove('hidden');$('#join').style.display='none';$('#startTv').classList.add('hidden');$('#info').classList.remove('hidden');}
function text(s,x,y,c='#f5dfb0',size=12){ctx.fillStyle=c;ctx.font='bold '+size+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,x,y);}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function render(now){if(bg.complete&&bg.naturalWidth)ctx.drawImage(bg,0,0);else rect(0,0,W,H,'#4b8054');
 rect(136,5,240,30,'#19252b');rect(140,9,64,22,'#9d4334');rect(308,9,64,22,'#365f83');text('COMETS',172,20,'#f5dfb0',10);text('ROCKETS',340,20,'#f5dfb0',10);text(score[0],221,20,'#ffd7a0',17);text(score[1],291,20,'#ffd7a0',17);text('TIME',256,12,'#91aa9c',8);text(Math.floor(Math.ceil(clock)/60)+':'+String(Math.ceil(clock)%60).padStart(2,'0'),256,25,'#f5dfb0',12);
 const activePlayers=[active(0),active(1)].filter((a,i)=>a&&(i===0||mode!=='solo')); // no mutation without switch
 for(let a of activePlayers){ctx.strokeStyle=a.team===0?'#fff0a1':'#b8ecff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(Math.round(a.x),Math.round(a.y),13,6,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.moveTo(a.x-5,a.y-35);ctx.lineTo(a.x+5,a.y-35);ctx.lineTo(a.x,a.y-30);ctx.fill();}
 for(let a of p.slice().sort((a,b)=>a.y-b.y)){let phase=a.move?Math.floor(now/105)%4:0,im=atlas[`${a.team}-${a.i}-${a.face}-${phase}`];if(im?.complete&&im.naturalWidth)ctx.drawImage(im,Math.round(a.x)-16,Math.round(a.y)-32)}
 let bx=Math.round(ball.x),by=Math.round(ball.y);ctx.fillStyle='#2f5e45';ctx.beginPath();ctx.ellipse(bx,by+2,5,2,0,0,2*Math.PI);ctx.fill();ctx.fillStyle='#f7ebce';ctx.strokeStyle='#253b3a';ctx.lineWidth=1;ctx.beginPath();ctx.arc(bx,by-2,4,0,2*Math.PI);ctx.fill();ctx.stroke();rect(bx-1,by-4,3,3,'#2b3735');
 if(noticeTime>0){rect(182,81,148,28,'#24363a');ctx.strokeStyle='#d5a25d';ctx.strokeRect(182,81,148,28);text(notice,256,95,'#ffe1a2',18);}
}
// Inside Family TV the host turns the clock: one call of tick() is one frame. On its own page the game runs by itself
const hosted=window!==window.parent;function loop(now){let dt=Math.min(.04,(now-last)/1000||0);last=now;step(dt);render(now);if(!hosted)requestAnimationFrame(loop)}loop.once=loop;
// public bridge for Claude's Family TV host. Inputs are snapshots with normalized axes.
function setInput(slot,state){let i=Number(slot)-1;if(i!==0&&i!==1||!state||typeof state!=='object')return false;remote[i]={x:clamp(Number(state.x)||0,-1,1),y:clamp(Number(state.y)||0,-1,1),kick:state.kick===true,pass:state.pass===true,switch:state.switch===true};return true;}
window.SaturdaySoccer=Object.freeze({setInput,setConnected(slot,on){let i=slot-1;if(i!==0&&i!==1)return false;connected[i]=on===true;if(!connected[i])remote[i]={};updateLobby();return true;},setJoinPresentation(data){if(!data||typeof data!=='object')return false;let url;try{url=new URL(data.url,location.href);if(!['http:','https:'].includes(url.protocol))return false;}catch{return false;}join={url:url.href,qr:typeof data.qr==='string'&&data.qr.startsWith('data:image/png;base64,')?data.qr:null};updateLobby();return true;},start(){start('tv')},pause(){live=false},resume(){if(!ended)live=true},startSolo(){start('solo')},setSolo(on){mode=on===true?'solo':'tv';if(on===true)remote[1]={}},tick(now){loop.once(now)},getState(){return {score:[...score],seconds:clock,mode,live,ended,owner:ball.owner?ball.owner.team:null,notice:noticeTime>0?notice:'',players:p.map(({team,i,x,y})=>({team,i,x,y}))}}});
if(hosted)render(performance.now());else requestAnimationFrame(loop);
})();
