// Reads where a photo or video was taken from the file itself. Used by the phone and the TV. Nothing is sent or looked up anywhere
(root=>{
const text=(b,a,z)=>{let s='';for(let i=a;i<z;i++)s+=String.fromCharCode(b[i]);return s}
const good=(a,o)=>Number.isFinite(a)&&Number.isFinite(o)&&Math.abs(a)<=90&&Math.abs(o)<=180&&(a||o)?[+a.toFixed(5),+o.toFixed(5)]:null
// b: bytes, at: where the TIFF part of the Exif block starts
function tiff(b,at){
 const v=new DataView(b.buffer,b.byteOffset+at,b.byteLength-at),le=v.getUint16(0)===0x4949,u16=p=>v.getUint16(p,le),u32=p=>v.getUint32(p,le);if(u16(2)!==42)return null
 const dir=(p,f)=>{const n=u16(p);for(let i=0;i<n&&i<200;i++)f(u16(p+2+i*12),p+2+i*12)};let gps=0;dir(u32(4),(t,p)=>{if(t===0x8825)gps=u32(p+8)});if(!gps)return null
 const g={};dir(gps,(t,p)=>{if(t===1||t===3)g[t]=String.fromCharCode(v.getUint8(p+8));if((t===2||t===4)&&u32(p+4)===3){const o=u32(p+8),x=[0,1,2].map(i=>{const d=u32(o+i*8+4);return d?u32(o+i*8)/d:0});g[t]=x[0]+x[1]/60+x[2]/3600}})
 return g[2]===undefined||g[4]===undefined?null:good(g[1]==='S'?-g[2]:g[2],g[3]==='W'?-g[4]:g[4])
}
function inPhoto(b){for(let i=0;i<b.length-20;i++)if(b[i]===69&&b[i+1]===120&&b[i+2]===105&&b[i+3]===102&&!b[i+4]&&!b[i+5]&&(b[i+6]===73&&b[i+7]===73||b[i+6]===77&&b[i+7]===77)){try{const g=tiff(b,i+6);if(g)return g}catch{}}return null}
async function inFilm(f){
 const read=async(a,z)=>new Uint8Array(await f.slice(a,z).arrayBuffer());let p=0
 for(let n=0;n<200&&p+8<=f.size;n++){
  const h=await read(p,p+16),v=new DataView(h.buffer);let size=v.getUint32(0);const kind=text(h,4,8);if(size===1&&h.length>=16)size=v.getUint32(8)*4294967296+v.getUint32(12);if(!size)size=f.size-p;if(size<8)return null
  if(kind==='moov'){if(size>6e7)return null;const b=await read(p,p+size);for(let i=0;i<b.length-24;i++)if(b[i]===108&&b[i+1]===111&&b[i+2]===99&&b[i+3]===105){/* The other way some phones write it */let q=i+10;while(q<b.length&&b[q])q++;q+=2;if(q+8<=b.length){const w=new DataView(b.buffer,b.byteOffset+q,8),g=good(w.getInt32(4)/65536,w.getInt32(0)/65536);if(g)return g}}else if((b[i]===43||b[i]===45)&&b[i+1]>=48&&b[i+1]<=57){const m=/^([+-]\d{2}(?:\.\d+)?)([+-]\d{3}(?:\.\d+)?)(?:[+-]\d+(?:\.\d+)?)?(?:CRS[^/]*)?\//.exec(text(b,i,Math.min(b.length,i+60)));if(m)return good(+m[1],+m[2])}return null}
  p+=size
 }
 return null
}
// Answers [latitude, longitude], or null when the file doesn't say
root.whereIs=async f=>{try{if(f.type.startsWith('video/')||/\.(mov|mp4|m4v)$/i.test(f.name))return await inFilm(f);if(!f.type.startsWith('image/')&&!/\.(jpe?g|heic|heif)$/i.test(f.name))return null;const far=/hei[cf]/i.test(f.type+f.name);return inPhoto(new Uint8Array(await f.slice(0,far?1.5e7:262144).arrayBuffer()))}catch{return null}}
// Kilometers between two places
root.kmApart=(a,b)=>{const r=Math.PI/180,x=Math.sin((b[0]-a[0])*r/2),y=Math.sin((b[1]-a[1])*r/2);return 12742*Math.asin(Math.min(1,Math.sqrt(x*x+Math.cos(a[0]*r)*Math.cos(b[0]*r)*y*y)))}
// A tiny print of a photo, 64 light-or-dark steps, to recognize the same photo after it was made smaller
root.printOf=async f=>{const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=72;c.height=64;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,72,64);g.drawImage(i,0,0,72,64);const d=g.getImageData(0,0,72,64).data,m=[];for(let y=0;y<8;y++)for(let x=0;x<9;x++){let t=0;for(let b=0;b<8;b++)for(let a=0;a<8;a++){const p=((y*8+b)*72+x*8+a)*4;t+=d[p]*.3+d[p+1]*.59+d[p+2]*.11}m.push(t)}let s='';for(let y=0;y<8;y++)for(let x=0;x<8;x++)s+=m[y*9+x]<m[y*9+x+1]?'1':'0';return s}catch{return ''}finally{URL.revokeObjectURL(u)}}
root.unlike=(a,b)=>{if(a.length!==64||b.length!==64)return 64;let n=0;for(let i=0;i<64;i++)if(a[i]!==b[i])n++;return n}
})(window)
