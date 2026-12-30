// The big screen. It runs in a television's own browser, and those are old: only plain, older JavaScript in this file.
// The tablet decides what plays. Each file arrives here whole before it starts, straight from the tablet, so a slow moment on the Wi-Fi can't stop a video halfway.
(function(){
var $=function(id){return document.getElementById(id)},film=$('film'),photo=$('photo')
var LETTERS='ABCDEFGHJKMNPQRSTUVWXYZ23456789',KEY='family-tv-big-code',MOST=420e6
var code='',line=null,peer=null,retry=0,wanted=null,files={},mimes={},cuts={},unfeed=null,startT=0,order=[],taking=null,shown=null,shownN=0,url='',checks={},started=false,sayT=0,quiet=false
try{code=localStorage.getItem(KEY)||''}catch(e){}
if(!/^[A-Z2-9]{8}$/.test(code)){var r=crypto.getRandomValues(new Uint8Array(8));code='';for(var i=0;i<8;i++)code+=LETTERS[r[i]%LETTERS.length];try{localStorage.setItem(KEY,code)}catch(e){}}
function say(t,keep){clearTimeout(sayT);$('say').textContent=t;$('say').hidden=!t;if(t&&!keep)sayT=setTimeout(function(){$('say').hidden=true},4000)}
function note(t){$('note').textContent=t;$('note').hidden=!t}
function tell(o){if(line&&line.open)try{line.send(JSON.stringify(o))}catch(e){}}

// --- Feeding a video. An LG won't play a finished file from memory, but it takes the same video in small pieces, like streaming.
// Picture and sound can come as two separate files, which is what televisions expect. Everything is already here, so the pieces never run out
function feed(el,blobs,mimes,from,fail){
 var ms=new MediaSource(),u=URL.createObjectURL(ms),lanes=[],over=false,t=0,placed=false,ended=false
 function why(x){if(!over){stop();fail(x)}}
 function stop(){over=true;clearInterval(t);URL.revokeObjectURL(u)}
 function ahead(sb){var b=sb.buffered,p=Math.max(el.currentTime,placed?0:from||0);if(!b.length)return 0;for(var i=0;i<b.length;i++)if(b.start(i)<=p+.3&&b.end(i)>p)return b.end(i)-p;var z=b.end(b.length-1);return z>p?0:z-p}
 function more(){
  if(over||!lanes.length)return
  var b=el.buffered;if(b.length){if(!placed&&(!from||b.end(b.length-1)>from+.1)){placed=true;if(from)el.currentTime=from}if(el.currentTime<b.start(0)&&b.start(0)<1)el.currentTime=b.start(0)+.01}
  var left=0;lanes.forEach(function(l){if(l.at<l.blob.size||l.sb.updating||l.reading)left++;fill(l)})
  if(!left&&!ended&&ms.readyState==='open'){ended=true;try{ms.endOfStream()}catch(e){}}
 }
 function fill(l){
  if(l.sb.updating||l.reading||l.at>=l.blob.size||ms.readyState!=='open'||ahead(l.sb)>20)return
  l.reading=true;var n=Math.min(l.blob.size,l.at+524288),r=new FileReader();r.onerror=function(){why('read')}
  r.onload=function(){l.reading=false;if(over)return;try{l.sb.appendBuffer(r.result);l.at=n}catch(e){if(e.name==='QuotaExceededError'){if(el.currentTime>4)try{l.sb.remove(0,el.currentTime-2)}catch(x){}}else why('add '+e.name)}}
  r.readAsArrayBuffer(l.blob.slice(l.at,n))
 }
 ms.addEventListener('sourceopen',function(){if(lanes.length||over)return
  try{lanes=mimes.map(function(m,i){var sb=ms.addSourceBuffer(m);sb.addEventListener('updateend',more);sb.addEventListener('error',function(){why('data '+m)});return {sb:sb,blob:blobs[i],at:0,reading:false}})}catch(e){lanes=[];return why('format '+mimes.join(' + '))}
  more();t=setInterval(more,250)})
 el.src=u;return stop
}
// --- What can this television do? Short clips, handed over in different ways. The first way that works is used for the real videos
var V='video/mp4; codecs="avc1.4d401f"',A='audio/mp4; codecs="mp4a.40.2"',AV='video/mp4; codecs="avc1.4d401f,mp4a.40.2"',H='video/mp4; codecs="hvc1.1.6.L63.90"'
var WAYS=[['two','Two streams',['check-v.mp4','check-a.mp4'],[V,A]],['one','One stream',['check-av.mp4'],[AV]],['hevc','iPhone’s newer videos',['check-h.mp4','check-a.mp4'],[H,A]],['picture','Picture only',['check-v.mp4'],[V]],['file','File in memory',['check.mp4'],null],['web','File from a website','check.mp4',null],['live','Live picture','live',null]]
function get(n){return fetch(n).then(function(r){if(!r.ok)throw 0;return r.blob()})}
// A live picture, sent from this page to itself
function tryLive(){return new Promise(function(done){
 var a=new RTCPeerConnection(),z=new RTCPeerConnection(),k=document.createElement('canvas'),g=k.getContext('2d'),n=0,e=document.createElement('video'),over=false,end=function(x){if(over)return;over=true;clearInterval(d);clearTimeout(t);a.close();z.close();if(e.parentNode)e.parentNode.removeChild(e);done(x)},t=setTimeout(function(){end('no answer')},9000)
 k.width=320;k.height=180;var d=setInterval(function(){g.fillStyle=n%2?'#c33':'#36c';g.fillRect(0,0,320,180);n++;if(e.currentTime>.5&&e.videoWidth)end('yes')},60)
 e.muted=true;e.style.cssText='position:fixed;right:4vw;bottom:4vh;width:24vw;height:13.5vw;background:#000';document.body.appendChild(e)
 if(!k.captureStream)return end('no');a.onicecandidate=function(x){if(x.candidate)z.addIceCandidate(x.candidate)};z.onicecandidate=function(x){if(x.candidate)a.addIceCandidate(x.candidate)};z.ontrack=function(x){e.srcObject=x.streams[0]||new MediaStream([x.track]);e.play().catch(function(){})}
 var st=k.captureStream(15);st.getTracks().forEach(function(q){a.addTrack(q,st)})
 a.createOffer().then(function(o){return a.setLocalDescription(o)}).then(function(){return z.setRemoteDescription(a.localDescription)}).then(function(){return z.createAnswer()}).then(function(o){return z.setLocalDescription(o)}).then(function(){return a.setRemoteDescription(z.localDescription)}).catch(function(x){end('no, '+x.name)})
}).catch(function(){return 'no'})}
function tryWay(w){if(w[0]==='live')return tryLive();return (typeof w[2]==='string'?Promise.resolve(null):Promise.all(w[2].map(get))).then(function(blobs){return new Promise(function(done){
 if(w[3]){if(!window.MediaSource)return done('no streaming');for(var i=0;i<w[3].length;i++)if(!MediaSource.isTypeSupported(w[3][i]))return done('no, format')}
 var e=document.createElement('video'),stop,u='',ended=false,end=function(x){if(ended)return;ended=true;clearTimeout(t);clearInterval(c);e.onerror=null;if(stop)stop();e.pause();e.removeAttribute('src');e.load();if(e.parentNode)e.parentNode.removeChild(e);if(u)URL.revokeObjectURL(u);setTimeout(function(){done(x)},400)}
 var t=setTimeout(function(){end('no answer')},8000),c=setInterval(function(){if(e.currentTime>.4)end('yes')},100)
 // Big enough to see: some televisions don't start a video that is hidden or tiny
 e.style.cssText='position:fixed;right:4vw;bottom:4vh;width:24vw;height:13.5vw;background:#000';document.body.appendChild(e)
 e.onerror=function(){end('no, code '+(e.error?e.error.code:0))}
 if(w[3])stop=feed(e,blobs,w[3],0,function(x){end('no, '+x)});else e.src=blobs?(u=URL.createObjectURL(new Blob(blobs,{type:'video/mp4'}))):w[2]
 var p=e.play();if(p)p.catch(function(x){if(x.name==='NotAllowedError')end('sound blocked')})
})}).catch(function(){return 'not loaded'})}
function runChecks(){var p=Promise.resolve();WAYS.forEach(function(w){p=p.then(function(){
 // The last ones only matter when nothing else worked
 if((w[0]==='picture'||w[0]==='file'||w[0]==='web'||w[0]==='live')&&(checks.two==='yes'||checks.one==='yes'))return
 return tryWay(w).then(function(x){checks[w[0]]=x;showChecks()})})});return p}
function showChecks(){var m=/(?:Chrome|Chromium)\/(\d+)/.exec(navigator.userAgent),l=['Check 4','Browser '+(m?m[1]:'unknown'),'Direct link: '+(checks.link?'yes':'no')];WAYS.forEach(function(w){if(checks[w[0]])l.push(w[1]+': '+checks[w[0]])});$('checks').textContent=l.join('   ·   ')}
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
 tell({t:'hi',have:have,live:!!window.RTCPeerConnection,checks:checks,agent:navigator.userAgent.slice(0,200)});note('Connected.');try{localStorage.setItem('family-tv-big-met','1')}catch(e){}
}
function gone(c){if(c!==line)return;line=null;hangUp();taking=null;clearInterval(c.watch);try{c.close()}catch(e){}wanted=null;if(shown===null)home();else say('Waiting for the tablet…',true)}
function words(d){
 var o;try{o=JSON.parse(d)}catch(e){return}
 if(o.t==='offer')answer(o.d)
 else if(o.t==='ice'){if(pc2&&pc2.remoteDescription)pc2.addIceCandidate(o.c).catch(function(){});else ices.push(o.c)}
 else if(o.t==='coat')wear(o)
 else if(o.t==='show'){wanted=o;tidy();show()}
 else if(o.t==='file')taking={k:o.k,size:o.size,type:o.type,mimes:o.mimes||null,cuts:o.cuts||null,got:0,parts:[],small:[],held:0,from:Date.now(),said:0}
 else if(o.t==='cut'){taking=null}
 else if(o.t==='end'){
  var f=taking;taking=null;if(!f||f.k!==o.k||f.got!==f.size)return tell({t:'again',k:o.k})
  files[f.k]=new Blob(f.parts.concat(f.small),{type:f.type});mimes[f.k]=f.mimes;cuts[f.k]=f.cuts;order.push(f.k);tidy();tell({t:'got',k:f.k,ms:Date.now()-f.from});show()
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

// --- Live. The tablet's own picture and sound, with nothing kept in between
var live=$('live'),ears=$('ears'),pc2=null,ices=[],liveS=null,liveT=0,seenF=0,seenAt=0,coatCss=''
function hangUp(){var p=pc2;pc2=null;liveS=null;ices=[];live.srcObject=null;ears.srcObject=null;wear({});if(p)try{p.close()}catch(e){}}
function listenIn(){if(!ears.srcObject)return;var p=ears.play();if(p)p.then(function(){tell({t:'ears',ok:true});if(!quiet)say('')}).catch(function(e){tell({t:'ears',ok:false});if(e.name==='NotAllowedError')say('Press OK on the remote for sound',true)})}
function answer(d){
 hangUp();var p=pc2=new RTCPeerConnection({iceServers:[{urls:['stun:stun.cloudflare.com:3478']}]})
 p.onicecandidate=function(e){if(e.candidate&&p===pc2)tell({t:'ice',c:e.candidate.toJSON()})}
 p.ontrack=function(e){if(p!==pc2)return;try{e.receiver.playoutDelayHint=0}catch(x){}
  if(e.track.kind==='audio'){ears.srcObject=new MediaStream([e.track]);listenIn()}else{liveS=new MediaStream([e.track]);if(shown&&String(shown).indexOf('live:')===0){live.srcObject=liveS;live.play().catch(function(){})}}}
 p.setRemoteDescription(d).then(function(){ices.splice(0).forEach(function(c){p.addIceCandidate(c).catch(function(){})});return p.createAnswer()}).then(function(a){a.sdp=a.sdp.replace(/(a=fmtp:111 [^\r\n]*)/,'$1;stereo=1');return p.setLocalDescription(a)}).then(function(){tell({t:'answer',d:{type:'answer',sdp:p.localDescription.sdp}})}).catch(function(e){tell({t:'live-bad',hard:true,why:String(e.message||e).slice(0,100)})})
}
function showLive(o){
 $('home').hidden=true;$('show').hidden=false;if(shown===o.k){if(shownN!==o.n){shownN=o.n;tell({t:'shown',k:o.k,n:o.n})}return}
 clear();shown=o.k;shownN=o.n;film.hidden=photo.hidden=$('back').hidden=true;live.hidden=false;say('')
 if(!liveS)return tell({t:'live-bad',why:'no picture line'})
 live.srcObject=liveS;live.muted=true;var p=live.play();if(p)p.catch(function(){})
 var n0=-1,t0=Date.now();clearInterval(liveT);liveT=setInterval(function(){if(shown!==o.k)return clearInterval(liveT);var n=live.currentTime;if(n0<0)n0=n;if(live.videoWidth>2&&n>n0+.02){clearInterval(liveT);tell({t:'shown',k:o.k,n:shownN})}else if(Date.now()-t0>10000){clearInterval(liveT);tell({t:'live-bad',why:'no picture'})}},100)
}
// Words and buttons that lie on top of a game's picture
function wear(o){var f=$('coat');if(!o.html){f.hidden=true;coatCss='';return}
 if(o.css!==undefined)coatCss=o.css;f.style.width=o.w+'px';f.style.height=o.h+'px';f.style.transform='scale('+innerWidth/o.w+','+innerHeight/o.h+')'
 var d=f.contentDocument;if(!d||!d.body)return;if(o.css!==undefined||!d.getElementById('css')){d.open();d.write('<!doctype html><html><head><style>@font-face{font-family:"Bebas Neue";src:url("../games/bebas.woff2")}@font-face{font-family:Kanit;font-style:italic;font-weight:900;src:url("../games/kanit.woff2")}</style><style id="css"></style><style>html,body{background:transparent!important}#share,#share2,#a2hs,#news,#board{display:none!important}</style></head><body></body></html>');d.close();d.getElementById('css').textContent=coatCss}
 d.body.className=o.cls||'';d.body.innerHTML=o.html;f.hidden=false}
setInterval(function(){if(!pc2||!shown||String(shown).indexOf('live:')!==0||!pc2.getStats)return;pc2.getStats().then(function(r){r.forEach(function(x){if(x.type!=='inbound-rtp'||(x.kind||x.mediaType)!=='video')return;var n=x.framesDecoded||0,t=Date.now(),q=x.jitterBufferEmittedCount?Math.round(x.jitterBufferDelay/x.jitterBufferEmittedCount*1000):0;if(seenAt&&n>=seenF)tell({t:'live-stat',fps:Math.round((n-seenF)*1000/(t-seenAt)),late:q,w:live.videoWidth,h:live.videoHeight});seenF=n;seenAt=t})}).catch(function(){})},2000)

// --- Showing
function home(){$('home').hidden=false;$('show').hidden=true;say('')}
function clear(){clearTimeout(startT);if(unfeed){unfeed();unfeed=null}film.onerror=null;film.pause();film.removeAttribute('src');film.load();photo.removeAttribute('src');photo.className='';photo.removeAttribute('style');if(drift){drift.cancel();drift=null}clearInterval(liveT);live.hidden=true;live.srcObject=null;$('back').style.backgroundImage='';if(url)URL.revokeObjectURL(url);url='';shown=null}
function loud(){var o=wanted||{};film.muted=quiet||!o.vol;film.volume=Math.max(0,Math.min(1,o.vol||0))}
function split(b,c){var l=[],at=0;(c||[b.size]).forEach(function(n){l.push(b.slice(at,at+n));at+=n});return l}
function show(){
 var o=wanted;if(!o)return
 if(o.off||o.k===null){clear();$('home').hidden=true;$('show').hidden=false;say(o.off?'':o.why||'',true);return}
 if(o.live)return showLive(o)
 loud();var pathN=JSON.stringify(o.path||null)
 if(shown===o.k&&!o.movie&&o.fill){if(pathN!==pathWas){pathWas=pathN;glide(o.path)}if(shownN!==o.n){shownN=o.n;tell({t:'shown',k:o.k,n:o.n})}return}
 if(shown===o.k&&shownN===o.n){if(o.movie){if(o.paused)film.pause();else if(film.paused&&!film.ended)play()}return}
 var b=files[o.k];if(!b)return
 // A finished picture takes over only once it's there, so nothing black comes in between
 if(o.fill&&(!pre||pre.k!==o.k)){if(coming===o.k)return;coming=o.k;var im=new Image(),iu=URL.createObjectURL(b),done=function(){if(coming===o.k)coming='';if(wanted&&wanted.k===o.k){if(pre&&pre.u!==url)URL.revokeObjectURL(pre.u);pre={k:o.k,u:iu,im:im};show()}else URL.revokeObjectURL(iu)};im.onload=done;im.onerror=done;im.src=iu;return}
 clear();shown=o.k;shownN=o.n;$('home').hidden=true;$('show').hidden=false;say('');url=o.fill?pre.u:URL.createObjectURL(b);film.hidden=!o.movie;photo.hidden=!!o.movie;$('back').hidden=!!o.movie
 var bad=function(x){if(shown!==o.k||shownN!==o.n||failed)return;failed=true;clearTimeout(startT);x=typeof x==='string'?x:film.error?'code '+film.error.code+' '+(film.error.message||'').slice(0,80):'';tell({t:'bad',k:o.k,why:x});say('This television can’t play this one.'+(x?' ('+x+')':''),true)},failed=false
 if(o.movie){
  film.onerror=bad;var said=false;film.ontimeupdate=function(){if(!said&&shown===o.k&&film.currentTime>(o.from||0)+.05){said=true;clearTimeout(startT);tell({t:'shown',k:o.k,n:o.n})}}
  startT=setTimeout(function(){if(!said&&!(wanted&&wanted.paused)&&!quiet)bad('it didn’t start')},20000)
  if(mimes[o.k]){URL.revokeObjectURL(url);url='';unfeed=feed(film,split(b,cuts[o.k]),mimes[o.k],o.from||0,bad)}else{film.onloadedmetadata=function(){if(o.from)film.currentTime=o.from};film.src=url}
  loud();if(!o.paused)play()}
 else{photo.onerror=bad;photo.onload=function(){tell({t:'shown',k:o.k,n:o.n})};if(o.fill){$('back').hidden=true;photo.className='fill';pathWas=pathN;glide(o.path)}photo.src=url;if(!o.fill)$('back').style.backgroundImage='url("'+url+'")'}
}
var drift=null,pre=null,coming='',pathWas=''
// The slow drift, pan or zoom the tablet gives a photo
function glide(p){
 if(drift){drift.cancel();drift=null}photo.removeAttribute('style');if(!p)return
 photo.style.left=p.box[0]+'%';photo.style.top=p.box[1]+'%';photo.style.width=p.box[2]+'%';photo.style.height=p.box[3]+'%';photo.style.transformOrigin=p.origin
 try{drift=photo.animate(p.keys.map(function(k){var x={transform:k.transform,easing:k.easing};if(k.offset!==null&&k.offset!==undefined)x.offset=k.offset;return x}),p.time)}catch(e){}
}
function play(){var p=film.play();if(p)p.catch(function(e){if(e.name==='NotAllowedError'&&!quiet){quiet=true;loud();say('Press OK on the remote for sound',true);film.play().catch(function(){})}})}
function over(){var o=wanted;if(!o||shown!==o.k)return;if(o.loop){if(mimes[o.k]){shownN=-1;show()}else{film.currentTime=o.from||0;play()}}else tell({t:'done',k:o.k,n:o.n})}
film.onended=over
setInterval(function(){var o=wanted;if(o&&o.to&&shown===o.k&&!film.paused&&!film.seeking&&film.currentTime>=o.to-.04){if(!o.loop)film.pause();over()}},50)
setInterval(function(){tell({t:'here',k:shown,at:Math.round(film.currentTime*10)/10,quiet:quiet})},3000)

function full(){try{var f=document.documentElement.requestFullscreen;if(f&&!document.fullscreenElement)f.call(document.documentElement).catch(function(){})}catch(e){}}
function start(){
 if(quiet){quiet=false;loud();say('')}listenIn()
 if(started){full();return}started=true;$('go').hidden=true;full()
 $('help').textContent='On your phone, open the Family TV remote: Settings, Big TV. Type this code:'
 $('code').textContent=code.slice(0,4)+' '+code.slice(4);$('code').hidden=false;note('Checking this television…')
 runChecks().then(function(){if(checks.link){note('Getting ready…');ring()}else note('This television’s browser can’t make a direct link.')})
}
$('go').onclick=start;
// Once a tablet has been here, the page gets going by itself when it's opened again
try{if(localStorage.getItem('family-tv-big-met'))setTimeout(start,1500)}catch(e){}
document.addEventListener('click',function(){if(started)start()});document.addEventListener('keydown',function(e){if(started&&(e.key==='Enter'||e.keyCode===13))start()});$('go').focus()
window.bigScreen={get code(){return code},get line(){return !!line},get shown(){return shown},get wanted(){return wanted},get checks(){return checks},get have(){return order},live:live,ears:ears,get liveUp(){return !!pc2&&pc2.connectionState==='connected'},film:film}
})()
