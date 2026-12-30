// Games. The list, and the controller that takes over the phone while a game is on the TV.
// The TV says which buttons the game answers to right now. Those light up with what they do; the rest go dark and do nothing
(()=>{
const $=id=>document.getElementById(id),link=window.phoneLink
const TROPHY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v2h3v3c0 3-2 5-4.500 5.200A6 6 0 0 1 13 15.900V18h3v3H8v-3h3v-2.100a6 6 0 0 1-3.500-2.700C5 13 3 11 3 8V5h3zm0 4H5v1c0 1.500.6 2.500 1.400 3A12 12 0 0 1 6 8zm12 0v1c0 1-.1 2-.4 3 .8-.5 1.400-1.500 1.400-3V7z"/></svg>'
// Which shelf a game stands on. A new game that isn't named here goes to Arcade
const SHELF={Cartridges:[],Classics:['bricks','train','paddles','rocks'],'Family photos':['match','slide']}
const GO={up:'m12 4 8 14H4z',down:'M12 20 4 6h16z',left:'M4 12 18 4v16z',right:'M20 12 6 20V4z'}
const ctl=$('pad5');ctl.innerHTML='<header><button type="button" id="padQuit" class="brown">Quit</button><strong id="padName"></strong><button type="button" id="padPause" class="brown">Pause</button><button type="button" id="padTurn" class="brown" aria-label="Turn the controller sideways">Turn</button><button type="button" id="padLine" class="brown" aria-label="Line up the buttons with the frame" hidden>Line up</button></header>'+
 '<div id="padCross" class="cross">'+Object.keys(GO).map(k=>'<div class="arm '+k+'" data-k="'+k+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+GO[k]+'"/></svg><span></span></div>').join('')+'<b class="plus"></b><b class="plus tall"></b><input type="checkbox" switch class="feel" tabindex="-1" aria-hidden="true"></div><div id="crossSay" aria-hidden="true"></div>'+
 '<div id="padTrack"><svg class="sight" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 1v12M20 27v12M1 20h12M27 20h12"/></svg><span></span><i id="padDot" hidden></i><input type="checkbox" switch class="feel" tabindex="-1" aria-hidden="true"></div>'+
 '<div id="padAB">'+['b','a'].map(k=>'<div class="round" data-k="'+k+'"><b>'+k.toUpperCase()+'</b><span></span><input type="checkbox" switch class="feel" tabindex="-1" aria-hidden="true"></div>').join('')+'</div><p id="padSay" role="status"></p>'
let game=null,shown=false,turned=false,wide=false,put=false,asked=0
// Where the games run: on the TV, or on this phone all by itself. On the phone they need no TV and no Wi-Fi line, and the picture stands in the middle of the controller
const PLAY='family-tv-play';let mine=false;try{mine=localStorage.getItem(PLAY)==='phone'}catch{}
const box5=document.createElement('div');box5.id='padView';box5.hidden=true;ctl.append(box5);let pocket=null,last5=[null,false];const own=()=>{try{return mine&&pocket?.contentWindow?.tvGames||null}catch{return null}}
function ready5(){if(pocket||!mine)return;pocket=document.createElement('iframe');pocket.title='The game';pocket.allow='autoplay';pocket.tabIndex=-1;pocket.src='../pocket.html';pocket.onload=()=>{const g=pocket.contentWindow.tvGames;if(g){g.onchange=()=>paint(...last5);paint(...last5)}};box5.append(pocket)}
const send=o=>{const g=own();if(!mine)return link.send({t:'pad',...o});if(!g)return;if(typeof o.k==='string')g.key(o.k,!!o.d);else if(o.off)g.free(document.hidden);else g.pad(o)}
const tell5=(d,x)=>{const g=own();if(!mine)return link.do(d,x);if(!g)return;if(d==='game'){show(true);g.wake();g.open(x)}else if(d==='gameQuit')g.close();else if(d==='gameMusic')g.band.wanted=!!x;paint(...last5)}
// An iPhone only lets sound start while a finger is lifted from the glass
for(const n of ['touchend','click'])ctl.addEventListener(n,()=>{if(mine&&own()?.on)own().wake()},{capture:true,passive:true})

// The feel, without any sound: the owner wants the tick in the finger but no click from the controller. Android buzzes on command. An iPhone ticks only while a finger works a real switch, so an invisible one lies under the finger
// and hops to its other side at each click (see jog.js)
function Feel(el){const e=el.querySelector('.feel');let side=1,shift=0
 const hop=x=>{const r=e.getBoundingClientRect(),along=wide&&turned?r.top+r.height/2:r.left+r.width/2;shift+=x-side*70-along;e.style.transform='translateX('+shift+'px)'}
 return {down(x){e.checked=false;side=-1;hop(x);navigator.vibrate?.(14)},move:hop,click(){side=-side;navigator.vibrate?.(9)},up(){setTimeout(()=>{e.checked=false},60)}}}
// Where a finger is, as the controller sees it: sideways, the phone's down is the controller's right
const spot=(e,el)=>{const r=el.getBoundingClientRect();return turned?{x:e.clientY-r.top,y:r.right-e.clientX,w:r.height,h:r.width,along:e.clientY}:{x:e.clientX-r.left,y:e.clientY-r.top,w:r.width,h:r.height,along:e.clientX}}
const lit=k=>!!game?.keys?.[k],face=k=>ctl.querySelector('[data-k='+k+']')
const hold=(k,d)=>{face(k).classList.toggle('pressed',d);send({k,d:d?1:0})}

// The cross. A thumb can roll from one arrow to the next without lifting. Only a lit arrow does anything
// Fingers the phone lost track of (a call, a swipe from the edge, a gesture it took over) are let go here, so no button stays down by itself
let fingers=0,deaf=0;const drops=[];const letGoAll=()=>drops.forEach(f=>f())
{const el=$('padCross'),feel=Feel(el);let id=null,now=''
 drops.push(()=>{if(id===null)return;id=null;go('');feel.up()})
 const at=e=>{const p=spot(e,el),x=p.x/p.w-.5,y=p.y/p.h-.5;if(Math.hypot(x,y)<.09)return now;const flat=lit('left')||lit('right'),tall=lit('up')||lit('down');const side=flat&&tall?Math.abs(x)>=Math.abs(y):flat?Math.abs(x)>.17:Math.abs(y)<=.17,k=side?x<0?'left':'right':y<0?'up':'down';return lit(k)?k:''}
 const go=(k,first)=>{if(k===now)return;if(now)hold(now,false);now=k;if(k){hold(k,true);if(!first)feel.click()}}
 el.addEventListener('pointerdown',e=>{if(id!==null){go('');id=null}now='';const k=at(e);if(!k)return;id=e.pointerId;feel.down(spot(e,el).along);go(k,true)})
 el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;go(at(e));feel.move(spot(e,el).along)})
 for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId!==id)return;id=null;go('');feel.up()},true)}
