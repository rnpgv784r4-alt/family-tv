// Music for the games, played note by note here on the TV. Our own tunes, so there is no recording and nobody to pay or ask.
// audio() gives the sound engine and where to send the sound; notes are booked a little ahead, so a busy tablet doesn't make it stumble
window.gameMusic=audio=>{
const hz=n=>440*Math.pow(2,(n-69)/12)
// How a tune is written. chords: steps above the key, one a bar, with m for minor. lead: one row of eight half beats a bar, as steps above that bar's chord, - for a rest.
// M rows fit major chords and m rows fit minor ones, so nothing clashes. Every third time round the lead keeps quiet for a while, so it doesn't wear on you
const row=x=>x.trim().split(/\s+/).map(q=>q==='-'?null:+q),rows=(...a)=>a.map(row)
const DRUM={rock:{k:[0,4],s:[2,6],h:[0,1,2,3,4,5,6,7]},swing:{k:[0,4],s:[2,6],h:[0,2,3,4,6,7]},soft:{k:[0],s:[],h:[2,6]},brush:{k:[0],s:[4],h:[2,6]},march:{k:[0,4],s:[2,6,7],h:[]},bossa:{k:[0,3,4,7],s:[2,5],h:[0,1,2,3,4,5,6,7]},none:{k:[],s:[],h:[]}}
const SONGS={
// a bouncy diner boogie, two times twelve bars
burger:{beat:.4,swing:.62,key:48,voice:'reed',drum:'swing',comp:[3,7],chords:['0','0','0','0','5','5','0','0','7','5','0','7'],bass:row('0 0 4 4 7 7 9 7'),
 lead:rows('12 - 9 12 - 9 7 -','4 - 2 4 - 7 - -','12 - 9 12 - 9 7 -','- - - - 7 9 10 -','12 - 9 12 - 9 7 -','4 - 2 4 - 7 - -','12 - 9 12 - 9 7 -','4 - 2 4 - 7 - -','7 - 7 4 - 2 0 -','7 - 7 4 - 2 0 -','0 - 4 7 - 9 - 12','12 - - - 7 - - -','12 12 - 12 - 10 9 7','9 - 7 - 4 - - -','12 12 - 12 - 10 9 7','- - - - 7 9 10 -','12 12 - 12 - 10 9 7','9 - 7 - 4 - - -','0 - 4 7 - 9 - 12','9 - 7 - 4 - - -','7 - 7 4 - 2 0 -','12 12 - 12 - 10 9 7','12 - 9 12 - 9 7 -','12 - - - 7 - - -')},
// tiptoes and a wink
cops:{beat:.46,swing:.62,key:45,voice:'pluck',drum:'brush',comp:[5],chords:['0m','0m','5m','0m','8','3','7m','0m'],bass:row('0 - 7 - 10 - 7 -'),
 lead:rows('0 - 3 - - 5 3 -','0 - - - 7 - - -','0 - 3 - - 5 7 -','5 3 0 - - - - -','4 - 7 - - 9 7 -','4 - - 2 0 - - -','3 - 5 - 7 - 10 -','7 - 5 3 0 - - -')},
// floating over a purple moon
rover:{beat:.38,swing:.5,key:50,voice:'bell',drum:'rock',comp:[2,5],chords:['0','10','5','0','3','10','5','7'],bass:row('0 0 - 0 7 - 0 -'),
 lead:rows('0 4 7 12 7 4 7 -','0 4 7 12 7 4 2 -','0 4 7 9 7 4 7 -','12 - - 7 - - 4 -','0 4 7 12 7 4 7 -','4 7 9 12 9 7 4 -','7 - 9 - 12 - 9 -','7 - 4 - 2 - - -')},
// watering cans and butterflies
garden:{beat:.42,swing:.5,key:53,voice:'pluck',drum:'brush',comp:[2,6],chords:['0','9m','5','7','0','9m','5','0'],bass:row('0 - 7 - 0 - 7 -'),
 lead:rows('7 - 4 7 9 - 7 -','3 - 0 3 7 - 3 -','4 - 7 9 12 - 9 -','7 - 4 2 0 - - -','7 9 7 4 7 - 12 -','7 - 5 3 0 - 3 -','9 7 4 7 4 2 0 -','0 - 4 - 0 - - -')},
// a duck in a hurry: a little ragtime
duck:{beat:.36,swing:.54,key:48,voice:'reed',drum:'march',comp:[2,6],chords:['0','0','7','7','2m','7','0','0'],bass:row('0 - - - 7 - - -'),
 lead:rows('4 7 - 4 7 - 12 -','9 - 7 - 4 - - -','2 4 - 2 4 - 7 -','9 - 7 - 4 - 2 -','3 5 - 3 7 - 5 -','4 7 - 9 7 - 4 -','12 - 9 7 4 - 2 -','0 - 4 - 0 - - -')},
// something is hovering up there
jelly:{beat:.36,swing:.5,key:43,voice:'soft',drum:'rock',comp:[3,6],chords:['0m','0m','8','10','0m','0m','5m','10'],bass:row('0 0 12 0 0 12 0 10'),
 lead:rows('12 - 10 - 7 - 10 -','7 - - 5 3 - - -','4 - 7 - 9 - 7 -','4 - 2 - 0 - - -','12 - 15 - 12 - 10 -','7 - 10 - 7 - - -','3 - 5 - 7 - 10 -','12 - 9 - 7 - 4 -')},
// very little gravity
lander:{beat:.62,swing:.5,key:48,voice:'bell',drum:'soft',comp:[1,3,5],chords:['0','4m','5','0','9m','5','2m','7'],bass:row('0 - - - 7 - - -'),
 lead:rows('7 - - - 12 - - -','7 - - 3 - - - -','9 - - - 7 - 4 -','2 - - - - - - -','12 - - - 10 - 7 -','9 - - - 4 - - -','3 - - 5 7 - - -','4 - - - 2 - - -')},
// a music box on the photo shelf
match:{beat:.5,swing:.5,key:55,voice:'bell',drum:'soft',comp:[2,6],chords:['0','5','0','7','9m','5','7','0'],bass:row('0 - - - 7 - - -'),
 lead:rows('4 - 7 - 12 - 7 -','9 - 7 - 4 - - -','4 - 2 - 0 - 4 -','7 - - - - - - -','12 - 7 - 3 - 7 -','4 - 7 - 9 - - -','7 - 4 - 2 - 4 -','0 - - - - - - -')},
// slow and warm, for thinking
slide:{beat:.54,swing:.58,key:51,voice:'soft',drum:'brush',comp:[2,5],chords:['0','9m','2m','7','0','4m','5','7'],bass:row('0 - - 0 7 - - -'),
 lead:rows('- - 4 7 - 9 7 -','- - 3 5 - 7 - -','- - 3 7 - 5 3 -','4 - 2 - - - - -','- - 7 9 - 12 9 -','7 - 5 3 - - - -','- - 4 7 - 4 2 -','0 - 2 - - - - -')},
// quick and shiny
bricks:{beat:.35,swing:.5,key:52,voice:'reed',drum:'rock',comp:[3,6],chords:['0','7','9m','5','0','7','5','7'],bass:row('0 0 0 7 0 0 7 12'),
 lead:rows('7 - 12 - 9 7 - 4','7 - 4 2 - 4 - -','7 - 12 - 10 7 - 3','4 - 7 - 9 - - -','12 - 12 9 - 7 9 -','7 - 9 7 - 4 2 -','4 - 7 9 - 12 - 9','7 - 4 - 2 - - -')},
// down the line. The engine itself puffs along on every beat
train:{beat:.33,swing:.54,key:50,voice:'pluck',drum:'none',puff:true,comp:[2,6],chords:['0','0','5','0','0','0','7','0'],bass:row('0 - - - 7 - - -'),
 lead:rows('7 - 9 7 4 - 7 -','9 7 4 2 0 - - -','4 - 7 9 7 - 4 -','7 - 4 2 0 - - -','12 - 9 7 9 - 7 -','4 7 9 7 4 - - -','2 4 7 4 2 - 4 -','0 - 4 - 0 - - -')},
// hold on tight
rocks:{beat:.35,swing:.5,key:45,voice:'soft',drum:'rock',comp:[2,5,7],chords:['0m','8','3','10','0m','8','5m','7m'],bass:row('0 0 0 12 0 0 10 12'),
 lead:rows('7 - - 10 - - 12 -','7 - 4 - 7 - - -','9 - - 7 - - 4 -','2 - 4 - 7 - - -','12 - - 15 - - 12 -','9 - 7 - 4 - - -','10 - 7 - 5 - 3 -','7 - 5 - 3 - 0 -')},
// a match by the pool
paddles:{beat:.44,swing:.5,key:50,voice:'soft',drum:'bossa',comp:[1,4,6],chords:['0','0','2m','7','4m','9m','2m','7'],bass:row('0 - - 7 0 - - 7'),
 lead:rows('- 7 9 - 12 - 9 -','7 - - 4 - - - -','- 3 7 - 5 - 3 -','4 - - 2 - - - -','- 7 10 - 12 - 10 -','7 - - 3 - - - -','- 3 5 - 7 - 10 -','9 - - 7 - 4 - -')}}
for(const id in SONGS){const s=SONGS[id];s.chords=s.chords.map(c=>({at:parseInt(c),m:c.endsWith('m')}))}
// Evened out, so no game is louder than another. Measured the way a small speaker plays it
SONGS.soccer=SONGS.paddles
const EVEN={soccer:.38,burger:.34,cops:.37,rover:.37,garden:.41,duck:.43,jelly:.37,lander:.49,match:.44,slide:.49,bricks:.32,train:.41,rocks:.35,paddles:.41}
let noise
function note(ac,to,t,f,d,type,vol,cut){const o=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter();o.type=type;o.frequency.value=f;l.type='lowpass';l.frequency.value=cut;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.setTargetAtTime(vol*.55,t+.02,.08);g.gain.setTargetAtTime(0,t+d*.8,.03);o.connect(l).connect(g).connect(to);o.start(t);o.stop(t+d+.2)}
function brush(ac,to,t,d,vol,cut){if(!noise||noise.sampleRate!==ac.sampleRate){noise=ac.createBuffer(1,ac.sampleRate*.3,ac.sampleRate);const b=noise.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}const s=ac.createBufferSource(),g=ac.createGain(),h=ac.createBiquadFilter();s.buffer=noise;h.type='highpass';h.frequency.value=cut;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(h).connect(g).connect(to);s.start(t);s.stop(t+d+.02)}
function thump(ac,to,t){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(70,t+.09);g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(g).connect(to);o.start(t);o.stop(t+.16)}
const VOICE={
 reed:(ac,to,t,n,d)=>{note(ac,to,t,hz(n),d,'square',.1,3000);note(ac,to,t,hz(n),d,'triangle',.16,6000)},
 soft:(ac,to,t,n,d)=>{note(ac,to,t,hz(n),d*1.25,'triangle',.24,3500);note(ac,to,t,hz(n+12),d,'sine',.05,6000)},
 pluck:(ac,to,t,n)=>{note(ac,to,t,hz(n),.09,'triangle',.3,4500);note(ac,to,t,hz(n),.05,'sawtooth',.08,2800)},
 bell:(ac,to,t,n,d)=>{note(ac,to,t,hz(n),d*1.5,'sine',.22,8000);note(ac,to,t,hz(n+24),.06,'sine',.06,9000)}}
// A soft puff of steam. The first of every four is the strongest
function puff(ac,to,t,first){const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(1500,t);l.frequency.exponentialRampToValueAtTime(420,t+.16);l.connect(to);brush(ac,l,t,first?.19:.13,first?.5:.3,180)}
// One half beat of the song. Gives back how long it lasts. With swing the first of two is longer
function step(ac,to,s,n,t){
 const bar=Math.floor(n/8),q=n%8,c=s.chords[bar%s.chords.length],root=s.key+c.at,long=s.beat*(q%2?1-s.swing:s.swing),d=DRUM[s.drum],round=Math.floor(bar/s.lead.length)%3,b=s.bass[q],quiet=round===2&&bar%s.lead.length<s.lead.length/2,m=quiet?null:s.lead[bar%s.lead.length][q]
 // The bass stays between low F and E, where a small speaker can still play it
 const low=root-12*Math.floor((root-41)/12)
 if(b!==null){note(ac,to,t,hz(low+b),long*(s.bass[(q+1)%8]===null?1.7:.95),'triangle',.42,1400);note(ac,to,t,hz(low+b),long*.8,'sawtooth',.07,900)}
 const mid=root-12*Math.floor((root-55)/12);if(s.comp.includes(q))for(const x of [0,c.m?3:4,7])note(ac,to,t,hz(mid+x),s.drum==='soft'?s.beat*.8:.1,s.drum==='soft'?'sine':'square',s.drum==='soft'?.07:.04,2600)
 if(m!==null)VOICE[s.voice](ac,to,t,mid+12+m-(mid>=63?12:0),long*1.1)
 if(d.h.includes(q))brush(ac,to,t,.05,q%2?.035:.06,7000);if(d.s.includes(q))brush(ac,to,t,.12,.18,1800);if(d.k.includes(q))thump(ac,to,t)
 if(s.puff&&q%2===0)puff(ac,to,t,q===0);return long
}
// Two friendly notes on a steam whistle, far off
function whistle(){const a=audio();if(!a)return;const {ac,out}=a,to=ac.createGain();to.gain.value=.55;to.connect(out);for(const [w,d] of [[0,.22],[.32,.62]]){const t=ac.currentTime+.03+w
  for(const [f,v] of [[466,.06],[554,.05],[698,.04]]){const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(f*.94,t);o.frequency.linearRampToValueAtTime(f,t+.07);o.frequency.setValueAtTime(f,t+d);o.frequency.linearRampToValueAtTime(f*.95,t+d+.12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.06);g.gain.setValueAtTime(v,t+d);g.gain.linearRampToValueAtTime(0,t+d+.16);o.connect(g).connect(to);o.start(t);o.stop(t+d+.2)}
  brush(ac,to,t,Math.min(.28,d),.03,1500)}setTimeout(()=>to.disconnect(),1800)}
const OFF='family-tv-game-music';let off=false;try{off=localStorage.getItem(OFF)==='off'}catch{}
let timer=0,bus=null,id='',n=0,at=0
function stop(){clearInterval(timer);timer=0;id='';if(bus){const b=bus;bus=null;try{b.gain.setTargetAtTime(0,b.context.currentTime,.04)}catch{}setTimeout(()=>b.disconnect(),400)}}
function play(x){
 if(id===x&&!off)return;stop();const s=SONGS[x];if(!s||off)return;const a=audio();if(!a)return;id=x;n=0;at=a.ac.currentTime+.08;bus=a.ac.createGain();bus.gain.value=EVEN[x]||.5;bus.connect(a.out)
 const go=()=>{const {ac}=audio();if(ac.state!=='running'){at=ac.currentTime+.08;return}if(at<ac.currentTime)at=ac.currentTime+.05;while(at<ac.currentTime+.5)at+=step(ac,bus,s,n++,at)};go();timer=setInterval(go,120)
}
return {play,stop,whistle,songs:Object.keys(SONGS),get wanted(){return !off},set wanted(x){off=!x;try{off?localStorage.setItem(OFF,'off'):localStorage.removeItem(OFF)}catch{}if(off)stop()},get on(){return id},get steps(){return n},
 // For the tests: the whole tune worked out at once
 async render(x,secs=30){const ac=new OfflineAudioContext(1,48000*secs,48000),b=ac.createGain();b.gain.value=EVEN[x]||.5;b.connect(ac.destination);let t=.05,i=0;while(t<secs-1)t+=step(ac,b,SONGS[x],i++,t);return (await ac.startRendering()).getChannelData(0)}}
}
