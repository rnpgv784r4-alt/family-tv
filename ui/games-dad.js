// Dad's games: Sega Master System and Super Nintendo. The games are files the owner adds from the phone.
// Those are kept on this device only. They are never part of the app, and never go over the internet line
window.dadGames=()=>{
const here=new URL('games/',location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')).href,BOX='family-tv-dad',at=id=>here+'dad/'+id
const free=[]
// What the two buttons do, for games where that was tried
const KNOWN={'dac4f1dcb41193cb':{a:'Attack',b:'Jump'}}
// The same for Super Nintendo games, by the title that is written in the game itself. Buttons that aren't named here show only their letter
const BUTTONS=[[/^LEMMINGS(?! ?2)/,{a:'Use skill',x:'Next skill',y:'Skill before',b:'Scroll faster',l:'Scroll left',r:'Scroll right'}],[/^SUPER MARIOWORLD/,{b:'Jump',a:'Spin jump',y:'Run',x:'Run',l:'Look left',r:'Look right',select:'Spare item'}],[/^SUPER MARIO KART/,{b:'Go',a:'Item',y:'Brake',l:'Hop',r:'Hop'}],[/^YOSSY'S ISLAND|^YOSHI'S ISLAND/,{b:'Jump',y:'Tongue',a:'Throw egg',l:'Hold aim',r:'Hold aim'}],[/DONKEY KONG (COUNTRY )?3/,{b:'Jump',y:'Run, roll',a:'Team up',x:'Get off',l:'Animal trick',r:'Animal trick',select:'Swap Kong'}],[/DONKEY KONG (COUNTRY )?2/,{b:'Jump',y:'Run, roll',a:'Team up',x:'Get off',l:'Animal trick',r:'Animal trick',select:'Swap Kong'}],[/DONKEY KONG/,{b:'Jump',y:'Run, roll',a:'Swap, get off',select:'Swap Kong'}],[/^BT IN BATTLEMANIACS/,{b:'Hit',y:'Jump',a:'Jump',x:'Pick up'}],[/^EARTHWORM JIM 2/,{y:'Shoot',b:'Jump',a:'Head whip',x:'Change gun'}],[/^EARTHWORM JIM/,{y:'Shoot',b:'Jump',a:'Head whip'}],[/^CASTLEVANIA DRACULA X/,{b:'Jump',y:'Whip',x:'Item crash'}],[/^ALADDIN$/,{b:'Jump',y:'Run',a:'Throw apple',r:'Glide'}],[/^ULTIMATE M|MORTAL KOMBAT 3/,{y:'High punch',b:'Low punch',x:'High kick',a:'Low kick',l:'Block',r:'Run'}]]
// File names are often cut short. The name that goes with the title inside the game
const NAMES=[[/^SUPER MARIOWORLD/,'Super Mario World'],[/^SUPER MARIO KART/,'Super Mario Kart'],[/^YOSSY'S ISLAND|^YOSHI'S ISLAND/,'Yoshi’s Island'],[/^BT IN BATTLEMANIACS/,'Battletoads in Battlemaniacs'],[/^CASTLEVANIA DRACULA X/,'Castlevania: Dracula X'],[/^DONKEY KONG COUNTRY 2/,'Donkey Kong Country 2'],[/^DONKEY KONG COUNTRY 3/,'Donkey Kong Country 3'],[/^ALADDIN$/,'Aladdin'],[/^EARTHWORM JIM 2/,'Earthworm Jim 2'],[/^EARTHWORM JIM$/,'Earthworm Jim'],[/^SUPER DONKEY KONG$/,'Super Donkey Kong']]
const SIX=['a','b','x','y','l','r','start','select'],snesKeys=title=>{const m=BUTTONS.find(([r])=>r.test(title))?.[1]||{};return Object.fromEntries(SIX.map(k=>[k,m[k]||(k==='start'?'Start':k==='select'?'Select':k.toUpperCase())]))}
// Cards without a picture of their own get different colors
const tint=id=>parseInt(id.slice(0,4),16)%12*30
let mine=[],worn=0;const item=(id,name,kind,title)=>({id:'dad-my-'+id,name,how:'Your own game file',own:true,sega:true,cart:at(id),key:id,...(kind==='snes'?{snes:true,buttons:snesKeys(title||'')}:{}),...(/shinobi|ninja/i.test(name)?{art:'dad'}:{art:'cart-own',tint:tint(id)}),...(KNOWN[id]||{})}),sorted=()=>mine.sort((a,b)=>a.name.localeCompare(b.name))
const read=async()=>{const l=[];try{const c=await caches.open(BOX);for(const r of await c.keys()){const x=await c.match(r);l.push(item(r.url.split('/').pop(),decodeURIComponent(x.headers.get('x-name')||'Game'),x.headers.get('x-kind'),decodeURIComponent(x.headers.get('x-title')||'')))}for(const g of mine)if(g.pic)URL.revokeObjectURL(g.pic);mine=l;sorted();for(const g of mine){const p=await (await caches.open(PICS)).match(picAt(g.key));if(p){let l=null;try{l=JSON.parse(p.headers.get('x-look'))}catch{}wear(g,await p.blob(),l,p.headers.get('x-when'))}}}catch{}},ready=Promise.resolve().then(read)
// A picture of the owner's own for a game's card. Like the game, it stays on this device
const PICS='family-tv-dad-art',picAt=id=>here+'dad-art/'+id
const clean=l=>l&&/^#[0-9a-f]{6}$/i.test(l.bg)?{bg:l.bg,pad:Math.max(0,Math.min(25,Number(l.pad)||0))}:null
function wear(g,blob,look,when){g.pl=clean(look);g.pw=+when||0;if(g.pic)URL.revokeObjectURL(g.pic);g.pic=blob?URL.createObjectURL(blob):'';g.pv=blob?blob.size+'-'+(++worn):undefined}
async function cover(id,b64,look,when=Date.now()){await ready;const g=mine.find(x=>x.id===id);if(!g)return 'That game isn’t here any more.';let b;try{b=Uint8Array.from(atob(String(b64)),c=>c.charCodeAt(0))}catch{return 'The picture didn’t arrive whole. Try again.'}
 if(b[0]!==0xff||b[1]!==0xd8||b.length>6e5)return 'That picture can’t be used.';const blob=new Blob([b],{type:'image/jpeg'});try{await (await caches.open(PICS)).put(picAt(g.key),new Response(blob,{headers:{'x-look':JSON.stringify(clean(look)),'x-when':String(when)}}))}catch{return 'The TV couldn’t keep that picture. It may be full.'}wear(g,blob,look,when);return ''}
async function coverOf(id){const g=mine.find(x=>x.id===id),r=g&&await (await caches.open(PICS)).match(picAt(g.key));if(!r)return '';let s='';for(const c of new Uint8Array(await r.arrayBuffer()))s+=String.fromCharCode(c);return btoa(s)}
async function add(name,b64){
 await ready;let b;try{b=Uint8Array.from(atob(String(b64)),c=>c.charCodeAt(0))}catch{return 'That file didn’t arrive whole. Try again.'}
 const snes=/\.(sfc|smc)$/i.test(name);let title='';
 // Some copies have half a kilobyte of extra at the front
 if(snes){if(b.length%1024===512)b=b.slice(512);const h=snesHead(b);if(!h)return 'That isn’t a whole Super Nintendo game file.';if(h.bad)return h.bad;title=h.title}else{
 if(b.length%16384===512)b=b.slice(512);if(b.length<16384||b.length>1048576||b.length%16384)return 'That isn’t a Sega Master System game file. They end in .sms and are 16 KB to 1 MB.'}
 const n=NAMES.find(([r])=>snes&&r.test(title))?.[1]||String(name).replace(/\.[a-z0-9]{2,4}$/i,'').replace(/[([].*?[)\]]/g,' ').replace(/_/g,' ').replace(/\s+-+\s+/g,': ').replace(/-+/g,' ').replace(/\s+(19|20)\d\d\s*$/,'').replace(/\s+(USA?|Europe|Japan|World)(\s+Re\w*)?\s*$/i,'').replace(/\s+/g,' ').trim().slice(0,40)||'Game',id=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('')
 if(mine.some(x=>x.cart===at(id)))return '';try{await (await caches.open(BOX)).put(at(id),new Response(b,{headers:{'x-name':encodeURIComponent(n),'x-kind':snes?'snes':'sega','x-title':encodeURIComponent(title)}}))}catch{return 'The TV couldn’t keep that file. It may be full.'}
 mine.push(item(id,n,snes?'snes':'sega',title));sorted();return ''
}
async function remove(id){const x=mine.find(x=>x.id===id);if(!x)return;mine=mine.filter(y=>y!==x);await (await caches.open(BOX)).delete(x.cart);await (await caches.open(KEPT)).delete(saveAt(x.key));await (await caches.open(PICS)).delete(picAt(x.key));if(x.pic)URL.revokeObjectURL(x.pic)}
// A Super Nintendo game says in its own header what it is called and which chips it needs
function snesHead(b){
 if(b.length<32768||b.length>6291456||b.length%1024)return null;let best=null
 for(const o of [0x7fc0,0xffc0,0x40ffc0]){if(o+64>b.length)continue;const h=b.subarray(o,o+64),ok=((h[28]|h[29]<<8)^(h[30]|h[31]<<8))===0xffff,print=[...h.subarray(0,21)].every(c=>c>=32&&c<127||c>160),start=(h[60]|h[61]<<8)>=0x8000,s=(ok?8:0)+(print?3:0)+(start?4:0)+((h[21]&15)===(o===0x7fc0?0:o===0xffc0?1:5)?2:0);if(!best||s>best.s)best={s,h}}
 if(!best||best.s<9)return null;const h=best.h,title=String.fromCharCode(...h.subarray(0,21)).trim(),chip=h[22]
 // A file that stops early is shorter than the game says it is
 const full=1024<<h[23];if(h[23]>=8&&h[23]<=13&&b.length<=full/2)return null
 if((chip&15)>=3&&![0,1].includes(chip>>4)&&!(chip>>4===15&&best.h&&/MEGAMAN X[23]|ROCKMAN X[23]/.test(title)))return {bad:'“'+title+'” needs a special chip that this player doesn’t have.'};return {title}
}
// Saved progress, as the battery in the cartridge kept it
const KEPT='family-tv-dad-saves',saveAt=id=>here+'dad-save/'+id;let sega=null,turn=0,volT=0,saveT=0,now=null,kept=''
const mark=u=>{let h=5381;for(const x of u)h=(h*33^x)|0;return u.length+':'+h}
async function keepSave(){try{const u=now?.snes&&sega?.save?.();if(!u)return;const m=mark(u);if(m===kept)return;const k=now.key;kept=m;await (await caches.open(KEPT)).put(saveAt(k),new Response(u))}catch{}}
function shut(){turn++;clearInterval(volT);clearInterval(saveT);keepSave();try{sega?.end()}catch{}sega=now=null}
let next=null;async function open(o,stage,level){const going=next&&next.id===o.id?next.u:null;next=null;
 shut();const me=++turn,f=document.createElement('iframe');f.title=o.name;f.allow='autoplay';f.tabIndex=-1;f.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none'
 const page=new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('slow')),20000);f.onload=()=>{clearTimeout(t);ok()}});f.src=here+(o.snes?'snes':'sega')+'/index.html';stage.replaceChildren(f)
 const [r]=await Promise.all([(async()=>o.own?(await caches.open(BOX)).match(o.cart):fetch(o.cart))(),page]);if(!r?.ok)throw Error('file');const u=new Uint8Array(await r.arrayBuffer());if(me!==turn)return false
 const x=f.contentWindow.deck;if(!x)throw Error('engine');x.level(level());x.smooth(smooth);x.depth?.(depth);let old=null;if(o.snes)try{const r=await (await caches.open(KEPT)).match(saveAt(o.key));if(r)old=new Uint8Array(await r.arrayBuffer())}catch{}
 await x.start(u,old,going);if(me!==turn){x.end();return false}sega=x;now=o;kept=old?mark(old):x.save?.()?mark(x.save()):'';if(o.snes)saveT=setInterval(keepSave,4000);volT=setInterval(()=>sega?.level(level()),200);return true
}
const SMOOTH='family-tv-game-smooth';let smooth=true,slow=false,depth=0;try{smooth=localStorage.getItem(SMOOTH)!=='off'}catch{}
const press=(k,on,who)=>sega?.press(k,on,who)
addEventListener('pagehide',()=>keepSave())
return {get depth(){return depth},set depth(v){depth=v===2?2:v?1:0;sega?.depth?.(depth)},tilt:(a,b)=>sega?.tilt?.(a,b),async pack(){if(!now?.snes||!sega?.pack)return '';let s='';const u=await sega.pack();for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},going(id,b64){try{next={id,u:Uint8Array.from(atob(b64),c=>c.charCodeAt(0))}}catch{next=null}},get tooSlow(){if(sega)slow=!!sega.tooSlow;return slow},get smooth(){return smooth},set smooth(x){smooth=!!x;try{localStorage.setItem(SMOOTH,x?'on':'off')}catch{}sega?.smooth(smooth)},read,free,get mine(){return mine},ready,add,remove,cover,coverOf,open,shut,press,free2:()=>sega?.free(2),lift:()=>sega?.free(),steer(hx,hy){for(const [k,on] of [['left',hx<-.09],['right',hx>.09],['up',hy<-.09],['down',hy>.09]])if(sega&&on!==sega.held.includes(k))press(k,on)},pause:()=>sega?.pause(true),resume:()=>sega?.pause(false),get held(){return sega?.held||[]},get held2(){return sega?.held2||[]},get box(){return sega},get sound(){return sega?.sound||null}}
}
