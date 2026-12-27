// Guesses how near everything in a photo is, away from the main page so nothing stutters. Runs on this device; no picture is sent anywhere
const realFetch=self.fetch.bind(self);self.fetch=(u,o)=>{const x=new URL(u?.url||u,self.location.href);return x.origin===self.location.origin||x.protocol==='blob:'||x.protocol==='data:'?realFetch(u,o):Promise.reject(new TypeError('blocked'))}
const N=256,K=[1,4,6,4,1];let ready
async function open_({wasm,model}){const ort=await import('./run.mjs');ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=wasm;const s=await ort.InferenceSession.create(new Uint8Array(model),{executionProviders:['wasm']});return {ort,s}}
async function look(pic){
 const {ort,s}=await ready,c=new OffscreenCanvas(N,N),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(pic,0,0,N,N);pic.close()
 const p=g.getImageData(0,0,N,N).data,x=new Float32Array(3*N*N),M=[.485,.456,.406],S=[.229,.224,.225];for(let i=0;i<N*N;i++)for(let k=0;k<3;k++)x[k*N*N+i]=(p[i*4+k]/255-M[k])/S[k]
 const r=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',x,[1,3,N,N])}),d=Float32Array.from(r[s.outputNames[0]].data)
 // The outermost rows are unreliable, so they take after the ones inside
 const q=v=>Math.min(N-5,Math.max(4,v)),at=(x,y)=>d[q(y)*N+q(x)],wide=new Float32Array(N*N),out=new Uint8Array(N*N)
 // Near things reach a little past their edge, so an edge never tears
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let m=-1e9;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++)if(i*i+j*j<6)m=Math.max(m,at(x+i,y+j));wide[y*N+x]=m}
 const order=Float32Array.from(wide).sort();const a=order[Math.floor(N*N*.02)],b=order[Math.floor(N*N*.98)];const e=(x,y)=>wide[Math.min(N-1,Math.max(0,y))*N+Math.min(N-1,Math.max(0,x))]
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let t=0;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++)t+=e(x+i,y+j)*K[i+2]*K[j+2];out[y*N+x]=b>a?Math.max(0,Math.min(255,Math.round((t/256-a)/(b-a)*255))):0}
 return out
}
self.onmessage=async e=>{const o=e.data;if(o.model){ready=open_(o);ready.then(()=>self.postMessage({ready:true}),x=>self.postMessage({ready:false,why:String(x)}));return}
 try{const map=await look(o.pic);self.postMessage({id:o.id,map},[map.buffer])}catch(x){self.postMessage({id:o.id,why:String(x)})}}
