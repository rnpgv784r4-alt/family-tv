// The big screen. It runs in a television's own browser, and those are old: only plain, older JavaScript in this file.
// The tablet decides what plays. Each file arrives here whole before it starts, straight from the tablet, so a slow moment on the Wi-Fi can't stop a video halfway.
(function(){
var $=function(id){return document.getElementById(id)},film=$('film'),photo=$('photo')
var LETTERS='ABCDEFGHJKMNPQRSTUVWXYZ23456789',KEY='family-tv-big-code',MOST=420e6
var code='',line=null,peer=null,retry=0,wanted=null,files={},mimes={},unfeed=null,startT=0,order=[],taking=null,shown=null,shownN=0,url='',checks={},started=false,sayT=0,quiet=false
try{code=localStorage.getItem(KEY)||''}catch(e){}
if(!/^[A-Z2-9]{8}$/.test(code)){var r=crypto.getRandomValues(new Uint8Array(8));code='';for(var i=0;i<8;i++)code+=LETTERS[r[i]%LETTERS.length];try{localStorage.setItem(KEY,code)}catch(e){}}
function say(t,keep){clearTimeout(sayT);$('say').textContent=t;$('say').hidden=!t;if(t&&!keep)sayT=setTimeout(function(){$('say').hidden=true},4000)}
function note(t){$('note').textContent=t;$('note').hidden=!t}
function tell(o){if(line&&line.open)try{line.send(JSON.stringify(o))}catch(e){}}

// --- Feeding a video. An LG won't play a finished file from memory, but it takes the same video in small pieces, like streaming.
// The whole file is already here, so the pieces never run out
function feed(el,blob,mime,from,fail){
 var ms=new MediaSource(),u=URL.createObjectURL(ms),sb=null,at=0,reading=false,over=false,t=0,placed=false,why=function(x){if(!over){stop();fail(x)}}
 function stop(){over=true;clearInterval(t);URL.revokeObjectURL(u)}
 function ahead(){var b=el.buffered,p=Math.max(el.currentTime,placed?0:from||0);for(var i=0;i<b.length;i++)if(b.start(i)<=p+.3&&b.end(i)>p)return b.end(i)-p;return b.length?(b.end(b.length-1)>p?0:b.end(b.length-1)-p):0}
 function more(){
  if(over||!sb||sb.updating||reading||ms.readyState!=='open')return
  var b=el.buffered;if(b.length){if(!placed&&(!from||b.end(b.length-1)>from+.1)){placed=true;if(from)el.currentTime=from}if(el.currentTime<b.start(0)&&b.start(0)<1)el.currentTime=b.start(0)+.01}
  if(at>=blob.size){try{ms.endOfStream()}catch(e){}return}
  if(ahead()>20)return
  reading=true;var n=Math.min(blob.size,at+524288),r=new FileReader();r.onerror=function(){why('read')};r.onload=function(){reading=false;if(over)return;try{sb.appendBuffer(r.result);at=n}catch(e){
   if(e.name==='QuotaExceededError'&&el.currentTime>4){try{sb.remove(0,el.currentTime-2)}catch(x){}}else if(e.name!=='QuotaExceededError')why(e.name)}};r.readAsArrayBuffer(blob.slice(at,n))
 }
 ms.addEventListener('sourceopen',function(){if(sb||over)return;try{sb=ms.addSourceBuffer(mime)}catch(e){return why('format '+mime)}sb.addEventListener('updateend',more);sb.addEventListener('error',function(){why('data')});more();t=setInterval(more,250)})
 el.src=u;return stop
}
// --- Can this television do it? A two-second clip, handed over the same way the real videos are
function tryClip(name,mime){return fetch(name).then(function(r){return r.blob()}).then(function(b){return new Promise(function(done){
 if(!window.MediaSource)return done('no');if(!MediaSource.isTypeSupported(mime))return done('no')
 var e=document.createElement('video'),stop,end=function(x){clearTimeout(t);clearInterval(w);e.onerror=null;if(stop)stop();e.pause();e.removeAttribute('src');e.load();if(e.parentNode)e.parentNode.removeChild(e);setTimeout(function(){done(x)},150)},t=setTimeout(function(){end('no answer')},9000),w=setInterval(function(){if(e.currentTime>.3)end('yes')},100)
 e.style.cssText='position:fixed;right:0;bottom:0;width:2px;height:2px';document.body.appendChild(e)
 e.onerror=function(){end('no, code '+(e.error?e.error.code:0))};stop=feed(e,b,mime,0,function(x){end('no, '+x)});var p=e.play();if(p)p.catch(function(x){if(x.name==='NotAllowedError')end('sound blocked')})
})}).catch(function(){return 'not loaded'})}
function showChecks(){var m=/(?:Chrome|Chromium)\/(\d+)/.exec(navigator.userAgent),l=['Browser '+(m?m[1]:'unknown'),'Direct link: '+(checks.link?'yes':'no')];if(checks.clip)l.push('Videos: '+checks.clip);if(checks.iphone)l.push('iPhone’s newer videos: '+checks.iphone);$('checks').textContent=l.join('   ·   ')}
checks.link=!!(window.RTCPeerConnection&&window.Peer);showChecks()

// --- Waiting for the tablet. The introducer only learns the code; the files go straight from tablet to television
function options(){var o={debug:0,config:{iceServers:[{urls:['stun:stun.cloudflare.com:3478']}]}},x=window.FAMILY_TV_HELPER||{};for(var k in x)o[k]=x[k];return o}
function ring(){
 clearTimeout(retry);if(peer&&!peer.destroyed){if(peer.open)return;peer.destroy()}
 var p=peer=new Peer('family-tv-big-'+code,options())
 p.on('open',function(){note(line?'':'Waiting for the tablet…')})
 p.on('connection',function(c){c.on('open',function(){take(c)})})
 p.on('disconnected',function(){if(p===peer){retry=setTimeout(ring,4000)}})
 p.on('error',function(e){if(p!==peer||e.type==='peer-unavailable'||e.type==='webrtc')return;if(!line)note(e.type==='unavailable-id'?'Almost ready. Trying again…':'No internet right now. Trying again…');clearTimeout(retry);retry=setTimeout(ring,6000)})
}
function take(c){
 var old=line;line=c;if(old&&old!==c)try{old.close()}catch(e){}
 taking=null;c.on('data',function(d){if(c!==line)return;c.used=Date.now();typeof d==='string'?words(d):bytes(d)});c.on('close',function(){gone(c)});c.on('error',function(){gone(c)})
 c.used=Date.now();clearInterval(c.watch);c.watch=setInterval(function(){if(c!==line)return clearInterval(c.watch);if(Date.now()-c.used>20000)gone(c)},4000)
 var have=[];for(var k in files)have.push(k)
 tell({t:'hi',have:have,checks:checks,agent:navigator.userAgent.slice(0,200)});note('Connected.');try{localStorage.setItem('family-tv-big-met','1')}catch(e){}
}
function gone(c){if(c!==line)return;line=null;taking=null;clearInterval(c.watch);try{c.close()}catch(e){}wanted=null;if(shown===null)home();else say('Waiting for the tablet…',true)}
function words(d){
 var o;try{o=JSON.parse(d)}catch(e){return}
 if(o.t==='show'){wanted=o;tidy();show()}
 else if(o.t==='file')taking={k:o.k,size:o.size,type:o.type,mime:o.mime||'',got:0,parts:[],small:[],held:0,from:Date.now(),said:0}
 else if(o.t==='cut'){taking=null}
 else if(o.t==='end'){
  var f=taking;taking=null;if(!f||f.k!==o.k||f.got!==f.size)return tell({t:'again',k:o.k})
  files[f.k]=new Blob(f.parts.concat(f.small),{type:f.type});mimes[f.k]=f.mime;order.push(f.k);tidy();tell({t:'got',k:f.k,ms:Date.now()-f.from});show()
 }else if(o.t==='bye'){wanted=null;clear();home()}
}
function bytes(b){var f=taking;if(!f)return;f.got+=b.byteLength;if(f.got>f.size){taking=null;return}f.small.push(b);f.held+=b.byteLength;if(f.held>4e6){f.parts.push(new Blob(f.small));f.small=[];f.held=0}
 if(wanted&&f.k===wanted.k&&shown!==f.k&&Date.now()-f.said>400&&Date.now()-f.from>1200){f.said=Date.now();say('Loading… '+Math.floor(f.got/f.size*100)+'%',true)}}
// Keeps what's on now and what's next. Older files go first when they take too much memory
function tidy(){
 var keep={},n=0,k;if(wanted){keep[wanted.k]=1;(wanted.next||[]).forEach(function(x){keep[x]=1})}if(shown!==null)keep[shown]=1
 for(k in files)n+=files[k].size
 var l=order.slice();for(var i=0;i<l.length&&(n>MOST/2||l.length-i>12);i++)if(!keep[l[i]]&&files[l[i]]){n-=files[l[i]].size;tell({t:'dropped',k:l[i]});delete files[l[i]];order.splice(order.indexOf(l[i]),1)}
}

// --- Showing
function home(){$('home').hidden=false;$('show').hidden=true;say('')}
function clear(){clearTimeout(startT);if(unfeed){unfeed();unfeed=null}film.onerror=null;film.pause();film.removeAttribute('src');film.load();photo.removeAttribute('src');$('back').style.backgroundImage='';if(url)URL.revokeObjectURL(url);url='';shown=null}
function loud(){var o=wanted||{};film.muted=quiet||!o.vol;film.volume=Math.max(0,Math.min(1,o.vol||0))}
function show(){
 var o=wanted;if(!o)return
 if(o.off||o.k===null){clear();$('home').hidden=true;$('show').hidden=false;say(o.off?'':o.why||'',true);return}
 loud()
 if(shown===o.k&&shownN===o.n){if(o.movie){if(o.paused)film.pause();else if(film.paused&&!film.ended)play()}return}
 var b=files[o.k];if(!b)return
 clear();shown=o.k;shownN=o.n;$('home').hidden=true;$('show').hidden=false;say('');url=URL.createObjectURL(b);film.hidden=!o.movie;photo.hidden=!!o.movie;$('back').hidden=!!o.movie
 var bad=function(x){if(shown!==o.k||shownN!==o.n||failed)return;failed=true;clearTimeout(startT);x=typeof x==='string'?x:film.error?'code '+film.error.code+' '+(film.error.message||'').slice(0,80):'';tell({t:'bad',k:o.k,why:x});say('This television can’t play this one.'+(x?' ('+x+')':''),true)},failed=false
 if(o.movie){
  film.onerror=bad;var said=false;film.ontimeupdate=function(){if(!said&&shown===o.k&&film.currentTime>(o.from||0)+.05){said=true;clearTimeout(startT);tell({t:'shown',k:o.k,n:o.n})}}
  startT=setTimeout(function(){if(!said&&!(wanted&&wanted.paused)&&!quiet)bad('it didn’t start')},20000)
  if(mimes[o.k]){URL.revokeObjectURL(url);url='';unfeed=feed(film,b,mimes[o.k],o.from||0,bad)}else{film.onloadedmetadata=function(){if(o.from)film.currentTime=o.from};film.src=url}
  loud();if(!o.paused)play()}
 else{photo.onerror=bad;photo.onload=function(){tell({t:'shown',k:o.k,n:o.n})};photo.src=url;$('back').style.backgroundImage='url("'+url+'")'}
}
function play(){var p=film.play();if(p)p.catch(function(e){if(e.name==='NotAllowedError'&&!quiet){quiet=true;loud();say('Press OK on the remote for sound',true);film.play().catch(function(){})}})}
function over(){var o=wanted;if(!o||shown!==o.k)return;if(o.loop){if(mimes[o.k]){shownN=-1;show()}else{film.currentTime=o.from||0;play()}}else tell({t:'done',k:o.k,n:o.n})}
film.onended=over
setInterval(function(){var o=wanted;if(o&&o.to&&shown===o.k&&!film.paused&&!film.seeking&&film.currentTime>=o.to-.04){if(!o.loop)film.pause();over()}},50)
setInterval(function(){tell({t:'here',k:shown,at:Math.round(film.currentTime*10)/10,quiet:quiet})},3000)

function full(){try{var f=document.documentElement.requestFullscreen;if(f&&!document.fullscreenElement)f.call(document.documentElement).catch(function(){})}catch(e){}}
function start(){
 if(quiet){quiet=false;loud();say('')}
 if(started){full();return}started=true;$('go').hidden=true;full()
 $('help').textContent='On your phone, open the Family TV remote: Settings, Big TV. Type this code:'
 $('code').textContent=code.slice(0,4)+' '+code.slice(4);$('code').hidden=false;note('Checking this television…')
 tryClip('check.mp4','video/mp4; codecs="avc1.64001e,mp4a.40.2"').then(function(x){checks.clip=x;showChecks();return tryClip('check-iphone.mp4','video/mp4; codecs="hvc1.1.6.L63.90,mp4a.40.2"')}).then(function(x){checks.iphone=x;showChecks();if(checks.link){note('Getting ready…');ring()}else note('This television’s browser can’t make a direct link.')})
}
$('go').onclick=start;
// Once a tablet has been here, the page gets going by itself when it's opened again
try{if(localStorage.getItem('family-tv-big-met'))setTimeout(start,1500)}catch(e){}
document.addEventListener('click',function(){if(started)start()});document.addEventListener('keydown',function(e){if(started&&(e.key==='Enter'||e.keyCode===13))start()});$('go').focus()
window.bigScreen={get code(){return code},get line(){return !!line},get shown(){return shown},get wanted(){return wanted},get checks(){return checks},get have(){return order},film:film}
})()
