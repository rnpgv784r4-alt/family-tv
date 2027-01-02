// Practice: the app as a brand-new phone sees it. It opens with ?try, and everything it remembers stays in this page and is gone afterwards, so the real remote is never touched
(()=>{
if(!/[?&]try\b/.test(location.search))return
window.practice=true;const m=new Map(),P=Storage.prototype
P.getItem=k=>m.has(String(k))?m.get(String(k)):null;P.setItem=(k,v)=>{m.set(String(k),String(v))};P.removeItem=k=>{m.delete(String(k))};P.clear=()=>m.clear()
const open=IDBFactory.prototype.open;IDBFactory.prototype.open=function(n,...v){return open.call(this,'practice-'+n,...v)}
if(window.CacheStorage){const box=CacheStorage.prototype.open;CacheStorage.prototype.open=function(n){return box.call(this,'practice-'+n)}}
const code='K7WM 4RXP',$=id=>document.getElementById(id);let pics=[],at=0,clock=0
window.practiceTV={code,
 // The pretend TV: what the real one would show at this step
 draw(step){setTimeout(()=>{const on=['done','play','play2'].includes(step);$('statusText').textContent=on?'Connected':'Not connected';$('status').classList.toggle('demo',on)});let b=$('tryTV');if(!b){b=document.createElement('div');b.id='tryTV';$('hello').before(b)}
  const on={code:'<div class="tryCode"><small>Already have the app on your phone? Type</small><b>'+code+'</b></div>',done:'<img src="try-tv.webp" alt="Family TV’s home screen">',play:''}[step];b.hidden=on===undefined;if(on===undefined)return
  b.innerHTML='<p>Pretend TV</p><div class="tryGlass">'+on+'</div>';if(step==='play')this.next()},
 pick(then){const f=document.createElement('input');f.type='file';f.multiple=true;f.accept='image/*,video/*';f.onchange=()=>{for(const p of pics)URL.revokeObjectURL(p.u);pics=[...f.files].slice(0,30).map(x=>({u:URL.createObjectURL(x),v:x.type.startsWith('video/')}));at=0;if(pics.length)then()};f.click()},
 next(){clearTimeout(clock);const g=document.querySelector('#tryTV .tryGlass'),p=pics[at++%pics.length];if(!g||!p)return;const e=document.createElement(p.v?'video':'img');if(p.v){e.muted=true;e.playsInline=true;e.autoplay=true;e.onended=()=>this.next()}else e.alt='';e.src=p.u;e.onerror=()=>{clock=setTimeout(()=>this.next(),900)};g.replaceChildren(e);clock=setTimeout(()=>this.next(),p.v?15e3:4e3)}}
document.addEventListener('DOMContentLoaded',()=>{const b=document.createElement('div');b.id='tryBar';b.innerHTML='<span><b>Practice</b> Your real TV isn’t touched</span><button type="button">Start over</button><button type="button">Leave</button>';const [again,out]=b.querySelectorAll('button');again.onclick=()=>location.reload();out.onclick=()=>location.replace('./');document.body.prepend(b);document.body.classList.add('practice')})
})()