// A and B
for(const k of ['a','b']){const el=face(k),feel=Feel(el);let id=null
 drops.push(()=>{if(id===null)return;id=null;hold(k,false);feel.up()})
 el.addEventListener('pointerdown',e=>{if(!lit(k))return;if(id!==null)hold(k,false);id=e.pointerId;feel.down(spot(e,el).along);hold(k,true)})
 for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId!==id)return;id=null;hold(k,false);feel.up()},true)}
// The track pad. Moves are bundled once a screen, so they arrive evenly
{const el=$('padTrack'),feel=Feel(el),dot=$('padDot');let id=null,from,last,x=0,y=0,far=0,step=0,raf=0
 const flush=()=>{raf=0;if(id===null)return;if(x||y){send({x:+x.toFixed(4),y:+y.toFixed(4),hx:+from.hx.toFixed(3),hy:+from.hy.toFixed(3)});x=y=0}}
 const mark=p=>{dot.style.left=p.x+'px';dot.style.top=p.y+'px';dot.hidden=false}
 drops.push(()=>{if(id===null)return;id=null;dot.hidden=true;x=y=0;feel.up();send({up:1})})
 el.addEventListener('pointerdown',e=>{if(!game?.pad)return;id=e.pointerId;const p=spot(e,el);last=p;from={x:p.x,y:p.y,t:Date.now(),hx:0,hy:0};x=y=far=step=0;feel.down(p.along);mark(p)})
 el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const p=spot(e,el),dx=p.x-last.x,dy=p.y-last.y,h=Math.min(p.w,p.h);last=p;x+=dx/h;y+=dy/h;const d=Math.hypot(dx,dy);far+=d;step+=d;from.hx=(p.x-from.x)/h;from.hy=(p.y-from.y)/h;if(step>34){step=0;feel.click()}feel.move(p.along);mark(p);raf||=requestAnimationFrame(flush)})
 for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId!==id)return;flush();id=null;dot.hidden=true;feel.up();send({up:1});if(n==='pointerup'&&far<12&&Date.now()-from.t<350)send({k:'tap',d:1})},true)}
