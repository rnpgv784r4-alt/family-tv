// Games. The list, and the controller that takes over the phone while a game is on the TV.
// The TV says which buttons the game answers to right now. Those light up with what they do; the rest go dark and do nothing
(()=>{
const $=id=>document.getElementById(id),link=window.phoneLink
const TROPHY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v2h3v3c0 3-2 5-4.500 5.200A6 6 0 0 1 13 15.900V18h3v3H8v-3h3v-2.100a6 6 0 0 1-3.500-2.700C5 13 3 11 3 8V5h3zm0 4H5v1c0 1.500.6 2.500 1.400 3A12 12 0 0 1 6 8zm12 0v1c0 1-.1 2-.4 3 .8-.5 1.400-1.500 1.400-3V7z"/></svg>'
// Which shelf a game stands on. A new game that isn't named here goes to Arcade
const DAD='Dad’s games',SHELF={[DAD]:[],Cartridges:[],Classics:['bricks','train','paddles','rocks'],'Family photos':['match','slide']}
const GO={up:'m12 4 8 14H4z',down:'M12 20 4 6h16z',left:'M4 12 18 4v16z',right:'M20 12 6 20V4z'}
const ctl=$('pad5');ctl.innerHTML='<header><button type="button" id="padQuit" class="brown">Quit</button><strong id="padName"></strong><button type="button" id="padPause" class="brown">Pause</button><button type="button" id="padTurn" class="brown" aria-label="Turn the controller sideways">Turn</button><button type="button" id="padLine" class="brown" aria-label="Line up the buttons with the frame" hidden>Line up</button></header>'+
 '<div id="padCross" class="cross">'+Object.keys(GO).map(k=>'<div class="arm '+k+'" data-k="'+k+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+GO[k]+'"/></svg><span></span></div>').join('')+'<b class="plus"></b><b class="plus tall"></b><input type="checkbox" switch class="feel" tabindex="-1" aria-hidden="true"></div><div id="crossSay" aria-hidden="true"></div>'+
 '<canvas id="padGlow" width="24" height="24" aria-hidden="true" hidden></canvas><div id="padTrack"><svg class="sight" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 1v12M20 27v12M1 20h12M27 20h12"/></svg><span></span><i id="padDot" hidden></i><input type="checkbox" switch class="feel" tabindex="-1" aria-hidden="true"></div>'+
 '<div id="padAB">'+['b','a'].map(k=>'<div class="round" data-k="'+k+'"><b>'+k.toUpperCase()+'</b><span></span><input type="checkbox" switch class="feel" tabindex="-1" aria-hidden="true"></div>').join('')+'</div><div id="padMore" hidden>'+['l','r','y','x','select','start'].map(k=>'<div class="more" data-k="'+k+'"><b>'+(k.length>1?'':k.toUpperCase())+'</b><span></span><input type="checkbox" switch class="feel" tabindex="-1" aria-hidden="true"></div>').join('')+'</div><p id="padSay" role="status"></p>'
let game=null,shown=false,turned=false,wide=false,put=false,asked=0,wish=''
// Where the games run: on the TV, or on this phone all by itself. On the phone they need no TV and no Wi-Fi line, and the picture stands in the middle of the controller
const PLAY='family-tv-play';let mine=false;try{mine=!link.guest&&localStorage.getItem(PLAY)==='phone'}catch{}
const box5=document.createElement('div');box5.id='padView';box5.hidden=true;ctl.append(box5);let pocket=null,last5=[null,false];const own=()=>{try{return mine&&pocket?.contentWindow?.tvGames||null}catch{return null}}
function ready5(){if(pocket||!mine)return;pocket=document.createElement('iframe');pocket.title='The game';pocket.allow='autoplay';pocket.tabIndex=-1;pocket.src='../pocket.html';pocket.onload=()=>{const g=pocket.contentWindow.tvGames;if(g){g.leave5=()=>$('padQuit').click();g.onchange=()=>paint(...last5);paint(...last5);if(wish&&mine){const id=wish;wish='';asked=Date.now();tell5('game',id)}}};box5.append(pocket)}
const send=o=>{const g=own();if(!mine)return link.send({t:'pad',...o});if(!g)return;if(typeof o.k==='string')g.key(o.k,!!o.d);else if(o.off)g.free(document.hidden);else g.pad(o)}
const tell5=(d,x)=>{const g=own();if(!mine)return link.do(d,x);if(!g)return;if(d==='game'){show(true);g.wake();g.open(x)}else if(d==='gameQuit')g.close();else if(d==='gameMusic')g.band.wanted=!!x;else if(d==='gameSoft')g.dad.smooth=x;paint(...last5)}
// An iPhone only lets sound start while a finger is lifted from the glass
for(const n of ['touchend','click'])ctl.addEventListener(n,()=>{if(mine&&own()?.on)own().wake()},{capture:true,passive:true})

// The feel, without any sound: the owner wants the tick in the finger but no click from the controller. Android buzzes on command. An iPhone ticks only while a finger works a real switch, so an invisible one lies under the finger
// and hops to its other side at each click (see jog.js)
function Feel(el){const e=el.querySelector('.feel');let side=1,shift=0,last=0,t=0
 const hop=x=>{const r=e.getBoundingClientRect(),along=wide&&turned?r.top+r.height/2:r.left+r.width/2;shift+=x-side*70-along;e.style.transform='translateX('+shift+'px)'}
 // A quick press ticks by itself when the finger lifts. The iPhone only follows a held finger from 0.2 s on, so right after that the switch hops once: a held button ticks too, and then not again when it's let go
 return {down(x){clearTimeout(t);e.checked=false;side=-1;last=x;hop(x);navigator.vibrate?.(14);t=setTimeout(()=>{side=-side;hop(last)},230)},move(x){last=x;hop(x)},click(){side=-side;navigator.vibrate?.(9)},up(){clearTimeout(t);t=setTimeout(()=>{e.checked=false},60)}}}
// Where a finger is, as the controller sees it: sideways, the phone's down is the controller's right
const spot=(e,el)=>{const r=el.getBoundingClientRect();return turned?{x:e.clientY-r.top,y:r.right-e.clientX,w:r.height,h:r.width,along:e.clientY}:{x:e.clientX-r.left,y:e.clientY-r.top,w:r.width,h:r.height,along:e.clientX}}
// The buttons on the glass can trade places, like those of a real controller. Kept on this phone: 'wish' is where an action like Jump lives in every game that has it, 'own' what was chosen for one game alone
const GLASS='family-tv-glass',SPOTS=['a','b','x','y','l','r','select','start'],glass5={wish:{},own:{}},seen5={};try{const o=JSON.parse(localStorage.getItem(GLASS));for(const [r,k] of Object.entries(o?.wish||{}))if(r.length<31&&SPOTS.includes(k))glass5.wish[r]=k;for(const [id,m] of Object.entries(o?.own||{}))if(SPOTS.every(k=>SPOTS.includes(m?.[k]))&&new Set(SPOTS.map(k=>m[k])).size===8)glass5.own[id]=Object.fromEntries(SPOTS.map(k=>[k,m[k]]))}catch{}
const names5=()=>{const id=game?.id;if(id&&!game.paused&&!game.busy&&game.keys){const n=seen5[id]||={};for(const k of SPOTS)if(game.keys[k])n[k]=game.keys[k]}return seen5[id]||{}},role5=t=>String(t||'').length>1?padMaps.role(t):''
const trade=(m,k,to)=>{const from=SPOTS.find(p=>m[p]===k);return {...m,[from]:m[to],[to]:k}}
// Which button of the game sits under each button on the glass
function map5(){const plain=Object.fromEntries(SPOTS.map(k=>[k,k]));if(!game||game.paused&&!swap5)return plain;if(glass5.own[game.id])return glass5.own[game.id];const n=names5();let m=plain;for(const [r,to] of Object.entries(glass5.wish)){const k=SPOTS.find(k=>role5(n[k])===r);if(k&&(game.six||to==='a'||to==='b'))m=trade(m,k,to)}return m}
let swap5=null;const under=k=>SPOTS.includes(k)?map5()[k]:k,down5={}
const lit=k=>!!game?.keys?.[under(k)],face=k=>ctl.querySelector('[data-k='+k+']')
const hold=(k,d)=>{face(k).classList.toggle('pressed',d);/* What went down comes up, also when the buttons changed in between */if(d)down5[k]=under(k);const g=down5[k]||under(k);if(!d)delete down5[k];send({k:g,d:d?1:0})}

// Everybody's thumb lands a little beside where it aims. Eight taps show by how much, and the arrows follow. Upright and lying down are measured apart
const oldGame=()=>/^(dad|cart)-/.test(game?.id||'')
const THUMB='family-tv-thumb',thumb={tall:{x:0,y:0,r:0},wide:{x:0,y:0,r:0}},mine5=()=>thumb[wide?'wide':'tall'],keepThumb=()=>{try{localStorage.setItem(THUMB,JSON.stringify(thumb))}catch{}};try{const t=JSON.parse(localStorage.getItem(THUMB));for(const k of ['tall','wide'])for(const q of ['x','y','r'])if(Number.isFinite(t?.[k]?.[q]))thumb[k][q]=t[k][q]}catch{}
let tuning=null;const TAPS=['up','right','down','left','up','right','down','left'],IDEAL={up:[0,-.34],down:[0,.34],left:[-.34,0],right:[.34,0]}
const tuneBox=document.createElement('div');tuneBox.id='padTune';tuneBox.hidden=true;tuneBox.innerHTML='<p role="status"></p><div><button type="button" class="brown" id="tuneReset">Undo tuning</button><button type="button" class="brass" id="tuneStop">Cancel</button></div>'
const tuneGo=document.createElement('button');tuneGo.type='button';tuneGo.id='padTuneGo';tuneGo.hidden=true;tuneGo.textContent='Tune the arrows';ctl.append(tuneGo,tuneBox)
function tuneFace(say=''){const n=tuning?.l.length||0;for(const k of Object.keys(IDEAL))face(k).classList.toggle('aim',!!tuning&&!tuning.done&&TAPS[n]===k);ctl.classList.toggle('tuning',!!tuning);tuneBox.hidden=!tuning;if(!tuning)return;const c=mine5();$('tuneStop').textContent=tuning.done?'Done':'Cancel';$('tuneReset').hidden=!c.x&&!c.y&&!c.r;tuneBox.firstChild.textContent=tuning.done||say+'Press '+TAPS[n]+' the way you do in a game. '+(n+1)+' of '+TAPS.length+'.'}
function tuneStart(){letGoAll();tuning={l:[],done:'',stopped:!!game?.pause&&!game.paused};if(tuning.stopped)send({k:'pause',d:1});tuneFace()}
function tuneEnd(){const again=tuning?.stopped&&game?.paused;tuning=null;tuneFace();if(again)send({k:'pause',d:1})}
function tuneTap(p,feel){if(tuning.done)return;feel.down(p.along);setTimeout(()=>feel.up(),150);const l=tuning.l;l.push([p.x/p.w-.5,p.y/p.h-.5]);if(l.length<TAPS.length)return tuneFace()
 const mid=i=>l.reduce((a,q)=>a+q[i],0)/l.length,cx=mid(0),cy=mid(1);let s=0,c=0;l.forEach(([x,y],i)=>{const [u,v]=IDEAL[TAPS[i]];s+=u*(y-cy)-v*(x-cx);c+=u*(x-cx)+v*(y-cy)});const turn=Math.atan2(s,c),clip=(v,m)=>Math.max(-m,Math.min(m,v))
 // Taps that don't match the arrows mean it went wrong. Then nothing changes
 if(l.some(([x,y],i)=>{const [u,v]=IDEAL[TAPS[i]],a=Math.atan2(y-cy,x-cx)-turn-Math.atan2(v,u);return Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>.75})){tuning.l=[];return tuneFace('Those presses didn’t match the arrows, so here we go again. ')}
 // About 6.3 points of an iPhone's glass are a millimeter
 const mm=v=>{const n=Math.round(Math.abs(v)*$('padCross').offsetWidth/6.3);return n<2?'1 millimeter':n+' millimeters'},t=mine5();t.x=clip(cx,.16);t.y=clip(cy,.16);t.r=clip(turn,.4);keepThumb()
 const say=[Math.abs(cx)>.02?mm(cx)+' too far '+(cx<0?'left':'right'):'',Math.abs(cy)>.02?mm(cy)+' too '+(cy<0?'high':'low'):''].filter(Boolean).join(' and ');tuning.done=say?'Your thumb lands about '+say+'. The arrows make up for it now.':'Your thumb is right on target. Hardly anything had to change.';tuneFace()}
tuneGo.onclick=tuneStart;$('tuneStop').onclick=tuneEnd;$('tuneReset').onclick=()=>{Object.assign(mine5(),{x:0,y:0,r:0});keepThumb();tuneEnd()}
// The cross. A thumb can roll from one arrow to the next without lifting. Only a lit arrow does anything
// Fingers the phone lost track of (a call, a swipe from the edge, a gesture it took over) are let go here, so no button stays down by itself
let fingers=0,deaf=0;const drops=[];const letGoAll=()=>drops.forEach(f=>f())
{const el=$('padCross'),feel=Feel(el);let id=null,now=''
 // Where the thumb is, seen from the middle of the arrows, the way this thumb was measured (Tune the arrows)
 const seen=e=>{const p=spot(e,el),c=thumb[wide?'wide':'tall'],x=p.x/p.w-.5-c.x,y=p.y/p.h-.5-c.y,s=Math.sin(-c.r),k=Math.cos(-c.r);return [x*k-y*s,x*s+y*k]}
 // The old consoles have eight directions: between two arrows both are held. The middle lets go. A direction holds on until a little past its edge, so a thumb right on the edge doesn't flicker
 const WAY=['right','down right','down','down left','left','up left','up','up right'];let way=-1
 const eight=(x,y)=>{if(Math.hypot(x,y)<(way<0?.085:.065)){way=-1;return ''}const a=(Math.atan2(y,x)*180/Math.PI+360)%360,off=i=>Math.abs((a-i*45+540)%360-180);if(way>=0&&off(way)<(way%2?22:31))return WAY[way];way=Math.round(a/45)%8
  // Straight is easier to hit than slanted
  if(way%2){const n=[(way+7)%8,(way+1)%8].find(i=>off(i)<27);if(n!==undefined)way=n}return WAY[way]}
 const at=e=>{const [x,y]=seen(e);if(oldGame())return eight(x,y).split(' ').filter(lit).join(' ');if(Math.hypot(x,y)<.09)return now;const flat=lit('left')||lit('right'),tall=lit('up')||lit('down');const side=flat&&tall?Math.abs(x)>=Math.abs(y):flat?Math.abs(x)>.17:Math.abs(y)<=.17,k=side?x<0?'left':'right':y<0?'up':'down';return lit(k)?k:''}
 const go=(k,first)=>{if(k===now)return;const old=now.split(' ').filter(Boolean),l=k.split(' ').filter(Boolean);now=k;if(!k)way=-1;for(const o of old)if(!l.includes(o))hold(o,false);for(const n of l)if(!old.includes(n))hold(n,true);if(l.length&&!first)feel.click()}
 // Two ways to steer. On an arrow: it is pressed, and the thumb can roll to the next one. Anywhere else, or from the middle: the finger itself is the stick, and the way it moves is the way it goes, from wherever it was put down
 // Games with a pointer (Lemmings) are guided: the pointer moves while the finger moves and stops with it. A finger that stays still on an arrow holds that arrow
 const pointer=()=>!!game?.six&&/lemmings|mario paint|sim ?city|populous/i.test(game.name||'');let how='',o=null,was=null,restX=0,restY=0,guide=0,wait=0,far=0
 const quiet=()=>{clearInterval(guide);clearTimeout(wait);guide=wait=0;restX=restY=0;how=''}
 const end=()=>{id=null;quiet();go('');feel.up()};drops.push(()=>{if(id!==null)end()})
 const GAIN=7,STEP=16
 const flow=()=>{const l=[];restX=Math.abs(restX)<STEP?0:restX-Math.sign(restX)*STEP;restY=Math.abs(restY)<STEP?0:restY-Math.sign(restY)*STEP;if(restY)l.push(restY<0?'up':'down');if(restX)l.push(restX<0?'left':'right');go(l.filter(lit).join(' '),true)}
 const pull=(rest,d)=>Math.abs(d)<.01?rest:Math.max(-190,Math.min(190,(Math.sign(rest)===-Math.sign(d)?0:rest)+d*GAIN))
 el.addEventListener('pointerdown',e=>{if(tuning)return tuneTap(spot(e,el),feel);if(id!==null)end();now='';way=-1;far=0;const old=oldGame(),p=spot(e,el);if(old&&!el.classList.contains('any'))return
  const [x,y]=old?seen(e):[0,0],on=!old||Math.hypot(x,y)>.15&&Math.hypot(x,y)<.56,k=on?at(e):'';if(!old&&!k)return;id=e.pointerId;feel.down(p.along);o=was={x:p.x,y:p.y}
  if(old&&pointer()){how='point';if(k)wait=setTimeout(()=>{wait=0;if(how==='point')go(k,true)},90);wait&&(was.k=k);return}
  how=on?'arrow':'stick';go(k,true)})
 el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const p=spot(e,el);feel.move(p.along)
  if(how==='arrow')return go(at(e))
  if(how==='stick'){let dx=p.x-o.x,dy=p.y-o.y;const n=Math.hypot(dx,dy);if(n>30){o={x:p.x-dx*30/n,y:p.y-dy*30/n}}if(n>9)go(eight(dx/60,dy/60).split(' ').filter(lit).join(' '));return}
  if(how==='point'){if(Math.hypot(p.x-o.x,p.y-o.y)<8)return;clearTimeout(wait);wait=0;how='guide';was={x:o.x,y:o.y};go('');guide=setInterval(flow,STEP)}
  const dx=p.x-was.x,dy=p.y-was.y;was={x:p.x,y:p.y};restX=pull(restX,dx);restY=pull(restY,dy);far+=Math.hypot(dx,dy);if(far>36){far=0;feel.click()}})
 for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId!==id)return
  // A tap too short to have begun still nudges the pointer
  if(how==='point'&&wait){const k=was.k;quiet();id=null;feel.up();go(k,true);setTimeout(()=>{if(id===null)go('')},60);return}
  end()},true)}
