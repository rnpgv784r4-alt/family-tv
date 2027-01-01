// Cartridges: small games made for the Atari 2600, run by an open engine that lives in this app. Four free ones come along; the owner can add game files of his own from the phone.
// Those stay on this TV. Nothing is fetched from anywhere else
window.tvCarts=kit=>{
const here=new URL('games/',location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')).href,BOX='family-tv-carts',at=id=>here+'mine/'+id
const free=[['cyloid','Cyloid','Drive a tank and clear every target',24],['core','Core Escape','Climb! The lava is rising',24],['pipes','Pipes','Join the pipes before the water comes'],['2048','2048','Slide the tiles and add them up']].map(([k,name,how,from])=>({from,id:'cart-'+k,name,how,cart:here+'carts/'+k+'.bin'}))
let mine=[];const sorted=()=>mine.sort((a,b)=>a.name.localeCompare(b.name))
const read=async()=>{const l=[];try{const c=await caches.open(BOX);for(const r of await c.keys()){const x=await c.match(r);l.push({id:'cart-my-'+r.url.split('/').pop(),name:decodeURIComponent(x.headers.get('x-name')||'Game'),how:'Your own game file',own:true,cart:r.url})}mine=l;sorted()}catch{}},ready=read()
async function add(name,b64){
 await ready;let b;try{b=Uint8Array.from(atob(String(b64)),c=>c.charCodeAt(0))}catch{return 'That file didn’t arrive whole. Try again.'}
 // Cartridges were 2 to 64 KB, in steps of 1 KB. Anything else is not a game file
 if(b.length<2048||b.length>65536||b.length%256)return 'That isn’t an Atari 2600 game file. They end in .bin or .a26 and are 2 to 64 KB.'
 const n=String(name).replace(/\.[a-z0-9]{2,4}$/i,'').replace(/[_]+/g,' ').trim().slice(0,30)||'Game',id=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('')
 if(mine.some(x=>x.cart===at(id)))return ''
 try{await (await caches.open(BOX)).put(at(id),new Response(b,{headers:{'x-name':encodeURIComponent(n)}}))}catch{return 'The TV couldn’t keep that file. It may be full.'}
 mine.push({id:'cart-my-'+id,name:n,how:'Your own game file',own:true,cart:at(id)});sorted();return ''
}
async function remove(id){const x=mine.find(x=>x.id===id);if(!x)return;mine=mine.filter(y=>y!==x);await (await caches.open(BOX)).delete(x.cart)}

let engine;const load=()=>engine||=new Promise((ok,no)=>{const q=document.createElement('script');q.src=here+'stellerator.js';q.onload=ok;q.onerror=()=>{engine=null;q.remove();no(Error('engine'))};document.head.append(q)})
const CODE={left:37,right:39,up:38,down:40,a:32}
let fit=()=>{},box=null,stick=null,down=new Set(),bT=0,volT=0,turn=0
const joy=(k,on)=>{if(!stick||on===down.has(k))return;on?down.add(k):down.delete(k);const e=new Event(on?'keydown':'keyup',{cancelable:true});Object.assign(e,{keyCode:CODE[k],shiftKey:false,ctrlKey:false,altKey:false});stick.dispatchEvent(e)}
const lift=()=>{for(const k of [...down])joy(k,false)}
const flick=n=>{const w=box?.getControlPanel()[n]();if(!w)return;w.toggle(true);setTimeout(()=>w.toggle(false),180)}
async function open(o,stage,level){
 shut();const me=++turn,cv=document.createElement('canvas');stage.replaceChildren(cv)
 // Their picture was made for an old, squarer TV. It is drawn at that shape and then stretched, so no black strips are left at the sides
 const fill=()=>{cv.style.width=innerHeight*4/3+'px';cv.style.height='100%';cv.style.transformOrigin='0 0';cv.style.transform='scaleX('+innerWidth/(innerHeight*4/3)+')'};fill();fit=fill
 const [r]=await Promise.all([(async()=>o.own?(await caches.open(BOX)).match(o.cart):fetch(o.cart))(),load()]);if(!r?.ok)throw Error('file');const rom=new Uint8Array(await r.arrayBuffer());if(me!==turn)return false
 const S=window.$6502.Stellerator;stick=document.createElement('div')
 const b=new S(cv,here+'stellerator-worker.js',{gamma:1,scalingMode:S.ScalingMode.qis,tvEmulation:S.TvEmulation.svideo,phosphorLevel:.35,scanlineLevel:.12,enableKeyboard:true,keyboardTarget:stick,enableTouch:false,enableGamepad:false,paddleViaMouse:false,fullscreenViaKeyboard:false,pauseViaKeyboard:false,resetViaKeyboard:false,audio:true,volume:level()});box=b
 const st=await b.run(rom,S.TvMode.ntsc,o.from?{frameStart:o.from}:{});if(me!==turn){b.stop().catch(()=>{});return false}if(st!=='running')throw Error('start')
 b.resize();let was=-1;volT=setInterval(()=>{const l=level();if(l!==was)b.setVolume(was=l)},200);return true
}
function shut(){turn++;clearInterval(volT);clearTimeout(bT);bT=0;lift();const b=box;box=stick=null;down.clear();b?.stop().catch(()=>{}).then(()=>{try{b.releaseCanvas()}catch{}})}
// B is the console's own Start switch. Held down, it is the Select switch, which picks the kind of game
function press(k,on){if(k!=='b')return joy(k,on);clearTimeout(bT);if(on)bT=setTimeout(()=>{bT=0;flick('select')},600);else if(bT){bT=0;flick('reset')}}
addEventListener('resize',()=>{try{fit();box?.resize()}catch{}})
return {read,free,get mine(){return mine},ready,add,remove,open,shut,press,lift,steer(hx,hy){joy('left',hx<-.09);joy('right',hx>.09);joy('up',hy<-.09);joy('down',hy>.09)},pause:()=>box?.pause().catch(()=>{}),resume:()=>box?.resume().catch(()=>{}),get held(){return [...down]},get box(){return box}}
}
