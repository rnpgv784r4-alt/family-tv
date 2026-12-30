// Sends the tablet's picture and sound to the big television live, straight over the home Wi-Fi: games, living pictures, and videos in the tablet's own layout.
// Photos also get their layout from here, as one finished picture. Nothing goes anywhere else
(()=>{
const W=1280,H=720,PW=1920,PH=1080
let pc=null,line=null,up=false,ears=false,dead=0,video=null,audioS=null,cur='',made=0,stats='',retry=0,tries=0
// --- Sound. Taken where it's already evened out but before the tablet's own volume, so the tablet can be silent while the television isn't
let mix=null,mixOut=null;const taps=new Map(),curve=()=>Math.pow(loud/100,1.15)
function tap(name,ctx,node){
 const had=taps.get(name);if(had&&had.node===node){had.g.gain.value=curve();return had.ctx.state==='running'}
 if(had){try{had.g.disconnect()}catch{}try{had.src.disconnect()}catch{}taps.delete(name)}
 if(!node||!mix||ctx.state!=='running')return false
 try{const g=ctx.createGain(),d=ctx.createMediaStreamDestination();g.gain.value=curve();node.connect(g);g.connect(d);const src=mix.createMediaStreamSource(d.stream);src.connect(mixOut);taps.set(name,{ctx,node,g,src})}catch{return false}
 return true
}
const lids={film:()=>levelTV.lid,song:()=>musicTV.lid,game:()=>tvGames.sound}
function wire(name){const l=lids[name]?.();return !!l&&tap(name,l.ctx,l.node)}
const hears=name=>up&&ears&&mix?.state==='running'&&wire(name)
// --- The line
const conf=()=>({iceServers:[{urls:['stun:stun.cloudflare.com:3478']}]})
// Ask for a good picture from the first second, and for the format televisions have a chip for
const richer=sdp=>{const l=sdp.split('\r\n'),ids=l.map(x=>/^a=rtpmap:(\d+) (H264|VP8)\//.exec(x)?.[1]).filter(Boolean),plus='x-google-start-bitrate=4000;x-google-min-bitrate=1200';for(const id of ids){const i=l.findIndex(x=>x.startsWith('a=fmtp:'+id+' '));if(i>=0)l[i]+=';'+plus;else l.splice(l.findIndex(x=>x.startsWith('a=rtpmap:'+id+' '))+1,0,'a=fmtp:'+id+' '+plus)}return l.join('\r\n')}
async function open(l){
 close();line=l;if(!window.RTCPeerConnection)return
 const p=pc=new RTCPeerConnection(conf());up=false;ears=false
 try{
  mix=mix&&mix.state!=='closed'?mix:new AudioContext();mix.resume().catch(()=>{});if(!mixOut||mixOut.context!==mix){mixOut=mix.createMediaStreamDestination();taps.clear()}
  audioS=p.addTransceiver(mixOut.stream.getAudioTracks()[0],{direction:'sendonly',streams:[mixOut.stream]})
  video=p.addTransceiver('video',{direction:'sendonly'})
  const can=RTCRtpSender.getCapabilities?.('video')?.codecs;if(can&&video.setCodecPreferences)try{video.setCodecPreferences([...can.filter(c=>/h264/i.test(c.mimeType)),...can.filter(c=>/vp8/i.test(c.mimeType)),...can.filter(c=>/rtx|red|ulpfec/i.test(c.mimeType))])}catch{}
  p.onicecandidate=e=>{if(e.candidate&&p===pc)l.say({t:'ice',c:e.candidate.toJSON()})}
  p.onconnectionstatechange=()=>{if(p!==pc)return;up=p.connectionState==='connected';if(up)tries=0;if(p.connectionState==='failed'){close();line=l;if(++tries<4)retry=setTimeout(()=>{if(line===l)open(l)},4000)}}
  const o=await p.createOffer();o.sdp=o.sdp.replace(/(a=fmtp:111 [^\r\n]*)/,'$1;stereo=1;sprop-stereo=1;maxaveragebitrate=192000');await p.setLocalDescription(o);if(p===pc)l.say({t:'offer',d:{type:o.type,sdp:p.localDescription.sdp}})
 }catch(e){if(p===pc)close()}
}
function close(){clearTimeout(retry);const p=pc;pc=null;line=null;up=ears=false;stats='';kind='';stopFilm();if(p)try{p.close()}catch{}}
async function hear(o){
 const p=pc;if(!p)return
 try{if(o.t==='answer'){await p.setRemoteDescription({type:'answer',sdp:richer(o.d.sdp).replace(/(a=fmtp:111 [^\r\n]*)/,'$1;stereo=1;maxaveragebitrate=192000')});for(const c of early.splice(0))p.addIceCandidate(c).catch(()=>{});tune()}
 else if(o.t==='ice'){if(p.remoteDescription)await p.addIceCandidate(o.c).catch(()=>{});else early.push(o.c)}}catch{}
 if(o.t==='ears')ears=!!o.ok
 else if(o.t==='live-bad'){dead=Date.now()+(o.hard?6e5:6e4)}
 else if(o.t==='live-stat')stats=o
}
const early=[]
function tune(){const s=video?.sender;if(!s?.getParameters)return;try{const q=s.getParameters();if(!q.encodings?.length)return;q.encodings[0].maxBitrate=8e6;q.encodings[0].maxFramerate=30;q.degradationPreference='maintain-framerate';s.setParameters(q).catch(()=>{})}catch{}}
// --- What to send live
let kind='',from=null,track=null
const biggest=d=>[...d.querySelectorAll('canvas')].filter(c=>c.width>64&&c.getClientRects().length&&!c.hidden).sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0]||null
const gameCanvas=()=>{const st=document.getElementById('gameStage');if(!st)return null;const f=st.querySelector('iframe');try{return f?biggest(f.contentDocument):biggest(st)}catch{return null}}
const sceneCanvas=()=>{try{return frame?biggest(frame.contentDocument):null}catch{return null}}
const able=()=>up&&Date.now()>dead
// Which way suits what's on now: 'game', 'scene', 'film', or '' for the whole-file way
function suits(){
 if(!able()||!powered)return ''
 if(tvGames.on)return gameCanvas()?'game':''
 if(s.hidden)return ''
 if(isScene())return sceneCanvas()?'scene':''
 if(v.hidden||!v.videoWidth)return ''
 const f=v.f_||null,w=innerWidth/innerHeight,main=v.videoWidth/v.videoHeight,x=list[at]?.files?list[at].files[place.get(list[at])||0]:list[at]
 // A wide video simply fills the screen, and its own file looks best. Everything with a layout or a change goes live
 return Math.abs(Math.log(main/w))>.12||x?.zoom?.length||x?.fix||x?.snd?.clean||levelTV.cleaning?'film':''
}
function send(c,k){
 if(kind===k&&from===c&&track?.readyState==='live')return true
 const s=video?.sender;if(!s||!c)return false
 let t;try{t=c.captureStream(30).getVideoTracks()[0]}catch{return false}
 if(track&&track!==t)track.stop();track=t;t.contentHint='motion';from=c;kind=k;made++;s.replaceTrack(t).then(tune).catch(()=>{});return true
}
function rest(){if(!kind)return;kind='';from=null;stopFilm();if(track){track.stop();track=null}video?.sender.replaceTrack(null).catch(()=>{})}
// --- A video in the tablet's layout, painted onto one canvas. What doesn't move is painted once
let sheet_=null,g_=null,base=null,baseSig='',run=0,kick=0
// Where something stands on the screen, in the size of the target. Its place in the page counts, not where an animation has it for a moment
function spot(e,w,h){const p=k=>e.style[k].endsWith('%')?parseFloat(e.style[k])/100:null,x=p('left'),y=p('top'),a=p('width'),b=p('height');return [(x??e.offsetLeft/innerWidth)*w,(y??e.offsetTop/innerHeight)*h,(a??e.offsetWidth/innerWidth)*w,(b??e.offsetHeight/innerHeight)*h]}
function put(g,e,w,h,o={}){
 const nw=e.videoWidth||e.naturalWidth||e.width,nh=e.videoHeight||e.naturalHeight||e.height;if(!nw||!nh)return
 let [x,y,tw,th]=spot(e,w,h),sx=0,sy=0,sw=nw,sh=nh;const c=getComputedStyle(e),m=/inset\(([^)]+)\)/.exec(e.style.objectViewBox||'')
 if(m){const [t,R=t,B=t,L=R]=m[1].split(/\s+/).map(parseFloat);sx=sw*L/100;sy=sh*t/100;sw*=1-(L+R)/100;sh*=1-(t+B)/100}
 const pos=c.objectPosition.split(' ').map(q=>parseFloat(q)/100),k=(c.objectFit==='contain'?Math.min:Math.max)(tw/sw,th/sh),dw=sw*k,dh=sh*k
 // One dot more on every side, so no thin line of black is left between two pictures
 g.save();g.beginPath();g.rect(Math.floor(x),Math.floor(y),Math.ceil(tw)+1,Math.ceil(th)+1);g.clip();if(o.filter!==false&&c.filter&&c.filter!=='none')g.filter=c.filter
 const fine=o.fine&&window.crispPart?crispPart(e,sx,sy,sw,sh,dw,dh):null;fine?g.drawImage(fine,x+(tw-dw)*pos[0],y+(th-dh)*pos[1],dw,dh):g.drawImage(e,sx,sy,sw,sh,x+(tw-dw)*pos[0],y+(th-dh)*pos[1],dw,dh);g.restore()
}
const wallOf=()=>[...document.getElementById('wall').children].filter(e=>!e.hidden)
function clock(g,w,h){
 const box=document.getElementById('info');if(box.hidden)return;const [x,,bw]=spot(box,w,h),X=x*1,k=h/innerHeight,sx=w/innerWidth;g.fillStyle='#1a1816';g.fillRect(X,0,bw+1,h)
 for(const e of box.children){const l=X+e.offsetLeft*sx,t=e.offsetTop*k,a=e.offsetWidth*sx,b=e.offsetHeight*k;g.fillStyle='#2b2724';g.beginPath();g.roundRect(l,t,a,b,18*k);g.fill();g.strokeStyle='#6e573766';g.lineWidth=k;g.stroke();g.textAlign='center';g.textBaseline='middle'
  for(const y of e.children){const c=getComputedStyle(y);g.fillStyle=c.color;g.font=`700 ${parseFloat(c.fontSize)*k}px "DM Sans",sans-serif`;g.fillText(y.textContent,l+a/2,t+(y.offsetTop-e.offsetTop+y.offsetHeight/2+(y.offsetParent===e?e.offsetTop:0))*k)}}
}
const sigOf=()=>[turn,document.getElementById('haze').hidden,document.getElementById('info').hidden?'':document.getElementById('info').textContent,...wallOf().map(e=>e.tagName==='IMG'?e.src+e.complete+e.style.cssText.replace(/--[^;]+;?/g,''):'c')].join('|')
function paintBase(){
 const x=sigOf();if(x===baseSig&&base)return;baseSig=x;base||=Object.assign(document.createElement('canvas'),{width:W,height:H});const g=base.getContext('2d',{alpha:false});g.fillStyle='#000';g.fillRect(0,0,W,H);g.imageSmoothingQuality='high'
 const hz=document.getElementById('haze');if(!hz.hidden)g.drawImage(hz,0,0,W,H);for(const e of wallOf())if(e.tagName==='IMG'&&e.complete)put(g,e,W,H,{fine:e.className.includes('close')});clock(g,W,H)
}
function paintFilm(){
 if(!sheet_){sheet_=Object.assign(document.createElement('canvas'),{width:W,height:H});g_=sheet_.getContext('2d',{alpha:false})}
 if(v.hidden||v.readyState<2||s.classList.contains('settling'))return
 paintBase();const g=g_;g.drawImage(base,0,0);put(g,v,W,H,{filter:s.classList.contains('tinted')||undefined});for(const e of wallOf())if(e.tagName==='CANVAS'&&e.style.visibility!=='hidden'&&e.width>1)put(g,e,W,H)
 count++
}
let count=0
function film(){
 if(run)return;const mine=++kick;run=1;let last=0;baseSig=''
 const go=()=>{if(mine!==kick)return;const n=performance.now();if(n-last>=30){last=n;try{paintFilm()}catch{}}v.requestVideoFrameCallback?v.requestVideoFrameCallback(go):setTimeout(go,33)};go()
 // While a video is paused no new frames come, so it's painted now and then
 const slow=setInterval(()=>{if(mine!==kick)return clearInterval(slow);if(performance.now()-last>400){try{paintFilm()}catch{}}},400)
}
function stopFilm(){kick++;run=0}
// --- Snowball Crush has its words and buttons on top of the picture as ordinary web text. They go along as text, so they stay sharp
let coat='',coatAt=0
function cover(){
 const f=document.querySelector('#gameStage iframe');let o=null
 if(kind==='game'&&f)try{const d=f.contentDocument,b=d.body.cloneNode(true);for(const e of b.querySelectorAll('script,canvas,iframe,video,audio'))e.remove();for(const e of b.querySelectorAll('img')){e.setAttribute('src',new URL(e.getAttribute('src'),d.baseURI).href)}o={w:f.clientWidth,h:f.clientHeight,css:[...d.querySelectorAll('style')].map(x=>x.textContent).join('\n'),cls:d.body.className,html:b.innerHTML}}catch{}
 const x=o?JSON.stringify(o):'';if(x===coat)return;const was=coat&&JSON.parse(coat);coat=x;line?.say(o?{t:'coat',...o,css:was&&was.css===o.css?undefined:o.css}:{t:'coat'})
}
// Called a few times a second. Answers what is being sent live, or ''
function look(){
 const k=suits();if(!k){rest();if(coat)cover();return ''}
 if(k==='film'){if(!sheet_)try{paintFilm()}catch{}film();if(!sheet_||!send(sheet_,k)){rest();return ''}}
 else{stopFilm();if(!send(k==='game'?gameCanvas():sceneCanvas(),k)){rest();return ''}}
 if(Date.now()-coatAt>110){coatAt=Date.now();cover()}
 return k
}
setInterval(()=>{if(kind==='game'&&document.querySelector('#gameStage iframe'))cover()},120)
// --- Photos: the whole screen as one finished picture, at the big television's own size
let photo_={sig:'',blob:null},busy=false
const drifterOf=()=>wallOf().find(e=>e.classList.contains('drifter'))
const toBlob=c=>new Promise(ok=>c.toBlob(ok,'image/jpeg',.9))
// Percent and screen shares instead of dots, and in words an older browser knows
const move=x=>x.translate&&x.translate!=='none'?`translate(${x.translate.split(' ').length>1?x.translate.split(' ').join(','):x.translate+',0'})`:x.transform&&x.transform!=='none'?x.transform.replace(/translate\(([-\d.e]+)px,\s*([-\d.e]+)px\)/,(m,a,b)=>`translate(${(a/innerWidth*100).toFixed(4)}vw,${(b/innerHeight*100).toFixed(4)}vh)`):'none'
function pathOf(d){const a=d.getAnimations().find(x=>x.id==='drift');if(!a)return null;const t=a.effect.getTiming();return {box:['left','top','width','height'].map(k=>parseFloat(d.style[k])||0),origin:d.style.transformOrigin||'50% 50%',keys:a.effect.getKeyframes().map(k=>({transform:move(k),offset:k.offset,easing:k.easing})),time:{duration:t.duration,iterations:t.iterations===Infinity?1e6:t.iterations,direction:t.direction,easing:t.easing,fill:'both'}}}
function photoSig(){const d=drifterOf(),l=[img,...wallOf()];return [turn,!!d,...l.map(e=>e.tagName==='IMG'?(e.src||'')+(d?'':e.style.left+e.style.top+e.style.width+e.style.height)+(e.style.objectViewBox||'')+e.style.filter:'c'+e.width)].join('|')}
// {k, path} once it's ready, or null while it isn't
function photo(){
 if(s.classList.contains('settling')||!img.complete||!img.naturalWidth||wallOf().some(e=>e.tagName==='IMG'&&!e.complete))return null
 const x=photoSig();if(photo_.sig===x&&photo_.blob){const d=drifterOf();return {k:photo_.k,path:d?pathOf(d):null}}
 if(!busy&&seen===x){busy=true;(async()=>{try{const d=drifterOf(),c=document.createElement('canvas'),e=d||img;if(d){const q=Math.min(1,2560/Math.max(e.naturalWidth,e.naturalHeight));c.width=Math.round(e.naturalWidth*q);c.height=Math.round(e.naturalHeight*q)}else{c.width=PW;c.height=PH}
  const g=c.getContext('2d',{alpha:false});g.imageSmoothingQuality='high';if(d){const f=getComputedStyle(e).filter;if(f&&f!=='none')g.filter=f;g.drawImage(e,0,0,c.width,c.height)}
  else{const hz=document.getElementById('haze');if(!hz.hidden)g.drawImage(hz,0,0,PW,PH);const w=getComputedStyle(img).objectFit==='contain'&&!img.style.width;put(g,img,PW,PH);for(const q of wallOf()){if(q.classList.contains('panel')){const [a,b,cw,ch]=spot(q,PW,PH);g.save();g.shadowColor='#000c';g.shadowBlur=40;g.shadowOffsetY=9;g.fillStyle='#f4ead6';g.beginPath();g.roundRect(a-7,b-7,cw+14,ch+14,10);g.fill();g.restore()}put(g,q,PW,PH,{fine:q.tagName==='IMG'&&q.className.includes('close')})}}
  const blob=await toBlob(c);if(blob&&photoSig()===x)photo_={sig:x,blob,k:'p:'+Date.now().toString(36)+(++made)}}catch{photo_={sig:x,blob:null}}finally{busy=false}})()}
 seen=x;return null
}
let seen=''
window.liveTV={open,close,hear,look,rest,photo,file:k=>photo_.k===k?photo_.blob:null,hears,get up(){return up},get able(){return able()},get kind(){return kind},get ears(){return ears},get stats(){return stats},get count(){return count},get sheet(){return sheet_},wire}
})()
