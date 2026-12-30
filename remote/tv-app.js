// Only for the Family TV app on a television (Google TV): its own remote control, and Family TV as the screen saver.
// tvKey is called by the app for every button. On a menu the arrows move the gold frame; while pictures are on they go back and forth
(()=>{
const app=window.FamilyTVApp,saver=location.hash==='#saver',open=()=>[...document.querySelectorAll('dialog[open]')].pop()
const GAME={ok:'a',b:'b',play:'pause',left:'left',right:'right',up:'up',down:'down'}
window.tvKey=(k,d,again)=>{
 if(window.tvGames?.on){if(k==='back'){if(d&&!again)tvGames.close()}else if(GAME[k]&&!again)tvGames.key(GAME[k],d);return}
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
// Pictures, or a game: then the television's own screen saver has to wait
window.tvBusy=()=>!s.hidden&&powered||!!window.tvGames?.on
// Put away on purpose, so it doesn't count as a crash
window.tvAway=()=>{try{localStorage.setItem('family-tv-bye',Date.now())}catch{}}
// The screen saver starts with the pictures, without sound. The phone can switch the sound on
if(saver)Promise.resolve(remembered).then(()=>setTimeout(()=>{if(s.hidden)startChannel(Math.max(0,Math.min(at,list.length+scenes.length-1)));if(!v.muted)$('mute').onclick()},300))
if(!app)return
document.documentElement.classList.add('tvapp')
const box=document.createElement('div');box.innerHTML='<h3>Screen saver</h3><p class="small">Family TV can start by itself when this television is left alone, without sound.</p><button type="button" id="saverGo"></button><p class="small" id="saverNote" role="status"></p>';$('panel-settings').insertBefore(box,$('panel-settings').querySelector('h3'))
const paint=()=>{const [on,busy,...n]=app.saver().split('|');$('saverGo').textContent=on==='on'?'Use the TV’s own screen saver again':'Make Family TV the screen saver';$('saverGo').disabled=!!busy;$('saverNote').textContent=n.join('|')||(on==='on'?'Family TV is the screen saver.':'')}
$('saverGo').onclick=()=>{app.setSaver(!app.saver().startsWith('on'));paint()};setInterval(()=>{if(!$('panel-settings').hidden&&$('home-panel').open)paint()},700);paint()
// Its own remote is always at hand here, so the gold frame is there from the start
setTimeout(()=>{if(s.hidden)steerTV.show()},900)
})()