// The round buttons and, for a Super Nintendo game, its six others. A thumb that slides from one of the four round ones onto a neighbor holds both: run with Y, roll onto B, and it jumps while running
const ROUND=['a','b','x','y'],owns={}
for(const k of [...ROUND,'l','r','start','select']){const el=face(k),feel=Feel(el);let id=null,also=''
 const add=n=>{if(n===also)return;if(also&&owns[also]===k){hold(also,false);delete owns[also]}also='';if(n&&!face(n).classList.contains('pressed')){also=n;owns[n]=k;hold(n,true);feel.click()}}
 const end=()=>{if(id===null)return;id=null;add('');hold(k,false);feel.up()};drops.push(end)
 el.addEventListener('pointerdown',e=>{if(swap5){feel.down(spot(e,el).along);setTimeout(()=>feel.up(),150);return swapTap(k)}if(!lit(k))return;if(id!==null)end();if(owns[k])delete owns[k];id=e.pointerId;feel.down(spot(e,el).along);hold(k,true)})
 el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;feel.move(spot(e,el).along);if(!game?.six||!ROUND.includes(k))return
  let n='';for(const o of ROUND)if(o!==k&&lit(o)){const r=face(o).getBoundingClientRect();if(Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)<r.width*.62)n=o}add(n)})
 for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId===id)end()},true)}
// The track pad. Moves are bundled once a screen, so they arrive evenly
{const el=$('padTrack'),feel=Feel(el),dot=$('padDot');let id=null,from,last,x=0,y=0,far=0,step=0,raf=0
 const flush=()=>{raf=0;if(id===null)return;if(x||y){send({x:+x.toFixed(4),y:+y.toFixed(4),hx:+from.hx.toFixed(3),hy:+from.hy.toFixed(3)});x=y=0}}
 const mark=p=>{dot.style.left=p.x+'px';dot.style.top=p.y+'px';dot.hidden=false}
 drops.push(()=>{if(id===null)return;id=null;dot.hidden=true;x=y=0;feel.up();send({up:1})})
 el.addEventListener('pointerdown',e=>{if(!game?.pad)return;id=e.pointerId;const p=spot(e,el);last=p;from={x:p.x,y:p.y,t:Date.now(),hx:0,hy:0};x=y=far=step=0;feel.down(p.along);mark(p)})
 el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const p=spot(e,el),dx=p.x-last.x,dy=p.y-last.y,h=ctl.classList.contains('framed')?150:Math.min(p.w,p.h,ctl.classList.contains('over')?280:9999);last=p;x+=dx/h;y+=dy/h;const d=Math.hypot(dx,dy);far+=d;step+=d;from.hx=(p.x-from.x)/h;from.hy=(p.y-from.y)/h;if(step>34){step=0;feel.click()}feel.move(p.along);mark(p);raf||=requestAnimationFrame(flush)})
 for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId!==id)return;flush();id=null;dot.hidden=true;feel.up();send({up:1});if(n==='pointerup'&&far<12&&Date.now()-from.t<350)send({k:'tap',d:1})},true)}
