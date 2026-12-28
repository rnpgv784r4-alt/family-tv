// Finds the people (or whatever stands in front) in a photo, and changes the light and color of only them. Runs on this device; no picture is sent anywhere
const realFetch=self.fetch.bind(self);self.fetch=(u,o)=>{const x=new URL(u?.url||u,self.location.href);return x.origin===self.location.origin||x.protocol==='blob:'||x.protocol==='data:'?realFetch(u,o):Promise.reject(new TypeError('blocked'))}
const N=320;let ready
async function open_({wasm,model}){const ort=await import('../deep/run.mjs');ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=wasm;return {ort,s:await ort.InferenceSession.create(new Uint8Array(model),{executionProviders:['wasm']})}}
const paint=(pic,w,h)=>{const c=new OffscreenCanvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(pic,0,0,w,h);return [c,g]}
async function find(pic){
 const {ort,s}=await ready,p=paint(pic,N,N)[1].getImageData(0,0,N,N).data,x=new Float32Array(3*N*N),M=[.485,.456,.406],S=[.229,.224,.225];let top=1;for(let i=0;i<p.length;i++)if(i%4<3&&p[i]>top)top=p[i]
 for(let i=0;i<N*N;i++)for(let c=0;c<3;c++)x[c*N*N+i]=(p[i*4+c]/top-M[c])/S[c]
 const o=(await s.run({[s.inputNames[0]]:new ort.Tensor('float32',x,[1,3,N,N])}))[s.outputNames[0]].data,m=new Uint8Array(N*N);let lo=1,hi=0;for(let i=0;i<N*N;i++){if(o[i]<lo)lo=o[i];if(o[i]>hi)hi=o[i]}
 if(hi<.5)return m;for(let i=0;i<N*N;i++)m[i]=Math.round((o[i]-lo)/(hi-lo||1)*255);return m
}
// Which separate groups there are, and which of them were left out. Soft edges go with the nearest group
function groups(m,off){
 const id=new Int16Array(N*N),areas=[];let q=[],n=0
 for(let i=0;i<N*N;i++)if(m[i]>127&&!id[i]){n++;let a=0;q=[i];id[i]=n;while(q.length){const j=q.pop(),x=j%N;a++;for(const k of [x?j-1:-1,x<N-1?j+1:-1,j-N,j+N])if(k>=0&&k<N*N&&m[k]>127&&!id[k]){id[k]=n;q.push(k)}}areas[n]=a}
 let edge=[];for(let i=0;i<N*N;i++)if(id[i])edge.push(i);for(let r=0;r<8;r++){const next=[];for(const j of edge){const x=j%N;for(const k of [x?j-1:-1,x<N-1?j+1:-1,j-N,j+N])if(k>=0&&k<N*N&&!id[k]&&m[k]>6){id[k]=id[j];next.push(k)}}edge=next}
 const small=N*N*.004,gone=new Set();for(let i=1;i<=n;i++)if(areas[i]<small)gone.add(i)
 const real=[];for(let i=1;i<=n;i++)if(!gone.has(i))real.push(i);const hit=(x,y)=>{const X=Math.round(x*(N-1)),Y=Math.round(y*(N-1));for(let r=0;r<14;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const a=X+dx,b=Y+dy;if(a>=0&&b>=0&&a<N&&b<N){const g=id[b*N+a];if(g&&!gone.has(g))return g}}return 0}
 const left=new Set((off||[]).map(p=>hit(...p)).filter(Boolean)),out=new Uint8Array(N*N);for(let i=0;i<N*N;i++)out[i]=id[i]&&!gone.has(id[i])&&!left.has(id[i])?m[i]:0
 return {out,hit,left,real}
}
// Lets the edge follow the edges in the photo itself (a guided filter), so hair and shoulders don't get a glow
function box(a,w,h,r){const t=new Float32Array(w*h),o=new Float32Array(w*h);for(let y=0;y<h;y++){let s=0;for(let x=-r;x<w;x++){if(x+r<w)s+=a[y*w+x+r];if(x-r-1>=0)s-=a[y*w+x-r-1];if(x>=0)t[y*w+x]=s/(Math.min(w-1,x+r)-Math.max(0,x-r)+1)}}
 for(let x=0;x<w;x++){let s=0;for(let y=-r;y<h;y++){if(y+r<h)s+=t[(y+r)*w+x];if(y-r-1>=0)s-=t[(y-r-1)*w+x];if(y>=0)o[y*w+x]=s/(Math.min(h-1,y+r)-Math.max(0,y-r)+1)}}return o}
