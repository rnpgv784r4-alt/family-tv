// Who made the song, and its cover picture. Read from the song file itself, on this device; the file's name is used when there is nothing inside. A credit typed on the phone comes first
(()=>{
const KEY='family-tv-credits',NAMES='family-tv-song-names',OWN={Snowflake:'ValeryStarfell','Winter Jazz':'No-Copyright-Music-2026'};let mine={},named={},read=new Map(),last='',hide=0,busy=Promise.resolve();try{mine=JSON.parse(localStorage.getItem(KEY))||{}}catch{}try{named=JSON.parse(localStorage.getItem(NAMES))||{}}catch{}
const bytes=async(f,a,b)=>new Uint8Array(await f.slice(a,b).arrayBuffer()),text=(kind,b)=>{const s=kind===1?new TextDecoder(b[0]===254?'utf-16be':'utf-16le').decode(b[0]>=254?b.slice(2):b):new TextDecoder(kind===2?'utf-16be':kind===3?'utf-8':'windows-1252').decode(b);return s.split('\0')[0].trim().slice(0,120)}
// MP3: the frames TIT2 and TPE1 at the start of the file
async function mp3(f){
 const h=await bytes(f,0,10);if(h[0]!==73||h[1]!==68||h[2]!==51)return {};const v=h[3],loose=h[5]&128,size=(h[6]<<21|h[7]<<14|h[8]<<7|h[9]),o={};let at=10,end=Math.min(f.size,10+size)
 if(v<3)return o;if(h[5]&64){const x=await bytes(f,10,14),n=v===4?x[0]<<21|x[1]<<14|x[2]<<7|x[3]:4+(x[0]*16777216+(x[1]<<16|x[2]<<8|x[3]));at+=n}
 for(let i=0;i<80&&at+10<end;i++){const x=await bytes(f,at,at+10),id=String.fromCharCode(...x.slice(0,4));if(!/^[A-Z0-9]{4}$/.test(id))break;const n=v===4?x[4]<<21|x[5]<<14|x[6]<<7|x[7]:x[4]*16777216+(x[5]<<16|x[6]<<8|x[7]);if(n<=0)break
  if(id==='APIC'&&n>200&&n<2e7&&!o.art)o.art=await picture(f,at+10,at+10+n,loose)
  if((id==='TIT2'||id==='TPE1')&&n<4000){const d=await bytes(f,at+10,at+10+n),t=text(d[0],d.slice(1));if(t)o[id==='TIT2'?'title':'by']=t}at+=10+n}
 return o
}
// The picture frame of an MP3: kind of text, kind of picture, a few words, then the picture itself
async function picture(f,a,z,loose){
 const b=await bytes(f,a,Math.min(z,a+700));let i=1;while(i<b.length&&b[i])i++;i+=2;if(b[0]===1||b[0]===2){while(i+1<b.length&&(b[i]||b[i+1]))i+=2;i+=2}else{while(i<b.length&&b[i])i++;i++}
 if(loose){const all=await bytes(f,a+i,z),out=[];for(let k=0;k<all.length;k++){out.push(all[k]);if(all[k]===255&&all[k+1]===0)k++}return new Blob([new Uint8Array(out)])}return f.slice(a+i,z)
}
// FLAC: a list of blocks, one with words and one with the picture
async function flac(f){
 const o={};let at=4;for(let i=0;i<40&&at+4<f.size;i++){const h=await bytes(f,at,at+4),kind=h[0]&127,n=h[1]<<16|h[2]<<8|h[3];at+=4
  if(kind===4&&n<1e6){const b=await bytes(f,at,at+n),d=new DataView(b.buffer);let p=4+d.getUint32(0,true);const many=Math.min(200,d.getUint32(p,true));p+=4;for(let k=0;k<many&&p+4<=n;k++){const l=d.getUint32(p,true),t=new TextDecoder().decode(b.slice(p+4,p+4+Math.min(l,300)));p+=4+l;const m=/^(title|artist)=(.+)/is.exec(t);if(m)o[m[1].toLowerCase()==='title'?'title':'by']||=m[2].trim().slice(0,120)}}
  if(kind===6&&!o.art&&n<2e7){const b=await bytes(f,at,at+Math.min(n,2000)),d=new DataView(b.buffer);let p=4;p+=4+d.getUint32(p);p+=4+d.getUint32(p);p+=20;o.art=f.slice(at+p,at+n)}
  at+=n;if(h[0]&128)break}
 return o
}
// M4A: the same inside the file's own list, near the start or the end
async function m4a(f){
 const o={},find=(b,c)=>{for(let i=0;i<b.length-24;i++)if(b[i]===169&&b[i+1]===c[0]&&b[i+2]===c[1]&&b[i+3]===c[2]&&b[i+8]===100&&b[i+9]===97&&b[i+10]===116&&b[i+11]===97){const n=(b[i+5]<<16|b[i+6]<<8|b[i+7])-16;if(n>0&&n<1000)return new TextDecoder().decode(b.slice(i+20,i+20+n)).trim().slice(0,120)}}
 for(const [a,z] of [[0,1048576],[Math.max(0,f.size-1048576),f.size]]){const b=await bytes(f,a,z);o.title||=find(b,[110,97,109]);o.by||=find(b,[65,82,84]);for(let i=4;!o.art&&i<b.length-24;i++)if(b[i]===99&&b[i+1]===111&&b[i+2]===118&&b[i+3]===114&&b[i+8]===100&&b[i+9]===97&&b[i+10]===116&&b[i+11]===97){const n=b[i+4]*16777216+(b[i+5]<<16|b[i+6]<<8|b[i+7]);if(n>200&&n<2e7)o.art=f.slice(a+i+20,a+i+4+n)}if(o.title&&o.by&&o.art)break}return o
}
const plain=n=>n.replace(/\.[^.]+$/,'').replace(/[-_ ]+\d{4,}$/,'').replace(/^\d{4,}[-_ ]+/,'').replace(/[_-]+/g,' ').replace(/\s+/g,' ').trim()
const done=new Set();let waitFor='',since=0
const learn=f=>{const k=musicTV.songKey(f);if(!read.has(k)){read.set(k,{});if(f instanceof Blob)busy=Promise.all([busy,(/\.(m4a|mp4|aac)$/i.test(f.name)?m4a(f):/\.flac$/i.test(f.name)?flac(f):mp3(f)).then(o=>read.set(k,o)).catch(()=>{}).then(()=>{done.add(k);paint()})]);else done.add(k)}return read.get(k)}
const of=f=>{if(!f)return null;const o=learn(f);return {title:named[musicTV.songKey(f)]||o.title||plain(f.name),by:mine[musicTV.songKey(f)]||o.by||(f.local?OWN[f.name]:'')||''}}
const said=f=>{const o=of(f);return o?o.title+(o.by?' · '+o.by:''):''}
// Covers picked on the phone are kept here on the TV, one small picture for each song. They come before the one inside the file
const covers=new Map(),shelf=new Promise(ok=>{try{const q=indexedDB.open('family-tv-covers',1);q.onupgradeneeded=()=>q.result.createObjectStore('covers');q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)}catch{ok(null)}})
const loaded=shelf.then(db=>db&&new Promise(ok=>{const q=db.transaction('covers').objectStore('covers').openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return ok();covers.set(c.key,c.value);c.continue()};q.onerror=()=>ok()})).catch(()=>{})
async function cover(k,pic){
 if(pic!==null&&!(typeof pic==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(pic)&&pic.length<3e5))return false;await loaded;if(pic)covers.set(k,pic);else covers.delete(k);const db=await shelf;last=null;paint();if(!db)return false
 return new Promise(ok=>{const t=db.transaction('covers','readwrite'),o=t.objectStore('covers');pic?o.put(pic,k):o.delete(k);t.oncomplete=()=>ok(true);t.onerror=t.onabort=()=>ok(false)})
}
// A see-through picture that an older version saved on black: the black around it, from the edges inwards, becomes see-through again. '' when it isn't one
async function unblack(pic){
 const i=new Image();i.src=pic;await i.decode();const W=i.naturalWidth,H=i.naturalHeight,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);const p=g.getImageData(0,0,W,H),d=p.data,N=W*H,m=new Uint8Array(N),out=new Uint8Array(N),q=[]
 for(let k=0;k<N;k++)m[k]=Math.max(d[k*4],d[k*4+1],d[k*4+2]);const add=k=>{if(!out[k]&&m[k]<=16){out[k]=1;q.push(k)}};let rim=0,dark=0
 for(let x=0;x<W;x++)for(const y of [0,H-1]){rim++;dark+=m[y*W+x]<=16;add(y*W+x)}for(let y=0;y<H;y++)for(const x of [0,W-1]){rim++;dark+=m[y*W+x]<=16;add(y*W+x)}
 if(dark<rim*.985)return '';while(q.length){const k=q.pop(),x=k%W;if(x)add(k-1);if(x<W-1)add(k+1);if(k>=W)add(k-W);if(k<N-W)add(k+W)}
 const n=out.reduce((a,b)=>a+b,0);if(n<N*.1||n>N*.93)return ''
 for(let k=0;k<N;k++){if(out[k]){d[k*4+3]=0;continue}const x=k%W,y=k/W|0;if(x<2||y<2||x>W-3||y>H-3)continue;let near=false,top=m[k];for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const j=k+b*W+a;if(out[j])near=true;else if(m[j]>top)top=m[j]}if(!near)continue;let lone=0;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)lone+=out[k+b*W+a];if(lone>=19&&top<60){d[k*4+3]=0;continue}const a=Math.min(1,Math.max(.05,m[k]/top));for(let z=0;z<3;z++)d[k*4+z]=Math.min(255,d[k*4+z]/a);d[k*4+3]=Math.round(a*255)}
 g.putImageData(p,0,0);return c.toDataURL('image/webp',.9)
}
// Once, for the covers that were already here
loaded.then(async()=>{const K='family-tv-covers-clear';try{if(localStorage.getItem(K))return}catch{return}for(const [k,v] of [...covers])if(typeof v==='string'&&v.startsWith('data:image/jpeg')){const x=await unblack(v).catch(()=>'');if(x&&covers.get(k)===v)await cover(k,x)}try{localStorage.setItem(K,'1')}catch{}})
const artOf=f=>covers.get(musicTV.songKey(f))||learn(f).art||null
// Lower left on the TV: the cover, under it the song, under that who made it. No box behind it. A song without a cover gets a white note in a ring, see-through around it
const NOTE='<circle cx="50" cy="50" r="44"/><path d="M40.5 38.2a2.6 2.6 0 0 1 2-2.5l24.3-6.3a2.6 2.6 0 0 1 3.2 2.5V62h-4V39.6L44.5 45.2V67h-4z"/><ellipse cx="34.8" cy="66.8" rx="9.7" ry="7.9"/><ellipse cx="61.2" cy="62" rx="8.8" ry="7.3"/>'
function note(){const g=document.createElementNS('http://www.w3.org/2000/svg','svg');g.setAttribute('viewBox','0 0 100 100');g.setAttribute('class','note');g.setAttribute('aria-hidden','true');g.innerHTML='<g class="edge">'+NOTE+'</g><g>'+NOTE+'</g>';return g}
let url='',turn=0
// Whether a cover has see-through parts. Those get no box and no square shadow
function seeThrough(i){try{const c=document.createElement('canvas');c.width=c.height=24;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,24,24);const d=g.getImageData(0,0,24,24).data;let n=0;for(let k=3;k<d.length;k+=4)if(d[k]<200)n++;return n>10}catch{return false}}
async function paint(){
 const f=musicTV.file,on=f&&!s.hidden&&powered&&flag('credit')
 // A moment to read the file first, so the cover and the right name come up together
 if(on){learn(f);const k=musicTV.songKey(f);if(waitFor!==k){waitFor=k;since=Date.now();$('credit').classList.remove('on')}if(!done.has(k)&&Date.now()-since<1500)return}
 const o=on?of(f):null,art=on?artOf(f):null,t=on?[musicTV.songKey(f),o.title,o.by,!!art].join('|'):'';if(t===last)return;last=t;clearTimeout(hide);const mine=++turn,e=$('credit');if(!on){e.classList.remove('on');e.replaceChildren();return}
 const i=new Image();i.alt='';let made='';if(art){made=typeof art==='string'?'':URL.createObjectURL(art);i.src=made||art;try{await i.decode()}catch{if(made)URL.revokeObjectURL(made);made='';i.removeAttribute('src')}}if(mine!==turn){if(made)URL.revokeObjectURL(made);return}
 const a=document.createElement('strong'),b=document.createElement('span');a.textContent=o.title;b.textContent=o.by;b.hidden=!o.by;i.className='cover'+(i.getAttribute('src')&&seeThrough(i)?' cut':'');e.replaceChildren(i.getAttribute('src')?i:note(),a,b);if(url)URL.revokeObjectURL(url);url=made
 e.classList.add('on');hide=setTimeout(()=>e.classList.remove('on'),8000)
}
setInterval(paint,400)
// A small square of the cover for the song list on the phone. It goes straight to the phone, nowhere else
async function thumb(f){
 await loaded;learn(f);await busy;const a=artOf(f);if(!a)return '';const u=typeof a==='string'?a:URL.createObjectURL(a),i=new Image();try{i.src=u;await i.decode();const n=Math.min(i.naturalWidth,i.naturalHeight),c=document.createElement('canvas');c.width=c.height=132;c.getContext('2d').drawImage(i,(i.naturalWidth-n)/2,(i.naturalHeight-n)/2,n,n,0,0,132,132);return seeThrough(i)?c.toDataURL('image/webp',.8):c.toDataURL('image/jpeg',.78)}catch{return ''}finally{if(u!==a)URL.revokeObjectURL(u)}
}
window.creditTV={unblack,raw:k=>({by:mine[k]||'',name:named[k]||'',art:covers.get(k)||null}),of,said,cover,thumb,named:k=>named[k]||'',name(k,t){t=String(t||'').trim().slice(0,120);if(t)named[k]=t;else delete named[k];try{localStorage.setItem(NAMES,JSON.stringify(named))}catch{}paint()},art:f=>covers.has(musicTV.songKey(f))?'mine':learn(f).art?'file':'',ready(){for(const f of musicTV.songs)learn(f);return Promise.all([busy,loaded])},set(k,t){t=String(t||'').trim().slice(0,80);if(t)mine[k]=t;else delete mine[k];try{localStorage.setItem(KEY,JSON.stringify(mine))}catch{}paint()}}
})()
