// The dial on the phone. Twelve clicks to a full turn. It only says how many clicks were turned; the TV does the rest
(()=>{
const $=id=>document.getElementById(id),STEP=30
let tunes=false,film=false,able=false,angle=0,left=0,last=null,wait=0,owed=0,ac,noise
// The click is made here, so there is no sound file. Phones allow sound only after a first tap somewhere
// Can be switched off in Settings. It stays quiet when the phone is on silent, and never holds up music on the phone
const CLICK='family-tv-click';let clicky=true;try{clicky=localStorage.getItem(CLICK)!=='off'}catch{}
function wake(){if(!clicky)return;try{if(!ac){if(navigator.audioSession)navigator.audioSession.type='ambient';ac=new (window.AudioContext||window.webkitAudioContext)();noise=ac.createBuffer(1,Math.round(ac.sampleRate*.012),ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++){const t=i/ac.sampleRate;d[i]=(Math.random()*2-1)*Math.exp(-t*1100)*.5+Math.sin(t*2*Math.PI*2100)*Math.exp(-t*600)*.4}}if(ac.state!=='running')ac.resume().catch(()=>{})}catch{}}
for(const k of ['click','touchend','pointerup'])addEventListener(k,()=>{if(able)wake()},{capture:true,passive:true})
let rest;function sound(){jog.clicks++;if(ac&&clicky){if(ac.state!=='running')ac.resume().catch(()=>{});/* Hands the speaker back soon after, so music on the phone isn't held up */clearTimeout(rest);rest=setTimeout(()=>ac.suspend().catch(()=>{}),4000);const n=ac.createBufferSource(),g=ac.createGain();g.gain.value=.22;n.buffer=noise;n.connect(g).connect(ac.destination);n.start()}}
// The feel. Android has a buzz command. An iPhone ticks only while a finger works a real switch (learned in Pop The Feed),
// so an invisible one lies over the dial. At each click its middle hops to the other side of the finger, and the iPhone sees it flip
const feel=$('jogFeel'),OFF=70;let side=1,shift=0
// The iPhone starts following 0.2 s into the touch, and only a switch that starts out off flips at its middle, so it is always off to begin with
function hop(x){const r=feel.getBoundingClientRect();shift+=x-side*OFF-(r.left+r.width/2);feel.style.transform='translateX('+shift+'px)';feel.getBoundingClientRect()}
const buzz=()=>{side=-side;navigator.vibrate?.(12)}
const mode=()=>tunes&&$('jogSongs').getAttribute('aria-pressed')==='true'?'songStep':film&&$('jogFilm').getAttribute('aria-pressed')==='true'?'wind':'step'
// Fast turning is sent in small bundles, so the TV only has to open the picture you end on
function flush(){if(owed){const n=owed;owed=0;jog.turn(mode(),n);return true}}
const pace=()=>{wait=flush()?setTimeout(pace,180):0}
function click(d){angle+=d*STEP;$('jogDial').style.setProperty('--turn',angle+'deg');$('jogDial').setAttribute('aria-valuenow',String(angle/STEP));owed+=d;sound();if(!wait)pace()}
const dial=$('jogDial'),aim=e=>{const r=dial.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;return Math.hypot(x,y)<r.width*.1?null:Math.atan2(y,x)*180/Math.PI}
let held=null,from=null
dial.addEventListener('pointerdown',e=>{if(!able||held!==null)return;held=e.pointerId;last=aim(e);left=0;from={x:e.clientX,y:e.clientY,n:jog.clicks,t:Date.now()};dial.classList.add('down');feel.checked=false;side=-1;hop(e.clientX);if(e.pointerType==='mouse'){e.preventDefault();dial.setPointerCapture(e.pointerId)}})
dial.addEventListener('pointermove',e=>{
 if(e.pointerId!==held)return;const a=aim(e)
 if(a!==null&&last!==null){let d=a-last;if(d>180)d-=360;if(d<-180)d+=360;left+=d;while(Math.abs(left)>=STEP*.75){const k=Math.sign(left);left-=k*STEP;click(k);buzz()}}
 if(a!==null)last=a;hop(e.clientX)
})
for(const k of ['pointerup','pointercancel'])addEventListener(k,e=>{if(e.pointerId!==held)return;held=null;last=null;dial.classList.remove('down');setTimeout(()=>{if(held===null)feel.checked=false},60);if(k==='pointerup'&&jog.clicks===from.n&&Date.now()-from.t<600&&Math.hypot(e.clientX-from.x,e.clientY-from.y)<10){sound();jog.clicks--;jog.press()}},true)
dial.onkeydown=e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d&&able){e.preventDefault();click(d)}else if(able&&(e.key==='Enter'||e.key===' ')){e.preventDefault();jog.press()}}
dial.oncontextmenu=e=>e.preventDefault()
// Back and Forward are labels around a real switch, so a tap on them ticks too
for(const [k,d] of [['jogBack',-1],['jogOn',1]])$(k).onchange=()=>{if(!able)return;wake();if(jog.side(d)){sound();jog.clicks--}else click(d);navigator.vibrate?.(12)}
const setMode=x=>{flush();for(const [k,m] of [['jogItems','step'],['jogFilm','wind'],['jogSongs','songStep']])$(k).setAttribute('aria-pressed',String(x===m));note()}
$('jogItems').onclick=()=>setMode('step');$('jogFilm').onclick=()=>setMode('wind');$('jogSongs').onclick=()=>setMode('songStep')
let where=null;const time=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
function note(){$('jogFilm').textContent=mode()==='wind'&&where?time(where.at)+' / '+time(where.len):'In this video';$('jogNote').textContent=mode()==='wind'?(where?time(where.at)+' of '+time(where.len):'Turn to rewind or skip ahead'):mode()==='songStep'?'Turn for the next or previous song':''}
window.jog={clicks:0,get loud(){return noise?Math.max(...noise.getChannelData(0).map(Math.abs))*.22:0},get clicky(){return clicky},set clicky(x){clicky=!!x;try{localStorage.setItem(CLICK,x?'on':'off')}catch{}if(!clicky)ac?.suspend().catch(()=>{});else{wake();sound();jog.clicks--}},turn(){},press(){},side(){return false},tick:()=>{sound();jog.clicks--},show(on,movie,sought){able=on;film=movie;where=sought;$('jogDial').classList.toggle('off',!on);for(const k of ['jogBack','jogOn']){$(k).disabled=!on;$(k).parentNode.classList.toggle('off',!on)}$('jogItems').disabled=!on;$('jogFilm').disabled=!movie;if(!movie&&$('jogFilm').getAttribute('aria-pressed')==='true')setMode('step');note()},songs(on){if(on===tunes)return;tunes=on;$('jogSongs').hidden=!on;$('jogModes').classList.toggle('songsToo',on);if(!on&&$('jogSongs').getAttribute('aria-pressed')==='true')setMode('step')}}
})()
