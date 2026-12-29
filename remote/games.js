// Games. The list, and the controller that takes over the phone while a game is on the TV.
// The TV says which buttons the game answers to right now. Those light up with what they do; the rest go dark and do nothing
(()=>{
const $=id=>document.getElementById(id),link=window.phoneLink
const ART={
 snow:'<rect width="120" height="76" fill="#5fa7d8"/><path d="M0 40 34 14l24 20 22-16 40 28v30H0z" fill="#cfe6f5"/><path d="M0 60 120 40v36H0z" fill="#fff"/><circle cx="66" cy="44" r="18" fill="#f3f9ff" stroke="#9fc4de" stroke-width="2"/><path d="M57 38a11 11 0 0 1 16-3" stroke="#9fc4de" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="m98 30 9 16H89z" fill="#2f7d4f"/>',
 burger:'<rect width="120" height="76" fill="#f6b26b"/><path d="M0 0h120v10H0z" fill="#d8482f"/><path d="M12 0h12v10H12zM36 0h12v10H36zM60 0h12v10H60zM84 0h12v10H84zM108 0h12v10h-12z" fill="#fff3d8"/><path d="M34 40q0-20 26-20t26 20z" fill="#d98f42"/><path d="M32 42h56l-6 6H38z" fill="#6fbf4b"/><rect x="33" y="47" width="54" height="8" rx="4" fill="#7a4128"/><path d="M34 45h52l-14 6-8-4-10 5z" fill="#ffc63d"/><rect x="35" y="56" width="50" height="9" rx="4" fill="#d98f42"/><g fill="#fff3d2"><ellipse cx="48" cy="30" rx="2" ry="1.200"/><ellipse cx="60" cy="26" rx="2" ry="1.200"/><ellipse cx="72" cy="31" rx="2" ry="1.200"/></g>',
 cops:'<rect width="120" height="76" fill="#4a4d55"/><rect width="34" height="24" fill="#c96f4a"/><rect x="86" width="34" height="24" fill="#d9a857"/><rect y="54" width="34" height="22" fill="#7d9fb8"/><rect x="86" y="54" width="34" height="22" fill="#8fae83"/><path d="M40 39h40" stroke="#e9d98a" stroke-width="2" stroke-dasharray="6 6"/><rect x="18" y="30" width="38" height="19" rx="7" fill="#f4f6fa"/><rect x="31" y="30" width="13" height="19" fill="#22355e"/><rect x="35" y="32" width="6" height="7" rx="1.500" fill="#ff4b4b"/><rect x="35" y="40" width="6" height="7" rx="1.500" fill="#59a8ff"/><circle cx="90" cy="33" r="7" fill="#f0c8a0"/><rect x="82" y="30" width="16" height="4" fill="#23232a"/><path d="M82 40h16v10H82z" fill="#f3f0e6"/><path d="M82 43h16M82 47h16" stroke="#2b2b33" stroke-width="2"/>',
 rover:'<rect width="120" height="76" fill="#2a1b4d"/><circle cx="96" cy="17" r="10" fill="#7fb8d8"/><path d="M0 56q30-8 52 0v20H0z" fill="#b99bc4"/><path d="M78 56q24-6 42 0v20H78z" fill="#b99bc4"/><path d="M52 56h26v20H52z" fill="#160c2c"/><rect x="44" y="28" width="40" height="10" rx="5" fill="#f2c14e" transform="rotate(-8 64 33)"/><rect x="52" y="19" width="20" height="12" rx="6" fill="#bfe9f5" transform="rotate(-8 64 33)"/><g fill="#8d8798" stroke="#15121c" stroke-width="4"><circle cx="50" cy="43" r="5"/><circle cx="65" cy="41" r="5"/><circle cx="80" cy="39" r="5"/></g>',
 garden:'<rect width="120" height="76" fill="#8fca78"/><g fill="#7fc241"><circle cx="24" cy="24" r="9"/><circle cx="50" cy="24" r="9"/></g><g fill="#9bd65a"><circle cx="37" cy="24" r="9"/><circle cx="63" cy="24" r="9"/></g><circle cx="77" cy="25" r="10" fill="#e8c33a"/><circle cx="80" cy="23" r="2" fill="#222"/><path d="M75 16l-3-7M81 16l4-6" stroke="#5b4a12" stroke-width="2"/><path d="M92 46a10 10 0 0 1 20 0z" fill="#d9584a"/><rect x="99" y="46" width="6" height="8" fill="#f5ead0"/><path d="M60 58V40" stroke="#3f9fe0" stroke-width="4" stroke-dasharray="6 5" stroke-linecap="round"/><rect x="49" y="58" width="22" height="16" rx="5" fill="#4f8fd0"/>',
 duck:'<rect width="120" height="76" fill="#a7cf7a"/><path d="M0 8h120v22H0z" fill="#3d8fc4"/><path d="M0 44h120v24H0z" fill="#53565e"/><rect x="14" y="13" width="46" height="12" rx="6" fill="#96643a"/><rect x="78" y="13" width="34" height="12" rx="6" fill="#96643a"/><rect x="80" y="49" width="30" height="14" rx="5" fill="#e4573d"/><path d="M4 56h70" stroke="#e8dfb0" stroke-width="2" stroke-dasharray="9 8"/><circle cx="50" cy="40" r="9" fill="#ffd84d"/><circle cx="50" cy="32" r="6" fill="#ffe06b"/><path d="M46 28h8l-4-6z" fill="#f08a2c"/>',
 jelly:'<rect width="120" height="76" fill="#2d1853"/><g><path d="M18 26a10 10 0 0 1 20 0z" fill="#ff8ab8"/><path d="M50 26a10 10 0 0 1 20 0z" fill="#ffe066"/><path d="M82 26a10 10 0 0 1 20 0z" fill="#6fc3ff"/><path d="M22 28v7M28 28v9M34 28v7" stroke="#ff8ab8" stroke-width="3" stroke-linecap="round"/><path d="M54 28v7M60 28v9M66 28v7" stroke="#ffe066" stroke-width="3" stroke-linecap="round"/><path d="M86 28v7M92 28v9M98 28v7" stroke="#6fc3ff" stroke-width="3" stroke-linecap="round"/></g><path d="M60 58V46" stroke="#ffc247" stroke-width="4" stroke-linecap="round"/><rect x="42" y="62" width="36" height="7" rx="3" fill="#e8eaf2"/><circle cx="60" cy="61" r="6" fill="#6fc3ff"/>',
 lander:'<rect width="120" height="76" fill="#15224a"/><circle cx="22" cy="18" r="8" fill="#f0e2b8"/><path d="M0 58l24-10 20 12h32l20-14 24 10v20H0z" fill="#7387a8"/><rect x="46" y="57" width="28" height="4" rx="2" fill="#7dffb0"/><path d="M55 38h10l-5 13z" fill="#ffd36b"/><path d="M50 36l-6 9M70 36l6 9" stroke="#c9d3e2" stroke-width="3"/><circle cx="60" cy="27" r="11" fill="#eef2f8"/><rect x="48" y="31" width="24" height="8" rx="3" fill="#e0a63e"/><circle cx="60" cy="25" r="5" fill="#5fb0d8"/>',
 match:'<rect width="120" height="76" fill="#1c2f52"/><g stroke="#e8ce93" stroke-width="2"><rect x="14" y="12" width="26" height="52" rx="4" fill="#7c3f2a"/><rect x="47" y="12" width="26" height="52" rx="4" fill="#f7ecd6"/><rect x="80" y="12" width="26" height="52" rx="4" fill="#f7ecd6"/></g><circle cx="60" cy="31" r="6" fill="#e4573d"/><path d="M50 54c1-10 19-10 20 0z" fill="#e4573d"/><circle cx="93" cy="31" r="6" fill="#e4573d"/><path d="M83 54c1-10 19-10 20 0z" fill="#e4573d"/>',
 slide:'<rect width="120" height="76" fill="#16243f"/><g><path d="M10 8h32v28H10z" fill="#f0b63a"/><path d="M44 8h32v28H44z" fill="#5fa7d8"/><path d="M78 8h32v28H78z" fill="#4fae62"/><path d="M10 40h32v28H10z" fill="#4fae62"/><path d="M44 40h32v28H44z" fill="#e4573d"/></g><path d="M104 54H86m7-7-7 7 7 7" stroke="#ffc247" stroke-width="3.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
 bricks:'<rect width="120" height="76" fill="#1c2f52"/><path d="M8 10h24v9H8zM36 10h24v9H36zM88 10h24v9H88z" fill="#e4573d"/><path d="M8 23h24v9H8zM64 23h24v9H64zM92 23h20v9H92z" fill="#f0b63a"/><circle cx="72" cy="46" r="5" fill="#fff4dd"/><rect x="50" y="62" width="38" height="6" rx="3" fill="#ffc247"/>',
 train:'<rect width="120" height="76" fill="#2d5a41"/><rect x="66" y="30" width="26" height="18" rx="6" fill="#23262f"/><circle cx="85" cy="39" r="3.500" fill="#ffc247"/><rect x="40" y="30" width="23" height="18" rx="3" fill="#c9563f"/><rect x="14" y="30" width="23" height="18" rx="3" fill="#3f7fb0"/><path d="M10 52h86" stroke="#0005" stroke-width="3" stroke-dasharray="4 4"/><rect x="98" y="33" width="14" height="13" fill="#e4573d"/><path d="M105 33v13" stroke="#ffe9a8" stroke-width="3"/>',
 rocks:'<rect width="120" height="76" fill="#0f1830"/><g fill="#fff"><circle cx="20" cy="14" r="1.500"/><circle cx="60" cy="64" r="1.500"/><circle cx="108" cy="20" r="1.500"/><circle cx="48" cy="22" r="1"/></g><path d="m52 40-34-12 8 12-8 12z" fill="#e8ce93"/><path d="M58 40h16" stroke="#ffc247" stroke-width="3" stroke-linecap="round"/><path d="m82 30 12-5 12 7 1 13-10 9-13-3-5-11z" fill="#8b7a6a"/>',
 paddles:'<rect width="120" height="76" fill="#1c2f52"/><path d="M60 6v64" stroke="#fff5" stroke-width="3" stroke-dasharray="7 7"/><rect x="12" y="22" width="6" height="26" rx="3" fill="#ffc247"/><rect x="102" y="32" width="6" height="26" rx="3" fill="#6fb2e8"/><circle cx="78" cy="34" r="5" fill="#fff4dd"/>'}
const GO={up:'m12 4 8 14H4z',down:'M12 20 4 6h16z',left:'M4 12 18 4v16z',right:'M20 12 6 20V4z'}
const ctl=$('pad5');ctl.innerHTML='<header><button type="button" id="padQuit" class="brown">Quit</button><strong id="padName"></strong><button type="button" id="padPause" class="brown">Pause</button><button type="button" id="padTurn" class="brown" aria-label="Turn the controller sideways">Turn</button></header>'+
 '<div id="padCross" class="cross">'+Object.keys(GO).map(k=>'<div class="arm '+k+'" data-k="'+k+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+GO[k]+'"/></svg><span></span></div>').join('')+'<i></i><input type="checkbox" switch class="feel" tabindex="-1" aria-hidden="true"></div>'+
 '<div id="padTrack"><span></span><i id="padDot" hidden></i><input type="checkbox" switch class="feel" tabindex="-1" aria-hidden="true"></div>'+
 '<div id="padAB">'+['b','a'].map(k=>'<div class="round" data-k="'+k+'"><b>'+k.toUpperCase()+'</b><span></span><input type="checkbox" switch class="feel" tabindex="-1" aria-hidden="true"></div>').join('')+'</div><p id="padSay" role="status"></p>'
let game=null,shown=false,turned=false,wide=false,put=false,asked=0
const send=o=>link.send({t:'pad',...o})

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
{const el=$('padCross'),feel=Feel(el);let id=null,now=''
 const at=e=>{const p=spot(e,el),x=p.x/p.w-.5,y=p.y/p.h-.5;if(Math.hypot(x,y)<.09)return now;const flat=lit('left')||lit('right'),tall=lit('up')||lit('down');const side=flat&&tall?Math.abs(x)>=Math.abs(y):flat?Math.abs(x)>.17:Math.abs(y)<=.17,k=side?x<0?'left':'right':y<0?'up':'down';return lit(k)?k:''}
 const go=(k,first)=>{if(k===now)return;if(now)hold(now,false);now=k;if(k){hold(k,true);if(!first)feel.click()}}
 el.addEventListener('pointerdown',e=>{if(id!==null)return;now='';const k=at(e);if(!k)return;id=e.pointerId;feel.down(spot(e,el).along);go(k,true)})
 el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;go(at(e));feel.move(spot(e,el).along)})
 for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId!==id)return;id=null;go('');feel.up()},true)}
