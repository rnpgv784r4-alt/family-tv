// Makes a lighter copy of a heavy video, in the size of this screen. Runs on this device; nothing is sent anywhere
const realFetch=self.fetch.bind(self);self.fetch=(u,o)=>{const x=new URL(u?.url||u,self.location.href);return x.origin===self.location.origin||x.protocol==='blob:'?realFetch(u,o):Promise.reject(new TypeError('blocked'))}
let job=null
self.onmessage=async e=>{
 const o=e.data;if(o.stop){job?.cancel().catch(()=>{});return}
 try{
  const M=await import('./media.mjs'),input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(o.file)}),t=await input.getPrimaryVideoTrack();if(!t)throw Error('no picture')
  const W=t.displayWidth??await t.getDisplayWidth?.(),H=t.displayHeight??await t.getDisplayHeight?.(),stats=await t.computePacketStats(200),fps=stats.averagePacketRate||30,secs=await input.computeDuration()
  if(o.look){self.postMessage({id:o.id,W,H,fps,secs,can:await t.canDecode()});return}
  const k=Math.min(1,o.long/Math.max(W,H),o.short/Math.min(W,H)),even=x=>Math.max(2,Math.round(x*k/2)*2),rate=o.fps&&fps>o.fps+2?o.fps:0
  const target=new M.BufferTarget(),output=new M.Output({format:new M.Mp4OutputFormat({fastStart:'in-memory'}),target})
  job=await M.Conversion.init({input,output,tracks:'primary',showWarnings:false,video:{width:even(W),height:even(H),fit:'fill',codec:'avc',bitrate:(rate||fps)>40?7e6:5e6,forceTranscode:true,allowRotationMetadata:false,...(rate?{frameRate:rate}:{})}})
  if(!job.isValid||job.discardedTracks.some(d=>d.track.type==='video'))throw Error('cannot: '+job.discardedTracks.map(d=>d.reason))
  const lost=job.discardedTracks.some(d=>d.track.type==='audio');if(lost)throw Error('sound')
  let last=0;job.onProgress=p=>{const n=Math.floor(p*100);if(n>last){last=n;self.postMessage({id:o.id,part:n})}}
  await job.execute();self.postMessage({id:o.id,done:new Blob([target.buffer],{type:'video/mp4'}),W:even(W),H:even(H),fps:rate||fps})
 }catch(x){self.postMessage({id:o.id,why:String(x?.message||x)})}finally{job=null}
}
