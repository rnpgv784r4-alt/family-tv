// PlayStation and Xbox controllers, over Bluetooth or a cable. The same file works on the TV page and on the phone page.
// Everything is read right here with the browser's own controller support. Nothing is sent anywhere else and nothing is stored
// o.on() says whether to listen, o.key(k,down) gets left right up down a b pause quit, o.pad gets the right stick as the track pad, o.free() lets go of everything, o.change(name) says one came or went
window.gamePads=o=>{
 const ARROW={12:'up',13:'down',14:'left',15:'right'},PLAIN={0:'a',1:'b',2:'a',3:'b',9:'pause'},SIX={0:'b',1:'a',2:'y',3:'x',4:'l',5:'r',6:'l',7:'r',8:'select',9:'start'}
 let held={},timer=0,was='',slid=false,idle=-2,since=0,done=false,stamp=0
 const all=()=>{try{return [...navigator.getGamepads?.()||[]].filter(p=>p&&p.connected!==false&&p.buttons.length>=8)}catch{return []}}
 const nice=p=>/xbox|xinput|045e|microsoft/i.test(p.id)?'Xbox controller':/playstation|dualsense|dualshock|054c|sony|wireless controller/i.test(p.id)?'PlayStation controller':'Controller'
 const want=(k,d)=>{if(!!held[k]===d)return;d?held[k]=true:delete held[k];o.key(k,d)}
 const drop=()=>{for(const k of Object.keys(held))want(k,false);if(slid){slid=false;o.pad?.({up:1})}since=0}
 function look(){
  const pads=all(),name=pads.length?nice(pads[0]):''
  if(name!==was){const had=was;was=name;if(!name&&had){drop();o.lost?.()}o.change?.(name)}
  const fast=pads.length>0;if(fast!==(timer&&timer.fast)){clearInterval(timer?.id);timer={fast,id:setInterval(look,fast?16:400)}}
  // No game on this screen: say which button it was, so the page can answer
  if(pads.length&&!document.hidden&&!o.on()&&o.idle){const i=pads[0].buttons.findIndex(b=>b.pressed||b.value>.5);if(i!==idle){idle=i;if(i>=0)o.idle(i,name)}}else idle=-2
  if(!pads.length||document.hidden||!o.on()){if(Object.keys(held).length||slid)drop();stamp=0;return}
  const now=performance.now(),dt=stamp?Math.min(.05,(now-stamp)/1000):0;stamp=now
  const down={},FACE=o.six?.()?SIX:PLAIN;let rx=0,ry=0,out=false
  for(const p of pads){
   const b=i=>!!(p.buttons[i]&&(p.buttons[i].pressed||p.buttons[i].value>.5)),x=p.axes[0]||0,y=p.axes[1]||0
   for(const i in ARROW)if(b(i))down[ARROW[i]]=true;for(const i in FACE)if(b(i))down[FACE[i]]=true;if(b(8))out=true
   // The left stick is a second set of arrows. It has to be pushed further to start than to stay, so a shaky thumb doesn't press twice. A little sideways lean doesn't count
   for(const [k,v,w] of [['left',-x,y],['right',x,y],['up',-y,x],['down',y,x]])if(v>(held[k]?.35:.5)&&v>Math.abs(w)*(held[k]?.5:.62))down[k]=true
   const a=p.axes[2]||0,c=p.axes[3]||0;if(Math.hypot(a,c)>Math.hypot(rx,ry)){rx=a;ry=c}
  }
  for(const k of ['left','right','up','down','a','b','pause','x','y','l','r','start','select'])want(k,!!down[k])
  // Share, Create or View held for a second goes back to the list, so a bump doesn't end a game
  if(out){if(!since){since=now;done=false}else if(!done&&now-since>1000){done=true;o.key('quit',true)}}else since=0
  if(o.pad){const far=Math.hypot(rx,ry);if(far>.18){const s=(far-.18)/.82/far;rx*=s;ry*=s;slid=true;o.pad({x:+(rx*1.7*dt).toFixed(4),y:+(ry*1.7*dt).toFixed(4),hx:+(rx*.5).toFixed(3),hy:+(ry*.5).toFixed(3)})}else if(slid){slid=false;o.pad({up:1})}}
 }
 for(const n of ['gamepadconnected','gamepaddisconnected'])addEventListener(n,look);document.addEventListener('visibilitychange',look);look()
 return {get name(){return was},drop}
}
// On the TV itself: in a game it plays, on the menu it moves the gold frame like the TV's own remote
if(window.tvGames&&window.tvKey)gamePads({
 on:()=>true,six:()=>!!tvGames.state?.six&&!tvGames.state.paused,
 key(k,d){if(tvGames.on){if(k==='quit')tvGames.close();else tvGames.key(k,d)}else if(d){const n={a:'ok',b:'back',pause:'play'}[k]||k;if(n==='quit'||n==='back'&&window.FamilyTVApp&&window.steerTV?.state&&!document.querySelector('dialog[open]'))return;tvKey(n,true,false);tvKey(n,false,false)}},
 pad(o){if(tvGames.on&&!/swipe/i.test(tvGames.state?.pad||''))tvGames.pad(o)},
 lost(){if(tvGames.on)tvGames.free(true)},change(n){window.tvPadName=n;window.tvPadSay?.(n)}
})