// A and B
for(const k of ['a','b']){const el=face(k),feel=Feel(el);let id=null
 el.addEventListener('pointerdown',e=>{if(id!==null||!lit(k))return;id=e.pointerId;feel.down(spot(e,el).along);hold(k,true)})
 for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId!==id)return;id=null;hold(k,false);feel.up()},true)}
// The track pad. Moves are bundled once a screen, so they arrive evenly
{const el=$('padTrack'),feel=Feel(el),dot=$('padDot');let id=null,from,last,x=0,y=0,far=0,step=0,raf=0
 const flush=()=>{raf=0;if(id===null)return;if(x||y){send({x:+x.toFixed(4),y:+y.toFixed(4),hx:+from.hx.toFixed(3),hy:+from.hy.toFixed(3)});x=y=0}}
 const mark=p=>{dot.style.left=p.x+'px';dot.style.top=p.y+'px';dot.hidden=false}
 el.addEventListener('pointerdown',e=>{if(id!==null||!game?.pad)return;id=e.pointerId;const p=spot(e,el);last=p;from={x:p.x,y:p.y,t:Date.now(),hx:0,hy:0};x=y=far=step=0;feel.down(p.along);mark(p)})
 el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const p=spot(e,el),dx=p.x-last.x,dy=p.y-last.y,h=Math.min(p.w,p.h);last=p;x+=dx/h;y+=dy/h;const d=Math.hypot(dx,dy);far+=d;step+=d;from.hx=(p.x-from.x)/h;from.hy=(p.y-from.y)/h;if(step>34){step=0;feel.click()}feel.move(p.along);mark(p);raf||=requestAnimationFrame(flush)})
 for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId!==id)return;flush();id=null;dot.hidden=true;feel.up();send({up:1});if(n==='pointerup'&&far<12&&Date.now()-from.t<350)send({k:'tap',d:1})},true)}
