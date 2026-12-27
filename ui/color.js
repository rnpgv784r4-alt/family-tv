// Auto color: looks at a tiny copy of a photo and works out a gentle fix, a bit like Auto in a photo app.
// The photo itself is never changed. Takes RGBA numbers, returns {tables:[r,g,b], saturate} or null when it's fine as it is.
(root=>{
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function colorPlan(d){
 const n=d.length/4,lum=new Float32Array(n);let chroma=0,r=0,g=0,b=0,k=0
 for(let i=0;i<n;i++){
  const R=d[i*4],G=d[i*4+1],B=d[i*4+2],hi=Math.max(R,G,B),lo=Math.min(R,G,B);lum[i]=.2126*R+.7152*G+.0722*B;chroma+=hi?(hi-lo)/hi:0
 }
 chroma/=n;const sorted=Float32Array.from(lum).sort(),at=p=>sorted[Math.min(n-1,Math.floor(p*n))]
 // Color cast: judged only from bright areas that should be gray or white, such as snow, walls and clouds.
 // Warm areas count only when they're very close to gray, so skin and lamplight keep their warmth
 for(let i=0;i<n;i++){const R=d[i*4],G=d[i*4+1],B=d[i*4+2],hi=Math.max(R,G,B),lo=Math.min(R,G,B);if(lum[i]>=at(.6)&&hi<252&&hi>60&&(hi-lo)/hi<(B>=R?.3:.13)){r+=R;g+=G;b+=B;k++}}
 let gain=[1,1,1]
 if(k>n*.05){const m=(r+g+b)/3;gain=[r,g,b].map(x=>clamp(1+(m/x-1)*.5,.93,1.08))}
 // Dark and light ends, then the middle. Snowy and night photos are meant to be bright or dark, so the push is small
 const low=Math.min(at(.005),32)*.6,high=255-(255-Math.max(at(.995),200))*.6,mid=clamp((at(.5)-low)/(high-low),.02,.98)
 const bend=clamp(1+(Math.log(.46)/Math.log(mid)-1)*.4,.78,1.04),saturate=clamp(1+(.34-chroma)*.45,1,1.12)*(chroma<.03?0:1)||1
 const change=Math.max(...gain.map(x=>Math.abs(x-1)*2.5),low/60,(255-high)/60,Math.abs(bend-1)*2,(saturate-1)*2)
 if(change<.08)return null
 const tables=gain.map(x=>Array.from({length:17},(_,i)=>+Math.pow(clamp((i/16*255*x-low)/(high-low),0,1),bend).toFixed(4)))
 return {tables,saturate:+saturate.toFixed(3)}
}
// Adds what someone chose by hand. Each slider runs from -100 to 100, and color -100 is black and white
function colorMix(plan,fix){
 const {b=0,c=0,w=0,s=0}=fix||{};if(!plan&&!b&&!c&&!w&&!s)return null
 const line=Array.from({length:17},(_,i)=>i/16),tables=(plan?.tables||[line,line,line]).map((t,k)=>t.map(v=>{
  v*=1+[.18,.02,-.18][k]*w/100;v=Math.pow(clamp(v,0,1),Math.pow(2,-b/100*1.1));return +clamp(.5+(v-.5)*(1+c/100*.7),0,1).toFixed(4)}))
 return {tables,saturate:+((plan?.saturate??1)*(s<0?1+s/100:1+s/100*.9)).toFixed(3)}
}
root.colorPlan=colorPlan;root.colorMix=colorMix
})(typeof module==='object'&&module.exports?module.exports:window)
