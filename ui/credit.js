// Who made the song. Read from the song file itself, on this device; the file's name is used when there is nothing inside. A credit typed on the phone comes first
(()=>{
const KEY='family-tv-credits',OWN={Snowflake:'ValeryStarfell','Winter Jazz':'No-Copyright-Music-2026'};let mine={},read=new Map(),last='',hide=0,busy=Promise.resolve();try{mine=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
const bytes=async(f,a,b)=>new Uint8Array(await f.slice(a,b).arrayBuffer()),text=(kind,b)=>{const s=kind===1?new TextDecoder(b[0]===254?'utf-16be':'utf-16le').decode(b[0]>=254?b.slice(2):b):new TextDecoder(kind===2?'utf-16be':kind===3?'utf-8':'windows-1252').decode(b);return s.split('\0')[0].trim().slice(0,120)}
// MP3: the frames TIT2 and TPE1 at the start of the file
async function mp3(f){
 const h=await bytes(f,0,10);if(h[0]!==73||h[1]!==68||h[2]!==51)return {};const v=h[3],size=(h[6]<<21|h[7]<<14|h[8]<<7|h[9]),o={};let at=10,end=Math.min(f.size,10+size)
 if(v<3)return o;if(h[5]&64){const x=await bytes(f,10,14),n=v===4?x[0]<<21|x[1]<<14|x[2]<<7|x[3]:4+(x[0]*16777216+(x[1]<<16|x[2]<<8|x[3]));at+=n}
 for(let i=0;i<80&&at+10<end;i++){const x=await bytes(f,at,at+10),id=String.fromCharCode(...x.slice(0,4));if(!/^[A-Z0-9]{4}$/.test(id))break;const n=v===4?x[4]<<21|x[5]<<14|x[6]<<7|x[7]:x[4]*16777216+(x[5]<<16|x[6]<<8|x[7]);if(n<=0)break
  if((id==='TIT2'||id==='TPE1')&&n<4000){const d=await bytes(f,at+10,at+10+n),t=text(d[0],d.slice(1));if(t)o[id==='TIT2'?'title':'by']=t;if(o.title&&o.by)break}at+=10+n}
 return o
}
// M4A: the same two inside the file's own list, near the start or the end
async function m4a(f){
 const o={},find=(b,c)=>{for(let i=0;i<b.length-24;i++)if(b[i]===169&&b[i+1]===c[0]&&b[i+2]===c[1]&&b[i+3]===c[2]&&b[i+8]===100&&b[i+9]===97&&b[i+10]===116&&b[i+11]===97){const n=(b[i+5]<<16|b[i+6]<<8|b[i+7])-16;if(n>0&&n<1000)return new TextDecoder().decode(b.slice(i+20,i+20+n)).trim().slice(0,120)}}
 for(const [a,z] of [[0,1048576],[Math.max(0,f.size-1048576),f.size]]){const b=await bytes(f,a,z);o.title||=find(b,[110,97,109]);o.by||=find(b,[65,82,84]);if(o.title&&o.by)break}return o
}
const plain=n=>n.replace(/\.[^.]+$/,'').replace(/[-_ ]+\d{4,}$/,'').replace(/^\d{4,}[-_ ]+/,'').replace(/[_-]+/g,' ').replace(/\s+/g,' ').trim()
const learn=f=>{const k=musicTV.songKey(f);if(!read.has(k)){read.set(k,{});if(f instanceof Blob)busy=Promise.all([busy,(/\.(m4a|mp4|aac)$/i.test(f.name)?m4a(f):mp3(f)).then(o=>{read.set(k,o);paint()}).catch(()=>{})])}return read.get(k)}
const of=f=>{if(!f)return null;const o=learn(f);return {title:o.title||plain(f.name),by:mine[musicTV.songKey(f)]||o.by||(f.local?OWN[f.name]:'')||''}}
const said=f=>{const o=of(f);return o?o.title+(o.by?' · '+o.by:''):''}
function paint(){const f=musicTV.file,t=f&&!s.hidden&&powered&&flag('credit')?said(f):'';if(t===last)return;last=t;clearTimeout(hide);$('credit').textContent=t?'♫ '+t:'';$('credit').classList.toggle('on',!!t);if(t)hide=setTimeout(()=>$('credit').classList.remove('on'),6000)}
setInterval(paint,400)
window.creditTV={of,said,ready(){for(const f of musicTV.songs)learn(f);return busy},set(k,t){t=String(t||'').trim().slice(0,80);if(t)mine[k]=t;else delete mine[k];try{localStorage.setItem(KEY,JSON.stringify(mine))}catch{}paint()}}
})()