// Not for a finger on a switch: stopping that move also stops the iPhone's tick. Those can't scroll or zoom anyway (touch-action)
for(const n of ['touchmove','contextmenu','dblclick','selectstart'])ctl.addEventListener(n,e=>{if(n==='touchmove'&&e.target.classList?.contains('feel'))return;e.preventDefault()},{passive:false})
for(const n of ['gesturestart','gesturechange','gestureend'])document.addEventListener(n,e=>{if(shown)e.preventDefault()},{passive:false})
let tapAt=0;ctl.addEventListener('touchend',e=>{const now=e.timeStamp;if(now-tapAt<380&&e.cancelable&&!e.target.closest('button,.feel'))e.preventDefault();tapAt=now},{passive:false})
let glass=0;addEventListener('touchstart',e=>{glass=e.touches.length},{capture:true,passive:true})
// No finger left on the glass: whatever still counts as held is let go. The usual way out has had its turn by then
for(const n of ['touchend','touchcancel'])addEventListener(n,e=>{if(shown&&!e.touches.length){glass=0;setTimeout(()=>{if(!glass){fingers=0;letGoAll()}},30)}},{capture:true,passive:true})
for(const n of ['blur','pagehide'])addEventListener(n,()=>{fingers=0;letGoAll()})
// The page can't be zoomed while it is a controller, and a page that was zoomed already goes back to its own size
const view=document.querySelector('meta[name=viewport]'),plain=view.content;const steady=on=>{view.content=on?plain+', maximum-scale=1, user-scalable=no':plain;if(on)scrollTo(0,0)}

// Upright or sideways. It follows the phone, and Turn works when the phone's own rotation is locked
// The printed frame that clips over an iPhone 18 Pro. Its openings can't move, so the buttons are drawn at fixed places on the glass, whatever the browser's own bars take up
// On that phone it is on from the start: these places are just as good without the frame, and with it nothing has to be switched on first
// A game played on the phone itself fills the whole phone, and a Super Nintendo game needs more buttons than the frame has holes. Those two only follow the frame when it was switched on by hand
const frame={on:true,yes:false,by:0,bx:0};try{Object.assign(frame,JSON.parse(localStorage.getItem('family-tv-frame')||'{}'))}catch{}
const fitsFrame=()=>Math.min(screen.width,screen.height)===402&&Math.max(screen.width,screen.height)===874
const keepFrame=()=>{try{localStorage.setItem('family-tv-frame',JSON.stringify(frame))}catch{}fit()}
const nudge=document.createElement('div');nudge.id='padNudge';nudge.hidden=true;nudge.innerHTML='<p>Move the buttons until they sit in the openings.</p>'+[['up',0,-2],['down',0,2],['left',-2,0],['right',2,0]].map(([n,x,y])=>'<button type="button" class="brown" data-x="'+x+'" data-y="'+y+'" aria-label="Move the buttons '+n+'">'+n[0].toUpperCase()+n.slice(1)+'</button>').join('')+'<button type="button" class="brown" id="nudgeOff">No frame</button><button type="button" class="brass" id="nudgeDone">Done</button>';ctl.append(nudge)
for(const b of nudge.querySelectorAll('[data-x]'))b.onclick=()=>{const lim=(n,m)=>Math.max(-m,Math.min(m,n)),x=+b.dataset.x,y=+b.dataset.y,[a,c]=ctl.classList.contains('flip')?[y,-x]:wide?[-y,x]:[x,y];frame.bx=lim(frame.bx+a,14);frame.by=lim(frame.by+c,90);keepFrame()}
$('nudgeDone').onclick=()=>{nudge.hidden=true};$('nudgeOff').onclick=()=>{frame.on=frame.yes=$('frameOn').checked=false;keepFrame()}
if(frame.on&&frame.side&&fitsFrame())turned=true;$('frameRow').hidden=!fitsFrame();const inFrame=()=>mine||game?.six?!!frame.yes:frame.on;$('frameOn').onchange=()=>{frame.on=frame.yes=$('frameOn').checked;keepFrame()}
// In the frame the openings stay where they are on the glass. Turn the phone, and every button is drawn at the same spot of the glass again, now the right way up:
// the frame is made for lying down, camera end to the left: arrows under the left thumb, A and B under the right. With the phone's rotation locked, Turn does the same, and stays that way
const topLeft=()=>typeof orientation==='number'?orientation!==-90:screen.orientation?.type!=='landscape-secondary'
// A game can move from the phone to the TV and back. A Super Nintendo game goes on at the very same spot; the others start over there
const move5=document.createElement('button');move5.type='button';move5.id='padMove';move5.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2l4 4 4-4M4 6h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1ZM8 22h8"/></svg><span></span>';const note5=document.createElement('p');note5.id='padNote';note5.setAttribute('role','status');ctl.append(move5,note5)
let moving=false,noteT=0,packed=null;const say5=(t,ms=0)=>{clearTimeout(noteT);note5.textContent=t;if(ms)noteT=setTimeout(()=>note5.textContent='',ms)},until=async(f,ms)=>{for(const t=Date.now()+ms;Date.now()<t;){const x=f();if(x)return x;await new Promise(r=>setTimeout(r,120))}return null}
const moveFace=()=>{move5.hidden=!!link.guest||ctl.classList.contains('framed');move5.lastChild.textContent=mine?'Play on TV':'To phone';move5.disabled=moving},side5=phone=>{mine=phone;asked=Date.now();put=false;wish='';try{localStorage.setItem(PLAY,mine?'phone':'tv')}catch{}drew=lights=''}
async function toTV5(){const id=game.id,name=game.name,six=!!game.six,g=own();if(!g)return;if(!link.ok)return say5('The phone isn’t connected to the TV right now.',4000);const tv=link.state?.tv||'the TV';letGoAll();const stopped=game.pause&&!game.paused;if(stopped)g.key('pause',true);say5('Moving '+name+' to '+tv+'…');let no='',same=false
 const there=()=>link.state?.games?.some(x=>x.id===id);if(!there()){if(/^(dad|cart)-my-/.test(id)){if(link.far)no=FARSAY+'The game file can only go over on the same one.';else{await giveOver([id]);if(!await until(there,8000))no='The game file didn’t get to the TV. Try again.'}}else no='That TV doesn’t have this game yet.'}
 if(!no){let r=null;if(game?.six&&!link.far&&link.state.carry){const s=await g.pack().catch(()=>'');if(s){adding=true;try{r=await over5({carry:id},s)}finally{adding=false;cartDone=null}}}
  same=!!r&&!r.bad;if(!same)link.do('game',id);if(!await until(()=>link.state?.game?.id===id&&!link.state.game.busy,15000))no='The TV didn’t start the game. Try again.'}
 if(no){say5(no,6000);if(stopped&&g.state?.paused)g.key('pause',true);return}
 g.close();side5(false);if(six&&innerWidth<innerHeight)turned=true;paint(...last5);fit();say5(same?'It goes on on '+tv+'. This phone is the controller now.':'It’s on '+tv+' now, from the start.',3500)}
async function toPhone5(){const id=game.id,name=game.name,six=!!game.six;letGoAll();say5('Moving '+name+' to this phone…');let s='';if(six&&!link.far&&link.state?.carry){const got=new Promise(r=>{packed={s:'',r}});link.send({t:'cart',take:1});s=await Promise.race([got,new Promise(r=>setTimeout(()=>r(''),20000))]);packed=null}
 side5(true);ready5();const g=await until(own,10000);if(g)await g.reread();if(!g||!g.list.some(x=>x.id===id)){side5(false);paint(...last5);fit();return say5('This phone doesn’t have that game yet. It comes over by itself on the TV’s Wi-Fi.',6000)}
 link.do('gameQuit');turned=false;g.wake();if(s)await g.carry(id,s);else g.open(id);paint(...last5);fit();say5(s?'':'It starts from the beginning here.',3500)}
