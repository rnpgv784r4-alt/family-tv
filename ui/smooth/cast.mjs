// Repacks a video so a television's browser can take it in small pieces, the way streaming works. The picture and sound themselves aren't changed. Runs on this device
const realFetch=self.fetch.bind(self);self.fetch=(u,o)=>{const x=new URL(u?.url||u,self.location.href);return x.origin===self.location.origin||x.protocol==='blob:'?realFetch(u,o):Promise.reject(new TypeError('blocked'))}
self.onmessage=async e=>{
 const o=e.data
 try{
  const M=await import('./media.mjs')
  // two: picture and sound as separate files, one after the other in one parcel. Otherwise both together
  const make=async opts=>{
   const input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(o.file)}),parts=[];let small=[],held=0;const flush=()=>{if(held){parts.push(new Blob(small));small=[];held=0}}
   const target=new M.StreamTarget(new WritableStream({write(c){small.push(c.data.slice());held+=c.data.byteLength;if(held>4e6)flush()}})),output=new M.Output({format:new M.Mp4OutputFormat({fastStart:'fragmented',minimumFragmentDuration:1}),target})
   const job=await M.Conversion.init({input,output,tracks:'primary',showWarnings:false,...opts});if(!job.isValid||!opts.video&&job.discardedTracks.some(d=>d.track.type==='video'&&d.reason!=='discarded_by_user'))throw Error('cannot: '+job.discardedTracks.map(d=>d.reason))
   await job.execute();flush();return {blob:new Blob(parts),mime:await output.getMimeType()}
  }
  if(o.song){const x=await make({video:{discard:true}});self.postMessage({id:o.id,done:x.blob,mimes:[x.mime],cuts:[x.blob.size]});return}
  const input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(o.file)}),t=await input.getPrimaryVideoTrack(),a=await input.getPrimaryAudioTrack();if(!t)throw Error('no picture')
  const l=!o.two||!a?[await make({})]:[await make({audio:{discard:true}}),await make({video:{discard:true}})]
  self.postMessage({id:o.id,done:new Blob(l.map(x=>x.blob),{type:'video/mp4'}),mimes:l.map(x=>x.mime),cuts:l.map(x=>x.blob.size),turned:t.rotation||0})
 }catch(x){self.postMessage({id:o.id,why:String(x?.message||x)})}
}