for(const n of ['touchmove','contextmenu','dblclick','selectstart'])ctl.addEventListener(n,e=>e.preventDefault(),{passive:false})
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
const frame={on:true,by:0,bx:0};try{Object.assign(frame,JSON.parse(localStorage.getItem('family-tv-frame')||'{}'))}catch{}
const fitsFrame=()=>Math.min(screen.width,screen.height)===402&&Math.max(screen.width,screen.height)===874
const keepFrame=()=>{try{localStorage.setItem('family-tv-frame',JSON.stringify(frame))}catch{}fit()}
const nudge=document.createElement('div');nudge.id='padNudge';nudge.hidden=true;nudge.innerHTML='<p>Move the buttons until they sit in the openings.</p>'+[['up',0,-2],['down',0,2],['left',-2,0],['right',2,0]].map(([n,x,y])=>'<button type="button" class="brown" data-x="'+x+'" data-y="'+y+'" aria-label="Move the buttons '+n+'">'+n[0].toUpperCase()+n.slice(1)+'</button>').join('')+'<button type="button" class="brown" id="nudgeOff">No frame</button><button type="button" class="brass" id="nudgeDone">Done</button>';ctl.append(nudge)
for(const b of nudge.querySelectorAll('[data-x]'))b.onclick=()=>{const lim=(n,m)=>Math.max(-m,Math.min(m,n)),x=+b.dataset.x,y=+b.dataset.y,[a,c]=ctl.classList.contains('flip')?[y,-x]:wide?[-y,x]:[x,y];frame.bx=lim(frame.bx+a,14);frame.by=lim(frame.by+c,90);keepFrame()}
$('nudgeDone').onclick=()=>{nudge.hidden=true};$('nudgeOff').onclick=()=>{frame.on=$('frameOn').checked=false;keepFrame()}
if(frame.on&&frame.side&&fitsFrame())turned=true;$('frameRow').hidden=!fitsFrame();$('frameOn').checked=frame.on;$('frameOn').onchange=()=>{frame.on=$('frameOn').checked;keepFrame()}
// In the frame the openings stay where they are on the glass. Turn the phone, and every button is drawn at the same spot of the glass again, now the right way up:
// the frame is made for lying down, camera end to the left: arrows under the left thumb, A and B under the right. With the phone's rotation locked, Turn does the same, and stays that way
const topLeft=()=>typeof orientation==='number'?orientation!==-90:screen.orientation?.type!=='landscape-secondary'
function fit(){const land=innerWidth>innerHeight,framed=frame.on&&fitsFrame();turned=!land&&(turned||framed&&!!frame.side);if(!framed)nudge.hidden=true
 for(const [n,on] of [['framed',framed],['side',framed&&turned],['land',framed&&land],['flip',framed&&land&&!topLeft()],['mine',mine]])ctl.classList.toggle(n,on)
 // Added to the Home Screen, the page starts at the top of the glass. In the browser it starts under the clock, 62 points down, or lying down under the browser's bar
 if(framed){const top=parseFloat(getComputedStyle(ctl).getPropertyValue('--glass'))||0,s=(n,x)=>ctl.style.setProperty(n,x+'px');s('--along',land?0:frame.bx||0);s('--lift',land?0:frame.by-(top>0||innerHeight>=874?0:62));const d=ctl.classList.contains('flip')?-1:1;s('--over',land?frame.by*d:0);s('--drop',land?-(frame.bx||0)*d-Math.max(0,402-innerHeight):0)}
 wide=land||turned;ctl.classList.toggle('wide',wide&&!framed);ctl.classList.toggle('turned',turned&&!framed);$('padLine').hidden=!framed;$('padTurn').hidden=land;$('padTurn').setAttribute('aria-label',turned?'Turn the controller upright':'Turn the controller sideways');view5()}
