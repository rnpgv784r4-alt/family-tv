// Lets the phone move a gold frame over the TV's menu, its panels and the time wheels, and choose what's in it.
// Leaves out what needs a finger or a keyboard on the tablet (picking files, typing) and what removes things.
window.steerTV=(()=>{
const css=document.createElement('style');css.textContent='.oneframe :focus-visible:not(.steered){outline:none!important}.steered{outline:4px solid #ffbf4d!important;outline-offset:3px!important;box-shadow:0 0 22px 4px #ffb34499!important}#timeBox .steered,.dialog-head .steered,.channel-choice.steered,#home .steered{outline-offset:1px!important}#home #tile-play.steered,#home .tile.steered{outline:none!important;box-shadow:none!important}#home .tile.steered .tube{outline:4px solid #ffbf4d;outline-offset:8px}';document.head.append(css)
const NOT='#clear,#pl-clear,#pl-add,#phone-forget',spots=new Map();let cur=null,shown=false
const scope=()=>{const open=[...document.querySelectorAll('dialog[open]')];return document.querySelector('#timeBox[open]')||document.querySelector('#playlist[open]')||open.pop()||(s.hidden?$('home'):null)}
const items=w=>[...w.querySelectorAll('button,summary,select,input[type=range],input[type=checkbox],.wheel')].filter(e=>!e.disabled&&!e.matches(NOT)&&e.getClientRects().length&&(e.checkVisibility?.({visibilityProperty:true})??true))
const box=e=>(e.type==='checkbox'?e.closest('label')||e:e).getBoundingClientRect(),frame=e=>e.type==='checkbox'?e.closest('label')||e:e
function mark(e,w){for(const x of document.querySelectorAll('.steered'))x.classList.remove('steered');cur=e;if(!e)return;spots.set(w,{e,n:items(w).indexOf(e)});if(shown){frame(e).classList.add('steered');frame(e).scrollIntoView({block:'nearest',inline:'nearest'})}}
// What the frame is on. Each panel remembers its own place, and a new panel starts at its first real choice, not at Done
function here(){
 const w=scope();if(!w)return cur=null
 const l=items(w);if(cur&&l.includes(cur)&&w.contains(cur))return cur
 const was=spots.get(w),first=w===$('home')?$('tile-play'):w.id==='timeBox'?$('timeSet'):l.find(e=>!e.closest('.dialog-head'))||l[0]
 mark(was&&w===$('home')&&l.includes(was.e)?was.e:first&&l.includes(first)?first:l[0]||null,w);return cur
}
function show(){shown=true;document.documentElement.classList.add('oneframe');const e=here();if(e)mark(e,scope())}
function hide(){shown=false;document.documentElement.classList.remove('oneframe');for(const x of document.querySelectorAll('.steered'))x.classList.remove('steered')}
addEventListener('pointerdown',hide,true)
new MutationObserver(()=>{if(!s.hidden&&!scope())hide()}).observe(s,{attributes:true,attributeFilter:['hidden']})
function slideIt(e,d){const a=+e.min||0,b=e.max===''?100:+e.max,k=+e.step||1;const x=Math.max(a,Math.min(b,Math.round((+e.value+d*Math.max(k,(b-a)/20))/k)*k));if(x===+e.value)return;e.value=x;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}
function pick(e,d){const n=Math.max(0,Math.min(e.options.length-1,e.selectedIndex+d));if(n===e.selectedIndex)return;e.selectedIndex=n;e.dispatchEvent(new Event('change',{bubbles:true}))}
function wind(e,d){e.scrollTop=Math.round(e.scrollTop/44+d)*44}
function toward(dir){
 const e=here(),w=scope(),a=box(e),flat=dir==='left'||dir==='right',sign=dir==='left'||dir==='up'?-1:1;let best=null,least=1/0
 for(const x of items(w)){if(x===e)continue;const b=box(x)
  const ahead=flat?(sign>0?b.left-a.right:a.left-b.right):(sign>0?b.top-a.bottom:a.top-b.bottom);if(ahead<-4)continue
  const off=flat?Math.max(0,b.top-a.bottom,a.top-b.bottom):Math.max(0,b.left-a.right,a.left-b.right);if(flat&&off>0)continue
  const mid=flat?Math.abs(b.top+b.bottom-a.top-a.bottom)/2:Math.abs(b.left+b.right-a.left-a.right)/2,far=Math.max(0,ahead)+off*2+mid*.3;if(far<least){least=far;best=x}}
 if(best)mark(best,w)
}
// The dial goes through everything in order. On a wheel it winds the wheel, and on a slider or list the side keys change it
function move(o){
 if(!shown){show();return}
 const e=here();if(!e)return
 if(o.turn){const n=Math.max(-50,Math.min(50,Math.trunc(o.turn)||0));if(e.matches('.wheel'))return wind(e,n);const w=scope(),l=items(w);mark(l[Math.max(0,Math.min(l.length-1,l.indexOf(e)+n))],w);return}
 const d={left:-1,right:1}[o.go]
 if(d&&e.type==='range')return slideIt(e,d);if(d&&e.tagName==='SELECT')return pick(e,d);if(e.matches('.wheel')&&!d)return wind(e,o.go==='up'?-1:1)
 if(['left','right','up','down'].includes(o.go))toward(o.go)
}
function choose(){
 if(!shown){show();return};const e=here();if(!e)return
 if(e.matches('.wheel'))$('timeSet').click();else if(e.type!=='range'&&e.tagName!=='SELECT')e.click()
 if(scope())show();else hide()
}
// Home closes whatever is open and shows the frame on the main menu
function home(){for(let i=0;i<4;i++){const w=scope();if(!w||w===$('home'))break;w.close()}if(!s.hidden)$('exit').onclick();show()}
function words(e){
 if(!e)return ''
 if(e.matches('.wheel')){const n=e.querySelector('[aria-selected=true]');return e.getAttribute('aria-label')+': '+(n?.textContent||'')}
 if(e.id==='tile-play')return 'Watch '+$('play-name').textContent
 if(e.type==='range')return (e.getAttribute('aria-label')||e.closest('label')?.textContent||'').trim()+': '+e.value
 if(e.tagName==='SELECT')return (e.getAttribute('aria-label')||'')+': '+(e.selectedOptions[0]?.textContent||'')
 if(e.type==='checkbox')return e.closest('label').textContent.trim()+': '+(e.checked?'on':'off')
 if(e.querySelector('.channel-caption strong'))return e.querySelector('.channel-caption strong').textContent
 const by=e.getAttribute('aria-describedby'),t=e.innerText.replace(/^[＋\s]+/,'').replace(/\s+/g,' ').trim();return (by&&$(by)?$(by).textContent+': ':'')+t
}
return {move,choose,home,show,get state(){const w=scope();if(!w)return null;const e=here(),k=e?.type==='range'||e?.tagName==='SELECT'?'side':e?.matches('.wheel')?'wheel':'';return {on:words(e).slice(0,70),where:w===$('home')?'Main menu':w.querySelector('h2')?.textContent||'',kind:k,add:w===$('home-panel')&&!$('panel-add').hidden,frame:shown}}}
})()