function refine(mask,pic,W,H){
 const k=Math.min(1,560/Math.max(W,H)),w=Math.max(2,Math.round(W*k)),h=Math.max(2,Math.round(H*k)),mc=new OffscreenCanvas(N,N),d=new ImageData(N,N);for(let i=0;i<N*N;i++){d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=mask[i];d.data[i*4+3]=255}mc.getContext('2d').putImageData(d,0,0)
 const pm=paint(mc,w,h)[1].getImageData(0,0,w,h).data,pi=paint(pic,w,h)[1].getImageData(0,0,w,h).data,n=w*h,I=new Float32Array(n),P=new Float32Array(n),IP=new Float32Array(n),II=new Float32Array(n)
 for(let i=0;i<n;i++){I[i]=(.3*pi[i*4]+.59*pi[i*4+1]+.11*pi[i*4+2])/255;P[i]=pm[i*4]/255;IP[i]=I[i]*P[i];II[i]=I[i]*I[i]}
 const r=5,mi=box(I,w,h,r),mp=box(P,w,h,r),a=box(IP,w,h,r),v=box(II,w,h,r),b=new Float32Array(n);for(let i=0;i<n;i++){const va=v[i]-mi[i]*mi[i];a[i]=(a[i]-mi[i]*mp[i])/(va+.002);b[i]=mp[i]-a[i]*mi[i]}
 const ma=box(a,w,h,r),mb=box(b,w,h,r),o=new ImageData(w,h);for(let i=0;i<n;i++){const q=Math.max(0,Math.min(1,(ma[i]*I[i]+mb[i]-.12)/.76));o.data[i*4]=o.data[i*4+1]=o.data[i*4+2]=q*255;o.data[i*4+3]=255}
 const oc=new OffscreenCanvas(w,h);oc.getContext('2d').putImageData(o,0,0);return oc
}
function lit(pic,mask,off,plan,most){
 const k=Math.min(1,most/Math.max(pic.width,pic.height)),W=Math.round(pic.width*k),H=Math.round(pic.height*k),[c,g]=paint(pic,W,H),d=g.getImageData(0,0,W,H),p=d.data,a=paint(refine(groups(mask,off).out,pic,W,H),W,H)[1].getImageData(0,0,W,H).data
 const lut=plan.tables.map(t=>Uint8ClampedArray.from({length:256},(_,i)=>{const x=i/255*16,j=Math.min(15,Math.floor(x));return (t[j]+(t[j+1]-t[j])*(x-j))*255})),S=plan.saturate
 for(let i=0;i<p.length;i+=4){const q=a[i]/255;if(q<.004)continue;let R=lut[0][p[i]],G=lut[1][p[i+1]],B=lut[2][p[i+2]];const L=.2126*R+.7152*G+.0722*B;R=L+(R-L)*S;G=L+(G-L)*S;B=L+(B-L)*S;p[i]+=(R-p[i])*q;p[i+1]+=(G-p[i+1])*q;p[i+2]+=(B-p[i+2])*q}
 g.putImageData(d,0,0);return c.convertToBlob({type:'image/jpeg',quality:.92})
}
// A small picture for the phone: the chosen ones as they are, the rest dark
function show(pic,mask,off){const k=520/Math.max(pic.width,pic.height),W=Math.round(pic.width*k),H=Math.round(pic.height*k),[c,g]=paint(pic,W,H),d=g.getImageData(0,0,W,H),p=d.data,a=paint(refine(groups(mask,off).out,pic,W,H),W,H)[1].getImageData(0,0,W,H).data;for(let i=0;i<p.length;i+=4){const q=.28+.72*a[i]/255;p[i]*=q;p[i+1]*=q;p[i+2]*=q}g.putImageData(d,0,0);return c.convertToBlob({type:'image/jpeg',quality:.8})}
self.onmessage=async e=>{const o=e.data;if(o.model){ready=open_(o);ready.then(()=>self.postMessage({ready:true}),x=>self.postMessage({ready:false,why:String(x?.message||x)}));return}
 try{let r;if(o.do==='find')r=await find(o.pic);else if(o.do==='lit')r=await lit(o.pic,o.mask,o.off,o.plan,o.most);else if(o.do==='show')r={pic:await show(o.pic,o.mask,o.off),...(({real,left})=>({all:real.length,on:real.length-left.size}))(groups(o.mask,o.off))};else{const g=groups(o.mask,o.off),h=g.hit(o.x,o.y);r=!h?o.off||[]:g.left.has(h)?(o.off||[]).filter(p=>g.hit(...p)!==h):[...(o.off||[]),[o.x,o.y]]}
  o.pic?.close?.();self.postMessage({id:o.id,r})}catch(x){self.postMessage({id:o.id,why:String(x?.message||x)})}}
