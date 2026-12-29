// Takes steady background noise out of a video's sound: wind, hum, hiss, a fan. Runs on this device.
// It learns the quietest level of every pitch, and turns each pitch down whenever little more than that is there
const N=1024,HOP=256,HALF=N/2
const LEVEL=[null,{floor:.4,over:1.6},{floor:.16,over:2.4},{floor:.05,over:3.4},{floor:.025,buzz:true}]
// Insects and other buzzing swell and fade, so their quietest moment says little. Here each pitch learns its usual level instead, and only what stands well above it is let through
const NEED=(k,hz)=>{const f=k*hz;return f<300?2.5:f<2800?4:f<9000?9:6}
const win=Float32Array.from({length:N},(_,i)=>Math.sqrt(.5-.5*Math.cos(2*Math.PI*i/N)))
const cos=new Float32Array(HALF),sin=new Float32Array(HALF),rev=new Uint16Array(N)
for(let i=0;i<HALF;i++){cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=-Math.sin(2*Math.PI*i/N)}
for(let i=0;i<N;i++){let r=0;for(let b=0;b<10;b++)if(i>>b&1)r|=1<<9-b;rev[i]=r}
function fft(re,im,back){
 for(let i=0;i<N;i++){const j=rev[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let s=2;s<=N;s<<=1){const h=s>>1,d=N/s;for(let i=0;i<N;i+=s)for(let k=0;k<h;k++){const c=cos[k*d],z=back?-sin[k*d]:sin[k*d],a=i+k,b=a+h,x=re[b]*c-im[b]*z,y=re[b]*z+im[b]*c;re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y}}
 if(back)for(let i=0;i<N;i++){re[i]/=N;im[i]/=N}
}
class Channel{
 constructor(){this.in=new Float32Array(N);this.out=new Float32Array(N+HOP);this.re=new Float32Array(N);this.im=new Float32Array(N);this.p=new Float32Array(HALF+1);this.g=new Float32Array(HALF+1).fill(1);this.fresh()}
 fresh(){this.noise=this.usual=null;this.seen=0}
 frame(set){
  const {re,im,p,g}=this;for(let i=0;i<N;i++){re[i]=this.in[i]*win[i];im[i]=0}fft(re,im,false)
  if(!this.noise)this.noise=new Float32Array(HALF+1)
  const start=this.seen<24,q=this.noise;this.seen++
  for(let k=0;k<=HALF;k++){const e=re[k]*re[k]+im[k]*im[k];p[k]=this.seen===1?e:p[k]*.7+e*.3;q[k]=start?(q[k]*(this.seen-1)+Math.min(e,this.seen===1?e:q[k]*4+1e-12))/this.seen:p[k]<q[k]?q[k]*.93+p[k]*.07:Math.min(p[k],q[k]*1.0012)}
  if(set.buzz){
   const m=this.usual||=new Float32Array(HALF+1).fill(-140),hz=sampleRate/N,step=Math.max(.025,Math.min(6,24/this.seen))
   for(let k=0;k<=HALF;k++){const l=10*Math.log10(p[k]+1e-14);m[k]=this.seen<3?l:m[k]+(l>m[k]?step:-step)}
   for(let k=0;k<=HALF;k++){const a=k?p[k-1]:p[k],b=k<HALF?p[k+1]:p[k],s=(a+2*p[k]+b)/4,u=Math.max(m[k],(k?m[k-1]:m[k])-2,(k<HALF?m[k+1]:m[k])-2),over=s/(10**(u/10)*NEED(k,hz)+1e-14);let w=over>=1?Math.min(1,Math.sqrt(1-.55/over)*1.1):Math.max(set.floor,.7*over*over);if(k*hz<85)w=set.floor;g[k]=w>g[k]?g[k]*.45+w*.55:g[k]*.8+w*.2}
  }else{
  let last=0;const low=Math.ceil(85/(sampleRate/N))
  for(let k=0;k<=HALF;k++){
   const a=k?p[k-1]:p[k],b=k<HALF?p[k+1]:p[k],s=(a+2*p[k]+b)/4;let w=Math.max(set.floor,1-set.over*q[k]*1.9/(s+1e-14));if(k<low)w=Math.min(w,set.floor)
   g[k]=w>g[k]?g[k]*.35+w*.65:g[k]*.82+w*.18
  }
  }
  for(let k=0;k<=HALF;k++){const w=g[k];re[k]*=w;im[k]*=w;if(k&&k<HALF){re[N-k]*=w;im[N-k]*=w}}
  fft(re,im,true);for(let i=0;i<N;i++)this.out[i]+=re[i]*win[i]*.5
 }
}
registerProcessor('family-tv-clean',class extends AudioWorkletProcessor{
 constructor(o){super();this.level=o.processorOptions?.level||0;this.ch=[new Channel(),new Channel()];this.fill=0;this.port.onmessage=e=>{if('level' in e.data)this.level=e.data.level;if(e.data.fresh)for(const c of this.ch)c.fresh()}}
 process(inputs,outputs){
  const input=inputs[0],out=outputs[0],n=out[0].length;if(!input.length){for(const c of this.ch)if(c.quiet!==true){}}
  // 128 samples at a time; a frame is worked on every 256
  for(let c=0;c<out.length;c++){
   const x=input[c]||input[0],h=this.ch[c];h.in.copyWithin(0,n);if(x)h.in.set(x,N-n);else h.in.fill(0,N-n)
  }
  this.fill+=n
  if(this.fill>=HOP){this.fill=0;const set=LEVEL[this.level];for(let c=0;c<out.length;c++){const h=this.ch[c];if(set)h.frame(set);else for(let i=0;i<N;i++)h.out[i]+=h.in[i]*win[i]*win[i]*.5}}
  for(let c=0;c<out.length;c++){const h=this.ch[c],o=out[c];o.set(h.out.subarray(0,n));h.out.copyWithin(0,n);h.out.fill(0,h.out.length-n)}
  return true
 }
})