move5.onclick=async()=>{if(moving||!game)return;moving=true;moveFace();try{await(mine?toTV5():toPhone5())}catch{say5('That didn’t work. Try again.',4000)}finally{moving=false;moveFace()}}
// The handheld's looks are Lee's two drawings: light gray by day, dark at night. It follows the phone's own light and dark unless one was picked. The game's own colors stay as they are; the green screen is a switch of its own, off from the start (his wish)
const SHELL='family-tv-handheld',shell5={look:'auto',green:false,deep:0},dark5=matchMedia('(prefers-color-scheme:dark)');try{const o=JSON.parse(localStorage.getItem(SHELL));if(['auto','day','night','classic','coal'].includes(o?.look))shell5.look=o.look;shell5.green=o?.green===true;shell5.deep=o?.deep===true?2:[1,2].includes(o?.deep)?o.deep:0}catch{}
function wear5(){const night=shell5.look==='auto'?dark5.matches:['night','coal'].includes(shell5.look);ctl.classList.toggle('night',night);ctl.classList.toggle('coal',shell5.look==='coal');ctl.classList.toggle('day',!night);ctl.classList.toggle('classic',['classic','coal'].includes(shell5.look));moon.setAttribute('aria-label','Change the look');ctl.classList.toggle('green',shell5.green);{const now=shell5.look==='auto'?night?'night':'day':shell5.look;for(const b of looks5.querySelectorAll('[data-look]'))b.setAttribute('aria-pressed',String(b.dataset.look===now));$('padGreen').setAttribute('aria-checked',String(shell5.green));$('padGreen').lastChild.textContent=shell5.green?'On':'Off';$('padGreen').hidden=!mine;$('padDeep').hidden=!mine||!game?.six;$('padDeep').setAttribute('aria-checked',String(!!shell5.deep));$('padDeep').lastChild.textContent=['Off','Soft','Strong'][shell5.deep];{const q=own();if(q?.dad&&q.dad.depth!==shell5.deep)q.dad.depth=shell5.deep}$('handGreen').checked=shell5.green};$('handLook').value=shell5.look}
const moon=document.createElement('button');moon.type='button';moon.id='padMoon';moon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="m" d="M20 14.5A8.5 8.5 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z"/><g class="s"><circle cx="12" cy="12" r="4.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900 7 7M17 17l2.100 2.100M4.900 19.100 7 17M17 7l2.100-2.100"/></g><rect class="g" x="3" y="4" width="18" height="16" rx="3"/></svg>';ctl.append(moon);moon.onclick=()=>{looks5.hidden=!looks5.hidden;wear5()}
// Changing the buttons: tap the one to move, then the place where it should go. The two trade places
const swapBox=document.createElement('div');swapBox.id='padSwap';swapBox.hidden=true;swapBox.innerHTML='<p role="status"></p><label><input type="checkbox" id="swapEvery" checked><span>Same in every game</span></label><div><button type="button" id="swapUsual">Usual buttons</button><button type="button" class="brass" id="swapDone">Done</button></div>';ctl.append(swapBox)
const swapSay=t=>{const m=map5(),n=names5(),what=k=>n[m[k]]||m[k].toUpperCase();for(const k of SPOTS)face(k).classList.toggle('pick',swap5?.k===k);swapBox.firstChild.textContent=t||(swap5.k?'Now tap where '+what(swap5.k)+' should go.':'Tap the button you want to move.');lights='';paint(...last5)}
function swapStart(){letGoAll();names5();const stop=!!game?.pause&&!game.paused;swap5={k:'',stop};$('swapEvery').checked=!glass5.own[game.id];if(stop)send({k:'pause',d:1});swapBox.hidden=false;ctl.classList.add('swapping');swapSay()}
function swapEnd(){const s=swap5;if(!s)return;swap5=null;swapBox.hidden=true;ctl.classList.remove('swapping');for(const k of SPOTS)face(k).classList.remove('pick');lights='';if(s.stop&&game?.paused)send({k:'pause',d:1});paint(...last5)}
const keepGlass=()=>{try{localStorage.setItem(GLASS,JSON.stringify(glass5))}catch{}}
function swapTap(k){if(!swap5.k){swap5.k=k;return swapSay()}const from=swap5.k;swap5.k='';if(from===k)return swapSay()
 const m=map5(),n=names5(),a=m[from],b=m[k],ra=role5(n[a]),rb=role5(n[b]),every=$('swapEvery').checked&&!!ra,what=x=>n[x]||x.toUpperCase()
 if(every){delete glass5.own[game.id];for(const [r,p] of Object.entries(glass5.wish))if(r!==ra&&p===k)delete glass5.wish[r];delete glass5.wish[ra];glass5.wish[ra]=k;if(rb&&rb!==ra)glass5.wish[rb]=from}
 // A game without names, or only this one. Also when two buttons do the same thing, which one rule for all games can't tell apart
 if(!every||map5()[k]!==a)glass5.own[game.id]=trade(m,a,k)
 keepGlass();swapSay(what(a)+' is on '+(k.length>1?k[0].toUpperCase()+k.slice(1):k.toUpperCase())+' now'+(every&&!glass5.own[game.id]?', in every game that has it':'')+'. Tap another one, or Done.')}
$('swapDone').onclick=swapEnd;$('swapUsual').onclick=()=>{delete glass5.own[game.id];if($('swapEvery').checked)glass5.wish={};keepGlass();swap5.k='';swapSay('The usual buttons are back.')}
// The 3D look follows the way the phone leans, measured from how it was held a moment ago. An iPhone asks once whether this page may know that; it stays on the phone
let tiltOn=false,lean=null;const onTilt=e=>{if(!shell5.deep||e.gamma===null||!mine||!game?.six)return;const {beta:b,gamma:g}=e;lean??={b,g};lean.b+=(b-lean.b)*.008;lean.g+=(g-lean.g)*.008;const dx=(g-lean.g)/16,dy=(b-lean.b)/16,side=turned||innerWidth>innerHeight,flip=!turned&&side&&(typeof orientation==='number'?orientation===-90:false);own()?.dad.tilt(side?flip?-dy:dy:dx,side?flip?dx:-dx:dy)}
async function askTilt(){if(tiltOn)return;tiltOn=true;try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted'){say5('Without that permission the picture sways by itself.',4000);return}addEventListener('deviceorientation',onTilt)}catch{tiltOn=false}}
ctl.addEventListener('touchend',()=>{if(shell5.deep&&mine&&game?.six)askTilt()},{capture:true,passive:true})
// The little sheet behind Look: the four faces, and the green screen on its own
const looks5=document.createElement('div');looks5.id='padLooks';looks5.hidden=true;looks5.innerHTML='<div class="l">'+[['day','Cream'],['night','Navy'],['classic','Gray'],['coal','Charcoal']].map(([k,t])=>'<button type="button" data-look="'+k+'">'+t+'</button>').join('')+'</div><button type="button" id="padGreen" role="switch"><span>Green screen</span><b></b></button><button type="button" id="padDeep" role="switch"><span>3D, tilt the phone</span><b></b></button><button type="button" id="looksSwap">Change the buttons</button><button type="button" class="brass" id="looksDone">Done</button>';ctl.append(looks5)
looks5.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='looksDone')looks5.hidden=true;else if(b.id==='padDeep'){shell5.deep={0:2,2:1,1:0}[shell5.deep];if(shell5.deep)askTilt();keepShell()}else if(b.id==='looksSwap'){looks5.hidden=true;swapStart()}else if(b.id==='padGreen'){shell5.green=!shell5.green;keepShell()}else{shell5.look=b.dataset.look;keepShell()}})
const keepShell=()=>{try{localStorage.setItem(SHELL,JSON.stringify(shell5))}catch{}wear5();view5()};dark5.addEventListener('change',()=>wear5());$('handGreen').onchange=()=>{shell5.green=$('handGreen').checked;keepShell()};$('handLook').onchange=()=>{shell5.look=$('handLook').value;keepShell()}
/* Snowball Crush was made for a phone: there it gets the whole screen, without a controller around it */const whole5=()=>mine&&game?.id==='snow';function fit(){const land=innerWidth>innerHeight,full=whole5(),real=ctl.classList.contains('real')&&!mine,framed=!full&&!real&&inFrame()&&fitsFrame(),over=!framed&&(mine||real||!!game?.six);$('frameOn').checked=mine?!!frame.yes:frame.on;turned=!full&&!land&&(turned||framed&&!!frame.side);if(!framed)nudge.hidden=true
 for(const [n,on] of [['framed',framed],['side',framed&&turned],['land',framed&&land],['flip',framed&&land&&!topLeft()],['mine',mine],['over',over],['shell',over&&mine&&!land&&!turned&&!full],['whole',full],['six',!!game?.six]])ctl.classList.toggle(n,on)
 // Added to the Home Screen, the page starts at the top of the glass. In the browser it starts under the clock, 62 points down, or lying down under the browser's bar
 if(framed){const top=parseFloat(getComputedStyle(ctl).getPropertyValue('--glass'))||0,s=(n,x)=>ctl.style.setProperty(n,x+'px');s('--along',land?0:frame.bx||0);s('--lift',land?0:frame.by-(top>0||innerHeight>=874?0:62));const d=ctl.classList.contains('flip')?-1:1;s('--over',land?frame.by*d:0);s('--drop',land?-(frame.bx||0)*d-Math.max(0,402-innerHeight):0)}
 wide=land||turned;ctl.style.setProperty('--u',Math.min(wide?Math.min(innerWidth,innerHeight):innerWidth,430)/100+'px');{const art=over&&mine&&!land&&!turned&&!real&&oldGame();ctl.classList.toggle('art',art);$('padMore').hidden=!game?.six&&!art}tuneGo.hidden=real||!oldGame();wear5();ctl.classList.toggle('wide',wide&&!framed);ctl.classList.toggle('turned',turned&&!framed);{const deck=over&&!mine&&!real&&wide&&!!game?.six,h=ctl.querySelector('header');ctl.classList.toggle('deck',deck);for(const b of [moon,tuneGo])(deck?h:ctl).append(b);(wide?h:ctl).append(move5);tuneGo.textContent=deck?'Tune':'Tune the arrows'}$('padLine').hidden=!framed;$('padTurn').hidden=land;$('padTurn').setAttribute('aria-label',turned?'Turn the controller upright':'Turn the controller sideways');moveFace();view5()}