// The game's own screen is always 1024 by 600, made smaller to fit. In the frame it stands in the big opening
function view5(){box5.hidden=!mine;if(!mine)return;const framed=ctl.classList.contains('framed'),t=$('padTrack'),w=framed?ctl.classList.contains('land')||ctl.classList.contains('side')?290:212:Math.min(t.clientWidth,t.clientHeight*1024/600);if(!w)return;box5.style.width=w+'px';box5.style.height=w*600/1024+'px';box5.style.setProperty('--k',w/1024)}
new ResizeObserver(()=>view5()).observe($('padTrack'))
addEventListener('orientationchange',()=>setTimeout(fit,60))
$('padLine').onclick=()=>{send({off:1});nudge.hidden=!nudge.hidden}
addEventListener('resize',()=>{send({off:1});fit()});$('padTurn').onclick=()=>{send({off:1});turned=!turned;frame.side=turned;keepFrame()}
$('padQuit').onclick=()=>{put=true;tell5('gameQuit');show(false)};$('padPause').onclick=()=>{send({k:'pause',d:1})}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&shown){fingers=0;letGoAll();send({off:1})}else awake()})
let lock=null;async function awake(){try{if(shown&&!lock&&!document.hidden){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}}catch{lock=null}}
// When a press ends the game, the controller goes away under the finger. Lifting it must not press a button of the page below
addEventListener('pointerdown',()=>{fingers++;if(!shown)deaf=0},true);for(const n of ['pointerup','pointercancel'])addEventListener(n,()=>{fingers=Math.max(0,fingers-1);if(deaf===Infinity&&!fingers)deaf=Date.now()+400},true)
addEventListener('click',e=>{if(Date.now()<deaf){e.preventDefault();e.stopImmediatePropagation()}},true)
function show(yes){if(yes===shown)return;shown=yes;ctl.hidden=!yes;steady(yes);if(!yes)letGoAll();deaf=yes?0:fingers?Infinity:Date.now()+400;if(yes){fit();document.activeElement?.blur?.();awake()}else{lock?.release().catch(()=>{});lock=null}}

