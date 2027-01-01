// PlayStation and Xbox controllers, over Bluetooth or a cable. The same file works on the TV page and on the phone page.
// Everything is read right here with the browser's own controller support, or handed over by the TV app. Nothing is sent anywhere else and nothing is stored
// o.on() says whether to listen, o.two() whether the game can have a second player, o.key(k,down,player) gets left right up down a b pause quit, o.pad gets the right stick as the track pad, o.free() lets go of everything, o.change(name,all) says one came or went, o.raw(slot,buttons,axes) gets everything that is pressed, o.seat(yes) says whether somebody holds the second controller
// What the buttons do when nobody changed anything: for most games, and for Super Nintendo ones
window.padMaps=(()=>{
 const PLAIN={0:'a',1:'b',2:'a',3:'b',9:'pause'},SIX={0:'b',1:'a',2:'y',3:'x',4:'l',5:'r',6:'l',7:'r',8:'select',9:'start'},KEY='family-tv-pad-maps',KEYS=new Set(['a','b','x','y','l','r','start','select','pause']);let own={};try{own=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
 const at=(m,k)=>Object.keys(m).map(Number).filter(i=>m[i]===k).sort((a,b)=>a-b),clean=m=>Object.fromEntries(Object.entries(m||{}).filter(([i,k])=>/^([0-9]|1[01])$/.test(i)&&KEYS.has(k)))
 // His own choices are kept by what a button does, like Jump, so they count in every game that has it. 'own' holds what was chosen for one game alone, 'solo' the games that are left out
 const WISH='family-tv-pad-wishes';let wish={},solo=[],when=0;try{const x=JSON.parse(localStorage.getItem(WISH));wish=x.wish||{};solo=x.solo||[];when=x.when||0}catch{}
 const SAME=[['jump',/^(high )?jump/],['run',/^run/],['hit',/^(shoot|fire|hit|whip|attack|tongue|throw|high punch|punch)/]],role=n=>{n=String(n||'').trim().toLowerCase();if(n.length<2)return '';return SAME.find(([,r])=>r.test(n))?.[0]||n.slice(0,30)},ORDER=['b','a','y','x','l','r','start','select'],usual=six=>six?SIX:PLAIN
 const goodWish=w=>Object.fromEntries(Object.entries(w&&typeof w==='object'?w:{}).filter(([r,i])=>r.length<31&&Number.isInteger(i)&&i>=0&&i<12).slice(0,60))
 // Puts k on button i. Whatever was there moves to where k came from, so nothing gets lost
 function move(m,k,i){m={...m};const from=at(m,k)[0],out=m[i];if(out===k&&at(m,k).length===1)return m;for(const j of at(m,k))delete m[j];m[i]=k;if(out&&out!==k&&!at(m,out).length){const to=from===undefined||from===8&&out!=='select'?[6,7,10,11,2,3].find(j=>!m[j]):from;if(to!==undefined)m[to]=out}return m}
 const seen={},put_=()=>{try{localStorage.setItem(KEY,JSON.stringify(own));localStorage.setItem(WISH,JSON.stringify({wish,solo,when}))}catch{}}
 // names: what the game says its buttons do. Remembered, because a game in its menu names them differently
 const learnNames=(id,names)=>{if(!id||!names)return seen[id]||{};const n=seen[id]||={};for(const k of ORDER){const r=role(names[k]);if(r)(n[k]||=new Set).add(r)}return n}
 // Another action that was on that button goes where this one was
 const take=(r,i,was)=>{for(const [q,j] of Object.entries(wish))if(q!==r&&j===i){if(was===undefined||was===8)delete wish[q];else wish[q]=was}delete wish[r];wish[r]=i}
 const M={at,role,get when(){return when},solo:id=>solo.includes(id),
  of(id,six,names){let m=own[id]||usual(six);if(!id||solo.includes(id))return m;const n=learnNames(id,names);for(const [r,i] of Object.entries(wish)){if(i===8&&r!=='select')continue;const k=ORDER.find(k=>n[k]?.has(r));if(k)m=move(m,k,i)}/* Our own games need one or two buttons: a button that came free still does the main thing, so a start screen never seems stuck */if(!six&&m!==PLAIN&&m!==own[id])for(const i of [0,2])if(!m[i])m={...m,[i]:'a'};return m},
  // The one to show for it
  best(m,k,name){const w=wish[role(name)];return m[w]===k?w:at(m,k)[0]},
  changed(id,six,names){if(six===undefined)return !!own[id];const m=M.of(id,six,names),u=usual(six);return JSON.stringify(Object.entries(m))!==JSON.stringify(Object.entries(u))},
  keep(id,m){id=String(id).slice(0,60);if(m){m=clean(m);if(!Object.keys(m).length)return;own[id]=m}else delete own[id];put_()},
  // every: the same button for this in all games. Without it only this game changes
  put(id,six,k,i,names,every){const r=role(names?.[k]),now=M.of(id,six,names);when=Math.max(Date.now(),when+1)
   if(every&&r){solo=solo.filter(x=>x!==id);take(r,i,at(now,k)[0]);const m=M.of(id,six,names);put_();return m}
   own[id]=move(now,k,i);if(!every&&!solo.includes(id))solo.push(id);put_();return own[id]},
  // The same without a game on the screen
  wish(r,i){when=Math.max(Date.now(),when+1);take(r,i,wish[r]);put_()},
  // The usual buttons again: in every game, or only in this one
  reset(id,every){when=Math.max(Date.now(),when+1);delete own[id];solo=solo.filter(x=>x!==id);if(every)wish={};else if(id)solo.push(id);put_()},
  get all(){return {own,wish,solo,when}},
  adopt(x){if(!x||typeof x!=='object'||!(x.when>when))return;own=Object.fromEntries(Object.entries(x.own||{}).slice(0,200).map(([id,m])=>[id.slice(0,60),clean(m)]).filter(([,m])=>Object.keys(m).length));wish=goodWish(x.wish);solo=(Array.isArray(x.solo)?x.solo:[]).filter(q=>typeof q==='string'&&q.length<=60).slice(0,200);when=Number.isFinite(+x.when)?+x.when:Date.now();put_()}}
 return M})()
window.gamePads=o=>{
 const ARROW={12:'up',13:'down',14:'left',15:'right'}
 const hand=()=>({held:{},slid:false,since:0,done:false,stamp:0,stale:new Set}),hands=[hand(),hand()]
 // Each controller keeps its seat, so the first one stays player 1 also when it drops out and comes back
 let timer=0,was='',idle=-2,seats=[],raws=[],busy=false
 const all=()=>{try{const n=window.tvNativePads?.()||[];return (n.length?n:[...navigator.getGamepads?.()||[]]).filter(p=>p&&p.connected!==false&&p.buttons.length>=8)}catch{return []}}
 const nice=p=>/xbox|xinput|045e|microsoft/i.test(p.id)?'Xbox controller':/playstation|dualsense|dualshock|054c|sony|wireless controller/i.test(p.id)?'PlayStation controller':'Controller'
 const drop=(h,who)=>{for(const k of Object.keys(h.held)){delete h.held[k];o.key(k,false,who)}if(h.slid){h.slid=false;if(who===1)o.pad?.({up:1})}h.since=h.stamp=0}
 const dropAll=()=>{drop(hands[0],1);drop(hands[1],2)}
 const down_=(p,i)=>!!(p.buttons[i]&&(p.buttons[i].pressed||p.buttons[i].value>.5))
 function play(pads,h,who){
  const now=performance.now(),dt=h.stamp?Math.min(.05,(now-h.stamp)/1000):0;h.stamp=now
  const want=(k,d)=>{if(!!h.held[k]===d)return;d?h.held[k]=true:delete h.held[k];o.key(k,d,who)},down={},six=!!o.six?.(),FACE=padMaps.of(o.six&&o.paused?.()&&o.isSix?.()?'':o.game?.()||'',six,o.names?.());let rx=0,ry=0,out=false
  for(const p of pads){
   // A button that was already down when the game came up, like the one that picked it, counts from its next press
   const b=i=>{const t=p.index+':'+i,d=down_(p,i);if(!d)h.stale.delete(t);return d&&!h.stale.has(t)},x=p.axes[0]||0,y=p.axes[1]||0
   for(const i in ARROW)if(b(i))down[ARROW[i]]=true;for(const i in FACE)if(b(i))down[FACE[i]]=true;if(b(8))out=true
   // The left stick is a second set of arrows. It has to be pushed further to start than to stay, so a shaky thumb doesn't press twice. A little sideways lean doesn't count
   for(const [k,v,w] of [['left',-x,y],['right',x,y],['up',-y,x],['down',y,x]])if(v>(h.held[k]?.35:.5)&&v>Math.abs(w)*(h.held[k]?.5:.62))down[k]=true
   const a=p.axes[2]||0,c=p.axes[3]||0;if(Math.hypot(a,c)>Math.hypot(rx,ry)){rx=a;ry=c}
  }
  for(const k of ['left','right','up','down','a','b','pause','x','y','l','r','start','select'])want(k,!!down[k])
  // Share, Create or View held for a second goes back to the list, so a bump doesn't end a game
  if(out){if(!h.since){h.since=now;h.done=false}else if(!h.done&&now-h.since>1000){h.done=true;o.key('quit',true,who)}}else h.since=0
  if(o.pad&&who===1){const far=Math.hypot(rx,ry);if(far>.18){const s=(far-.18)/.82/far;rx*=s;ry*=s;h.slid=true;o.pad({x:+(rx*1.7*dt).toFixed(4),y:+(ry*1.7*dt).toFixed(4),hx:+(rx*.5).toFixed(3),hy:+(ry*.5).toFixed(3)})}else if(h.slid){h.slid=false;o.pad({up:1})}}
 }
 function look(){
  const pads=all(),on=!document.hidden&&o.on()
  for(let i=0;i<seats.length;i++)if(seats[i]&&!pads.some(p=>p.index===seats[i].index))seats[i]={...seats[i],index:-1,gone:true}
  for(const p of pads)if(!seats.some(s=>s?.index===p.index)){const s={index:p.index,name:nice(p)},free=seats.findIndex(s=>s.gone);free>=0?seats[free]=s:seats.push(s)}
  if(!on)seats=seats.filter(s=>!s.gone)
  const here=seats.filter(s=>!s.gone),sign=JSON.stringify(seats);if(sign!==was){const had=was?JSON.parse(was).filter(s=>!s.gone):[];was=sign
   if(here.length<had.length){dropAll();raws=[];o.lost?.()}if(here.length!==had.length||here.map(s=>s.name)+''!==had.map(s=>s.name)+'')o.change?.(here[0]?.name||'',here.map(s=>s.name),had.map(s=>s.name))}
  // Everything that is pressed, game or not: for the drawing that lights up
  if(o.raw)seats.forEach((s,q)=>{const p=pads.find(p=>p.index===s.index);if(!p)return;const l=[];p.buttons.forEach((b,i)=>{if(down_(p,i))l.push(i)});const ax=[0,1,2,3].map(i=>Math.round((p.axes[i]||0)*10)/10).map(v=>Math.abs(v)<.15?0:v),k=l+'|'+ax;if(k!==raws[q]){raws[q]=k;o.raw(q,l,ax)}})
  const fast=pads.length>0;if(fast!==(timer&&timer.fast)){clearInterval(timer?.id);timer={fast,id:setInterval(look,fast?16:400)}}
  const two=seats.length>1&&!!o.two?.(),seat=two&&!seats[1].gone&&on;if(seat!==busy){busy=seat;drop(hands[1],2);o.seat?.(seat)}
  if(!pads.length||!on){
   // No game on this screen: which button it was, so the page can answer
   if(pads.length&&!document.hidden&&o.idle){let i=-1;for(const p of pads){const x=p.axes[0]||0,y=p.axes[1]||0;i=p.buttons.findIndex((b,i)=>down_(p,i));if(i<0&&Math.max(Math.abs(x),Math.abs(y))>.6)i=Math.abs(x)>Math.abs(y)?x<0?14:15:y<0?12:13;if(i>=0)break}if(i!==idle){idle=i;if(i>=0)o.idle(i,nice(pads[0]))}}else idle=-2
   for(const h of hands){h.stale.clear();for(const p of pads)p.buttons.forEach((b,i)=>{if(down_(p,i))h.stale.add(p.index+':'+i)})}
   if(hands.some(h=>Object.keys(h.held).length||h.slid))dropAll();for(const h of hands)h.stamp=0;return}
  if(!two)return play(pads,hands[0],1)
  for(const q of [0,1]){const p=pads.filter(p=>q?p.index!==seats[0].index:p.index===seats[0].index);p.length?play(p,hands[q],q+1):drop(hands[q],q+1)}
 }
 for(const n of ['gamepadconnected','gamepaddisconnected'])addEventListener(n,look);document.addEventListener('visibilitychange',look);look()
 return {get all(){return seats.filter(s=>!s.gone).map(s=>s.name)},get name(){return this.all[0]||''},look}
}
window.padNews=(now,had)=>{if(now.length>had.length)padToast(now.length>1?now.at(-1)+' connected. Two players are ready':now[0]+' connected');else if(now.length<had.length)padToast((had.length>1?'One controller':had[0])+' disconnected. Press the button in its middle to bring it back.',false)}
// On the TV itself: in a game it plays, on the menu it moves the gold frame like the TV's own remote
if(window.tvGames&&window.tvKey)(()=>{
 // The TV app (from 1.2 on) hands over each controller by itself, with everything on it
 const box=new Map;let count=0
 window.tvNativePads=()=>[...box.values()]
 window.tvPadHw=(id,name,what,i,v)=>{if(what==='gone'){if(box.delete(id))pads.look();return}let p=box.get(id);if(!p)box.set(id,p={id:name,index:count++,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});if(what==='b'&&p.buttons[i])p.buttons[i]={pressed:!!v,value:v?1:0};else if(what==='a')p.axes[i]=v;pads?.look()}
 // The first TV app passes the two main buttons on without saying whose they were, so there both controllers play as one
 const old=/FamilyTVApp\/1\b/.test(navigator.userAgent)
 let pads=null;pads=gamePads({
  on:()=>true,six:()=>!!tvGames.state?.six&&!tvGames.state.paused,isSix:()=>!!tvGames.state?.six,paused:()=>!!tvGames.state?.paused,game:()=>tvGames.state?.id,names:()=>tvGames.state?.keys,two:()=>!old&&!!tvGames.duo.can,seat:x=>tvGames.duo.seat(x,'pad'),
  key(k,d,who){if(window.tvPadSet?.quiet&&(d||tvPadSet.on))return;if(window.tvPadTest?.()){if(k==='quit'&&d)$('padHow').onclick();return}if(k==='quit'){if(tvGames.on)return tvGames.close()}else if(who===2)return tvGames.duo.key(k,d);if(tvGames.on)tvGames.key(k,d);else if(d){const n={a:'ok',b:'back',pause:'play'}[k]||k;if(n==='quit'||n==='back'&&window.FamilyTVApp&&window.steerTV?.state&&!document.querySelector('dialog[open]'))return;tvKey(n,true,false);tvKey(n,false,false)}},
  pad(o){if(tvGames.on&&!/swipe/i.test(tvGames.state?.pad||''))tvGames.pad(o)},
  lost(){if(tvGames.on)tvGames.free(true)},
  change(n,now,had){window.tvPadNames=now;dispatchEvent(new Event('padnames'));window.tvPadSay?.(now);padNews(now,had)},raw(q,b,a){window.tvPadRaw?.(q,b,a);window.tvPadSet?.raw(q,b,a)}
 });window.tvPads=pads;window.tvPadOld=old
})()
