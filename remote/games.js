// Games. The list, and the controller that takes over the phone while a game is on the TV.
// The TV says which buttons the game answers to right now. Those light up with what they do; the rest go dark and do nothing
(()=>{
const $=id=>document.getElementById(id),link=window.phoneLink
const TROPHY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v2h3v3c0 3-2 5-4.500 5.200A6 6 0 0 1 13 15.900V18h3v3H8v-3h3v-2.100a6 6 0 0 1-3.500-2.700C5 13 3 11 3 8V5h3zm0 4H5v1c0 1.500.6 2.500 1.400 3A12 12 0 0 1 6 8zm12 0v1c0 1-.1 2-.4 3 .8-.5 1.400-1.500 1.400-3V7z"/></svg>'
// Which shelf a game stands on. A new game that isn't named here goes to Arcade
const SHELF={Classics:['bricks','train','paddles','rocks'],'Family photos':['match','slide']}
const GO={up:'m12 4 8 14H4z',down:'M12 20 4 6h16z',left:'M4 12 18 4v16z',right:'M20 12 6 20V4z'}
const ctl=$('pad5');ctl.innerHTML='<header><button type="button" id="padQuit" class="brown">Quit</button><strong id="padName"></strong><button type="button" id="padPause" class="brown">Pause</button><button type="button" id="padTurn" class="brown" aria-label="Turn the controller sideways">Turn</button></header>'+
 '<div id="padCross" class="cross">'+Object.keys(GO).map(k=>'<div class="arm '+k+'" data-k="'+k+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+GO[k]+'"/></svg><span></span></div>').join('')+'<b class="plus"></b><b class="plus tall"></b><input type="checkbox" switch class="feel" tabindex="-1" aria-hidden="true"></div><div id="crossSay" aria-hidden="true"></div>'+
 '<div id="padTrack"><svg class="sight" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 1v12M20 27v12M1 20h12M27 20h12"/></svg><span></span><i id="padDot" hidden></i><input type="checkbox" switch class="feel" tabindex="-1" aria-hidden="true"></div>'+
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
 const x=JSON.stringify(list||[]);if(list&&x!==drew){drew=x;const card=g=>{const b=document.createElement('button');b.type='button';b.dataset.game=g.id;b.className='game';b.innerHTML='<img alt="" loading="lazy" decoding="async" src="../games/art/c-'+g.id+'.webp"><strong></strong><small></small>';b.children[1].textContent=g.name;b.setAttribute('aria-label',g.name+'. '+g.how);if(g.best!==undefined){b.children[2].innerHTML=TROPHY;b.children[2].append('Best '+Number(g.best).toLocaleString()+(g.unit?' '+g.unit:''))}b.onclick=()=>{if(!link.ok)return;asked=Date.now();put=false;jog.tick();link.do('game',g.id);$('gameNote').textContent='Starting…'};return b}
  const top=list.find(g=>g.id==='snow'),rest=list.filter(g=>g!==top),named=Object.values(SHELF).flat(),shelves=[['Arcade',rest.filter(g=>!named.includes(g.id))],...Object.entries(SHELF).map(([n,l])=>[n,rest.filter(g=>l.includes(g.id))])].filter(([,l])=>l.length)
  const out=[];if(top){const b=card(top);b.classList.add('first');b.children[2].remove();const p=document.createElement('span');p.className='play';p.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.500 20 12 6 20.500z"/></svg>Play';b.append(p);out.push(b)}
  for(const [n,l] of shelves){const s=document.createElement('section');s.className='shelf'+(l.length<3?' two':'');const h=document.createElement('button');h.type='button';h.className='shelfName';h.innerHTML='<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';h.firstChild.textContent=n;const r=document.createElement('div');r.className='row';r.append(...l.map(card));h.onclick=()=>r.scrollTo({left:r.scrollLeft+r.clientWidth>=r.scrollWidth-8?0:r.scrollLeft+r.clientWidth*.9,behavior:'smooth'});if(l.length<4)h.classList.add('short');s.append(h,r);out.push(s)}
  $('gameList').replaceChildren(...out)}
 const was=game;game=ok?state?.game||null:shown?{...game,keys:{},pad:'',pause:false,lost:true}:null
 if(!game)put=false;$('gameBack').hidden=!game||shown||!put;show(!!game&&!put);if(!game)return
 const y=JSON.stringify(game);if(y===lights)return;lights=y;$('padName').textContent=game.name;$('padPause').disabled=!game.pause;$('padPause').textContent=game.paused?'Go on':'Pause'
 for(const e of ctl.querySelectorAll('[data-k]')){const t=game.keys?.[e.dataset.k];e.classList.toggle('lit',!!t);e.setAttribute('aria-disabled',String(!t));e.querySelector('span').textContent=t||''}
 $('padTrack').classList.toggle('lit',!!game.pad);$('padTrack').querySelector('span').textContent=game.pad||'';const K=game.keys||{},W=[K.left,K.right,K.up,K.down].filter(x=>x&&!['Left','Right','Up','Down'].includes(x));$('crossSay').textContent=W.length?W.join('  ·  '):K.left||K.up?game.cross||'Move':''
 $('padSay').textContent=game.lost?'Finding the TV again…':game.busy?'Getting ready on the TV…':''
}
$('gameBack').onclick=()=>{put=false;paint(link.state,link.ok)}
window.phoneGames={paint}
fit()
})()