// The game's own screen is always 1024 by 600, made smaller to fit. In the frame it stands in the big opening
// The big opening of the printed frame, in points of the glass, from the drawing. The track pad has exactly this shape
const OPEN=[[11,373.5],[11,370.5],[11.5,369],[12,367.5],[13,366],[14,364.5],[15.5,363.5],[16.5,362],[18,361.5],[20,360.5],[21.5,360],[23,360],[25,360],[26.5,360],[28.5,360.5],[30,361.5],[31.5,362],[33,363.5],[34,364.5],[35,366],[36.5,368],[38,372],[39,375],[40.5,378],[42.5,381],[44.5,383.5],[46.5,386],[48.5,388.5],[51,391],[53.5,393],[56.5,395],[60,397.5],[63,399],[66,400.5],[69,401.5],[72.5,402.5],[75.5,403],[81.5,404],[85.5,404],[133.5,404],[138,403.5],[143.5,402.5],[147.5,401],[153,399],[156,397.5],[159,395.5],[161.5,393.5],[164,391.5],[166.5,389.5],[169,387],[171,384.5],[173,381.5],[175.5,378],[178,373],[179,369.5],[180,366.5],[181,363],[181.5,359.5],[182,358],[183,355.5],[185,353.5],[186,352.5],[187.5,351.5],[190,350],[191.5,349.5],[195,349],[198.5,348],[201.5,347],[205,346],[208,344.5],[210.5,343],[215.5,339.5],[218,337.5],[220.5,335.5],[223,333],[225,330.5],[227,327.5],[229,325],[230.5,322],[232,319],[233.5,315],[234.5,311.5],[235.5,306],[236,301.5],[236,298.5],[236,216.5],[236.5,212],[237,208.5],[238,205],[239,202],[240,199.5],[241,197.5],[243,194.5],[245.5,192],[248,189.5],[250.5,187],[252.5,185.5],[255.5,184],[258,183],[261,181.5],[263.5,181],[267,180.5],[269,180],[272.5,180],[351.5,180],[356,180.5],[360,181.5],[364.5,183],[368.5,185],[372.5,188],[376,191],[379,194.5],[381,197.5],[383,202],[384.5,206],[385.5,211],[386,213],[386,216.5],[386,509],[386,512.5],[385.5,515],[384.5,519.5],[383,524],[381,528],[378,532],[376,534.5],[372.5,538],[368.5,540.5],[364.5,542.5],[360,544.5],[355,545.5],[350,545.5],[282.5,545.5],[279.5,545.5],[274.5,544.5],[270,543.5],[266.5,543],[262.5,543],[258.5,542.5],[255,543],[248,543.5],[244,544],[240.5,545],[236.5,546],[233,547],[229.5,548.5],[226,550],[222.5,551.5],[219,553.5],[216,555.5],[213,558],[210,560],[206.5,563],[203.5,565.5],[201,568.5],[198.5,571.5],[196,574.5],[194,577.5],[192,581],[190,584],[188.5,587.5],[185.5,594],[184.5,597.5],[183.5,601.5],[182.5,605],[182,609],[181.5,612.5],[181,616.5],[181,620.5],[181,624],[181.5,628],[182,631.5],[182.5,635.5],[183.5,640],[184.5,643.5],[187,650],[188.5,653.5],[190.5,657.5],[192.5,661],[194.5,664],[198.5,670],[201.5,673],[204,676],[209.5,680.5],[212.5,683],[215.5,685],[218.5,687],[222,689],[226,691.5],[228.5,693],[229.5,694],[230.5,695.5],[232,697.5],[232.5,700.5],[233,703],[233,731.5],[233,733.5],[232.5,735],[232,737],[231,739],[229.5,740.5],[228.5,741.5],[226.5,743],[225,744],[223,744.5],[221.5,745],[219.5,745],[24.5,745],[22.5,745],[20.5,744.5],[19,744],[17.5,743],[16,742],[14.5,741],[13.5,740],[12.5,738.5],[12,737],[11,735],[11,733.5],[11,731.5]],X0=11,Y0=180,X1=386,Y1=745
const edge=document.createElementNS('http://www.w3.org/2000/svg','svg');edge.setAttribute('class','edge');edge.setAttribute('aria-hidden','true');edge.innerHTML='<path/>';$('padTrack').append(edge)
function shape5(){
 const t=$('padTrack'),is=c=>ctl.classList.contains(c);if(!is('framed')){t.style.clipPath='';return}
 const flip=is('flip'),lying=is('land')||is('side'),l=OPEN.map(([x,y])=>flip?[Y1-y,x-X0]:lying?[y-Y0,X1-x]:[x-X0,y-Y0]),d='M'+l.map(p=>p.join(' ')).join('L')+'Z';t.style.clipPath='path("'+d+'")';edge.firstChild.setAttribute('d',d)
}
function view5(){shape5();box5.hidden=!mine;const over=ctl.classList.contains('over')&&mine,glow=$('padGlow'),put5=(w,h,iw,ih)=>{box5.style.width=w+'px';box5.style.height=h+'px';box5.style.setProperty('--iw',iw+'px');box5.style.setProperty('--ih',ih+'px');box5.style.setProperty('--k',w/iw+','+h/ih)}
 glow.hidden=!over||wide||whole5()||ctl.classList.contains('shell');if(!mine)return
 // Lying down, the game covers the whole phone. Upright it is as wide as the phone and a bit taller than it was made, and its own colors, soft, fill the rest. Nothing stays empty
 if(over){const w=ctl.clientWidth,h=ctl.clientHeight;if(!w)return;if(whole5())return put5(w,h,w,h);if(wide)put5(w,h,1067,600);else{// The little handheld: the picture sits in its wooden frame, as large as the buttons below allow
   const head=ctl.querySelector('header').offsetHeight;if(ctl.classList.contains('art')){/* Lee's drawing of the handheld: the picture on top, as large as the drawn buttons allow */const old=ctl.classList.contains('classic'),q=w/(old?580:662),foot=parseFloat(getComputedStyle($('padTrack')).getPropertyValue('padding-bottom'))||0,H=Math.round(Math.min(w*.9,h-head-(old?600*q+Math.max(14,foot*.6):546*q+Math.max(18,foot))));put5(w,H,1024,600);ctl.style.setProperty('--head',head+'px');ctl.style.setProperty('--art',head+H+'px');ctl.style.setProperty('--q',q+'px');glow5();return}
   const low=['l','r','x','a'].map(face).concat($('padCross')).filter(e=>e.offsetHeight).reduce((m,e)=>Math.min(m,e.offsetTop),h),H=Math.round(Math.max(120,Math.min(w*(oldGame()?.9:.66),low-head-18)));put5(w,H,1024,600);ctl.style.setProperty('--head',head+'px')}glow5();return}
 const framed=ctl.classList.contains('framed'),t=$('padTrack'),w=framed?ctl.classList.contains('land')||ctl.classList.contains('side')?290:212:Math.min(t.clientWidth,t.clientHeight*1024/600);if(!w)return;put5(w,w*600/1024,1024,600)}
// The soft colors around an upright picture: a tiny copy of the game's own picture, eight times a second
let glowT=0;function glow5(){clearInterval(glowT);if($('padGlow').hidden)return;const e=$('padGlow'),g=e.getContext('2d',{willReadFrequently:true});let art=null,name='';const step=()=>{
  if(ctl.hidden||e.hidden||document.hidden)return;let c=null;try{const d=pocket.contentDocument,f=d.querySelector('#gameStage iframe');c=(f?f.contentDocument:d).querySelector('#gameStage canvas,canvas')}catch{}
  try{if(c?.width){g.drawImage(c,0,0,24,24);const p=g.getImageData(0,0,24,24).data;let n=0;for(let i=0;i<p.length;i+=16)n+=p[i]+p[i+1]+p[i+2];if(n>900)return}}catch{}
  // A picture that can't be read, or is dark right now: the game's card instead
  const src=ctl.dataset.art;if(!src)return;if(name!==src){name=src;art=new Image;art.src=src}if(art?.complete&&art.naturalWidth)g.drawImage(art,0,0,24,24)};step();glowT=setInterval(step,120)}
new ResizeObserver(()=>view5()).observe($('padTrack'))
addEventListener('orientationchange',()=>setTimeout(fit,60))
$('padLine').onclick=()=>{send({off:1});nudge.hidden=!nudge.hidden}
addEventListener('resize',()=>{send({off:1});fit()});$('padTurn').onclick=()=>{send({off:1});turned=!turned;frame.side=turned;keepFrame()}
if(link.guest)$('padQuit').textContent='Leave'
$('padQuit').onclick=()=>{if(link.guest){show(false);return link.leave()}put=true;tell5('gameQuit');show(false)};$('padPause').onclick=()=>{send({k:'pause',d:1})}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&shown){fingers=0;letGoAll();send({off:1})}else awake()})
let lock=null;async function awake(){try{if(shown&&!lock&&!document.hidden){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}}catch{lock=null}}
// When a press ends the game, the controller goes away under the finger. Lifting it must not press a button of the page below
addEventListener('pointerdown',()=>{fingers++;if(!shown)deaf=0},true);for(const n of ['pointerup','pointercancel'])addEventListener(n,()=>{fingers=Math.max(0,fingers-1);if(deaf===Infinity&&!fingers)deaf=Date.now()+400},true)
addEventListener('click',e=>{if(Date.now()<deaf){e.preventDefault();e.stopImmediatePropagation()}},true)
function show(yes){if(yes===shown)return;if(!yes&&swap5){swap5=null;swapBox.hidden=true;ctl.classList.remove('swapping')}if(!yes&&tuning){tuning=null;tuneFace()}looks5.hidden=true;shown=yes;learn='';ctl.hidden=!yes;steady(yes);if(!yes)letGoAll();deaf=yes?0:fingers?Infinity:Date.now()+400;if(yes){fit();document.activeElement?.blur?.();awake()}else{lock?.release().catch(()=>{});lock=null}}