// Game files of his own for the Cartridges shelf. They go straight to the TV and stay there
let cartDone=null;const cartPick=document.createElement('input');cartPick.type='file';cartPick.id='cartFile';cartPick.multiple=true;cartPick.hidden=true;document.body.append(cartPick)
let cartNews='';const cartSay=t=>{cartNews=t;const e=$('cartNote');if(e)e.textContent=t}
function cartBox(own){
 const d=document.createElement('details');d.className='inner cartBox';d.innerHTML='<summary>Add Atari 2600 games</summary><div class="in"><p class="help">Atari 2600 game files end in .bin or .a26. Unzip them first. Only add games you’re allowed to use. In a game, B is Start; hold B for Select. Games made for the twist knob controller won’t work.</p><button type="button" class="brass full" id="addCart">Add a game file</button><p class="help" id="cartNote" role="status"></p><div></div></div>'
 d.querySelector('#cartNote').textContent=cartNews;d.open=cartBox.open||false;d.ontoggle=()=>cartBox.open=d.open;d.querySelector('#addCart').onclick=()=>{if(mine){cartPick.click();return}if(link.far)return cartSay('The phone needs the direct line to the TV for this. Join the same Wi-Fi as the TV, then try again.');if(link.ok)cartPick.click()}
 const box=d.querySelector('.in>div');for(const g of own){const p=document.createElement('div');p.className='rule-row';const n=document.createElement('strong'),b=document.createElement('button');n.textContent=g.name;b.type='button';b.className='brown';b.textContent='Remove';b.setAttribute('aria-label','Remove '+g.name);b.onclick=()=>{if(b.dataset.sure){if(mine)own()?.carts.remove(g.id).then(()=>paint(...last5));else link.send({t:'cart',off:g.id});return}b.dataset.sure=1;b.textContent='Sure?';setTimeout(()=>{delete b.dataset.sure;b.textContent='Remove'},4000)};p.append(n,b);box.append(p)}
 return d
}
cartPick.onchange=async()=>{
 const files=[...cartPick.files].slice(0,40);cartPick.value='';let good=0,bad=''
 for(const f of files){
  if(f.size>65536||f.size<2048){bad=f.name+' isn’t an Atari 2600 game file. They end in .bin or .a26 and are 2 to 64 KB.';continue}
  cartSay('Sending '+f.name+'…');const u=new Uint8Array(await f.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));s=btoa(s)
  if(mine){const no=await own()?.carts.add(f.name,s);no?bad=no:good++;paint(...last5);continue}
  const back=new Promise(r=>{const t=setTimeout(()=>r({bad:'The TV didn’t answer. Try again.'}),12000);cartDone=o=>{clearTimeout(t);r(o)}})
  for(let i=0;i*24000<s.length;i++)link.send({t:'cart',name:f.name,i,b:s.slice(i*24000,(i+1)*24000),last:(i+1)*24000>=s.length})
  const o=await back;cartDone=null;o.bad?bad=o.bad:good++
 }
 cartSay((good?good+(good===1?' game':' games')+' added. ':'')+bad)
}

