// Redraws a small part of a photo four times as large, with crisper edges. Runs on this device; no picture is sent anywhere
const realFetch=self.fetch.bind(self);self.fetch=(u,o)=>{const x=new URL(u?.url||u,self.location.href);return x.origin===self.location.origin||x.protocol==='blob:'||x.protocol==='data:'?realFetch(u,o):Promise.reject(new TypeError('blocked'))}
const T=192,P=12,N=T+2*P,OWN=.2;let ready
async function open_({wasm,model}){const ort=await import('../deep/run.mjs');ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=wasm;return {ort,s:await ort.InferenceSession.create(new Uint8Array(model),{executionProviders:['wasm']})}}
async function redraw({id,pic,W,H}){
 const {ort,s}=await ready,w=pic.width,h=pic.height,a=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});a.drawImage(pic,0,0);const p=a.getImageData(0,0,w,h).data
 const c=new OffscreenCanvas(w*4,h*4),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(pic,0,0,w*4,h*4);pic.close();const nx=Math.ceil(w/T),ny=Math.ceil(h/T),x=new Float32Array(3*N*N),edge=(v,m)=>v<0?0:v>=m?m-1:v;let n=0
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  for(let y=0;y<N;y++){const sy=edge(j*T+y-P,h)*w;for(let q=0;q<N;q++){const o=(sy+edge(i*T+q-P,w))*4,k=y*N+q;x[k]=p[o]/255;x[N*N+k]=p[o+1]/255;x[2*N*N+k]=p[o+2]/255}}
  const r=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',x,[1,3,N,N])}),o=r[s.outputNames[0]].data,M=N*4,tw=Math.min(T,w-i*T)*4,th=Math.min(T,h-j*T)*4,d=g.getImageData(i*T*4,j*T*4,tw,th),q=d.data
  // A fifth of the photo itself and a trace of grain stay in, or skin would look like plastic
  for(let y=0;y<th;y++)for(let z=0;z<tw;z++){const k=(y+P*4)*M+z+P*4,e=(y*tw+z)*4,f=(Math.random()+Math.random()-1)*5;for(let b=0;b<3;b++)q[e+b]=o[b*M*M+k]*255*(1-OWN)+q[e+b]*OWN+f}
  g.putImageData(d,i*T*4,j*T*4);self.postMessage({id,p:++n/(nx*ny)})
 }
 let out=c;if(W<c.width){out=new OffscreenCanvas(W,H);const o=out.getContext('2d');o.imageSmoothingQuality='high';o.drawImage(c,0,0,W,H)}
 return out.convertToBlob({type:'image/jpeg',quality:.9})
}
self.onmessage=async e=>{const m=e.data;if(m.wasm){ready=open_(m);ready.then(()=>self.postMessage({ready:true}),x=>self.postMessage({ready:false,why:String(x?.message||x)}));return}
 try{self.postMessage({id:m.id,r:await redraw(m)})}catch(x){self.postMessage({id:m.id,why:String(x?.message||x)})}}