// Game files of his own for the Cartridges shelf. They go straight to the TV and stay there
let cartDone=null;const cartPick=document.createElement('input');cartPick.type='file';cartPick.id='cartFile';cartPick.multiple=true;cartPick.hidden=true;document.body.append(cartPick)
// Atari and Sega files are picked with the same picker. What happened is said on the shelf it was opened from
let cartNews={cartNote:'',dadNote:''},cartFor='cartNote';const cartSay=t=>{cartNews[cartFor]=t;const e=$(cartFor);if(e)e.textContent=t}
const cartBox=own=>fileBox(own,'cart','Add Atari 2600 games','Atari 2600 game files end in .bin or .a26. Zip files work too. Only add games you’re allowed to use. In a game, B is Start; hold B for Select. Games made for the twist knob controller won’t work.')
const dadBox=own=>fileBox(own,'dad','Add Sega or Super Nintendo games','Sega Master System files end in .sms, Super Nintendo files in .sfc or .smc. Zip files work too, and you can pick several at once. Only add games you’re allowed to use. They stay on '+(mine?'this phone':'the TV')+' and are never put online.')
const boxOpen={}
function fileBox(mineOf,kind,title,help){
 const d=document.createElement('details'),note=kind+'Note',add=kind==='cart'?'addCart':'addDad';d.className='inner '+kind+'Box';d.innerHTML='<summary>'+title+'</summary><div class="in"><p class="help">'+help+'</p><button type="button" class="brass full" id="'+add+'">Add a game file</button><p class="help" id="'+note+'" role="status"></p><div></div></div>'
 d.querySelector('#'+note).textContent=cartNews[note];d.open=boxOpen[kind]||false;d.ontoggle=()=>boxOpen[kind]=d.open;d.querySelector('#'+add).onclick=()=>{cartFor=note;if(mine){cartPick.click();return}if(link.far)return cartSay('The phone needs the direct line to the TV for this. Join the same Wi-Fi as the TV, then try again.');if(link.ok)cartPick.click()}
 const box=d.querySelector('.in>div');for(const g of mineOf){const p=document.createElement('div');p.className='rule-row';const n=document.createElement('strong'),b=document.createElement('button');n.textContent=g.name;b.type='button';b.className='brown';b.textContent='Remove';b.setAttribute('aria-label','Remove '+g.name);b.onclick=()=>{if(b.dataset.sure){if(mine){bring.gone(g.id);own()?.removeGame(g.id).then(()=>paint(...last5))}else link.send({t:'cart',off:g.id});return}b.dataset.sure=1;b.textContent='Sure?';setTimeout(()=>{delete b.dataset.sure;b.textContent='Remove'},4000)};p.append(n);if(kind==='dad'){const c=document.createElement('button');c.type='button';c.className='brown';c.textContent='Picture';c.setAttribute('aria-label','Choose a picture for '+g.name);c.onclick=()=>{cartFor=note;picFor=g;const pick=()=>picPick.click();gamePicture.has(g.id)?gamePicture.again(g.id,g.name,(s,l)=>savePic(g,s,l),pick).catch(pick):pick()};p.append(c)}p.append(b);box.append(p)}
 return d
}
// A zip is opened right here on the phone. Gives the game files in it, or says what is wrong in plain words
async function unzip(f){
 const b=new Uint8Array(await f.arrayBuffer()),d=new DataView(b.buffer);let e=b.length-22;while(e>=0&&e>b.length-65600&&d.getUint32(e,true)!==0x06054b50)e--
 if(e<0||d.getUint32(e,true)!==0x06054b50)return {bad:f.name+' isn’t whole: the end of it is missing. Download it again, then add it again.'}
 let p=d.getUint32(e+16,true);const n=d.getUint16(e+10,true),got=[]
 for(let i=0;i<n&&p+46<=b.length&&d.getUint32(p,true)===0x02014b50;i++){
  const how=d.getUint16(p+10,true),small=d.getUint32(p+20,true),big=d.getUint32(p+24,true),nl=d.getUint16(p+28,true),at=d.getUint32(p+42,true),name=new TextDecoder().decode(b.subarray(p+46,p+46+nl)).split('/').pop();p+=46+nl+d.getUint16(p+30,true)+d.getUint16(p+32,true)
  if(!GAMEFILE.test(name)||name.startsWith('.')||big>6292000)continue;const from=at+30+d.getUint16(at+26,true)+d.getUint16(at+28,true),raw=b.subarray(from,from+small)
  try{const u=how===0?raw:how===8?new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()):null;if(u?.length===big)got.push({name,u});else return {bad:f.name+' is packed in a way this phone can’t open. Unzip it first.'}}catch{return {bad:f.name+' is damaged. Download it again, then add it again.'}}
 }
 return got.length?{got}:{bad:'There is no game file in '+f.name+'.'}
}
// A picture from the phone for a game's card, made small here. It goes to the TV by the direct line and is shown only there and on the phones of that TV
let picFor=null;const pics=new Map(),picPick=document.createElement('input');picPick.type='file';picPick.accept='image/*';picPick.id='gamePic';picPick.hidden=true;document.body.append(picPick)
// A picture the TV hasn't taken yet waits on the phone, shows here already, and goes over by itself as soon as there is a direct line. Pictures never use the internet line
const WAITPIC='family-tv-game-pics';let waiting={},tries=0,picT=0;try{waiting=JSON.parse(localStorage.getItem(WAITPIC))||{}}catch{}
const keepPics=()=>{try{localStorage.setItem(WAITPIC,JSON.stringify(waiting))}catch{}}
const FARSAY='Your phone and the TV are on different Wi-Fi networks right now. '
async function sendPics(){if(adding||game||!link.ok||link.far||Date.now()<picT)return;const g=link.state?.games?.find?.(x=>waiting[x.id]);if(!g)return;const w=waiting[g.id],s=w.s||w,look=w.look;adding=true;picT=Date.now()+6000;let ok=false
 try{let over;const back=new Promise(r=>{over=r;cartDone=r});for(let i=0;i*24000<s.length;i++){link.send({t:'cart',cover:g.id,i,b:s.slice(i*24000,(i+1)*24000),look,last:(i+1)*24000>=s.length});if(await link.calm()===false)break}
  const t=setTimeout(()=>over(null),20000),o=await back;clearTimeout(t);if(o){ok=true;if(waiting[g.id]===w)delete waiting[g.id];keepPics();tries=0;cartFor='dadNote';cartSay(o.bad||g.name+' has its picture.')}else if(++tries>=3){picT=Date.now()+120000;cartFor='dadNote';cartSay('The TV isn’t taking the picture (direct line, no answer). It shows on this phone, and I’ll keep trying.')}
 }finally{cartDone=null;adding=false;if(ok){drew='';paint(...last5)}}}
setInterval(sendPics,1500)
function dress(img,g){if(!mine&&waiting[g.id]){const w=waiting[g.id];img.src='data:image/jpeg;base64,'+(w.s||w);img.style.filter='';wearLook(img,w.look);return}if(!g.pv)return;const k=g.id+g.pv,put=u=>{img.src=u;img.style.filter='';wearLook(img,g.pl)};if(mine){const u=own()?.dad.mine.find(x=>x.id===g.id)?.pic;if(u)put(u);return}
 const p=pics.get(k);if(p?.u)return put(p.u);if(p&&Date.now()-p.at<8000){p.imgs.push(put);return}pics.set(k,{id:g.id,s:'',imgs:[put],at:Date.now()});link.send({t:'cart',art:g.id})}
function gotPic(o){const p=[...pics.values()].reverse().find(x=>x.id===o.art&&!x.u);if(!p)return;if(!o.i)p.s='';p.s+=String(o.b);if(p.s.length>1e6)p.s='';if(!o.last)return;p.u='data:image/jpeg;base64,'+p.s;p.s='';for(const f of p.imgs)f(p.u);p.imgs=[]}
picPick.onchange=async()=>{const f=picPick.files[0],g=picFor;picPick.value='';if(!f||!g)return;try{cartSay('');await gamePicture.start(g.id,g.name,f,(s,l)=>savePic(g,s,l),()=>{picFor=g;picPick.click()})}catch{cartSay('That picture can’t be opened. Try another one.')}}
async function savePic(g,s,look){let no=''
 try{// The game may be here, on the TV, or on both: the card is the same everywhere
  const here=await bring.cover(g.id,s,look),tv=link.state?.games?.some(x=>x.id===g.id)
  if(tv){waiting[g.id]={s,look};keepPics();tries=0;picT=0}drew='';paint(...last5)
  no=mine&&here||!tv?'':link.far||!link.ok?(link.far?FARSAY:'')+'The picture shows here now, and goes to the TV by itself once both are on the same Wi-Fi.':'Sending the picture to the TV…'
 }catch{no='That didn’t work. Try again.'}cartSay(no||g.name+' has its picture.')}

const GAMEFILE=/\.(sms|sfc|smc|bin|a26)$/i,kindOf=n=>/\.(sfc|smc)$/i.test(n)?'snes':/\.sms$/i.test(n)?'sega':/\.(bin|a26)$/i.test(n)?'atari':''
const wrong=(n,size)=>{const k=kindOf(n)
 if(cartFor==='dadNote'&&(!k||k==='atari'))return n+' isn’t a Sega or Super Nintendo game file. They end in .sms, .sfc or .smc.'
 if(k==='sega')return size<16384||size>1049088?n+' isn’t a Sega Master System game file. They are 16 KB to 1 MB.':''
 if(k==='snes')return size<32768||size>6291968?n+' isn’t a Super Nintendo game file. They are 32 KB to 6 MB.':''
 return size>65536||size<2048?n+' isn’t an Atari 2600 game file. They end in .bin or .a26 and are 2 to 64 KB.':''}
let adding=false
cartPick.onchange=async()=>{
 const files=[...cartPick.files].slice(0,40);cartPick.value='';if(adding){cartSay('One moment…');while(adding)await new Promise(r=>setTimeout(r,200))}if(oldTV()){cartSay(OLDSAY());return}if(!mine&&link.far){cartSay(FARSAY+'A game file can only go over on the same one. Join the TV’s Wi-Fi and add it again.');return}adding=true;let good=0;const bad=[]
 try{for(const f of files){
  let l;if(/\.zip$/i.test(f.name)){cartSay('Opening '+f.name+'…');if(f.size>2e7){bad.push(f.name+' is too big to be a game.');continue}const z=await unzip(f);if(z.bad){bad.push(z.bad);continue}l=z.got}else{const no=wrong(f.name,f.size);if(no){bad.push(no);continue}l=[{name:f.name,u:new Uint8Array(await f.arrayBuffer())}]}
  for(const {name,u} of l){
   const no=wrong(name,u.length);if(no){bad.push(no);continue}
   cartSay('Sending '+name+'…');let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));s=btoa(s)
   if(mine){const no=await own()?.addGame(name,s);no?bad.push(name+': '+no):good++;paint(...last5);continue}
   let over;const back=new Promise(r=>{over=r;cartDone=r});let lost=false
   for(let i=0;i*24000<s.length;i++){link.send({t:'cart',name,i,b:s.slice(i*24000,(i+1)*24000),last:(i+1)*24000>=s.length});if(await link.calm()===false||!link.ok){lost=true;break}if(i%20===19)cartSay('Sending '+name+'… '+Math.round(i*2400000/s.length)+'%')}
   const t=setTimeout(()=>over({bad:'The TV didn’t answer. Try again.'}),lost?0:60000),o=await back;clearTimeout(t);cartDone=null;o.bad?bad.push(name+': '+o.bad):good++
  }
 }}finally{adding=false}
 bring.added();cartSay([(good?good+(good===1?' game':' games')+' added.':''),...bad].filter(Boolean).join(' '))
}

let drew='',lights=''
const bring=bringGames(link,{busy:()=>adding||!!game||!!link.state?.game,paint:()=>paint(...last5),progress:()=>bringSay(),reread:async()=>{const g=(()=>{try{return pocket?.contentWindow?.tvGames}catch{}})();await g?.reread?.()},ready(id){if(mine&&own()&&!game){asked=Date.now();put=false;tell5('game',id)}}})
// One tap puts every game this phone has on the TV in use, with the pictures
let giving='';async function over5(o,s){let over;const back=new Promise(r=>{over=r;cartDone=r});for(let i=0;i*24000<s.length;i++){link.send({t:'cart',...o,i,b:s.slice(i*24000,(i+1)*24000),last:(i+1)*24000>=s.length});if(await link.calm()===false||!link.ok)return null}const t=setTimeout(()=>over(null),60000),r=await back;clearTimeout(t);cartDone=null;return r}
const backAgain=()=>{const no=new Set(link.state?.nogames||[]);return bring.extra.filter(id=>no.has(id))};let giveT=0
async function giveOver(l){if(adding||!link.ok||link.far||!l.length)return;const tv=link.state?.tv||'the TV';adding=true;let n=0,bad=''
 try{for(const id of l){const g=await bring.load(id);if(!g)continue;giving='Putting '+g.name+' on '+tv+', '+(n+1)+' of '+l.length+'…';bringSay();const r=await over5({name:g.file},g.b);if(!r){bad='The line to the TV broke off. It goes on by itself.';break}if(r.bad){bad=g.name+': '+r.bad;continue}if(g.pic)await over5({cover:id,look:g.look,when:g.when},g.pic);n++}}
 finally{adding=false;cartDone=null;giveT=Date.now()+(bad?60000:5000);giving=bad||(n===1?'One game is':n+' games are')+' on '+tv+' now.';bringSay();const was=giving;setTimeout(()=>{if(giving===was){giving='';bringSay()}},bad?20000:6000)}}
