// The phone app: picks photos and videos, sends them to the TV, and works as a remote.
(()=>{
const $=id=>document.getElementById(id),KEY='family-tv-phone'
let tv=null,line=null,state=null,trying=false,pages='remote',picked=[],batches=[],pumping=false,waits=new Map(),lock=null,retryTimer
// The code on the TV opens this page with the TV's address after the #. It never leaves the phone.
// A guest: this phone scanned the code of one match. It gets the second controller and nothing else, and nothing about that TV is kept here
const guest=(()=>{const m=/^#p2=([0-9a-f]{12})\.([0-9a-f]{16})$/.exec(location.hash);return m?{id:'familytv-two-'+m[1],key:m[2]}:null})();let away=false;if(guest)document.body.classList.add('guest')
const read=()=>{if(guest)return guest;const p=new URLSearchParams(location.hash.slice(1)),id=p.get('tv'),key=p.get('key');if(/^familytv-[0-9a-f]{24}$/.test(id||'')&&/^[0-9a-f]{32}$/.test(key||'')){const h={id,key},l=tvs();if(!l.some(t=>t.id===id)&&!(l.length&&gone().includes(id)))return h}const l=tvs(),was=l.find(t=>t.id===pickNow());if(was)return {id:was.id,key:was.key};try{return JSON.parse(localStorage.getItem(KEY))}catch{return null}}
// Every TV this phone knows, and the one it's working with
function tvs(){try{return JSON.parse(localStorage.getItem('family-tv-tvs'))||[]}catch{return []}}
function pickNow(){try{return localStorage.getItem('family-tv-pick')}catch{return null}}
// The Home Screen icon still opens with the first TV's address, so a TV that was forgotten is remembered as forgotten
function gone(){try{return JSON.parse(localStorage.getItem('family-tv-gone'))||[]}catch{return []}}
function keepTVs(l,pick){if(guest)return;try{localStorage.setItem('family-tv-tvs',JSON.stringify(l.slice(-12)));if(pick)localStorage.setItem('family-tv-pick',pick)}catch{}}
const HELP={
 none:['No TV yet','On the TV, open Family TV and tap Remote. Then point your phone’s camera at the code and tap the link.'],
 finding:['Finding the TV…','It connects by itself, so you don’t have to do anything. Family TV has to be open on the TV.'],
 quiet:['The TV isn’t picking up yet','Look at the TV. If you see the tablet’s own icons, touch Family TV on its screen. If your pictures are showing, leave it: it mends itself, usually within a few minutes.'],
 'tv-off':['The TV isn’t answering','Look at the TV. If you see the tablet’s own icons, touch Family TV on its screen. If your pictures are showing, its Wi-Fi may be off. This phone keeps trying by itself.'],
 offline:['This phone can’t reach the internet','Neither of the two services that find your TV answers this phone. Check its Wi-Fi. It keeps trying by itself. The knobs on the TV work without it.'],
 blocked:['The TV is on a different network','It’s on and it answers, but this phone is probably on another router or guest Wi-Fi. Switch this phone to the TV’s Wi-Fi, or use the internet line. It’s for the buttons only: they go through Supabase, locked with your TV’s code. Photos and videos never do.'],
 no:['This code is out of date','Scan the code on the TV again.']}
// A real iPhone switch inside each main button gives the little tick, so those are labels. This turns either kind off and on
const block=(e,x)=>{const i=e.tagName==='LABEL'?e.querySelector('input'):e;i.disabled=x;e.classList.toggle('off',x)},label=(e,t)=>e.querySelector('input').setAttribute('aria-label',t),onTap=(e,f)=>{if(e.tagName==='LABEL')e.querySelector('input').onchange=f;else e.onclick=f}
if(guest)Object.assign(HELP,{finding:['Joining the match…','Keep Saturday Soccer open on the TV.'],quiet:['The TV isn’t answering yet','Keep Saturday Soccer open on the TV. This phone keeps trying.'],'tv-off':['No match is open','Open Saturday Soccer on the TV. This phone joins by itself.'],no:['This code is out of date','Scan the code on the TV again.'],full:['Someone else is player 2','Two phones are playing already. Try again when one has left.']})
function help(why){$('guestCard').hidden=!guest||!!why&&!away;$('help').hidden=!why;$('isTV').hidden=why!=='none';document.body.classList.toggle('unpaired',why==='none');if(why){[$('helpTitle').textContent,$('helpText').textContent]=HELP[why];$('farGo').hidden=why!=='blocked'||!window.familySecond?.on;$('farOn').checked=farOK();$('retry').hidden=why==='none'||why==='no'||why==='finding'}}
function paint(){
 paintTVs()
 const on=!!line?.ok;document.body.classList.toggle('far',!!(on&&line.far));$('farNote').hidden=!(on&&line.far);$('statusText').textContent=on?'Connected':trying?'Connecting to the TV…':'Not connected';$('status').classList.toggle('demo',on)
 document.body.classList.toggle('live',on);for(const b of document.querySelectorAll('#power,[data-do],[data-nap]'))block(b,!on)
 window.phoneGames?.paint(state,on)
 if(!state){window.shell?.paint(null,on);return}
 setTimeout(()=>block($('pictureIt'),!line?.ok||!!line.far))
 window.showBorder?.();
 $('tvName').textContent=state.tv;$('tvName').classList.toggle('logo',state.tv==='Family TV');const c=state.channels[state.at]
 $('ch').textContent=c?String(state.at+1).padStart(2,'0'):'--';$('now').textContent=state.game?'Playing '+state.game.name:!c?'The TV is on its menu':!state.powered?'Picture off':c.name
 $('power').setAttribute('aria-pressed',String(state.powered&&!!c))
 const off=!on||!c||!state.powered
 block($('pause'),off);$('menu').disabled=off;$('turn').disabled=off||!state.scene
 $('pause').querySelector('span').textContent=state.paused?'Play':'Pause';for(const i of [$('pause'),$('dialIcon')])i.querySelector('use').setAttribute('href',state.paused?'#i-play':'#i-pause')
 // While the TV is on its menu, the same keys move the gold frame there
 const st=state.steer&&on?state.steer:null;document.body.classList.toggle('steering',!!st);if(st){block($('pause'),false);$('pause').querySelector('span').textContent='Choose';for(const i of [$('pause'),$('dialIcon')])i.querySelector('use').setAttribute('href','#i-check');$('now').textContent=st.add?'Add from Library below':st.kind==='side'?'◀◀ and ▶▶ change it':st.kind==='wheel'?'Turn the dial to set it':'Slide above, tap to choose'}
 for(const [k,a,b] of [['chUp','Up on the TV’s menu','Next channel'],['chDown','Down on the TV’s menu','Previous channel']])label($(k),st?a:b);$('jogBack').setAttribute('aria-label',st?'Left on the TV’s menu':'Previous');$('jogOn').setAttribute('aria-label',st?'Right on the TV’s menu':'Next');$('chWord').textContent=st?'MOVE':'CH'
 $('mute').querySelector('span').textContent=state.muted?'Sound on':'Mute';$('mute').querySelector('use').setAttribute('href',state.muted?'#i-sound':'#i-mute')
 $('turn').querySelector('span').textContent=state.turning?'Stop pan':'Slow pan'
 for(const b of $('naps').children){b.disabled=off;b.setAttribute('aria-pressed',String(state.nap?Math.abs(state.nap-b.dataset.nap)===Math.min(...[15,30,60,120].map(x=>Math.abs(state.nap-x)))&&b.dataset.nap!=='0':b.dataset.nap==='0'))}
 $('deepNote').textContent=state.deepNote||'';$('lookBox').hidden=off||!c.look;if(c?.look)$('nowLook').mark(c.look)
 for(const k of ['volume','softer','louder'])block($(k),!on)
 if(Date.now()-moved>1200)showVolume(state.loud??100)
 $('pictureNote').hidden=!off;if($('adjLight').open){if(off||state.scene)$('adjLight').open=false;else if(lightFor!==state.cur&&line?.ok&&!askingLight)openAdjust()}
 takeTimes();showPlaces();showRoom();showLight();$('everyRow').hidden=!on||state?.songEvery===undefined;if(document.activeElement!==$('songEvery'))$('songEvery').value=String(state.songEvery??3);$('musicRow').hidden=!on||state?.music===undefined;if(!$('musicRow').hidden&&Date.now()-musicAt>1500)showMusic(state.music);$('overIt').disabled=!on||!state.film;$('overIt').setAttribute('aria-pressed',String(!!state.over));$('overIt').textContent=state.over?'♫ Music plays over this video':'♫ Play music over this video';jog.show(on&&!!state.canStep,!!state.film,state.sought)
 {/* Files this TV can’t show, and why */const o=on&&state.odd,p=$('oddNote');p.hidden=!o;if(o)p.textContent=(o.n===1?'One file':o.n+' files')+' can’t be shown on this TV: '+o.l.map(x=>x.name+', '+x.why).join('; ')+(o.n>o.l.length?'; and more':'')+'.'}$('tvUpdate').disabled=!on||state.canUpdate===undefined;if(!asked)$('tvUpdateNote').textContent=on&&state.canUpdate===undefined?'This TV needs one update by hand: close Family TV on the tablet and open it again.':on&&state.build?'The TV’s version is from '+state.build+'.':'';else if(on)$('tvUpdateNote').textContent=/^(Update ready|Preparing)/.test(state.canUpdate)?'Updating. The TV restarts by itself…':Date.now()-asked>25e3?'The TV is up to date.'+(state.build?' Its version is from '+state.build+'.':''):'Looking for an update…'
 for(const k of ['songs','beside','shuffle','even','credit']){$(k+'On').disabled=!on||state[k]===undefined;$(k+'On').checked=!!state[k]}
 if(document.activeElement!==$('zip'))$('zip').value=state.zip||'';$('zipNote').textContent=state.zipNote||'Add a place to see the temperature on the TV.';$('zipSet').disabled=!on
 window.shell?.paint(state,on)
 const names=JSON.stringify(state.channels);if(names!==named){named=names;draw()}
}
const LOOKS=[['single','One at a time','one'],['spatial','3D photos','deep'],['collage','Collage','two']],STYLES=[['collage','Still','two'],['unpack','Pile','pile'],['slide','Slide in','slide'],['unfold','Unfold','fold'],['pop','Pop in','pop'],['closeup','Close-up','near'],['mix','Surprise mix','mix']]
let moved=0,volumeWait=0,named=''
const showVolume=x=>{$('volume').value=x;$('volume').style.setProperty('--fill',x+'%');$('volumeValue').textContent=x}
// Daily times. Kept on the phone until the TV has taken them, so they aren't lost if it is off or on an older version
const TKEY='family-tv-times';let times={wakeAt:'',sleepAt:''},waiting=null,asked=0
try{waiting=JSON.parse(localStorage.getItem(TKEY))}catch{}
if(waiting)times={...times,...waiting}
const holdTimes=x=>{waiting=x;try{x?localStorage.setItem(TKEY,JSON.stringify(x)):localStorage.removeItem(TKEY)}catch{}}
const said=timeDial.said
function takeTimes(){
 if(state?.wakeAt!==undefined){const same=waiting&&state.wakeAt===waiting.wakeAt&&state.sleepAt===waiting.sleepAt
  if(same)holdTimes(null)
  else if(waiting&&line?.ok&&Date.now()-sent>2000){sent=Date.now();say('times',{wake:waiting.wakeAt,sleep:waiting.sleepAt})}
  if(!waiting)times={wakeAt:state.wakeAt,sleepAt:state.sleepAt}}
 showTimes()
}
let sent=0
function showTimes(){
 const on=times.wakeAt,off=times.sleepAt;for(const k in times)$(k).textContent=times[k]?said(times[k]):'Set a time'
 $('dailyNote').textContent=(on&&on===off?'Pick two different times.':on&&off?'The picture comes on at '+said(on)+' and goes off at '+said(off)+' every day.':on?'The picture comes on at '+said(on)+' every day.':off?'The picture goes off at '+said(off)+' every day.':waiting?'':'No daily times set.')+(waiting?' Saved on this phone. The TV gets it when it’s '+(line?.ok&&state&&state.wakeAt===undefined?'updated.':'connected.'):'')
 $('dailyClear').hidden=!(on||off)
}
const setTimes=x=>{times={...times,...x};sent=0;holdTimes({...times});takeTimes()}
for(const [k,title,first] of [['wakeAt','Turn on every day at','07:00'],['sleepAt','Turn off every day at','22:00']])$(k).onclick=()=>timeDial(title,times[k],first,t=>setTimes({[k]:t}))
// Brightness for day and night
let light={day:100,night:100,dayAt:'07:00',nightAt:'20:00'},lit=0,lightWait=0,lightNext={}
function showLight(){
 const able=!!line?.ok&&!!state?.light;if(state?.light&&Date.now()-lit>1200)light={...state.light}
 for(const k of ['day','night']){const r=$(k+'Light');r.value=light[k];r.style.setProperty('--fill',(light[k]-10)/.9+'%');$(k+'Value').textContent=light[k]+'%';$(k+'Now').hidden=!able||light.now!==k;$(k+'At').textContent=timeDial.said(light[k+'At']);for(const e of [r,$(k+'Less'),$(k+'More'),$(k+'At')])e.disabled=!able}
 $('lightNote').textContent=line?.ok&&state&&!state.light?'Update the TV to use this.':'100% is as bright as the tablet itself is set. This can only go darker than that.'
}
// Music next to videos. The middle mark means equally loud
let musicAt=0,musicWait
function showMusic(x){$('musicLevel').value=x;$('musicLevel').style.setProperty('--fill',x/2+'%');$('musicSaid').textContent=x===100?'the same':x===0?'off':x<100?'softer':'louder'}
$('musicLevel').oninput=()=>{let x=+$('musicLevel').value;if(Math.abs(x-100)<=5)x=100;musicAt=Date.now();showMusic(x);clearTimeout(musicWait);musicWait=setTimeout(()=>say('music',x),80)}
const setLight=o=>{light={...light,...o};lit=Date.now();showLight();Object.assign(lightNext,o);if(!lightWait)lightWait=setTimeout(()=>{lightWait=0;say('light',lightNext);lightNext={}},80)}
for(const k of ['day','night']){
 const go=x=>setLight({[k]:Math.max(10,Math.min(100,x))});$(k+'Light').oninput=()=>go(+$(k+'Light').value);$(k+'Less').onclick=()=>go(light[k]-10);$(k+'More').onclick=()=>go(light[k]+10)
 $(k+'At').onclick=()=>timeDial(k==='day'?'Day starts at':'Night starts at',light[k+'At'],'07:00',t=>{if(t)setLight({[k+'At']:t})})
}
let askLook='collage'
// Two choices first. Collage then opens a second row with the ways photos can arrive
function lookPicker(box,pick){
 const tile=([id,name,pic],on)=>{const b=document.createElement('button'),i=document.createElement('i');b.type='button';i.className='mini '+pic;b.append(i,name);b.dataset.look=id;b.onclick=()=>on(id);return b}
 const top=document.createElement('div'),sub=document.createElement('div'),h=document.createElement('p');top.className='looks pairs';sub.className='looks';h.className='ask-label looks-title';h.textContent='How should the photos arrive?'
 let last='collage';const go=id=>{box.mark(id);pick(id)}
 top.append(...LOOKS.map(l=>tile(l,id=>go(id==='collage'?last:id))));sub.append(...STYLES.map(l=>tile(l,go)));box.append(top,h,sub)
 box.mark=id=>{const lone=id==='single'||id==='spatial';if(!lone)last=id;for(const b of top.children)b.setAttribute('aria-pressed',String(b.dataset.look===(lone?id:'collage')));top.children[1].hidden=!window.phoneLink?.state?.canDeep;sub.hidden=h.hidden=lone;for(const b of sub.children)b.setAttribute('aria-pressed',String(b.dataset.look===id))}
}
window.lookPicker=lookPicker;lookPicker($('askLook'),x=>askLook=x);lookPicker($('nowLook'),x=>say('look',x));$('askLook').mark(askLook)
const say=(d,value)=>line?.ok&&line.say({t:'do',do:d,value})
jog.turn=(k,n)=>state?.steer?say('steer',{turn:n}):say(k,n);jog.side=d=>{if(!state?.steer)return false;say('steer',{go:d<0?'left':'right'});return true}
window.phoneLink={guest:!!guest,leave,do:say,files:n=>files(n),page,closeAdjust:()=>{$('adjLight').open=false},songsFor(id){songsFor=id;choosing=Date.now();$('songs').click()},send:o=>line?.ok&&line.say(o),calm:()=>line?.calm(),drop:()=>line?.end(),get state(){return state},get ok(){return !!line?.ok},get far(){return !!line?.far}}
// It keeps ringing by itself. Only after a minute and a half without the TV does it ask for help
const SO={'tv-off':'Right now Family TV isn’t open on the TV, or its Wi-Fi is off.',quiet:'The TV is there, but hasn’t picked up yet.',blocked:'The TV answered. Still working on the connection.'};let lostAt=0,rings=0;const PATIENCE=window.FAMILY_TV_PATIENCE??20e3
// The internet line: only after a yes, which is remembered. While it's in use the phone looks for the direct line now and then, and moves over by itself
const FARKEY='family-tv-far',farOK=()=>{try{return localStorage.getItem(FARKEY)==='yes'&&!!window.familySecond?.on}catch{return false}},setFar=x=>{try{x?localStorage.setItem(FARKEY,'yes'):localStorage.removeItem(FARKEY)}catch{}}
let farT=0
async function goFar(){
 trying=true;paint();try{const l=await familyLink.longWay(tv.id,tv.key);if(line){l.end();return}adopt(l);clearTimeout(farT);farT=setTimeout(nearer,30000)}catch{trying=false;help('blocked');paint();if(!document.hidden)retryTimer=setTimeout(connect,4000)}
}
async function nearer(){
 const old=line;if(!old?.far||document.hidden){if(old?.far)farT=setTimeout(nearer,30000);return}
 let l;try{l=await familyLink.call(tv.id,8000,tv.key,4000)}catch{if(line===old)farT=setTimeout(nearer,60000);return}
 if(line!==old&&line){l.end();return}line=null;adopt(l);old.end()
}
$('farGo').onclick=()=>{setFar(true);clearTimeout(retryTimer);if(!line&&!trying)goFar();else if(!line)help('finding')}
$('farOn').checked=farOK();$('farOn').onchange=()=>{setFar($('farOn').checked);if(!$('farOn').checked&&line?.far)line.end()}
// Your TVs: one phone, several televisions
let tvDrew='';function paintTVs(){
 paintCopy()
 const l=tvs(),now=tv?.id,x=JSON.stringify([l,now,!!line?.ok]);if(x===tvDrew)return;tvDrew=x;$('sumTVs').textContent=l.length>1?l.length+' TVs':''
 $('tvList').replaceChildren(...l.map((t,i)=>{const b=document.createElement('button');b.type='button';b.className=t.id===now?'brass full':'brown full';b.dataset.tv=t.id;b.setAttribute('aria-pressed',String(t.id===now));const same=l.filter(o=>o.name===t.name).length>1;b.textContent=(t.name||'Family TV')+(same?' '+(i+1):'')+(t.kind?' ('+t.kind+')':'')+(t.id===now?line?.ok?' · connected':' · looking for it':'');b.onclick=()=>useTV(t.id);return b}))
 $('tvDrop').hidden=l.length<2
}
function useTV(id){if(id===tv?.id)return;keepTVs(tvs(),id);clearTimeout(retryTimer);lostAt=rings=0;trying=false;state=null;const old=line;line=null;old?.end();tv=null;tvDrew='';window.phoneAlbums?.lost();window.shell?.lost();connect();paintTVs()}
$('tvDrop').onclick=()=>{const b=$('tvDrop');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Really forget this TV?';setTimeout(()=>{delete b.dataset.sure;b.textContent='Forget the TV in use'},4000);return}delete b.dataset.sure;b.textContent='Forget the TV in use';const l=tvs().filter(t=>t.id!==tv?.id);try{localStorage.setItem('family-tv-gone',JSON.stringify([...gone(),tv?.id].slice(-20)))}catch{}keepTVs(l,l[0].id);const to=l[0].id;tv={id:''};useTV(to)}
// Copy albums over from another TV. The TV in use fetches them itself; the phone only says which
let copy=null,copyDrew='',copyT;const gb=n=>n>=1e9?(n/1e9).toFixed(1)+' GB':Math.max(1,Math.round(n/1e6))+' MB'
const copySay=t=>$('copyHelp').textContent=t,titleOf=t=>t.name||'Family TV'
const mateSet=new Map(),MATEOFF='family-tv-mates-off',pairOf=id=>[tv?.id,id].sort().join('|');let mateDrew='',mateOff=new Set;try{mateOff=new Set(JSON.parse(localStorage.getItem(MATEOFF))||[])}catch{}
// TVs on this phone keep each other up to date by themselves. Switched off once, a pair stays off
function pairUp(){if(!line?.ok||line.far||!state?.canMate||!state.mates||!tv)return;for(const t of tvs())if(t.id!==tv.id&&!mateOff.has(pairOf(t.id))&&!mateSet.has(t.id)&&!state.mates.l.some(x=>x.id===t.id)){mateSet.set(t.id,true);line.say({t:'mate-set',id:t.id,key:t.key,name:titleOf(t),on:true});setTimeout(()=>{mateSet.delete(t.id);paintMates()},8000)}}
// TVs that keep each other up to date. One switch for every other TV
function paintMates(){
 const others=tvs().filter(t=>t.id!==tv?.id),m=state?.mates,can=!!line?.ok&&!line.far&&!!state?.canMate;$('mateBox').hidden=!others.length||!can;if($('mateBox').hidden)return
 const x=JSON.stringify([others,m,[...mateSet],tv.id]);if(x===mateDrew)return;mateDrew=x
 $('mateList').replaceChildren(...others.map((t,i)=>{
  const is=m?.l.find(x=>x.id===t.id),w=mateSet.get(t.id),on=w===undefined?!!is:w,e=document.createElement('div'),l=document.createElement('label'),c=document.createElement('input'),n=document.createElement('span'),p=document.createElement('p')
  l.className='switch';c.type='checkbox';c.checked=on;c.dataset.mate=t.id;n.textContent=(state.tv||'This TV')+' and '+titleOf(t)+(others.filter(o=>o.name===t.name).length>1?' '+(i+1):'')+(t.kind?' ('+t.kind+')':'')
  c.onchange=()=>{if(!line?.ok)return;const v=c.checked;v?mateOff.delete(pairOf(t.id)):mateOff.add(pairOf(t.id));try{localStorage.setItem(MATEOFF,JSON.stringify([...mateOff]))}catch{}mateSet.set(t.id,v);line.say({t:'mate-set',id:t.id,key:t.key,name:titleOf(t),on:v});setTimeout(()=>{if(mateSet.get(t.id)===v)mateSet.delete(t.id);paintMates()},3000)}
  l.append(c,n);p.className='help';p.setAttribute('role','status');const go=m?.now&&m.now.name===is?.name&&m.now.of?m.now:null
  p.textContent=!is?'':go?'Getting '+Math.min(go.n+1,go.of)+' of '+go.of+' new ones.':is.why==='full'?'This TV is out of room, so nothing new comes in.':is.why==='old'?'That TV is getting an update first.':is.why==='away'?'That TV can’t be reached right now. It catches up when Family TV is open there.':is.at?'Up to date, checked at '+new Date(is.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+'.':'Looking for that TV…'
  p.hidden=!p.textContent;e.append(l,p);return e}))
}
function paintCopy(){
 pairUp();paintMates()
 const others=tvs().filter(t=>t.id!==tv?.id),c=state?.copy,can=!!line?.ok&&!line.far&&!!state?.canCopy;$('copyBox').hidden=!others.length||!line?.ok;if($('copyBox').hidden)return
 if(copy&&copy.on!==tv?.id)copy=null
 const x=JSON.stringify([others,can,c,copy,state?.canCopy]);if(x===copyDrew)return;copyDrew=x
 $('copyRun').hidden=!c;$('copyFrom').hidden=!!c&&!c.over||!!copy?.list;$('copyPick').hidden=!!c&&!c.over||!copy?.list
 if(c){$('copyBar').hidden=!!c.over;$('copyBar').value=c.p||0;$('copyNote').textContent=c.over?c.text:c.note||(c.n>=c.of&&c.of?'Saving the last ones…':(c.p||0)+'%, '+c.n+' of '+c.of+(c.album?' · '+c.album:''));$('copyStop').textContent=c.over?'OK':'Stop copying'}
 copySay(!can?line.far?'Join the same Wi-Fi as this TV to copy.':'This TV needs its update first. Tap About and updates, then Update the TV now.':c&&!c.over?'You can close the app. The two TVs go on by themselves; leave both switched on.':copy?.list?'From '+copy.name+'. Nothing is removed there.':copy?.wait?'Asking '+copy.name+'…':copy?.why||'They come to the TV in use, with your close-ups, trims and colors. Which one?')
 $('copyFrom').replaceChildren(...(!can||copy?.wait?[]:others.map((t,i)=>{const b=document.createElement('button');b.type='button';b.className='brown full';b.textContent='From '+titleOf(t)+(others.filter(o=>o.name===t.name).length>1?' '+(i+1):'')+(t.kind?' ('+t.kind+')':'');b.onclick=()=>{copy={on:tv.id,id:t.id,key:t.key,name:titleOf(t),wait:true};clearTimeout(copyT);copyT=setTimeout(()=>{if(copy?.wait){copy={on:tv?.id,why:'No answer from '+titleOf(t)+'. Try again.'};paintCopy()}},50000);line.say({t:'copy-look',id:t.id,key:t.key});paintCopy()};return b})))
}
const copyRows=()=>[...$('copyList').querySelectorAll('input')]
function copySums(){const l=copyRows().filter(i=>i.checked),n=l.reduce((n,i)=>n+ +i.dataset.n,0),size=l.reduce((n,i)=>n+ +i.dataset.size,0);$('copySum').textContent=n?n+(n===1?' file, ':' files, ')+gb(size)+'. This TV needs that much free space.':'Nothing picked yet.';$('copyGo').disabled=!n}
function heardCopy(o){
 if(!copy?.wait||o.id!==copy.id)return;clearTimeout(copyT);if(!o.ok){copy={on:copy.on,why:o.why};return paintCopy()}
 copy={...copy,wait:false,name:o.name||copy.name,list:true}
 const row=(k,name,n,size,on)=>{const e=document.createElement('label');e.className='switch';const i=document.createElement('input'),t=document.createElement('span');i.type='checkbox';i.checked=on;i.dataset.k=k;i.dataset.name=name;i.dataset.n=n;i.dataset.size=size;i.onchange=copySums;t.textContent=name+' · '+n+', '+gb(size);e.append(i,t);return e}
 $('copyList').replaceChildren(...o.list.map(a=>row(a.k,a.name,a.n,a.size,false)),...(o.songs?.n?[row('songs','All songs',o.songs.n,o.songs.size,false)]:[]));copySums();paintCopy()
}
$('copyGo').onclick=()=>{const l=copyRows().filter(i=>i.checked),a=l.filter(i=>i.dataset.k!=='songs'),m=l.find(i=>i.dataset.k==='songs');if(!line?.ok||!l.length)return;line.say({t:'copy-go',id:copy.id,key:copy.key,name:copy.name,albums:a.map(i=>({k:i.dataset.k,name:i.dataset.name,n:+i.dataset.n,size:+i.dataset.size})),songs:!!m,sn:m?+m.dataset.n:0,ss:m?+m.dataset.size:0});copy=null;copyDrew=''}
$('copyStop').onclick=()=>{if(line?.ok)line.say({t:state?.copy?.over?'copy-ok':'copy-stop'})}
$('tvAdd').onclick=async()=>{
 const code=$('tvCode').value.toUpperCase().replace(/[^A-Z0-9]/g,''),say=t=>$('tvNote').textContent=t;if(code.length!==8)return say('The code has 8 letters and numbers.')
 $('tvAdd').disabled=true;say('Looking for that TV…');let l;try{l=await familyLink.call('family-tv-join-'+code,9000);const o=await new Promise((ok,no)=>{l.onwords=ok;l.onclose=()=>no(Error('x'));setTimeout(()=>no(Error('x')),8000);l.say({t:'hi'})})
  if(o.t!=='join'||!/^familytv-[0-9a-f]{24}$/.test(o.id||'')||!/^[0-9a-f]{32}$/.test(o.key||''))throw Error('x')
  const all=tvs().filter(t=>t.id!==o.id);all.push({id:o.id,key:o.key,name:String(o.name||'').slice(0,40),kind:o.kind==='tv'?'big TV':''});keepTVs(all);$('tvCode').value='';say('Added. The phone is switching to it now.');useTV(o.id)
 }catch{say('No TV with that code. Keep the Remote page open on that TV, on the same Wi-Fi, and check the letters.')}finally{$('tvAdd').disabled=false;try{l?.end()}catch{}}
}
const me2=()=>{try{let w=sessionStorage.getItem('family-tv-guest');if(!w)sessionStorage.setItem('family-tv-guest',w=familyLink.secret(8));return w}catch{return 'one'}}
function leave(){away=true;clearTimeout(retryTimer);line?.end();state=null;paint();help();$('guestSay').textContent='You left the match. Thanks for playing!';$('guestJoin').hidden=false}
$('guestApp').onclick=()=>{away=true;line?.end();location.href=location.pathname+'?app'}
$('guestJoin').onclick=()=>{away=false;$('guestJoin').hidden=true;$('guestSay').textContent='The controller comes up when Saturday Soccer is open on the TV.';connect()}
// A guest should be playing within seconds, whatever network the phone is on. So both ways are tried: the direct line, and shortly after it the internet line (buttons only, locked with the match code).
// The first one wins; from the internet line it moves over to the direct one by itself as soon as that works
let joining=0
async function join(){
 trying=true;const n=++joining,mine=()=>n===joining&&!away;if(!state)help('finding');paint();let got=null,left=2,why=[]
 const take=(l,far)=>{if(!mine()){l.end();return}if(got){if(far||!got.far){l.end();return}const old=line;line=null;got=l;adopt(l);old?.end();return}got=l;adopt(l);if(far){clearTimeout(farT);farT=setTimeout(nearer,30000)}}
 const lose=e=>{why.push(e?.message);if(--left||got||!mine())return;trying=false;help(why.includes('tv-off')?'tv-off':why.every(x=>x==='offline')?'offline':'quiet');paint();if(!document.hidden)retryTimer=setTimeout(connect,1200)}
 familyLink.call(tv.id,12000,tv.key,6000).then(l=>take(l,false),lose)
 await new Promise(r=>setTimeout(r,window.familySecond?.on?2500:0));if(got||!mine())return
 if(!window.familySecond?.on)return lose(Error('offline'));familyLink.longWay(tv.id,tv.key).then(l=>take(l,true),lose)
}
async function connect(){
 clearTimeout(retryTimer);if(away)return
 if(line||trying)return
 tv=read();if(!tv){help('none');paint();return}
 if(guest)return join()
 trying=true;if(lostAt&&$('help').hidden)help('finding');else if(!lostAt)help();paint();let l
 try{l=await familyLink.call(tv.id,8000+Math.min(2,rings++%3)*6000,tv.key,farOK()?4000:9000)}catch(e){trying=false;lostAt||=Date.now();const why=HELP[e.message]?e.message:'offline';if(why==='blocked'){if(farOK())return goFar();help(why);paint();if(!document.hidden)retryTimer=setTimeout(connect,6000);return}help(why!=='offline'&&Date.now()-lostAt<(why==='tv-off'?PATIENCE/2:PATIENCE)?'finding':why);if(!$('help').hidden&&$('helpTitle').textContent===HELP.finding[0]&&SO[why])$('helpText').textContent='It connects by itself. '+SO[why];paint();if(!document.hidden)retryTimer=setTimeout(connect,1500);return}
 adopt(l)
}
function adopt(l){
 line=l;const answer=setTimeout(()=>{if(!l.ok)l.end()},9000)
 l.onclose=()=>{clearTimeout(answer);const was=l.ok;if(line!==l)return;line=null;trying=false;$('adjLight').open=false;fixing=null;for(const f of waits.values())f({t:'gone'});waits.clear();paint();window.phoneAlbums?.lost();window.shell?.lost();window.phoneSave?.lost();draw();if(away)return;if(l.refused)help(l.refused);else if(!document.hidden){lostAt||=Date.now();help('finding');retryTimer=setTimeout(connect,was?800:3000)}}
 l.onbytes=b=>{if(!window.phoneAlbums?.bytes(b))window.phoneSave?.bytes(b)}
 l.onwords=o=>{
  if(o.t==='no'){l.refused=o.why==='full'?'full':'no';l.end();return}
  if(o.t==='welcome'){l.ok=true;trying=false;lostAt=rings=0;clearTimeout(answer);if(!guest)try{localStorage.setItem(KEY,JSON.stringify(tv))}catch{}{const l=tvs();keepTVs(l.some(t=>t.id===tv.id)?l:[...l,{...tv,name:''}],tv.id)}help();paint();pump()}
  if(o.t==='state'){state=o;{const l=tvs(),t=l.find(t=>t.id===tv?.id);if(t&&t.name!==o.tv){t.name=o.tv;keepTVs(l)}}paintTVs();paint();window.phoneAlbums?.paint()}else if(!window.shell?.match(o)&&!window.phoneSave?.hear(o)&&!window.shell?.hear(o))window.phoneAlbums?.hear(o)
  if(o.t==='folk')heardCut(o)
  if(o.t==='copy-list')heardCopy(o)
  if(o.t==='cart')window.phoneGames?.heard(o)
  if(o.t==='mate-hearts')window.carryHearts?.(o.l)
  if(o.t==='placed'||o.t==='better'){const f=waits.get(o.id);waits.delete(o.id);f?.(o)}
  if(o.t==='photos')showThumbs(o.list)
  if(['send','got','bad'].includes(o.t)){const f=waits.get(o.id);waits.delete(o.id);f?.(o)}
  if(o.t==='saved'){const b=batches.find(b=>b.id===o.album);if(b){for(const i of b.items)if(o.ids.includes(i.id)){i.done='saved';i.file=null}b.full=o.full;draw()}waits.get('save'+o.album)?.(o);waits.delete('save'+o.album)}
 }
 l.say({t:'hello',key:tv.key,...(guest?{who:me2()}:{})})
}
// Photos are made TV-sized first, so they send fast and the tablet fills slowly. Videos go as they are.
// How large photos go: enough for the TV's own screen and to zoom in on. An older TV gets them as before
const dots=()=>!state?.dots?1600:state.dots>=1800?2560:2048
async function shrink(file){
 if(!file.type.startsWith('image/')||file.type==='image/gif')return file
 const u=URL.createObjectURL(file)
 try{
  const im=new Image();im.src=u;await im.decode();const k=Math.min(1,dots()/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas')
  c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height)
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.9)),w=c.width,h=c.height;c.width=c.height=0
  const r=b?new File([b],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'}):file;r.dots=[w,h];return r
 }catch{return file}finally{URL.revokeObjectURL(u)}
}
const hear=(id,ms)=>new Promise(r=>{const t=setTimeout(()=>{waits.delete(id);r({t:'gone'})},ms);waits.set(id,o=>{clearTimeout(t);r(o)})})
async function sendOne(b,item){
 const geo=await whereIs(item.file)||undefined,file=await shrink(item.file),print=file.dots&&state?.dots&&!item.better?await printOf(file).catch(()=>undefined):item.print;let answer=hear(item.id,60000)
 if(!line?.ok)return 'gone'
 line.say({t:'file',print,w:file.dots?.[0],h:file.dots?.[1],better:item.better,album:b.id,name:b.name,look:b.look,into:b.into,tune:item.tune,geo,id:item.id,file:file.name,type:file.type||(/\.(mov|mp4|m4v)$/i.test(file.name)?'video/mp4':''),size:file.size})
 let o=await answer;if(o.t==='got')return 'got';if(o.t!=='send')return o.why||'gone'
 const l=line;try{for(let at=0;at<file.size;){const piece=await file.slice(at,at+1048576).arrayBuffer();for(let j=0;j<piece.byteLength;j+=32768)await l.bytes(piece.slice(j,j+32768));at+=piece.byteLength;item.part=at/file.size;draw()}}catch{return 'gone'}
 answer=hear(item.id,60000);l.say({t:'end',id:item.id});o=await answer
 return o.t==='got'?'got':o.why||'gone'
}
async function pump(){
 if(pumping||line?.far)return
 pumping=true;try{lock=await navigator.wakeLock?.request('screen')}catch{}
 try{
  for(const b of batches){
   for(const i of b.items)if(i.done==='got')i.done='' // reached the TV but wasn't saved there before a break
   for(const item of b.items){
    if(item.done||b.stop)continue
    if(!line?.ok)return
    b.now=item;item.part=0;draw();const r=await sendOne(b,item)
    if(r==='got'){item.done=item.done||'got'}else if(r==='gone'){item.part=0;return}
    else if(r==='full'){b.full=b.stop=true}else if(r==='cut'){item.tries=(item.tries||0)+1;item.done=item.tries>2?'bad':''}else item.done='bad'
    draw()
   }
   if(b.items.some(i=>i.done==='got')&&line?.ok){const w=hear('save'+b.id,120000);line.say({t:'save',album:b.id});await w}
   b.now=null;draw()
  }
 }finally{pumping=false;lock?.release?.().catch(()=>{});lock=null;draw();if(line?.ok&&batches.some(b=>!b.stop&&b.items.some(i=>!i.done)))setTimeout(pump,500)}
}
const files=n=>n+(n===1?' file':' files')
// The counter above the buttons, on every page while something is being sent. Photos shrink before they go, so they count for less than videos
const weigh=i=>i.weight,open_=b=>!b.stop&&b.items.some(i=>i.done!=='saved'&&i.done!=='bad')
let run=null,barT
function sendBar(){
 const live=batches.filter(open_),bar=$('sendBar');document.body.classList.toggle('sending',!!live.length||!bar.hidden)
 if(!live.length){if(run){const n=run.set.size,ok=[...run.set].filter(i=>i.done==='saved').length;run=null;bar.classList.add('done');$('sendText').textContent=ok===n?(n===1?'Saved on the TV':'All '+n+' saved on the TV'):ok+' of '+n+' saved on the TV';$('sendLeft').textContent='';$('sendProgress').value=100;clearTimeout(barT);barT=setTimeout(()=>{bar.hidden=true;document.body.classList.remove('sending')},12000)}return}
 clearTimeout(barT);bar.classList.remove('done');run||={set:new Set(),at:0,moved:0,spent:0};for(const b of live)for(const i of b.items)if(run.set.has(i)||i.done!=='saved')run.set.add(i)
 const all=[...run.set],sum=all.reduce((t,i)=>t+weigh(i),0),went=all.reduce((t,i)=>t+(i.done?1:i.part)*weigh(i),0),n=all.filter(i=>i.done).length,now=Date.now(),going=!!line?.ok&&pumping
 if(going&&run.at&&now-run.at<8000)run.spent+=now-run.at;run.at=going?now:0;const left=run.spent>6000&&went>sum*.02?(sum-went)/went*run.spent/1000:0
 $('sendText').textContent=!line?.ok?'Paused at '+n+' of '+all.length:n===all.length?'Saving the last ones…':'Sending '+(n+1)+' of '+all.length
 $('sendLeft').textContent=!line?.ok?'Waiting for the TV':n===all.length||!left?Math.floor(went/sum*100)+'%':left<75?'About a minute left':'About '+Math.round(left/60)+' min left';$('sendProgress').value=Math.min(99,went/sum*100);bar.hidden=false;document.body.classList.add('sending')
}
$('sendBar').onclick=()=>{page('photos');$('batches').scrollIntoView({block:'center'})}
function draw(){
 sendBar()
 $('batches').replaceChildren(...batches.map(b=>{
  const total=b.items.length,saved=b.items.filter(i=>i.done==='saved').length,bad=b.items.filter(i=>i.done==='bad'),got=b.items.filter(i=>i.done).length,left=b.items.filter(i=>!i.done).length
  const el=document.createElement('div');el.className='settings-card batch';const h=document.createElement('strong');h.textContent=b.name;const p=document.createElement('p');p.className='help'
  const done=saved+bad.length===total
  p.textContent=b.full?'The TV is out of room. '+files(saved)+' saved.':done?(saved?files(saved)+' saved on the TV.':'Nothing was saved.'):left&&!line?.ok?'Waiting for the TV. '+saved+' of '+total+' saved.':left?'Sending '+(got+1)+' of '+total+'. Keep this page open.':'Saving on the TV…'
  if(b.skipped)p.textContent+=' '+(b.skipped===1?'1 was':b.skipped+' were')+' already sent, so nothing was added twice.'
  if(bad.length)p.textContent+=' '+(bad.length===1?'The TV can’t play 1 of them: ':'The TV can’t play '+bad.length+' of them: ')+bad.slice(0,3).map(i=>i.name).join(', ')+(bad.length>3?' and more':'')+'.'
  const bar=document.createElement('progress');bar.max=total;bar.value=got+(left?b.now?.part||0:0);el.append(h,bar,p);el.dataset.done=String(done)
  if(done&&saved&&state){const n=state.channels.findLastIndex(c=>c.name===b.name||c.name.startsWith(b.name+' '));if(n>=0){const w=document.createElement('button');w.type='button';w.className='brass full';w.textContent='Watch it now';w.onclick=()=>{say('channel',n);page('remote')};el.append(w)}}
  return el
 }))
}
// Adjusting one photo. The TV holds still while the panel is open
let fixing=null,fixWait,lightFor=null,askingLight=false
function closeAdjust(){fixing=null;lightFor=null;askingLight=false;if(line?.ok)line.say({t:'photos-done'})}
function showThumbs(list){
 if(!$('adjLight').open)return;askingLight=false;
 $('sliders').hidden=true;fixing=null;const movie=!!list[0]?.movie;$('fixAuto').hidden=movie;$('pickPhoto').textContent=movie?'This video':'Tap the photo to change'
 $('thumbs').replaceChildren(...list.map(x=>{const b=document.createElement('button');b.type='button';const i=new Image();i.src=x.thumb;i.alt=x.movie?'Video on the TV':'Photo on the TV';b.append(i);b.onclick=()=>{fixing=x;folk=false;for(const t of $('thumbs').children)t.setAttribute('aria-pressed',String(t===b));$('sliders').hidden=false;slides()};return b}))
 if(!list.length)$('thumbs').textContent='No photo is on the TV right now. Wait for one, then open this again.'
 $('pickPhoto').hidden=$('thumbs').hidden=list.length===1;const lead=list.findIndex(x=>x.f!==undefined&&x.f===state?.cur);if(list.length===1||lead>=0)$('thumbs').children[Math.max(0,lead)].click()
}
// Whole photo, or just the people in it
let folk=false,cutAt=null
const part=()=>folk?fixing.fix.p||{}:fixing.fix
const slides=()=>{const auto=fixing.fix.auto??fixing.auto,x=part();for(const r of document.querySelectorAll('[data-fix]')){r.value=x[r.dataset.fix]||0;r.style.setProperty('--fill',(+r.value+100)/2+'%')}$('fixAuto').setAttribute('aria-pressed',String(auto));$('fixWand').setAttribute('aria-pressed',String(wanded()));$('fixNone').setAttribute('aria-pressed',String((folk||!auto)&&!['b','c','w','s'].some(k=>x[k])))
 $('cutWho').hidden=!!fixing.movie||!state?.canCut;$('cutAll').setAttribute('aria-pressed',String(!folk));$('cutPeople').setAttribute('aria-pressed',String(folk));$('cutBox').hidden=!folk;$('fixAuto').hidden=!!fixing.movie||folk;$('fixNone').textContent=folk?'Leave them as they were':'Original'}
function sendFix(now){const x=fixing,go=()=>{fixWait=0;say('fix',{ch:x.ch,n:x.n,fix:x.fix})};slides();if(now){clearTimeout(fixWait);go()}else if(!fixWait)fixWait=setTimeout(go,90)}
for(const r of document.querySelectorAll('[data-fix]'))r.oninput=()=>{const v=Math.abs(r.value)<5?0:+r.value;fixing.fix=folk?{...fixing.fix,p:{...fixing.fix.p,[r.dataset.fix]:v}}:{...fixing.fix,[r.dataset.fix]:v};sendFix()}
$('fixAuto').onclick=()=>{fixing.fix={...keepFolk(),auto:true};sendFix(true)};$('fixNone').onclick=()=>{fixing.fix=folk?{...fixing.fix,p:{}}:{...keepFolk(),auto:false};sendFix(true)}
const keepFolk=()=>({...(fixing.fix.p?{p:fixing.fix.p}:{}),...(fixing.fix.off?{off:fixing.fix.off}:{})})
// The magic wand: one tap sets the four sliders, a second one puts back what was there. The sliders can be moved afterwards
const WAND={b:52,c:20,w:48,s:0},before=new WeakMap(),wanded=()=>{const x=part();return ['b','c','w','s'].every(k=>(x[k]||0)===WAND[k])}
$('fixWand').onclick=()=>{const k=folk?'p':'all',old=before.get(fixing)||{};if(wanded()){fixing.fix=old[k]||(folk?{...fixing.fix,p:{}}:keepFolk());delete old[k]}else{old[k]={...fixing.fix};fixing.fix=folk?{...fixing.fix,p:{...WAND}}:{...fixing.fix,...WAND}}before.set(fixing,old);sendFix(true)}
$('cutAll').onclick=()=>{folk=false;slides()}
$('cutPeople').onclick=()=>{folk=true;slides();if(cutAt===fixing&&!$('cutPic').hidden)return;cutAt=fixing;$('cutPic').hidden=true;$('cutNote').textContent='Finding the people… The first time takes a little longer.';line?.say({t:'folk',ch:fixing.ch,n:fixing.n,off:fixing.fix.off})}
$('cutPic').onclick=e=>{const b=$('cutPic').getBoundingClientRect();$('cutNote').textContent='One moment…';line?.say({t:'folk-tap',ch:fixing.ch,n:fixing.n,off:fixing.fix.off,x:+((e.clientX-b.left)/b.width).toFixed(3),y:+((e.clientY-b.top)/b.height).toFixed(3)})}
function heardCut(o){if(!fixing||!folk)return;if(!o.ok){$('cutNote').textContent=o.why||'That didn’t work. Try again.';cutAt=null;return}if(o.ch!==fixing.ch||o.n!==fixing.n)return;fixing.fix={...fixing.fix,off:o.off};$('cutPic').src=o.pic;$('cutPic').hidden=false;$('cutNote').textContent=!o.all?'The TV didn’t find anyone standing out in this photo.':!o.on?'Nobody is picked. Tap someone to bring them back.':o.all>1?'The bright ones will change. Tap someone to leave them out or bring them back.':'Only the bright part will change.'}
function openAdjust(){if(!line?.ok)return;lightFor=state?.cur;askingLight=true;$('thumbs').hidden=false;$('thumbs').textContent=state?.film?'Getting the video from the TV…':'Getting the photos from the TV…';$('sliders').hidden=true;line.say({t:'photos'})}
$('adjLight').addEventListener('toggle',()=>$('adjLight').open?openAdjust():closeAdjust())
const setVolume=x=>{x=Math.max(0,Math.min(100,Math.round(x)));moved=Date.now();showVolume(x);if(!volumeWait)volumeWait=setTimeout(()=>{volumeWait=0;say('volume',+$('volume').value)},80)}
$('volume').oninput=()=>setVolume(+$('volume').value)
// The volume keys go by fives, and one by one from 5 down to 0
window.volumeKey=d=>{const x=+$('volume').value;nudgeVolume(d<0?x<=5?-1:-Math.min(5,x-5):x<5?1:5)}
window.nudgeVolume=d=>{setVolume(+$('volume').value+d);window.shell?.volume(+$('volume').value)}
for(const k of ['songs','beside','shuffle','even','credit'])$(k+'On').onchange=()=>say(k,$(k+'On').checked)
// Places: which pictures were taken near each other
const showPlaces=()=>{$('openSharp').hidden=!state?.dots;$('sharpFind').disabled=!line?.ok||!!line.far||finding;const p=state?.places;$('openPlaces').hidden=!p;if(!p)return;$('placeCount').textContent=p.have?p.have+' of '+p.all:'';$('placeOn').checked=p.on;if(document.activeElement!==$('placeKm'))$('placeKm').value=String(p.km);for(const k of ['placeOn','placeKm','placeFind'])$(k).disabled=!line?.ok||k==='placeFind'&&finding;$('placeSaid').textContent=p.all?(p.have?p.have:'None')+' of the '+p.all+' photos and videos on the TV '+(p.have===1?'has':'have')+' a location.':'There are no photos on the TV yet.'}
let finding=false;$('openPlaces').onclick=()=>{$('placeNote').textContent='';showPlaces();$('placeBox').showModal()};$('placeClose').onclick=()=>$('placeBox').close()
$('placeOn').onchange=()=>line?.say({t:'places',on:$('placeOn').checked});$('placeKm').onchange=()=>{line?.say({t:'places',km:+$('placeKm').value});$('placeKm').blur()}
$('placeFind').onclick=()=>{choosing=Date.now();$('placeNote').textContent='Your phone is getting them ready…';$('placeFiles').click()}
$('placeFiles').addEventListener('cancel',()=>{choosing=0;$('placeNote').textContent=''})
$('placeFiles').onchange=async e=>{
 const l=Array.from(e.target.files);e.target.value='';choosing=0;if(!l.length)return;finding=true;showPlaces();let put=0,bare=0,lost=0
 try{for(const [i,f] of l.entries()){
  $('placeNote').textContent='Looking at '+(i+1)+' of '+l.length+'…';const geo=await whereIs(f);if(!geo){bare++;continue}if(!line?.ok)break
  const id='p'+i,movie=f.type.startsWith('video/'),w=hear(id,60000);line.say({t:'place',id,name:f.name,size:f.size,movie,geo,print:movie?'':await printOf(f)});const o=await w;o.ok?put++:lost++
 }}finally{finding=false;line?.ok&&line.say({t:'places'})}
 $('placeNote').textContent=(put?'Done. '+put+(put===1?' now has':' now have')+' a location.':'No locations were added.')+(bare?' '+bare+' came without one. In the photo picker, tap Options and switch Location on.':'')+(lost?' '+lost+(lost===1?' isn’t':' aren’t')+' on the TV.':'');showPlaces()
}
// Photos that went over small once can be sent again, better. They take the place of the old ones on the TV
$('openSharp').onclick=()=>{$('sharpNote').textContent='';$('sharpBox').showModal()};$('sharpClose').onclick=()=>$('sharpBox').close()
$('sharpFind').onclick=()=>{choosing=Date.now();$('sharpNote').textContent='Your phone is getting them ready…';$('sharpFiles').click()};$('sharpFiles').addEventListener('cancel',()=>{choosing=0;$('sharpNote').textContent=''})
$('sharpFiles').onchange=async e=>{
 const l=Array.from(e.target.files).filter(f=>f.type.startsWith('image/'));e.target.value='';choosing=0;if(!l.length)return;finding=true;$('sharpFind').disabled=true;let good=0,fine=0,lost=0,full=false,cut=false,wake;try{wake=await navigator.wakeLock?.request('screen')}catch{}
 try{for(const [i,f] of l.entries()){
  $('sharpNote').textContent='Photo '+(i+1)+' of '+l.length+'…';for(let n=0;n<240&&pumping;n++)await new Promise(r=>setTimeout(r,500));if(!line?.ok){cut=true;break}
  let print,w,h;try{print=await printOf(f);const u=URL.createObjectURL(f),im=new Image();im.src=u;await im.decode();URL.revokeObjectURL(u);const k=Math.min(1,dots()/Math.max(im.naturalWidth,im.naturalHeight));w=Math.round(im.naturalWidth*k);h=Math.round(im.naturalHeight*k)}catch{lost++;continue}
  const id='b'+Date.now()+'-'+i,ask=hear(id,60000);line.say({t:'better',id,name:f.name,print,w,h});const o=await ask;if(!o.ok){if(o.t==='gone'){cut=true;break}lost++;continue}if(!o.want){fine++;continue}
  const r=await sendOne({id:'better'},{id:id+'s',file:f,better:true,print});if(r==='got')good++;else if(r==='full'){full=true;break}else if(r==='gone'){cut=true;break}else lost++
 }if(line?.ok){const end=hear('better-end',120000);line.say({t:'better-end',id:'better-end'});const o=await end;if(o.t!=='gone'&&!o.ok)full=true}}finally{finding=false;$('sharpFind').disabled=false;wake?.release?.().catch(()=>{})}
 $('sharpNote').textContent=(full?'The TV is out of room. ':cut?'The line to the TV broke off. Pick the photos again and it goes on with the rest. ':'Done. ')+good+(good===1?' photo is':' photos are')+' sharper now.'+(fine?' '+fine+(fine===1?' was':' were')+' good already.':'')+(lost?' '+lost+(lost===1?' isn’t':' aren’t')+' on the TV.':'')
}
const setZip=()=>{$('zip').blur();$('zipNote').textContent='Looking…';say('zip',$('zip').value)};$('zipSet').onclick=setZip;$('zip').onkeydown=e=>{if(e.key==='Enter')setZip()}
// While the iPhone's photo picker is open, nothing may reload this page
let choosing=0;for(const k of ['files','songs']){const over=()=>{choosing=0;$('waiting').hidden=true};$(k).addEventListener('cancel',over);$(k).addEventListener('change',over)}
$('add').onclick=()=>{choosing=Date.now();$('waiting').hidden=false;$('files').click()}
$('files').onchange=e=>{
 picked=Array.from(e.target.files);if(!picked.length)return
 $('askTitle').textContent=files(picked.length)+' ready, not sent yet';fillInto();$('askLook').mark(askLook);$('album').value=new Date().toLocaleDateString([], {month:'long',day:'numeric'})+' photos';const v=picked.filter(f=>f.type.startsWith('video/')).length
 $('askCount').textContent=files(picked.length)+' picked'+(v?', '+v+(v===1?' of them a video. Videos take longer to send.':' of them videos. Videos take longer to send.'):'.');$('ask').hidden=false;$('ask').scrollIntoView({block:'center'})
}
let songsFor=0 // an album's own songs, or 0 for everyone
$('songs').addEventListener('cancel',()=>songsFor=0)
$('songEvery').onchange=()=>{say('songEvery',+$('songEvery').value);$('songEvery').blur()}
$('overIt').onclick=()=>say('over',!state?.over)
$('addSongs').onclick=$('addMusic').onclick=()=>{songsFor=0;choosing=Date.now();$('songs').click()}
$('songs').onchange=e=>{const l=Array.from(e.target.files);e.target.value='';if(l.length)queue('Songs',l,undefined,songsFor);songsFor=0}
$('cancel').onclick=()=>{picked=[];$('files').value='';$('ask').hidden=true}
$('send').onclick=()=>{
 if(!picked.length)return
 const n=$('into').value===''?-1:+$('into').value,c=n>=0&&state?.channels[n]
 queue(c?c.name:$('album').value.trim()||'From my phone',picked,c?n:undefined);picked=[];$('files').value='';$('ask').hidden=true
}
// Which album the photos go in. Only a TV that knows how to add to one gets the choice
function fillInto(){
 const l=state?.canAdd?state.channels.map((c,i)=>({c,i})).filter(x=>x.c.album):[]
 $('into').replaceChildren(new Option('A new album',''),...l.map(x=>new Option('Add to '+x.c.name+' ('+files(x.c.count)+')',x.i)));$('intoBox').hidden=!l.length;$('newAlbum').hidden=false
}
$('into').onchange=()=>$('newAlbum').hidden=$('into').value!==''
const size=b=>b<1e9?Math.max(1,Math.round(b/1e6))+' MB':(b/1e9).toFixed(b<1e10?1:0)+' GB'
function showRoom(){
 const r=state?.room;$('roomCard').hidden=!r;if(!r)return
 const left=Math.max(0,r.total-r.used),part=Math.min(1,r.used/r.total);$('roomBar').hidden=!r.set;$('roomBar').firstChild.style.width=part*100+'%';$('roomBar').classList.toggle('low',part>.9);$('roomBar').setAttribute('aria-label',Math.round(part*100)+' percent used')
 const min=Math.floor(left/1e8),many=left/6e5,n=many>=1000?Math.floor(many/1000)*1000:Math.floor(many/50)*50
 $('roomText').textContent=size(r.used)+' used'+(r.set?' of about '+size(r.total):'')+'. '+(!r.set?'A TV doesn’t tell apps how big its storage is, so this can’t show how much is left. To see that, type the free space in Settings, under Device and storage.':left<2e8?'Almost full. Remove an album before adding more.':'Room for roughly '+n.toLocaleString()+' more photos, or '+(min<120?min+' minutes':Math.floor(min/60)+' hours')+' of video.')
}
$('freeSet').onclick=()=>{const g=parseFloat($('freeGB').value.replace(',','.'));if(!(g>0&&g<2000))return $('freeNote').textContent='Type a number, like 18.';$('freeGB').blur();say('space',g);$('freeNote').textContent='Saved. The storage bar in Library uses it now.'}
$('freeGB').onkeydown=e=>{if(e.key==='Enter')$('freeSet').click()}
// The same photos sent again to the same album are skipped, for example after a second tap
const same=f=>f.name+'|'+f.size+'|'+f.type
function queue(name,list,into,tune){
 const seen=new Set(),items=list.filter(f=>!seen.has(same(f))&&seen.add(same(f))).map((file,i)=>({id:familyLink.secret(4)+i,file,name:file.name,key:same(file)+(tune?'|'+tune:''),tune,weight:Math.max(1,file.type.startsWith('image/')?Math.min(file.size,5e5):file.size),done:'',part:0}))
 const old=batches.find(b=>b.name===name&&!b.stop&&(open_(b)||name==='Songs'||state?.channels.some(c=>c.album&&c.name===name)))
 if(old){const had=new Set(old.items.filter(i=>i.done!=='bad').map(i=>i.key)),more=items.filter(i=>!had.has(i.key));old.skipped=(old.skipped||0)+list.length-more.length;old.items.push(...more)}
 else batches.unshift({id:familyLink.secret(8),name,into,look:askLook,skipped:list.length-items.length,items})
 draw();if(line?.ok)pump();else connect()
}
function page(p){pages=p;for(const n of ['remote','channels','games','photos','settings'])$(n+'Page').hidden=n!==p;document.querySelector('main').dataset.pageNow=p;$('pageName').hidden=p==='remote';$('tvName').hidden=p!=='remote';$('pageName').textContent={channels:'Channels',games:'Games',photos:'Library',settings:'Settings'}[p]||'';window.shell?.page(p);if(p==='games')window.phoneGames?.paint(state,!!line?.ok);for(const b of document.querySelectorAll('[data-page]'))b.dataset.page===p?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');scrollTo(0,0)}
for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>page(b.dataset.page)
for(const b of document.querySelectorAll('[data-do]'))onTap(b,()=>{const x=state?.steer&&{next:['steer',{go:'up'}],previous:['steer',{go:'down'}],pause:['choose']}[b.dataset.do];if(x){jog.tick();return say(...x)}window.shell?.pressed(b.dataset.do);say(b.dataset.do)})
$('dailyClear').onclick=()=>setTimes({wakeAt:'',sleepAt:''})
$('tvUpdate').onclick=()=>{if(batches.some(b=>!b.stop&&b.items.some(i=>!i.done||i.done==='got')))return $('tvUpdateNote').textContent='Wait until your photos have been sent.';asked=Date.now();$('tvUpdateNote').textContent='Looking for an update…';say('update');setTimeout(()=>{paint()},26e3);setTimeout(()=>asked=0,60e3)}
for(const b of $('naps').children)b.onclick=()=>say('sleep',Number(b.dataset.nap))
onTap($('power'),()=>say('power'));jog.press=()=>say(state?.steer?'choose':'pause');$('retry').onclick=connect
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!line)lostAt=lostAt?Date.now():0;connect()}})
addEventListener('online',connect);addEventListener('hashchange',()=>{if(guest||location.hash.startsWith('#p2='))return location.reload();const id=new URLSearchParams(location.hash.slice(1)).get('tv');try{localStorage.setItem('family-tv-gone',JSON.stringify(gone().filter(x=>x!==id)))}catch{}if(tvs().some(t=>t.id===id))keepTVs(tvs(),id);line?.end();connect()})
addEventListener('beforeunload',e=>{if(batches.some(b=>!b.stop&&b.items.some(i=>!i.done||i.done==='got')))e.preventDefault()})
// Looks for a newer version when the app opens or comes back, and switches to it unless something is being sent
let looked=0
async function newer(){
 if(document.hidden||Date.now()-looked<60e3||batches.some(b=>!b.stop&&b.items.some(i=>i.done!=='saved'&&i.done!=='bad'))||!$('ask').hidden||$('shelf').open||$('adjLight').open||timeDial.open||window.phoneAlbums?.open||Date.now()-choosing<30*60e3)return
 looked=Date.now()
 try{
  const files=['./','remote.js','remote.css','link.js','albums.js','shell.js','jog.js'],get=(f,cache)=>fetch(f,{cache}).then(r=>{if(!r.ok)throw 0;return r.text()})
  const mine=await Promise.all(files.map(f=>get(f,'force-cache'))),now=await Promise.all(files.map(f=>get(f,'no-cache')))
  if(!now[0].includes('id="statusText"')||mine.every((x,i)=>x===now[i])||!$('ask').hidden||batches.length&&pumping||choosing||timeDial.open||window.phoneAlbums?.open)return
  if(Date.now()-(+sessionStorage.getItem('family-tv-new')||0)<30e3)return
  sessionStorage.setItem('family-tv-new',Date.now());location.reload()
 }catch{}
}
document.addEventListener('visibilitychange',newer);setTimeout(newer,1500);setInterval(newer,5*60e3)
showTimes();showLight();paint();connect()
// Borders around the pictures. The colors are only the start: the last one opens the phone's own color picker
{const LIST=[['','None'],['#ffffff','White'],['#f4ead6','Cream'],['#111111','Black'],['#c9a45c','Gold'],['#a8323a','Red'],['#2f6b4f','Green'],['#27456e','Navy'],['#e7a9b8','Pink']],name=c=>LIST.find(x=>x[0]===c)?.[1]||'Your color';let mine=null,mineT
 const now=()=>mine||state?.border||{c:'',w:'medium'},set=x=>{mine={...now(),...x};clearTimeout(mineT);mineT=setTimeout(()=>{mine=null;show()},2500);say('border',mine);show()}
 const show=()=>{const b=state?.border;$('adjBorder').hidden=!b;if(!b)return;const x=now();$('sumBorder').textContent=name(x.c);for(const e of $('borderColors').children)e.setAttribute('aria-pressed',String(e.dataset.c===x.c));for(const e of $('borderWide').children){e.setAttribute('aria-pressed',String(e.dataset.wide===x.w));e.disabled=!x.c}$('borderShineRow').hidden=!('s' in b);$('borderShine').checked=!!x.s;$('borderShine').disabled=!x.c;$('borderOutRow').hidden=!('o' in b);$('borderOut').checked=!!x.o;$('borderOut').disabled=!x.c;$('borderOwn').classList.toggle('on',!!x.c&&!LIST.some(l=>l[0]===x.c))}
 $('borderColors').replaceChildren(...LIST.map(([c,n])=>{const e=document.createElement('button'),i=document.createElement('i'),t=document.createElement('span');e.type='button';e.dataset.c=c;t.textContent=n;if(c)i.style.background=c;else i.className='none';e.append(i,t);e.onclick=()=>set({c});return e}))
 for(const e of $('borderWide').children)e.onclick=()=>set({w:e.dataset.wide});$('borderShine').onchange=()=>set({s:$('borderShine').checked});$('borderOut').onchange=()=>set({o:$('borderOut').checked});let t=0;$('borderAny').oninput=()=>{clearTimeout(t);t=setTimeout(()=>set({c:$('borderAny').value.toLowerCase()}),120)}
 window.showBorder=show}
})()
