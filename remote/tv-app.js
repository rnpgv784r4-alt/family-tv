// Only for the Family TV app on a television (Google TV): its own remote control, and Family TV as the screen saver.
// tvKey is called by the app for every button. On a menu the arrows move the gold frame; while pictures are on they go back and forth
(()=>{
const app=window.FamilyTVApp,saver=location.hash==='#saver',open=()=>[...document.querySelectorAll('dialog[open]')].pop()
const GAME={ok:'a',b:'b',play:'pause',left:'left',right:'right',up:'up',down:'down',next:'b',prev:'b'}
// For a Super Nintendo game: OK is its B, which mostly jumps and says yes, the channel buttons are Y, play/pause is Start
const SNES={...GAME,ok:'b',b:'a',next:'y',prev:'y',play:'start'}
// A TV remote has no B button. While a game has a use for B, the up or down arrow it isn't using stands in for it; the channel buttons are B too
const spare=()=>{const k=tvGames.state?.keys||{};return k.b?!k.down?'down':!k.up?'up':'':''},as={}
const cartOn=()=>{const x=tvGames.state;return !!x&&/^(cart|dad)-/.test(x.id)&&!x.busy},atari=()=>!!tvGames.state?.id.startsWith('cart-')
let held7=false
window.tvKey=(k,d,again)=>{
 if(window.tvPadSet?.on){if(d&&!again)tvPadSet.key(k);return}
 if(d&&!again&&(k==='ok'||k==='b')&&window.tvPadOld&&window.tvPadNames?.length)window.tvPadTap?.(k==='ok'?0:1)
 // The round button on the right of a PlayStation or Xbox controller, which the TV app sends as b: outside a game it goes back one page, but never leaves the app
 if(k==='b'&&!window.tvGames?.on){if(steerTV.state&&!document.querySelector('dialog[open]'))return;k='back'}
 if(window.tvGames?.on){
  window.tvPlays?.(true);const x=tvGames.state
  // A cartridge has a Start switch, which the remote lacks too. So Back stops it first: then OK carries on, up starts a new game, and Back again leaves
  if(k==='back'){if(d&&!again){if(cartOn()&&!x.paused&&x.pause)tvGames.key('pause',true);else tvGames.close()}return}
  if(again)return
  if(d&&k==='up'&&cartOn()&&atari()&&x.paused){tvGames.key('a',true);tvGames.key('a',false);tvGames.key('b',true);setTimeout(()=>tvGames.key('b',false),150);return}
  // In the first TV app the controller's two main buttons arrive here as well, so what was chosen for them counts
  const own=d&&(k==='ok'||k==='b')&&window.tvPadOld&&window.tvPadNames?.length&&!x?.paused?padMaps.of(x?.id,!!x?.six,x?.keys)[k==='ok'?0:1]:''
  if(d)as[k]=own||(x?.six&&!x.paused?SNES[k]:k===spare()?'b':GAME[k]);const g=as[k];if(!d)delete as[k];if(g)tvGames.key(g,d);return}
 // Holding OK on a picture gives it a heart. The first press had stopped it, so it goes on
 if(k==='ok'&&!again)held7=false
 if(d&&again&&k==='ok'&&!steerTV.state&&!s.hidden&&powered&&!isScene()){if(!held7){held7=true;$('pause').onclick();favTV.now()}return}
 if(!d)return
 const looks=$('looks');if(!looks.hidden){looks.hidden=true;return}
 if(steerTV.state){
  if(k==='back'){if(again)return;const w=open();if(w){w.close();steerTV.show()}else app?.exit();return}
  if(['left','right','up','down'].includes(k))steerTV.move({go:k});else if((k==='ok'||k==='play')&&!again)steerTV.choose();return
 }
 if(k==='back'){if(!again)steerTV.home();return}
 if(!powered){power(true);return}
 if(k==='left'||k==='right')step(k==='left'?-1:1)
 else if(!again&&(k==='up'||k==='next'||k==='down'||k==='prev')){const n=list.length+scenes.length;startChannel((at+(k==='up'||k==='next'?1:n-1))%n)}
 else if(!again&&(k==='ok'||k==='play'))$('pause').onclick()
}
// Pictures, a game, or a phone or tablet that was busy with this TV in the last half minute (sending photos, say): then the television's own screen saver has to wait
// So does copying from another TV, also in the pause before it tries again: once the screen saver is on, this page is asleep and nothing goes on
window.tvBusy=()=>!!window.copyHere?.awake||!!window.matesTV?.busy||!s.hidden&&powered||!!window.tvGames?.on||!!window.phoneBusy?.()
// Put away on purpose, so it doesn't count as a crash
window.tvAway=()=>{try{localStorage.setItem('family-tv-bye',Date.now())}catch{}}
// The screen saver starts with the pictures and their sound, unless that is switched off in Settings
if(saver)Promise.resolve(remembered).then(()=>setTimeout(()=>{if(!window.saverTV?.go()&&s.hidden)startChannel(Math.max(0,Math.min(at,list.length+scenes.length-1)));if(!window.saverTV?.sound!==v.muted){if(v.muted)v.muted=false,musicTV.mute(false);else $('mute').onclick()}},300))
if(!app)return
document.documentElement.classList.add('tvapp')
const box=document.createElement('div');box.innerHTML='<h3>Screen saver</h3><p class="small">Family TV can start by itself when this television is left alone.</p><button type="button" id="saverGo"></button><p class="small" id="saverNote" role="status"></p>';$('panel-settings').insertBefore(box,$('panel-settings').querySelector('h3'))
const paint=()=>{const [on,busy,...n]=app.saver().split('|');$('saverGo').textContent=on==='on'?'Use the TV’s own screen saver again':'Make Family TV the screen saver';$('saverGo').disabled=!!busy;$('saverNote').textContent=n.join('|')||(on==='on'?'Family TV is the screen saver.':'')}
$('saverGo').onclick=()=>{app.setSaver(!app.saver().startsWith('on'));paint()};setInterval(()=>{if(!$('panel-settings').hidden&&$('home-panel').open)paint()},700);paint()
// Games without a phone: a Games button on the main menu, a page of games, and a line that says what the remote's buttons do right now
const css=document.createElement('style');css.textContent='#padHow{margin:2px 4px 12px}#padPics{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:0 4px 16px}#padPics[hidden],#padHow[hidden]{display:none}#padTV{max-width:420px}#padTVSay{align-self:center;font-size:26px!important;font-weight:800;grid-column:2!important}#padTVSay small{display:block;margin-top:8px;font-size:18px;font-weight:500}#gamesPad .padDot{vertical-align:-1px;margin-right:4px}#padPics figure{margin:0}#padPics img{display:block;width:100%;max-height:35vh;border-radius:14px}#padPics figcaption,#padPics p{margin:8px 0 0;font-size:18px;line-height:1.35}#padPics p{grid-column:1/-1}.tvapp .home-keys{grid-template-columns:repeat(8,minmax(0,1fr));gap:9px}#gamesBox{width:min(1180px,calc(100% - 48px))}#gamesGrid{padding:4px}#gamesGrid .grow{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}#gamesGrid h3{margin:18px 0 8px;font:800 21px/1.1 var(--font);color:var(--warm)}#gamesTop{display:grid;grid-template-columns:3fr 1fr;gap:14px}#gamesTop button{position:relative}#gamesTop img{aspect-ratio:auto;height:100%;position:absolute;inset:0}#gamesTop .big{aspect-ratio:802/330}#gamesTop .side img{object-position:30% 50%}#gamesTop .side strong{position:absolute;left:0;right:0;bottom:0;padding:26px 11px 10px;background:linear-gradient(#0000,#000c);white-space:normal;text-shadow:0 1px 3px #000}#gamesTop .play{position:absolute;left:4%;bottom:8%;display:flex;align-items:center;gap:8px;height:46px;padding:0 20px 0 15px;border-radius:24px;background:linear-gradient(#ffdc63,#f3ad14);box-shadow:0 3px 0 #8f5c05,0 5px 12px #0009;color:#22160a;font:800 21px/1 var(--font)}#gamesTop .play svg{width:20px;height:20px;fill:#22160a}#gamesGrid button{flex-direction:column;align-items:stretch;gap:0;padding:0;border-radius:12px;overflow:hidden;text-align:left}#gamesGrid img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#0c0b0a}#gamesGrid strong{font:700 18px/1.2 var(--font);padding:9px 11px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#gamesGrid small{font:400 14px/1.3 var(--font);color:var(--muted);padding:0 11px 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tvapp #gameSay{top:62px}#gameKeys{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:61;display:flex;gap:18px;max-width:94%;padding:8px 16px;border-radius:12px;background:#15110dd9;color:#f4e8d2;font:600 15px "DM Sans",sans-serif;white-space:nowrap;transition:opacity .6s}#gameKeys.dim{opacity:.4}#gameKeys.low{top:auto;bottom:8px}#gameKeys b{color:#ffbf4d;margin-right:6px}#gameKeys[hidden]{display:none}';document.head.append(css)
const key=document.createElement('button');key.type='button';key.className='home-key';key.id='tile-games';key.innerHTML='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.8" y="6" width="20.4" height="12" rx="6"/><path d="M7.5 9.8v4.400M5.300 12h4.400"/><circle cx="15" cy="13.300" r="1.100" fill="currentColor"/><circle cx="17.800" cy="10.700" r="1.100" fill="currentColor"/></svg><span>Games</span>';$('tile-music').after(key)
const page=document.createElement('dialog');page.id='gamesBox';page.setAttribute('aria-labelledby','gamesTitle');page.innerHTML='<header class="dialog-head"><h2 id="gamesTitle">Games</h2><button type="button" id="gamesDone">Done</button></header><p class="small">No phone needed to play. Just use your TV remote, and press the Back button to exit a game.</p><p class="small" id="gamesPad" role="status"></p><button type="button" id="padHow">How to pair a controller</button><div id="padPics" hidden><figure><img src="ui/pair-playstation.svg" alt=""><figcaption><b>PlayStation.</b> Start with it off. Hold both buttons until the light flashes quickly.</figcaption></figure><figure><img src="ui/pair-xbox.svg" alt=""><figcaption><b>Xbox.</b> Turn it on, then hold the small button until the Xbox button flashes quickly.</figcaption></figure><p>Then, on this TV: Settings, Remotes &amp; Accessories, Pair accessory. Come back here and press any button on the controller.</p></div><div id="gamesGrid"></div>';document.body.append(page)
// Says here whether a controller paired with this TV reaches the app
const pair5=$('padPics').innerHTML,old5=/FamilyTVApp\/1\b/.test(navigator.userAgent);let pad5=[];window.tvPadSay=now=>{const n=now[0]||'',ps=/PlayStation/.test(n);if(now+''!==pad5+''){pad5=now;if(n){$('padPics').innerHTML='<div id="padTV"></div><p id="padTVSay">Press any button. It lights up here.<small>Hold '+(ps?'Create':'View')+' to finish.</small></p>';padPair($('padTV'),now)}else $('padPics').innerHTML=pair5}
 $('gamesPad').innerHTML=(n?'<i class="padDot ok"></i> <b>'+(now.length>1?'2 controllers connected, for two players.':n+' connected.')+'</b> The arrows move, '+(ps?'✕ picks and ○ goes back':'A picks and B goes back')+'. Holding '+(ps?'Create':'View')+' for a second leaves a game.':'<i class="padDot"></i> One or two PlayStation or Xbox controllers can play here too, without a phone.')+(old5?' <b>For two players, this TV’s app needs its new version once: rnpgv784r4-alt.github.io/family-tv/sony</b>':'');$('padHow').textContent=$('padPics').hidden?n?'Test the controller':'Connect a controller':'Close'};$('padHow').onclick=()=>{$('padPics').hidden=!$('padPics').hidden;tvPadSay(pad5);if(!$('padPics').hidden)$('padPics').scrollIntoView({block:'end'})}
// While the drawing is up, a press only lights up and doesn't work the page below
window.tvPadTest=()=>!!pad5.length&&page.open&&!$('padPics').hidden;let seen5=[],hit5=0;window.tvPadRaw=(q,b,ax)=>{if(!q)seen5=b;if(!$('padTV'))return;padShow($('padTV').children[q],b,ax);const t=b.map(i=>padMark(pad5[q]||'',i)).join(' + ');if(t)$('padTVSay').firstChild.textContent=(pad5.length>1?'Player '+(q+1)+' pressed ':'You pressed ')+t}
// The first app shell takes the two main round buttons for itself and passes them on as OK and b
window.tvPadTap=i=>{if(!$('padTV')||$('padPics').hidden)return;tvPadRaw(0,[...seen5.filter(x=>x!==i),i]);clearTimeout(hit5);hit5=setTimeout(()=>padShow($('padTV').children[0],[]),300)}
tvPadSay(window.tvPadNames||[])
const strip=document.createElement('div');strip.id='gameKeys';strip.hidden=true;document.body.append(strip)
let mine=false,byRemote=false,was=false,drew='',dimT=0
// Laid out like the Games page on the phone: Snowball Crush big at the top with Saturday Soccer beside it, then the shelves
const DAD='Dad’s games',SHELF={[DAD]:[],Cartridges:[],Classics:['bricks','train','paddles','rocks'],'Family photos':['match','slide']}
function games(){
 const grid=$('gamesGrid'),list=tvGames.list,card=(g,big)=>{const b=document.createElement('button');b.type='button';b.innerHTML='<img alt=""'+(g.tint?' style="filter:hue-rotate('+Number(g.tint)+'deg)"':'')+' src="games/art/c-'+(g.art||(g.own?'cart-own':g.id))+'.webp"><strong></strong><small></small>';const pic=g.pv&&tvGames.dad.mine.find(x=>x.id===g.id)?.pic;if(pic){b.firstChild.src=pic;b.firstChild.style.filter='';wearLook(b.firstChild,g.pl)}b.children[1].textContent=g.name;b.children[2].textContent=g.best!==undefined?'Best '+Number(g.best).toLocaleString()+(g.unit?' '+g.unit:''):g.how;b.setAttribute('aria-label',g.name+'. '+g.how)
  if(big){b.className=big;b.children[2].remove();if(big==='big'){b.children[1].remove();b.insertAdjacentHTML('beforeend','<span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.500 20 12 6 20.500z"/></svg>Play</span>')}}
  b.onclick=()=>{mine=byRemote=was=true;if(!powered&&!s.hidden)power(true);tvGames.open(g.id)};return b}
 const snow=list.find(g=>g.id==='snow'),soccer=snow&&list.find(g=>g.id==='soccer'),rest=list.filter(g=>g!==snow&&g!==soccer),named=Object.values(SHELF).flat(),out=[]
 if(snow){const top=document.createElement('div');top.id='gamesTop';top.append(card(snow,'big'));if(soccer)top.append(card(soccer,'side'));else top.style.gridTemplateColumns='1fr';out.push(top)}
 for(const [n,l] of [['Arcade',rest.filter(g=>!named.includes(g.id)&&!/^(cart|dad)-/.test(g.id))],...Object.entries(SHELF).map(([n,l])=>[n,rest.filter(g=>n==='Cartridges'?g.id.startsWith('cart-'):n===DAD?g.id.startsWith('dad-'):l.includes(g.id))])]){if(!l.length&&n!==DAD)continue;const h=document.createElement('h3');h.textContent=n;if(!l.length){const p=document.createElement('p');p.className='small';p.textContent='No games here yet. Add them with your phone: Games, On the TV, Add a game file. Games from your other TVs come over by themselves.';out.push(h,p);continue}const r=document.createElement('div');r.className='grow';r.append(...l.map(g=>card(g)));out.push(h,r)}
 grid.replaceChildren(...out);if(!page.open)page.showModal();page.scrollTop=0;steerTV.show()
}
key.onclick=games;$('gamesDone').onclick=()=>page.close()
window.tvPlays=x=>{byRemote=x};window.tvByRemote=()=>byRemote
// What each button does right now, in the game's own words
function hints(){
 const x=tvGames.state;if(!x||x.busy)return ''
 // With a controller on this TV: its own buttons
 const n=window.tvPadNames?.[0];if(n&&!x.paused){const k=x.keys||{},m=padMaps.of(x.id,!!x.six,k),l=(x.six?['b','a','y','x','l','r','start']:['a','b']).filter(q=>k[q]),named=x.six&&l.some(q=>k[q].length>1&&q!=='start');return l.filter(q=>!named||k[q].length>1).map(q=>'<span><b>'+padMark(n,padMaps.best(m,q,k[q]))+'</b>'+k[q]+'</span>').join('')+'<span><b>Hold '+padMark(n,9)+'</b>Change buttons</span><span><b>Hold '+padMark(n,8)+'</b>Leave</span>'}
 const k=x.keys||{},cart=/^(cart|dad)-/.test(x.id),sp=spare(),out=[],put=(b,t)=>out.push('<span><b>'+b+'</b>'+t+'</span>')
 if(cart&&x.paused){put('OK','Carry on');if(atari())put('▲','New game');put('Back','Leave');return out.join('')}
 const L=k.left&&sp!=='left',R=k.right,U=k.up&&sp!=='up',D=k.down&&sp!=='down',plain=k.left==='Left'&&k.right==='Right'
 if(L&&R&&U&&D)put('▲▼◀▶',x.cross||'Move');else{if(L&&R)plain?put('◀ ▶','Move'):(put('◀',k.left),put('▶',k.right));if(U&&D)put('▲ ▼',k.up==='Up'?'Move':k.up+' / '+k.down);else{if(U)put('▲',k.up);if(D)put('▼',k.down)}}
 if(x.six){put('OK',k.b);put('CH +/−',k.y);put('▶❚❚',k.start);put('Back','Pause or leave');return out.join('')}
 if(k.a)put('OK',k.a.replace(/^Hold to (.)/,(m,c)=>c.toUpperCase())+(k.a.startsWith('Hold')?' (hold)':''))
 // All four arrows are taken in these, so the channel buttons are the second button
 if(k.b&&!sp&&x.id.startsWith('dad-'))put('CH +/−',k.b)
 if(k.b&&sp)put(sp==='down'?'▼':'▲',k.b)
 put('Back',cart?'Pause or leave':'Leave');return out.join('')
}
setInterval(()=>{
 const on=!!tvGames.on;if(!on&&was){strip.hidden=true;drew='';if(mine&&s.hidden&&!document.querySelector('dialog[open]'))games();mine=false}
 was=on;if(!on)return
 const h=byRemote||window.tvPadNames?.length?hints():'';if(h!==drew){drew=h;strip.innerHTML=h;strip.hidden=!h;strip.classList.toggle('low',tvGames.state?.id==='soccer'&&tvGames.state.pause);strip.classList.remove('dim');clearTimeout(dimT);dimT=setTimeout(()=>strip.classList.add('dim'),7000)}
},250)
// Its own remote is always at hand here, so the gold frame is there from the start
setTimeout(()=>{if(s.hidden)steerTV.show()},900)
})()