// A TV from before these games were possible: it is told to update at once, and again until it has. Until then no file goes there
let oldT=0;const oldTV=()=>!mine&&link.ok&&!!link.state&&!link.state.nogames,OLDSAY=()=>(link.state?.tv||'This TV')+' has an older version and is updating now. That takes a few minutes, then it restarts by itself and your games come over.'
setInterval(()=>{if(!oldTV()||link.state.canUpdate===undefined||link.state.game||Date.now()<oldT)return;oldT=Date.now()+150000;link.do('update');paint(...last5)},2000)
// By itself: whatever this phone has and the TV in use hasn't, except what was taken off that TV
setInterval(()=>{if(adding||game||!link.ok||link.far||document.hidden||!link.state?.nogames||link.state.game||Date.now()<giveT)return;const no=new Set(link.state.nogames);giveOver(bring.extra.filter(id=>!no.has(id)))},2500)
$('giveAll').onclick=()=>{if(link.far){padToast('Join the TV’s Wi-Fi first. Games only go over there.',false);return}giveOver(backAgain())}
function bringSay(){const x=mine?0:backAgain().length;$('giveAll').hidden=!x||adding;$('giveAll').textContent=x===1?'Put back the game that was removed here':'Put back '+x+' games that were removed here';const t=oldTV()?OLDSAY():giving||bring.say;$('bringNote').hidden=!t;$('bringNote').textContent=t;$('bringBack').hidden=!mine||!bring.refused}
$('bringBack').onclick=()=>bring.back()
function paint(state,ok){
 last5=[state,ok];moveFace();for(const b of $('playOn').children)b.setAttribute('aria-pressed',String((b.dataset.on==='phone')===mine));$('gameHelp').textContent=mine?'Pick a game. It plays right here on this phone, without the TV.':'Pick a game to play on the TV.'
 if(mine){if(!$('gamesPage').hidden)ready5();const g=own();state=g?{games:[...g.list,...bring.coming.filter(x=>!g.list.some(y=>y.id===x.id))],game:g.state,gameMusic:g.band.wanted,gameSoft:g.dad.smooth,softSlow:g.dad.tooSlow,gameNote:g.note}:null;ok=!!g}
 if(link.state)$('ranNote').textContent=link.state.ran?'Last game on the TV: '+link.state.ran+'.':'';if(link.state)$('filmNote').textContent=link.state.filmed?'Last video on the TV, at its slowest: '+link.state.filmed+'.':'';bringSay();const list=state?.games;$('gameOld').hidden=!ok||!!list;$('gameNote').textContent=!ok?mine?'Getting the games…':'Connect to the TV to play, or play on this phone.':state?.gameNote||(asked&&Date.now()-asked<6000&&!state?.game?'Starting…':'');$('gameList').classList.toggle('dim',!ok)
 const x=JSON.stringify(list||[]);if(list&&x!==drew){drew=x;const card=g=>{const b=document.createElement('button');b.type='button';b.dataset.game=g.id;b.className='game';b.innerHTML='<img alt="" loading="lazy" decoding="async"'+(g.tint?' style="filter:hue-rotate('+Number(g.tint)+'deg)"':'')+' src="../games/art/c-'+(g.art||(g.own?'cart-own':g.id))+'.webp"><strong></strong><small></small>';if(g.coming)b.classList.add('coming');dress(b.firstChild,g);b.children[1].textContent=g.name;b.setAttribute('aria-label',g.name+'. '+g.how);if(g.best!==undefined){b.children[2].innerHTML=TROPHY;b.children[2].append('Best '+Number(g.best).toLocaleString()+(g.unit?' '+g.unit:''))}if(g.coming)b.children[2].textContent='On its way from the TV';b.onclick=()=>{/* Tapped before the games were ready: it opens as soon as they are */if(mine&&pocket&&!own()){wish=g.id;jog.tick();return}if(mine?!own():!link.ok)return;if(g.coming){bring.want(g.id);jog.tick();bringSay();return}wish='';asked=Date.now();put=false;jog.tick();tell5('game',g.id);$('gameNote').textContent='Starting…'};return b}
  const tops=['snow','soccer'].map(id=>list.find(g=>g.id===id)).filter(Boolean),rest=list.filter(g=>!tops.includes(g)),named=Object.values(SHELF).flat(),shelves=[['Arcade',rest.filter(g=>!named.includes(g.id)&&!/^(cart|dad)-/.test(g.id))],...Object.entries(SHELF).map(([n,l])=>[n,rest.filter(g=>n==='Cartridges'?g.id.startsWith('cart-'):n===DAD?g.id.startsWith('dad-'):l.includes(g.id))])].filter(([n,l])=>l.length||n===DAD)
  const out=[];for(const top of tops){const b=card(top);b.classList.add('first');if(top.id!=='snow')b.classList.add('named');b.children[2].remove();const p=document.createElement('span');p.className='play';p.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.500 20 12 6 20.500z"/></svg>Play';b.append(p);out.push(b)}
  for(const [n,l] of shelves){const s=document.createElement('section');s.className='shelf'+(l.length<3?' two':'');const h=document.createElement('button');h.type='button';h.className='shelfName';h.innerHTML='<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';h.firstChild.textContent=n;const r=document.createElement('div');r.className='row';r.append(...l.map(card));r.hidden=!l.length;h.onclick=()=>r.scrollTo({left:r.scrollLeft+r.clientWidth>=r.scrollWidth-8?0:r.scrollLeft+r.clientWidth*.9,behavior:'smooth'});if(l.length<4)h.classList.add('short');s.append(h,r);if(n==='Cartridges')s.append(cartBox(l.filter(g=>g.own&&!g.coming)));if(n===DAD)s.append(dadBox(l.filter(g=>g.own&&!g.coming)));out.push(s)}
  $('gameList').replaceChildren(...out);if(pickedId)pick5(cards5().find(e=>e.dataset.game===pickedId),true)}
 $('tuneRow').hidden=!ok||state?.gameMusic===undefined;if(state?.gameMusic!==undefined)$('tuneOn').checked=state.gameMusic
 $('handRow').hidden=!mine;$('gameEdgeRow').hidden=!ok||state?.gameSoft===undefined;if(state?.gameSoft!==undefined)$('gameEdgeOn').checked=state.gameSoft;$('gameEdgeNote').hidden=!ok||!state?.gameSoft||!state.softSlow
 tellWish();if(!mine&&link.ok&&link.state?.padN!==undefined&&link.state.padN!==padAll.length&&Date.now()-named5>2000){named5=Date.now();link.send({t:'pad',names:padAll})}const was=game;game=ok?state?.game||null:shown&&!mine?{...game,keys:{},pad:'',pause:false,lost:true}:null
 if(!game)put=false;$('gameBack').hidden=!game||shown||!put;show(!!game&&!put);if(!game)return
 const y=JSON.stringify(game);if(y===lights)return;lights=y;if(!!game.six!==ctl.classList.contains('six')||!was||was.id!==game.id){ctl.dataset.art=document.querySelector('#gameList [data-game="'+CSS.escape(game.id)+'"] img')?.src||'';fit()}realNow();$('padName').textContent=game.name;$('padName').classList.toggle('long',game.name.length>10);$('padPause').disabled=!game.pause;$('padPause').textContent=game.paused?'Go on':'Pause';tuneGo.classList.toggle('now',!!game.paused)
 names5();const map=map5();for(const e of ctl.querySelectorAll('[data-k]')){const t=swap5&&SPOTS.includes(e.dataset.k)?names5()[map[e.dataset.k]]:game.keys?.[map[e.dataset.k]||e.dataset.k];e.classList.toggle('lit',!!t);e.setAttribute('aria-disabled',String(!t));e.classList.toggle('plain',t?.toLowerCase()===e.dataset.k);e.querySelector('span').textContent=t&&t!==e.dataset.k.toUpperCase()?t:''}
 $('padCross').classList.toggle('any',['up','down','left','right'].some(k=>game.keys?.[k]));$('padTrack').classList.toggle('lit',!!game.pad);$('padTrack').querySelector('span').textContent=game.pad||'';const K=game.keys||{},W=[K.left,K.right,K.up,K.down].filter(x=>x&&!['Left','Right','Up','Down'].includes(x));$('crossSay').textContent=game.six?'':W.length?W.join('  ·  '):K.left||K.up?game.cross||'Move':''
 $('padSay').textContent=game.lost?'Finding the TV again…':game.busy&&!mine?'Getting ready on the TV…':''
}
$('tuneOn').onchange=()=>tell5('gameMusic',$('tuneOn').checked);$('gameEdgeOn').onchange=()=>tell5('gameSoft',$('gameEdgeOn').checked)
for(const b of $('playOn').children)b.onclick=()=>{const to=b.dataset.on==='phone';if(to===mine)return;if(mine)own()?.close();else if(link.state?.game)link.do('gameQuit');mine=to;asked=0;wish='';try{localStorage.setItem(PLAY,mine?'phone':'tv')}catch{}drew=lights='';paint(...last5);fit()}
// A phone that never met a TV can still play
$('soloPlay').onclick=()=>{document.body.classList.add('solo');mine=true;try{localStorage.setItem(PLAY,'phone')}catch{}link.page('games')};$('soloBack').onclick=()=>{own()?.close();document.body.classList.remove('solo');link.page('remote')}
$('gameBack').onclick=()=>{put=false;paint(link.state,link.ok)}
// A PlayStation or Xbox controller paired with this phone plays too, on the TV or right here. Its presses take the same way as the ones on the glass
const real5d=new Set;const padPress=(k,d)=>{
 if(k==='quit'){if(d)$('padQuit').click();return}if(k==='pause'){if(d&&!$('padPause').disabled)$('padPause').click();return}
 /* A real controller has choices of its own, so the places on the glass don't count for it */if(d?!game?.keys?.[k]:!real5d.has(k))return;d?real5d.add(k):real5d.delete(k);const e=face(SPOTS.includes(k)?SPOTS.find(p=>under(p)===k):k);e?.classList.toggle('pressed',!!d);send({k,d:d?1:0})
}
// --- A real controller: one button to connect it, a page that turns green by itself, a drawing that lights up, and the list can be used with it too
let holding5=false,padName='',padAll=[],byGlass=false,pickedId=null,hitT=0
const real5=document.createElement('div');real5.id='padReal';real5.innerHTML='<div class="pill"><i class="padDot ok"></i><span></span></div><div id="padRealPic"></div><p id="padLearn" role="status"></p><label class="switch" id="padEveryRow" hidden><input type="checkbox" id="padEvery" checked><span>Same button in every game</span></label><div id="padRealKeys"></div><button type="button" class="brown" id="padGlass">Use the buttons on the phone</button>';ctl.append(real5)
$('padGlass').onclick=()=>{byGlass=true;realNow()}
const SIXKEY=['b','a','y','x','l','r','start','select'],TWOKEY=['a','b'];let learn='',learnNew=false
function realNow(){const was=ctl.classList.contains('real');ctl.classList.toggle('real',!!padName&&!byGlass);if(was!==ctl.classList.contains('real'))fit();if(!padName)return
 padPair($('padRealPic'),padAll);padPair($('padTest'),padAll);real5.querySelector('.pill span').textContent=padAll.length>1?'2 controllers connected'+(game&&!game.duo?'. This game is for one':''):padName+' connected'
 const k=game?.keys||{},six=!!game?.six&&!game.paused,id=game?.six&&game.paused?'':game?.id||'',m=padMaps.of(id,six,k),can=!!id&&!game?.paused,bare=q=>k[q]===q.toUpperCase()||k[q]==='Select',named=six&&SIXKEY.slice(0,6).some(q=>k[q]&&!bare(q)),l=(six?SIXKEY:TWOKEY).filter(q=>k[q]&&!(named&&bare(q))).map(q=>[q,padMark(padName,padMaps.best(m,q,k[q]))||'–',k[q]]);if(!can||learn&&!k[learn])learn='';if(!six&&game?.pause)l.push(['',padMark(padName,padMaps.at(m,'pause')[0]??9),game.paused?'Go on':'Pause']);if(!mine&&link.state?.setup!==undefined)l.push(['','Hold '+padMark(padName,9),'Change them on the TV']);l.push(['','Hold '+padMark(padName,8),'Quit'])
 const own=can&&padMaps.changed(id,six,k),x=JSON.stringify([l,learn,can,own,padName,id]);if(real5.dataset.keys===x)return;real5.dataset.keys=x
 const out=l.map(([q,mark,t])=>{const e=document.createElement(q&&can?'button':'span'),b=document.createElement('b');b.textContent=mark;e.append(b,t);if(q&&can){e.type='button';e.dataset.learn=q;e.setAttribute('aria-label',t+' is on '+mark+'. Change it');e.classList.toggle('now',learn===q);e.onclick=()=>{learn=learn===q?'':q;learnNew=!holding5;jog.tick();realNow()}}return e})
 if(own){const e=document.createElement('button');e.type='button';e.id='padReset';e.textContent='Back to the usual buttons';e.onclick=()=>{learn='';const all=$('padEvery').checked;padMaps.reset(id,all);tellMap(id,null);padToast(all?'The usual buttons are back in every game':'The usual buttons are back in this game');realNow()};out.push(e)}
 if(real5.dataset.game!==id){real5.dataset.game=id;$('padEvery').checked=!padMaps.solo(id)}$('padEveryRow').hidden=!can
 $('padRealKeys').replaceChildren(...out);$('padLearn').textContent=learn?'Press the button you want for '+k[learn]+'.'+(padTell(k[learn])?' '+padTell(k[learn]):'')+' Tap the name again to cancel.':can&&l.some(([q])=>q)?'Tap a name to put it on another button.':'';$('padLearn').classList.toggle('ask',!!learn)}
// A controller paired with the TV itself follows the same choice
const tellMap=(id,map)=>{if(mine||!link.ok)return;if(link.state?.maps===2)link.send({t:'pad',prefs:padMaps.all});else if(link.state?.maps)link.send({t:'pad',map,id})}
// Each TV gets the choices, also one that was off when they were made
let toldAt=0;const tellWish=()=>{if(!mine&&link.ok&&link.state?.prefs&&link.state.mapsAt>padMaps.when){padMaps.adopt(link.state.prefs);realNow()}
 if(!mine&&link.ok&&link.state?.maps===2&&padMaps.when>(link.state.mapsAt||0)&&Date.now()-toldAt>5000){toldAt=Date.now();link.send({t:'pad',prefs:padMaps.all})}}
function learned(on){if(!learn||!game)return;if(!on.length){learnNew=true;return}if(!learnNew)return;const i=on[0],k=learn,name=game.keys?.[k];if(i>11)return;if(i===8&&k!=='select'){$('padLearn').textContent=padMark(padName,8)+' stays free, because holding it quits. Press another one.';return}
 const every=$('padEvery').checked,all=every&&!!padMaps.role(name),m=padMaps.put(game.id,!!game.six,k,i,game.keys,every);learn='';tellMap(game.id,m);padToast(name+' is now on '+padMark(padName,i)+(all?' in every game':' in this game'));jog.tick();realNow()}
function padPage(){const n=padName,ps=/PlayStation/.test(n);$('padBar').classList.toggle('ok',!!n);$('padBar').querySelector('.padDot').classList.toggle('ok',!!n);$('padBarTitle').textContent=padAll.length>1?'2 controllers connected':n?n+' connected':'Connect a controller';$('padBarText').textContent=n?'Arrows and '+(ps?'✕':'A')+' pick a game. Tap here to test it.':'PlayStation or Xbox';$('padYes').hidden=!n;$('padNo').hidden=!!n;$('padYesName').textContent=padAll.length>1?'2 controllers connected':n?n+' connected':'';$('padTips').textContent=n?'In the list, the arrows move and '+(ps?'✕':'A')+' starts a game. In a game, hold '+(ps?'Create':'View')+' for a second to come back. To change what a button does, start a game and tap its name under the drawing. Two controllers can play against each other in Saturday Soccer and in games made for two. In Super Nintendo games '+(ps?'Options':'Menu')+' is Start. Keep this app open while you play.':''}
$('padBar').onclick=()=>{padPage();$('padSheet').showModal();$('padSheet').scrollTop=0};$('padSheetClose').onclick=()=>$('padSheet').close();$('padGo').onclick=()=>{$('padSheet').close();link.page('games')}
for(const b of $('pairKind').children)b.onclick=()=>{for(const o of $('pairKind').children)o.setAttribute('aria-pressed',String(o===b));for(const p of document.querySelectorAll('[data-pair]'))p.hidden=p.dataset.pair!==b.dataset.kind}
const cards5=()=>[...$('gameList').querySelectorAll('.game')].filter(e=>e.offsetWidth)
function pick5(e,still){for(const o of cards5())o.classList.toggle('picked',o===e);pickedId=e?.dataset.game||null;if(e&&!still)e.scrollIntoView({block:'center',inline:'nearest',behavior:'smooth'})}
// Pressed while no game is up: the arrows walk over the cards and the lower button starts one
function padMenu(i){if($('gamesPage').hidden||document.querySelector('dialog[open]'))return;const l=cards5();if(!l.length)return;const at=l.find(e=>e.dataset.game===pickedId)
 if(i===0){if(at)at.click();else pick5(l[0]);return}const d={12:[0,-1],13:[0,1],14:[-1,0],15:[1,0]}[i];if(!d)return;if(!at)return pick5(l[0])
 const c=e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},[x,y]=c(at);let best=null,far=1e9;for(const e of l){if(e===at)continue;const [u,v]=c(e),go=(u-x)*d[0]+(v-y)*d[1],off=Math.abs((u-x)*d[1])+Math.abs((v-y)*d[0]);if(go<20||d[0]&&off>40)continue;const s=d[0]?go:go*2+off*.6;if(s<far){far=s;best=e}}if(best){pick5(best);jog.tick()}}
