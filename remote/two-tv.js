// A second player for a game that can have two (Saturday Soccer). While such a game is open, the TV shows a code; the phone that scans it becomes the other controller, in its browser, without installing anything.
// The code is made for this only: it opens nothing but the second controller. No albums, no settings, no remote. A guest's phone never gets the TV's own key
(()=>{
const two=()=>window.tvGames?.two;if(!two())return
let id='',key='',made=0,ear=null,line=null,idle=0
// The same code for half a day, also after a restart or an update of the TV, so a phone that scanned it finds its way back
const KEEP='family-tv-two';try{const x=JSON.parse(localStorage.getItem(KEEP));if(/^[0-9a-f]{12}$/.test(x?.id)&&/^[0-9a-f]{16}$/.test(x.key)&&Date.now()-x.made<12*36e5&&x.made<=Date.now()){id=x.id;key=x.key;made=x.made}}catch{}
function code(){
 if(!id||Date.now()-made>12*36e5&&!line){id=familyLink.secret(6);key=familyLink.secret(8);made=Date.now();try{localStorage.setItem(KEEP,JSON.stringify({id,key,made}))}catch{}}
 draw()
}
const address=()=>new URL('remote/',location.href.split('#')[0].replace(/[^/]*$/,'')).href+'#p2='+id+'.'+key
function draw(){const q=qrcode(0,'M');q.addData(address());q.make();const n=q.getModuleCount(),c=document.createElement('canvas'),k=10;c.width=c.height=k*(n+6);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+3)*k,(y+3)*k,k,k);c.link=address();two().invite=c}
function arrive(l){
 let shown='',ok=false;const knock=setTimeout(()=>{if(!ok)l.end()},10000)
 const tell=()=>{if(!ok||!l.open)return;const x=JSON.stringify({t:'state',guest:true,tv:$('tv-name').textContent,channels:[],game:two().state});if(x!==shown){shown=x;l.say(JSON.parse(x))}},timer=setInterval(tell,150)
 l.onclose=()=>{clearTimeout(knock);clearInterval(timer);if(line===l){line=null;tvGames.duo.seat(false,'guest')}}
 l.onwords=o=>{
  l.used=Date.now()
  if(!ok){
   if(o.t!=='hello'||o.key!==key){l.say({t:'no'});return setTimeout(()=>l.end(),300)}
   // The same phone may come back, for example after its screen was off. Another one has to wait until the seat is free
   if(line&&line!==l&&line.who!==o.who){l.say({t:'no',why:'full'});return setTimeout(()=>l.end(),300)}
   ok=true;clearTimeout(knock);l.who=String(o.who||'').slice(0,40);const old=line;line=l;old?.end();l.say({t:'welcome'});tvGames.duo.seat(true,'guest');tell();return
  }
  if(o.t==='pad'){if(typeof o.k==='string')two().key(o.k,!!o.d);else if(o.off)two().free();else two().pad(o);tell()}
 }
}
// Listens only while the game is open, and a little longer when someone is still holding the second controller
setInterval(()=>{
 const want=two().can;if(want)idle=Date.now();const on=want||line&&Date.now()-idle<6e5
 if(on&&!ear){code();ear=familyLink.listen('familytv-two-'+id,arrive,x=>two().ready=x==='ready',null,key,true)}
 else if(!on&&ear){line?.end();ear.stop();ear=null;two().ready=false}
},500)
window.twoTV={get link(){return id?address():''},get line(){return line}}
})()