for(const n of ['touchmove','contextmenu','gesturestart','dblclick'])ctl.addEventListener(n,e=>e.preventDefault(),{passive:false})

// Upright or sideways. It follows the phone, and Turn works when the phone's own rotation is locked
function fit(){const land=innerWidth>innerHeight;if(land)turned=false;wide=land||turned;ctl.classList.toggle('wide',wide);ctl.classList.toggle('turned',turned);$('padTurn').hidden=land;$('padTurn').setAttribute('aria-label',turned?'Turn the controller upright':'Turn the controller sideways')}
addEventListener('resize',()=>{send({off:1});fit()});$('padTurn').onclick=()=>{send({off:1});turned=!turned;fit()}
$('padQuit').onclick=()=>{put=true;link.do('gameQuit');ctl.hidden=true;shown=false};$('padPause').onclick=()=>{send({k:'pause',d:1})}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&shown)send({off:1});else awake()})
let lock=null;async function awake(){try{if(shown&&!lock&&!document.hidden){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}}catch{lock=null}}
function show(yes){if(yes===shown)return;shown=yes;ctl.hidden=!yes;if(yes){fit();document.activeElement?.blur?.();awake()}else{lock?.release().catch(()=>{});lock=null}}

let drew='',lights=''
function paint(state,ok){
 const list=state?.games;$('gameOld').hidden=!ok||!!list;$('gameNote').textContent=!ok?'Connect to the TV to play.':state?.gameNote||(asked&&Date.now()-asked<6000&&!state?.game?'Starting…':'');$('gameList').classList.toggle('dim',!ok)
 const x=JSON.stringify(list||[]);if(list&&x!==drew){drew=x;$('gameList').replaceChildren(...list.map(g=>{const b=document.createElement('button');b.type='button';b.dataset.game=g.id;b.innerHTML='<svg viewBox="0 0 120 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+(ART[g.id]||'')+'</svg><strong></strong><small></small>';b.children[1].textContent=g.name;b.children[2].textContent=g.how+(g.best!==undefined?'. Best: '+g.best+(g.unit?' '+g.unit:''):'');b.onclick=()=>{if(!link.ok)return;asked=Date.now();put=false;jog.tick();link.do('game',g.id);$('gameNote').textContent='Starting…'};return b}))}
 const was=game;game=ok?state?.game||null:shown?{...game,keys:{},pad:'',pause:false,lost:true}:null
 if(!game)put=false;$('gameBack').hidden=!game||shown||!put;show(!!game&&!put);if(!game)return
 const y=JSON.stringify(game);if(y===lights)return;lights=y;$('padName').textContent=game.name;$('padPause').disabled=!game.pause;$('padPause').textContent=game.paused?'Go on':'Pause'
 for(const e of ctl.querySelectorAll('[data-k]')){const t=game.keys?.[e.dataset.k];e.classList.toggle('lit',!!t);e.setAttribute('aria-disabled',String(!t));e.querySelector('span').textContent=t||''}
 $('padTrack').classList.toggle('lit',!!game.pad);$('padTrack').firstChild.textContent=game.pad||''
 $('padSay').textContent=game.lost?'Finding the TV again…':game.busy?'Getting ready on the TV…':''
}
$('gameBack').onclick=()=>{put=false;paint(link.state,link.ok)}
window.phoneGames={paint}
fit()
})()
