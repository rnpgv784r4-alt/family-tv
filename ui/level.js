// Evens out the volume. Every video and song is measured once for how loud it sounds (the broadcast standard, ITU-R BS.1770),
// then played louder or softer so they all match. The files aren't changed, and measuring happens on this device.
(root=>{
const TARGET=-18,MOST=26,LEAST=-20
// The two filters of the standard: what the ear hears best counts most
function weights(rate){
 const shelf=()=>{const f=1681.974450955533,G=3.999843853973347,Q=.7071752369554196,K=Math.tan(Math.PI*f/rate),V=10**(G/20),W=V**.4996667741545416,a=1+K/Q+K*K;return [(V+W*K/Q+K*K)/a,2*(K*K-V)/a,(V-W*K/Q+K*K)/a,2*(K*K-1)/a,(1-K/Q+K*K)/a]}
 const pass=()=>{const f=38.13547087602444,Q=.5003270373238773,K=Math.tan(Math.PI*f/rate),a=1+K/Q+K*K;return [1,-2,1,2*(K*K-1)/a,(1-K/Q+K*K)/a]}
 // A small tablet speaker hardly plays anything deep, so deep sounds don't count as loud here. Without this, drum music came out far too quiet next to voices
 const deep=Q=>{const K=Math.tan(Math.PI*300/rate),a=1+K/Q+K*K;return [1/a,-2/a,1/a,2*(K*K-1)/a,(1-K/Q+K*K)/a]}
 return [shelf(),pass(),deep(.5412),deep(1.3066)]
}
// Feed sound in pieces, then ask for the result. Quiet stretches don't count, as the standard says
function meter(rate,channels){
 const F=weights(rate),mem=Array.from({length:channels},()=>new Float64Array(8)),step=Math.round(rate/10),parts=[];let sum=0,n=0,peak=0
 return {
  add(data,from=0,to=data[0].length){
   const [[a0,a1,a2,a3,a4],[b0,b1,b2,b3,b4],[c0,c1,c2,c3,c4],[d0,d1,d2,d3,d4]]=F
   while(from<to){const end=Math.min(to,from+step-n);for(let c=0;c<channels;c++){const d=data[c],m=mem[c];let [p,q,r,t,g,h,j,k]=m;for(let i=from;i<end;i++){const x=d[i],y=a0*x+p;p=a1*x-a3*y+q;q=a2*x-a4*y;const z=b0*y+r;r=b1*y-b3*z+t;t=b2*y-b4*z;const u=c0*z+g;g=c1*z-c3*u+h;h=c2*z-c4*u;const w=d0*u+j;j=d1*u-d3*w+k;k=d2*u-d4*w;sum+=w*w;const e=x<0?-x:x;if(e>peak)peak=e}m[0]=p;m[1]=q;m[2]=r;m[3]=t;m[4]=g;m[5]=h;m[6]=j;m[7]=k}
    n+=end-from;from=end;if(n===step){parts.push(sum/step);sum=n=0}}
  },
  get seconds(){return parts.length/10},
  // How loud it is every 2 seconds, so quiet stretches of a song can be lifted
  get track(){const l=[];for(let i=0;i<parts.length;i+=20){const p=parts.slice(i,i+20),x=p.reduce((a,b)=>a+b,0)/p.length;l.push(x>0?Math.max(-70,Math.round(-.691+10*Math.log10(x))):-70)}return l},
  get result(){
   const l=[];for(let i=0;i+4<=parts.length;i++)l.push((parts[i]+parts[i+1]+parts[i+2]+parts[i+3])/4);if(!l.length&&parts.length)l.push(parts.reduce((a,b)=>a+b)/parts.length)
   const db=x=>-.691+10*Math.log10(x),mean=l=>l.reduce((a,b)=>a+b,0)/l.length,loud=l.filter(x=>x>0&&db(x)>-70);if(!loud.length)return {lufs:-99,peak:-99,most:-99}
   const gate=db(mean(loud))-10,kept=loud.filter(x=>db(x)>gate);// "most" is how loud it is for most of the time, whatever a few bangs do
   const order=loud.map(db).sort((a,b)=>a-b);return {most:+order[Math.floor((order.length-1)*.7)].toFixed(1),lufs:+db(mean(kept)).toFixed(1),peak:+(20*Math.log10(Math.max(peak,1e-5))).toFixed(1)}
  }}
}
// How much to turn it up or down, in dB. Near silence is left alone. A quiet video with a few loud pops, like fireworks,
// is raised to suit the quiet part, and the guard below holds the pops back
function change(r){if(typeof r!=='object'||!r||!(r.lufs>=-60))return 0;const up=TARGET-Math.min(r.lufs,(r.most??r.lufs)+3);return up<=0?Math.max(LEAST,up):Math.min(up,MOST)}
root.levelMath={meter,change,TARGET}
if(typeof document==='undefined')return

const KEY='family-tv-level-4',key=f=>f.name+'|'+f.size,movieOrSong=f=>f instanceof Blob&&(/^(video|audio)\//.test(f.type)||/\.(mp4|webm|m4v|mov|mp3|m4a|wav|ogg|aac|flac)$/i.test(f.name||''))
let known=new Map();try{known=new Map(JSON.parse(localStorage.getItem(KEY)||'[]'))}catch{}
const keep=(f,r)=>{known.delete(key(f));known.set(key(f),r);while(known.size>3000)known.delete(known.keys().next().value);try{localStorage.setItem(KEY,JSON.stringify([...known]))}catch{}}
const on=()=>{try{return localStorage.getItem('family-tv-even')!=='off'}catch{return true}},rest=ms=>new Promise(r=>setTimeout(r,ms))
// snd: what someone set by hand for one video. g is louder or softer in dB, clean how much background noise to take out (0 to 3, 4: insects and buzzing)
const gain=f=>(on()&&f?10**(change(known.get(key(f)))/20):1)*10**((f?.snd?.g||0)/20)
const length=f=>new Promise(r=>{const e=document.createElement('video'),u=URL.createObjectURL(f),end=x=>{clearTimeout(t);e.removeAttribute('src');e.load();URL.revokeObjectURL(u);r(x)},t=setTimeout(()=>end(0),8000);e.preload='metadata';e.muted=true;e.onloadedmetadata=()=>end(e.duration);e.onerror=()=>end(0);e.src=u})
// Too long to unpack at once on a small tablet: those are measured while they play instead
async function measure(f){
 if(f.size>8e7||!(await length(f)<=360))return 'long'
 let sound;try{sound=await new OfflineAudioContext(1,1,24000).decodeAudioData(await f.arrayBuffer())}catch{return 'none'}
 const c=Math.min(2,sound.numberOfChannels),data=Array.from({length:c},(_,i)=>sound.getChannelData(i)),m=meter(sound.sampleRate,c)
 for(let i=0;i<sound.length;i+=48000){m.add(data,i,Math.min(sound.length,i+48000));await rest(0)}
 // One channel plays from both speakers, which sounds 3 dB louder than the standard counts it
 const r=m.result;if(c===1&&r.lufs>-70){r.lufs=+(r.lufs+3).toFixed(1);r.most=+(r.most+3).toFixed(1)}if(song(f)){const up=c===1?3:0;r.track=m.track.map(x=>x+up);const i=r.track.findIndex((x,i)=>x>=r.lufs-3&&(r.track[i+1]??x)>=r.lufs-5);r.from=i>0?Math.max(0,i*2-1):0}return r
}
const song=f=>/^audio\//.test(f.type)||/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(f.name||'')
// A song's volume at one moment: its quiet stretches come up by at most 9 dB, its loudest go down by at most 4
function gainAt(f,t){const g=gain(f);if(!f)return g;const r=known.get(key(f));if(!on()||!r?.track?.length)return g;const i=Math.floor(t/2),l=[r.track[i-1],r.track[i],r.track[i+1]].filter(x=>x>-55);if(!l.length)return g;const here=l.reduce((a,b)=>a+b)/l.length;return g*10**(Math.max(-4,Math.min(9,r.lufs-here))/20)}
// Where a song really gets going
const startOf=f=>known.get(key(f))?.from||0
// Where to go on when the next few seconds of a song are silent: that time itself if there's sound, a later one, or -1 when nothing comes any more
function soundFrom(f,t){const r=known.get(key(f)),l=r?.track;if(!l?.length)return t;const i=Math.floor(t/2),loud=x=>x>=r.lufs-22;if(i>=l.length-1||loud(l[i])||loud(l[i+1]))return t;const j=l.findIndex((x,k)=>k>i&&x>=r.lufs-10);return j<0?-1:j*2}
let line=Promise.resolve();const doing=new Map()
function learn(f){
 if(!movieOrSong(f))return Promise.resolve();if(known.has(key(f)))return Promise.resolve(known.get(key(f)));if(doing.has(key(f)))return doing.get(key(f))
 const p=line.then(()=>measure(f)).catch(()=>'none').then(r=>{keep(f,r);doing.delete(key(f));return r});doing.set(key(f),p);line=p;return p
}
// Holds back sudden peaks, so turning something up never crackles
// The browser adds some gain of its own to make up for the squeezing, and that is taken off again
function guard(ctx,top=-3){const c=ctx.createDynamicsCompressor(),g=ctx.createGain();c.connect(g);g.gain.value=10**((top*.95*.6)/20);c.out=g;c.threshold.value=top;c.knee.value=0;c.ratio.value=20;c.attack.value=.002;c.release.value=.2;return c}

// The picture's own sound. It only goes through the booster once the browser allows sound, so it can never get stuck silent
let from,post,cleaner,cleaning=0,cleanFor=null,cleanWait;let el,ctx,boost,tap,master=1,less=1,now=null,live=0
function apply(){
 const still=now&&(now.hushed||window.fullSongs?.()),g=!now?1:still?0:gain(now)*less
 if(boost){el.volume=1;boost.gain.setTargetAtTime(g,ctx.currentTime,.12);post.gain.setTargetAtTime(master,ctx.currentTime,.03)}else el.volume=master*Math.min(1,g);if(still)el.volume=0;tidy(now?.snd?.clean||0)
}
// Puts the noise remover between the video and the booster, only while it's wanted
async function tidy(n){
 if(!boost||n===cleaning&&(!n||cleanFor===now))return
 if(!n){cleaning=0;cleanFor=null;if(cleaner){try{from.disconnect(cleaner)}catch{}from.connect(boost);cleaner.disconnect()}return}
 try{cleanWait||=ctx.audioWorklet.addModule('ui/clean-worklet.js');await cleanWait}catch{cleanWait=null;return}
 if((now?.snd?.clean||0)!==n)return
 cleaner||=new AudioWorkletNode(ctx,'family-tv-clean',{outputChannelCount:[2],processorOptions:{level:n}});cleaner.port.postMessage({level:n,fresh:cleanFor!==now});if(!cleaning){from.disconnect(boost);from.connect(cleaner);cleaner.connect(boost)}cleaning=n;cleanFor=now
}
let offered,lidOut=null;function route(c){
 offered=c||offered
 if(boost||!el||!c||c.state!=='running'||!on()&&!now?.snd)return
 try{ctx=c;from=c.createMediaElementSource(el);boost=c.createGain();tap=c.createAnalyser();tap.fftSize=8192;from.connect(tap);from.connect(boost);// First evened out, then held back, and only then the volume. The other way round, a quiet volume lets every bang of a turned-up video through
  const lid=guard(c,-6);post=c.createGain();post.gain.value=master;boost.connect(lid);lid.out.connect(post).connect(c.destination);lidOut={ctx:c,node:lid.out};c.addEventListener('statechange',()=>{if(c.state!=='running'&&c.state!=='closed')c.resume().catch(()=>{})})}catch{boost=null}
 apply();if(now)listen(now)
}
// Measures while playing, for long videos and songs. part: {ctx, tap, current() still this one?, scale() its volume, 0 while silent, done()}
async function hear(f,part){
 const r=known.get(key(f));if(r&&typeof r==='object')return
 const {ctx,tap}=part,m=meter(ctx.sampleRate,1),b=[new Float32Array(tap.fftSize)];let last=ctx.currentTime,saved=0
 while(part.current()&&on()){
  await rest(100);if(!part.current())return;const n=Math.min(tap.fftSize,Math.round((ctx.currentTime-last)*ctx.sampleRate)),y=part.scale();last=ctx.currentTime;if(y<.03||n<=0)continue
  tap.getFloatTimeDomainData(b[0]);const k=1/y;for(let i=tap.fftSize-n;i<tap.fftSize;i++)b[0][i]*=k;m.add(b,tap.fftSize-n,tap.fftSize)
  if(m.seconds>=saved+5){saved=m.seconds;const x=m.result;if(x.lufs>-70){x.lufs=+(x.lufs+3).toFixed(1);x.most=+(x.most+3).toFixed(1);known.set(key(f),x);part.done();if(saved>=30)keep(f,x);if(saved>=180)return}}
 }
}
function listen(f){if(!boost)return;const mine=++live;hear(f,{ctx,tap,current:()=>mine===live&&now===f,scale:()=>el.paused||el.muted?0:el.volume,done:apply})}
function play(f){now=f;live++;apply();if(!f)return;learn(f).then(()=>{if(now===f){apply();listen(f)}})}
// Measures everything else quietly in the background, one at a time
async function rounds(all){for(;;){await rest(15000);if(!on())continue;for(const f of all()){while(window.tvGames?.on)await rest(5000);if(f&&movieOrSong(f)&&!known.has(key(f))){await learn(f);await rest(4000)}}}}
root.levelTV={trim(x){less=x;if(el)apply()},get less(){return less},hear,gainAt,startOf,soundFrom,start(video,all){el=video;apply();rounds(all)},route,play,learn,gain,guard,loud(x){master=x;if(el)apply()},changed(){if(el)apply();if(now)play(now)},refresh(){if(!boost)route(offered);if(el)apply()},get lid(){return lidOut},get loudness(){return master},get silent(){return !!now&&(!!now.hushed||!!window.fullSongs?.())&&(!boost||boost.gain.value<.01)&&(!!boost||el.volume===0)},get boosting(){return !!boost},get cleaning(){return cleaning},known:f=>known.get(key(f))}
})(typeof window==='object'?window:globalThis)
