// Runs a Sega Master System game with jsSMS by Guillaume Marty (GPL 3.0 or later; license and source are in this folder). This file is under the same license.
// It only ever gets the game handed over by the page around it, and contacts nobody
(()=>{
const cv=document.querySelector('canvas'),g=cv.getContext('2d',{alpha:false}),BIT={up:1,down:2,left:4,right:8,a:16,b:32},held=new Set(),held2=new Set()
const soft=smoothPicture(cv);let emu=null,gain=null,clock=0,vol=.8,last=0,rest=0,raf=0,stopped=true,edge=-1
const pads=()=>{if(emu){let one=[...held].reduce((v,k)=>v&~BIT[k],255),two=255;/* The second controller's up and down sit beside the first one's buttons, the rest is on the other line */for(const k of held2){const a={up:64,down:128}[k];if(a)one&=~a;else two&=~{left:1,right:2,a:4,b:8}[k]}emu.keyboard.controller1=one;emu.keyboard.controller2=two}}
function UI(sms){
 this.main=sms;this.canvasImageData=g.createImageData(256,192);this.reset=this.updateStatus=()=>{}
 this.writeFrame=()=>{g.putImageData(this.canvasImageData,0,0);soft.draw(this.canvasImageData.data,256,192)
  // Many games hide the first 8 columns behind an empty strip. It is pushed off the screen, so there is picture on every side
  const e=sms.vdp.vdpreg?.[0]&32?1:0;if(e!==edge){edge=e;cv.style.width=e?100*256/248+'%':'100%';cv.style.left=e?-100*8/248+'%':'0'}}
 this.writeAudio=b=>{try{const a=sms.audioContext;if(!gain||stopped||a.state!=='running')return;const c=a.createBuffer(1,b.length,b.sampleRate),s=a.createBufferSource();c.copyToChannel(b.getChannelData(0),0);s.buffer=c;s.connect(gain);if(clock<a.currentTime||clock>a.currentTime+.12)clock=a.currentTime+.03;s.start(clock);clock+=c.duration}catch{}}
}
function tick(t){raf=requestAnimationFrame(tick);if(stopped||document.hidden){last=t;rest=0;return}rest+=Math.min(60,t-(last||t));last=t;const step=1000/(emu.fps||60);for(let n=0;rest>=step&&n<4;n++){rest-=step;emu.nextStep()}}
window.deck={
 start(u){
  let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));emu=new JSSMS({ui:UI,DEBUG:false,ENABLE_COMPILER:false});if(!emu.readRomDirectly(s,'game.sms'))throw Error('game')
  emu.reset();emu.vdp.forceFullRedraw();gain=emu.audioContext.createGain();gain.gain.value=vol;gain.connect(emu.audioContext.destination);stopped=false;raf=requestAnimationFrame(tick);this.wake()},
 press(k,on,who=1){if(!BIT[k])return;const h=who===2?held2:held;on?h.add(k):h.delete(k);pads();if(on)this.wake()},free(who){if(who!==2)held.clear();if(who!==1)held2.clear();pads()},get held(){return [...held]},get held2(){return [...held2]},
 pause(x){stopped=!!x;this.free();if(gain)gain.gain.value=x?0:vol;if(!x)this.wake()},
 smooth(x){soft.set(x)},get smoothed(){return soft.on},get tooSlow(){return soft.slow},level(n){vol=Math.max(0,Math.min(1,n));if(gain&&!stopped)gain.gain.value=vol},wake(){emu?.audioContext?.resume?.().catch(()=>{})},
 get sound(){return gain?{ctx:emu.audioContext,node:gain}:null},get stopped(){return stopped},
 end(){cancelAnimationFrame(raf);soft.end();stopped=true;held.clear();try{emu?.stop();emu?.audioContext?.close()}catch{}emu=gain=null}}
})()
