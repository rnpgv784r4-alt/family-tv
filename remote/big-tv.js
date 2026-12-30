// Sends what's on to a big television that has app/big open in its browser. The tablet stays in charge: it decides what plays and what comes next,
// and hands over each file whole, ahead of time. Everything goes straight from here to the television.
(()=>{
const KEY='family-tv-big',MOST=200e6;let code='',on=false,line=null,wait=2000,timer=0,note='',info=null,have=new Set(),bad=new Set(),shown='',last='',n=0,sending=null,since=0,moved=0,fed=0,speed=0,why='';const packs=new Map()
try{code=localStorage.getItem(KEY)||''}catch{}
const clean=x=>String(x||'').toUpperCase().replace(/[^A-Z0-9]/g,''),movie=f=>movieFile(f),id=f=>albumTV.idOf(f),redo=new Set(),plain=new Set(),body=f=>f.light&&(f.size>MOST||plain.has(id(f)))?f.light:f
const now=()=>s.hidden||isScene()||!list[at]?null:list[at].files?list[at].files[place.get(list[at])||0]:list[at]
const tooBig=f=>body(f).size>MOST,films=()=>!info||![info.two,info.one].every(x=>/^no/.test(x||'')),fits=f=>f&&!tooBig(f)&&!bad.has(id(f))&&(!movie(f)||films())
// Files that carry a mark saying which side is up. Televisions ignore it and show them sideways, so those go live
const turned=new Set(),upright=f=>!turned.has(id(f))&&!(list[at]&&now()===f&&v.videoHeight>v.videoWidth)
let live_='',lastW={},photoT=0,photoN=null
// What the television should show
function want(){
 if(!powered)return {off:true,k:null};if(live_)return {k:'live:'+live_,n,live:true,next:[]}
 if(tvGames.on)return {k:null,why:liveTV.up?'One moment…':'This television can’t take a live picture, so games play on the tablet.'}
 const f=now();if(!f)return {k:null,why:s.hidden?'Pick something to watch on the phone.':liveTV.up?'One moment…':'Living pictures play on the tablet only.'}
 if(movie(f)&&!upright(f))return {k:null,why:liveTV.able?'One moment…':'This tall video plays on the tablet.'}
 if(movie(f)&&!films())return {k:null,why:'This television’s browser can’t take videos. This one is on the tablet.'}
 if(tooBig(f))return {k:null,why:'This video is too long for this television. It plays on the tablet.'};if(bad.has(id(f)))return {k:null,why:redo.has(id(f))?'Making a copy this television can play. It’s on the tablet for now.':'This television can’t play this one.'}
 const c=list[at],l=looping()?loopsOn(c):deck(c),i=l.indexOf(f),next=demo()||l.length<2?[]:[l[(i+1)%l.length],l[(i+2)%l.length]].filter(x=>x!==f&&movie(x)&&upright(x)&&fits(x)).map(id)
 const film=movie(f);if(!film){const p=liveTV.photo();if(p&&!bad.has(p.k)){photoN=f;photoT=0;return {k:p.k,n,fill:true,path:p.path,next}}
  // The finished picture is made in a moment. Until then the last one stays; if it takes too long, the photo goes by itself
  if(!p){if(photoN!==f){photoN=f;photoT=Date.now()}if(photoT&&Date.now()-photoT<6000&&lastW.k)return lastW}}
 return {k:id(f),n,movie:film,next,paused:film?v.paused&&!v.ended&&!v.seeking:false,loop:film&&(!!parkT||Date.now()<stayUntil||looping()&&l.length<2||!inFolder()&&!demo()),from:f.cut?.from||0,to:f.cut?.to||0,vol:!film||v.muted&&!quiet||f.hushed||fullSongs()?0:+level(levelTV.gain(f)*levelTV.less).toFixed(3)}
}
const find=k=>[...list].flatMap(c=>c.files||[c]).find(f=>id(f)===k)
// The sound is on the big TV only while a video really plays there. Until then, or when it can't, the tablet keeps its own sound
let spoke=false,played=false;const speaks=()=>{const f=now();if(!line||!f||!movie(f))return false;return live_?live_==='film'&&shown==='live:film|'+n&&liveTV.hears('film'):fits(f)&&shown===id(f)+'|'+n},plays=()=>!!line&&live_==='game'&&shown==='live:game|'+n&&liveTV.hears('game')
// Songs go along with the photos, so they come from the same speakers as the videos. The tablet plays on silently, as it decides what comes next
let sang=false;const HEAD=12
const sings=()=>!!line&&musicTV.playing&&liveTV.hears('song')
// Everything is played a little under full there, so quiet videos and songs can come up to the same level
const level=g=>Math.max(0,Math.min(1,Math.pow(loud/100,1.15)*g*10**(-HEAD/20)))
function look(){
 if(!line||!on){if(live_){live_='';liveTV.rest()}return}live_=liveTV.look();again_();const w=want(),x=JSON.stringify(w);const sp=speaks();const si=sings(),pl=plays();if(sp!==spoke||si!==sang||pl!==played){spoke=sp;sang=si;played=pl;setLoud(loud,false)}

 if(x!==last){const was=last?JSON.parse(last):{};if(was.k!==w.k||was.n!==w.n)since=Date.now();last=x;lastW=w;line.say({t:'show',...w})}
 feed(w)
}
// The television gets a video repacked for streaming. The last few are kept, so going back is quick
function pack(k,b,song=false){
 if(!packs.has(k)){packs.set(k,new Promise(ok=>{const w=new Worker('ui/smooth/cast.mjs',{type:'module'}),t=setTimeout(()=>end(null),180000),end=x=>{clearTimeout(t);w.terminate();ok(x)};w.onerror=()=>end(null);w.onmessage=e=>{if(e.data.why)why=e.data.why;end(e.data.done?e.data:null)};w.postMessage({id:k,file:b,song,two:info?.one!=='yes'||info?.two==='yes'})}))}
 const p=packs.get(k);packs.delete(k);packs.set(k,p);while(packs.size>4)packs.delete(packs.keys().next().value);return p
}
// The big TV refused a video: make a copy of the kind every television plays, then try once more
function retry_(k){if(typeof k==='string')return;const f=find(k);if(!f||!movie(f)||!films()||plain.has(k)||redo.has(k))return;if(f.light||smoothTV.ask(f))redo.add(k)}
function again_(){for(const k of redo){const f=find(k);if(!f){redo.delete(k);continue}if(f.light){redo.delete(k);plain.add(k);packs.delete(k);have.delete(k);bad.delete(k);last='';n++}else if(!smoothTV.busy)redo.delete(k)}}
async function feed(w){
 // The one on now goes first, even if another was on its way
 const q=[w.k,...(w.next||[])].filter(k=>k!==null&&k!==undefined&&!have.has(k)&&!String(k).startsWith('live:'));if(sending!==null){if(!q.includes(sending)||q[0]===w.k&&sending!==w.k)fed++;return}
 if(!q.length)return;const k=q[0],ready=typeof k==='string',f=ready?liveTV.file(k):find(k);if(!f)return;const l=line,mine=++fed;let b=ready?f:body(f),t0=Date.now();sending=k;moved=t0
 try{let extra={};if(!ready&&movie(f)){const p=await pack(k,b);moved=t0=Date.now();if(mine!==fed||line!==l)return;if(!p){packs.delete(k);bad.add(k);retry_(k);return}if(p.turned){turned.add(k);return}b=p.done;extra={mimes:p.mimes,cuts:p.cuts}}
  l.say({t:'file',k,size:b.size,type:b.type||'image/jpeg',...extra})
  for(let i=0;i<b.size;){const part=await b.slice(i,i+1048576).arrayBuffer();for(let j=0;j<part.byteLength;j+=32768){if(mine!==fed){l.say({t:'cut'});return}await l.bytes(part.slice(j,j+32768))}i+=part.byteLength;moved=Date.now()}
  l.say({t:'end',k});have.add(k);if(b.size>2e6)speed=Math.round(b.size*8/1e5/Math.max(1,(Date.now()-t0)/1000))/10
 }catch{}finally{sending=null}
}
function hear(o){
 if(o.t==='hi'){have=new Set();bad=new Set();why='';info=o.checks||{};last='';lastW={};note='Connected';if(o.live)liveTV.open(line)}
 else if(['answer','ice','ears','live-bad','live-stat'].includes(o.t))liveTV.hear(o)
 else if(o.t==='got'){if(o.ms>300&&typeof o.k==='number'){const f=find(o.k);if(f&&body(f).size>2e6)speed=Math.round(body(f).size*8/1e5/(o.ms/1000))/10}}
 else if(o.t==='dropped'||o.t==='again')have.delete(o.k)
 else if(o.t==='shown')shown=o.k+'|'+o.n
 else if(o.t==='bad'){bad.add(o.k);why=String(o.why||'').slice(0,120);retry_(o.k)}
 else if(o.t==='done'){const f=now();if(f&&id(f)===o.k&&o.n===n&&!parkT&&Date.now()>=stayUntil){n++;filmOver()}}
}
async function join(){
 clearTimeout(timer);if(!on||line)return;note='Looking for the big TV…'
 let l;try{l=await familyLink.call('family-tv-big-'+code)}catch(e){if(!on)return;note=['tv-off','quiet'].includes(e.message)?'The big TV isn’t answering. Is its Family TV page open, and is the code right?':e.message==='blocked'?'Found the big TV, but couldn’t make a direct link. Is it on the same Wi-Fi?':'No internet right now.';timer=setTimeout(join,wait);wait=Math.min(60000,wait*1.5);return}
 if(!on){l.end();return}
 line=l;wait=2000;l.used=Date.now();shown=last='';lastW={};since=0;have=new Set();l.onwords=o=>{l.used=Date.now();hear(o)}
 const beat=setInterval(()=>{if(Date.now()-l.used>16000)return l.end();l.say({t:'ping'})},5000)
 l.onclose=()=>{clearInterval(beat);if(line!==l)return;line=null;live_='';liveTV.close();sending=null;fed++;setLoud(loud,false);if(on){note='Lost the big TV. Trying again…';timer=setTimeout(join,1500)}if(!s.hidden&&!isScene()&&v.hidden)later()}
 setLoud(loud,false);message('Playing on the big TV')
}
setInterval(look,300)
const current_=()=>{const f=now();return line&&info&&!live_&&!tvGames.on&&f&&(!movie(f)||upright(f))&&fits(f)?f:null},stuck=()=>Date.now()-Math.max(since,moved)>20000
window.bigTV={
 get on(){return !!line},get speaks(){return speaks()},get plays(){return plays()},get live(){return live_},get sings(){return sings()},
 // A video ends when it ends on the television, not here
 film(){const f=current_();return !!f&&movie(f)&&!(shown!==id(f)+'|'+n&&stuck())},
 // A photo's time starts once the television has it
 wait(){const f=current_();return !!f&&!movie(f)&&!(photoN===f&&!photoT&&shown===lastW.k+'|'+n||shown===id(f)+'|'+n)&&!stuck()},
 start(x){x=clean(x||code);if(x.length!==8){note='The code has 8 letters and numbers.';return}code=x;try{localStorage.setItem(KEY,x)}catch{}this.stop();on=true;wait=2000;join()},
 stop(){on=false;packs.clear();if(redo.size){redo.clear();smoothTV.drop()}clearTimeout(timer);note='';if(line){const l=line;l.say({t:'bye'});liveTV.close();live_='';setTimeout(()=>l.end(),200)}},
 get state(){if(line&&live_){const q=liveTV.stats;return {code,on,linked:true,shows:true,live:live_,checks:info,note:'Playing live on the big TV'+(q?.fps?': '+q.fps+' pictures a second'+(q.late?', about '+q.late+' ms behind':''):'')+'.'}}const f=now(),w=f&&line&&fits(f);return {code,on,linked:!!line,shows:!f||fits(f),note:!line?note:tooBigNow()?'This video is too long for the big TV, so it only plays on the tablet.':f&&movie(f)&&!films()?'The big TV’s browser can’t take videos, so this one plays on the tablet. Photos still go there.':f&&redo.has(id(f))?'The big TV refused this video. Making a copy it can play…':f&&bad.has(id(f))?'The big TV can’t play this one.'+(why?' ('+why+')':''):w&&shown!==lastW.k+'|'+n?'Sending it to the big TV…':'Playing on the big TV'+(movie(f)||!musicTV.file?'':sings()?', with the song':'. Songs come from the tablet')+(speed?'. Wi-Fi speed: '+speed+' Mbit a second':'')+'.',checks:info}}
}
const tooBigNow=()=>{const f=now();return !!f&&tooBig(f)}
})()