let drew='',lights=''
function paint(state,ok){
 last5=[state,ok];for(const b of $('playOn').children)b.setAttribute('aria-pressed',String((b.dataset.on==='phone')===mine));$('gameHelp').textContent=mine?'Pick a game. It plays right here on this phone, without the TV.':'Pick a game to play on the TV.'
 if(mine){if(!$('gamesPage').hidden)ready5();const g=own();state=g?{games:g.list,game:g.state,gameMusic:g.band.wanted,gameNote:g.note}:null;ok=!!g}
 const list=state?.games;$('gameOld').hidden=!ok||!!list;$('gameNote').textContent=!ok?mine?'Getting the games…':'Connect to the TV to play, or play on this phone.':state?.gameNote||(asked&&Date.now()-asked<6000&&!state?.game?'Starting…':'');$('gameList').classList.toggle('dim',!ok)
 const x=JSON.stringify(list||[]);if(list&&x!==drew){drew=x;const card=g=>{const b=document.createElement('button');b.type='button';b.dataset.game=g.id;b.className='game';b.innerHTML='<img alt="" loading="lazy" decoding="async" src="../games/art/c-'+(g.own?'cart-own':g.id)+'.webp"><strong></strong><small></small>';b.children[1].textContent=g.name;b.setAttribute('aria-label',g.name+'. '+g.how);if(g.best!==undefined){b.children[2].innerHTML=TROPHY;b.children[2].append('Best '+Number(g.best).toLocaleString()+(g.unit?' '+g.unit:''))}b.onclick=()=>{if(mine?!own():!link.ok)return;asked=Date.now();put=false;jog.tick();tell5('game',g.id);$('gameNote').textContent='Starting…'};return b}
  const top=list.find(g=>g.id==='snow'),rest=list.filter(g=>g!==top),named=Object.values(SHELF).flat(),shelves=[['Arcade',rest.filter(g=>!named.includes(g.id)&&!g.id.startsWith('cart-'))],...Object.entries(SHELF).map(([n,l])=>[n,rest.filter(g=>n==='Cartridges'?g.id.startsWith('cart-'):l.includes(g.id))])].filter(([,l])=>l.length)
  const out=[];if(top){const b=card(top);b.classList.add('first');b.children[2].remove();const p=document.createElement('span');p.className='play';p.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.500 20 12 6 20.500z"/></svg>Play';b.append(p);out.push(b)}
  for(const [n,l] of shelves){const s=document.createElement('section');s.className='shelf'+(l.length<3?' two':'');const h=document.createElement('button');h.type='button';h.className='shelfName';h.innerHTML='<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';h.firstChild.textContent=n;const r=document.createElement('div');r.className='row';r.append(...l.map(card));h.onclick=()=>r.scrollTo({left:r.scrollLeft+r.clientWidth>=r.scrollWidth-8?0:r.scrollLeft+r.clientWidth*.9,behavior:'smooth'});if(l.length<4)h.classList.add('short');s.append(h,r);if(n==='Cartridges')s.append(cartBox(l.filter(g=>g.own)));out.push(s)}
  $('gameList').replaceChildren(...out)}
 $('tuneRow').hidden=!ok||state?.gameMusic===undefined;if(state?.gameMusic!==undefined)$('tuneOn').checked=state.gameMusic
 const was=game;game=ok?state?.game||null:shown&&!mine?{...game,keys:{},pad:'',pause:false,lost:true}:null
 if(!game)put=false;$('gameBack').hidden=!game||shown||!put;show(!!game&&!put);if(!game)return
 const y=JSON.stringify(game);if(y===lights)return;lights=y;$('padName').textContent=game.name;$('padPause').disabled=!game.pause;$('padPause').textContent=game.paused?'Go on':'Pause'
 for(const e of ctl.querySelectorAll('[data-k]')){const t=game.keys?.[e.dataset.k];e.classList.toggle('lit',!!t);e.setAttribute('aria-disabled',String(!t));e.querySelector('span').textContent=t||''}
 $('padTrack').classList.toggle('lit',!!game.pad);$('padTrack').querySelector('span').textContent=game.pad||'';const K=game.keys||{},W=[K.left,K.right,K.up,K.down].filter(x=>x&&!['Left','Right','Up','Down'].includes(x));$('crossSay').textContent=W.length?W.join('  ·  '):K.left||K.up?game.cross||'Move':''
 $('padSay').textContent=game.lost?'Finding the TV again…':game.busy&&!mine?'Getting ready on the TV…':''
}
$('tuneOn').onchange=()=>tell5('gameMusic',$('tuneOn').checked)
for(const b of $('playOn').children)b.onclick=()=>{const to=b.dataset.on==='phone';if(to===mine)return;if(mine)own()?.close();else if(link.state?.game)link.do('gameQuit');mine=to;asked=0;try{localStorage.setItem(PLAY,mine?'phone':'tv')}catch{}drew=lights='';paint(...last5);fit()}
// A phone that never met a TV can still play
$('soloPlay').onclick=()=>{document.body.classList.add('solo');mine=true;try{localStorage.setItem(PLAY,'phone')}catch{}link.page('games')};$('soloBack').onclick=()=>{own()?.close();document.body.classList.remove('solo');link.page('remote')}
$('gameBack').onclick=()=>{put=false;paint(link.state,link.ok)}
window.phoneGames={paint,heard:o=>cartDone?.(o)}
fit()
})()