// The TV's own page for the buttons: holding Options opens it there, and while it is up every press goes to it
const onTV=()=>!mine&&link.ok&&!!link.state?.setup;let sent5='',holdO=0,named5=0
function toTV(q,on,ax){if(mine||!link.ok||link.state?.setup===undefined)return;const o=on.includes(9);if(o&&!holdO&&game&&!learn)holdO=setTimeout(()=>{if(!onTV())link.send({t:'pad',set:1,names:padAll})},850);else if(!o){clearTimeout(holdO);holdO=0}
 const l=[...on],x=ax?.[0]||0,y=ax?.[1]||0;if(Math.max(Math.abs(x),Math.abs(y))>.6)l.push(Math.abs(x)>Math.abs(y)?x<0?14:15:y<0?12:13);const s=JSON.stringify(l);if(s===sent5)return;sent5=s;if(onTV())link.send({t:'pad',btn:l})}
window.gamePads?.({on:()=>shown&&nudge.hidden&&!learn&&!onTV(),isSix:()=>!!game?.six,paused:()=>!!game?.paused,game:()=>game?.id,names:()=>game?.keys,six:()=>!!game?.six&&!game.paused,two:()=>!!game?.duo,seat:x=>{const g=own();mine?g?.duo.seat(x,'pad'):link.send({t:'pad',seat:x?1:0})},key:(k,d,who)=>{if(who!==2||k==='quit')return padPress(k,d);const g=own();mine?g?.duo.key(k,d):link.send({t:'pad',k,d:d?1:0,p:2})},pad:p=>{if(p.up||game?.pad&&!/swipe/i.test(game.pad))send(p)},lost(){if(shown&&game?.pause&&!game.paused)send({k:'pause',d:1})},
 // With a game running behind the list, a press brings its screen back
 idle(i){if(game&&!shown&&put){link.page('games');$('gameBack').onclick();return}if(!shown)padMenu(i)},
 raw(q,on,ax){toTV(q,on,ax);holding5=on.length>0;if(!$('padYes').hidden&&$('padSheet').open){padShow($('padTest').children[q],on,ax);const t=on.map(i=>padMark(padAll[q]||padName,i)).filter(Boolean).join(' + ');if(t){clearTimeout(hitT);$('padHit').textContent=(padAll.length>1?'Player '+(q+1)+' pressed ':'You pressed ')+t;hitT=setTimeout(()=>$('padHit').textContent='\u00a0',2500)}}if(shown){padShow($('padRealPic').children[q],on,ax);learned(on)}},
 change(n,now,was){const had=padName;padName=n;padAll=now;byGlass=false;padNews(now,was);if(n)jog.tick();else pick5(null);padPage();realNow();if(!mine&&link.ok&&link.state?.pads)(link.send({t:'pad',real:now,had:was}))}})
padPage()
window.phoneGames={paint,heard:o=>{if(o.pack){if(packed){if(!o.i)packed.s='';packed.s+=String(o.b);if(o.last)packed.r(packed.s)}return}if(o.give)return bring.heard(o);if(o.art){bring.heard(o);return gotPic(o)}cartDone?.(o)}}
fit()
})()
