// Says what kind of place or people a picture shows: city, nature, little kids or something else. Runs on this device; no picture is sent anywhere
const realFetch=self.fetch.bind(self);self.fetch=(u,o)=>{const x=new URL(u?.url||u,self.location.href);return x.origin===self.location.origin||x.protocol==='blob:'||x.protocol==='data:'?realFetch(u,o):Promise.reject(new TypeError('blocked'))}
const N=224,M=[.48145466,.4578275,.40821073],S=[.26862954,.26130258,.27577711];let ready
async function open_({wasm,model,words}){const ort=await import('../deep/run.mjs');ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=wasm;return {ort,words,s:await ort.InferenceSession.create(new Uint8Array(model),{executionProviders:['wasm']})}}
async function look(pic){
 const {ort,words,s}=await ready,c=new OffscreenCanvas(N,N),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(pic,0,0,N,N);pic.close();const p=g.getImageData(0,0,N,N).data,x=new Float32Array(3*N*N);let green=0
 for(let i=0;i<N*N;i++){const r=p[i*4],a=p[i*4+1],b=p[i*4+2];x[i]=(r/255-M[0])/S[0];x[N*N+i]=(a/255-M[1])/S[1];x[2*N*N+i]=(b/255-M[2])/S[2];if(a>r*1.04&&a>b*1.12&&a>38)green++}
 const e=(await s.run({pic:new ort.Tensor('float32',x,[1,3,N,N])})).e.data,all=[];for(const [k,l] of Object.entries(words.kinds))for(const w of l){let d=0;for(let i=0;i<w.length;i++)d+=w[i]*e[i];all.push([k,d*words.scale])}
 const top=Math.max(...all.map(a=>a[1])),out={};let sum=0;for(const [k,d] of all){const v=Math.exp(d-top);sum+=v;out[k]=(out[k]||0)+v}for(const k in out)out[k]=+(out[k]/sum).toFixed(3);return {...out,green:+(green/(N*N)).toFixed(3)}
}
self.onmessage=async e=>{const o=e.data;if(o.model){ready=open_(o);ready.then(()=>self.postMessage({ready:true}),()=>self.postMessage({ready:false}));return}
 try{self.postMessage({id:o.id,r:await look(o.pic)})}catch(x){self.postMessage({id:o.id,why:String(x)})}}
