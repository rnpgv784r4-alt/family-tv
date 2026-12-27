// The time dial, used by the TV and the phone app: wind three wheels or type a time, then tap Set.
// timeDial(title, time now, time to start from, done). Times are "HH:MM", and "" means no time.
(()=>{
const box=document.createElement('dialog');box.id='timeBox';box.setAttribute('aria-labelledby','timeTitle')
box.innerHTML=`<h2 id="timeTitle"></h2><div class="dial"><div class="wheels"><div class="wheel" id="wheelH" role="listbox" aria-label="Hour" tabindex="0"></div><b>:</b><div class="wheel" id="wheelM" role="listbox" aria-label="Minute" tabindex="0"></div><div class="wheel" id="wheelP" role="listbox" aria-label="AM or PM" tabindex="0"></div></div>
<div class="side"><label for="timeType">Or type it</label><input id="timeType" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="10" placeholder="7:30 pm" enterkeyhint="done"><p id="timeBad" role="status"></p><button type="button" id="timeSet"></button><div class="two"><button type="button" id="timeNone">No time</button><button type="button" id="timeCancel">Cancel</button></div></div></div>`
const css=document.createElement('style');css.textContent=`
#timeBox{width:min(420px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;box-sizing:border-box;margin:auto;border:1px solid #6e5737;border-radius:20px;background:#24211f;color:#f1e7d2;padding:18px 20px}#timeBox::backdrop{background:#000a}#timeBox h2{margin:0 0 12px;font-size:21px}#timeBox label{display:block;margin:12px 0 6px;font-size:15px}
.wheels{position:relative;display:flex;align-items:center;justify-content:center;gap:4px;background:#141312;border-radius:14px}.wheels::before{content:'';position:absolute;left:8px;right:8px;top:88px;height:44px;border-radius:10px;background:#c6a06433;border:1px solid #c6a064;pointer-events:none;box-sizing:border-box}.wheels b{font-size:24px}
.wheel{height:220px;flex:1;overflow-y:scroll;overscroll-behavior:contain;touch-action:pan-y;scroll-snap-type:y mandatory;scrollbar-width:none;-webkit-mask:linear-gradient(#0003,#000 45%,#000 55%,#0003);mask:linear-gradient(#0003,#000 45%,#000 55%,#0003)}.wheel::-webkit-scrollbar{display:none}.wheel::before,.wheel::after{content:'';display:block;height:88px}.wheel div{height:44px;line-height:44px;text-align:center;font-size:24px;scroll-snap-align:center;cursor:pointer}
#timeType{width:100%;box-sizing:border-box;min-height:48px;font:inherit;font-size:19px;border-radius:10px;border:1px solid #6e5737;background:#141312;color:#f1e7d2;padding:8px 12px}#timeBad{min-height:20px;margin:6px 0;font-size:15px;color:#ffb344}
#timeBox button{width:100%;min-height:48px;margin:0;border:1px solid #6e5737;border-radius:14px;background:#2b2826;color:#f1e7d2;font:inherit;font-size:17px;cursor:pointer}#timeBox #timeSet{min-height:56px;background:linear-gradient(#dcc08a,#a98246);color:#231a0e;font-size:20px;font-weight:700}#timeBox .two{display:flex;gap:12px;margin-top:10px}
@media (orientation:landscape) and (max-height:700px){#timeBox{width:min(720px,calc(100vw - 80px))}#timeBox .dial{display:grid;grid-template-columns:1fr 1fr;gap:22px;align-items:center}#timeBox label{margin-top:0}}`
document.head.append(css);document.body.append(box)
const $=id=>document.getElementById(id),ROW=44,wheels={H:[12,1,2,3,4,5,6,7,8,9,10,11],M:Array.from({length:60},(_,i)=>String(i).padStart(2,'0')),P:['AM','PM']},spot={H:0,M:0,P:0}
const said=t=>{const [h,m]=t.split(':');return (h%12||12)+':'+m+(h<12?' AM':' PM')}
const dialed=()=>String(spot.H+spot.P*12).padStart(2,'0')+':'+wheels.M[spot.M]
function read(text){
 const m=/^\s*(\d{1,2})(?:[:.\s]?(\d{2}))?\s*([ap])?\.?\s*(?:m\.?)?\s*$/i.exec(text);if(!m)return ''
 let h=+m[1],n=+(m[2]||0);if(h>23||n>59)return ''
 if(m[3]){if(h<1||h>12)return '';h=h%12+(m[3].toLowerCase()==='p'?12:0)}else if(h>0&&h<=12)h=h%12+spot.P*12
 return String(h).padStart(2,'0')+':'+String(n).padStart(2,'0')
}
let done=()=>{},steer=0
function mark(){$('timeSet').textContent='Set '+said(dialed());for(const k in wheels)[...$('wheel'+k).children].forEach((d,i)=>d.setAttribute('aria-selected',String(i===spot[k])))}
function turnTo(t,smooth){const [h,m]=t.split(':').map(Number);Object.assign(spot,{H:h%12,M:m,P:h<12?0:1});for(const k in wheels)$('wheel'+k).scrollTo({top:spot[k]*ROW,behavior:smooth?'smooth':'instant'});mark()}
const at=k=>Math.max(0,Math.min(wheels[k].length-1,Math.round($('wheel'+k).scrollTop/ROW)))
for(const k in wheels){
 const w=$('wheel'+k),go=i=>{steer=0;w.scrollTo({top:Math.max(0,Math.min(wheels[k].length-1,i))*ROW,behavior:'smooth'})}
 w.append(...wheels[k].map((x,i)=>{const d=document.createElement('div');d.textContent=x;d.setAttribute('role','option');d.onclick=()=>go(i);return d}))
 w.onpointerdown=()=>{steer=0;$('timeType').blur()}
 w.onscroll=()=>{if(Date.now()<steer)return;const i=at(k);if(i!==spot[k]){spot[k]=i;$('timeType').value='';$('timeBad').textContent='';mark()}}
 w.onkeydown=e=>{const d={ArrowDown:1,ArrowUp:-1}[e.key];if(d){e.preventDefault();go(spot[k]+d)}}
}
// The TV's knobs work as arrow keys, so keep keys inside the dial while it is open
box.addEventListener('keydown',e=>e.stopPropagation())
$('timeType').oninput=()=>{const t=read($('timeType').value);$('timeBad').textContent='';if(t){steer=Date.now()+900;turnTo(t,true)}}
const end=t=>{box.close();done(t)}
$('timeSet').onclick=()=>{
 const text=$('timeType').value.trim();if(!text&&Date.now()>steer)for(const k in wheels)spot[k]=at(k)
 const t=text?read(text):dialed();if(!t){$('timeBad').textContent='Type a time like 7:30 pm.';return}end(t)
}
$('timeType').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('timeSet').click()}}
$('timeNone').onclick=()=>end('');$('timeCancel').onclick=()=>box.close()
window.timeDial=(title,now,first,then)=>{done=then;$('timeTitle').textContent=title;$('timeType').value='';$('timeBad').textContent='';steer=Date.now()+300;box.showModal();turnTo(now||first);$('timeSet').focus({preventScroll:true})}
timeDial.said=said;Object.defineProperty(timeDial,'open',{get:()=>box.open})
})()
