// Repacks a video so a television's browser can take it in small pieces, the way streaming works. The picture and sound themselves aren't changed. Runs on this device
const realFetch=self.fetch.bind(self);self.fetch=(u,o)=>{const x=new URL(u?.url||u,self.location.href);return x.origin===self.location.origin||x.protocol==='blob:'?realFetch(u,o):Promise.reject(new TypeError('blocked'))}
self.onmessage=async e=>{
 const o=e.data
 try{
  const M=await import('./media.mjs'),input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(o.file)}),t=await input.getPrimaryVideoTrack();if(!t)throw Error('no picture')
  const parts=[];let small=[],held=0;const flush=()=>{if(held){parts.push(new Blob(small));small=[];held=0}}
  const target=new M.StreamTarget(new WritableStream({write(c){small.push(c.data.slice());held+=c.data.byteLength;if(held>4e6)flush()}})),output=new M.Output({format:new M.Mp4OutputFormat({fastStart:'fragmented',minimumFragmentDuration:1}),target})
  const job=await M.Conversion.init({input,output,tracks:'primary',showWarnings:false})
  if(!job.isValid||job.discardedTracks.some(d=>d.track.type==='video'))throw Error('cannot: '+job.discardedTracks.map(d=>d.reason))
  await job.execute();flush();self.postMessage({id:o.id,done:new Blob(parts,{type:'video/mp4'}),mime:await output.getMimeType(),turned:t.rotation||0})
 }catch(x){self.postMessage({id:o.id,why:String(x?.message||x)})}
}
