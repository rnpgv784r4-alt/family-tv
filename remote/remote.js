// The phone app: picks photos and videos, sends them to the TV, and works as a remote.
(()=>{
const $=id=>document.getElementById(id),KEY='family-tv-phone'
let tv=null,line=null,state=null,trying=false,pages='photos',picked=[],batches=[],pumping=false,waits=new Map(),lock=null,retryTimer
// The code on the TV opens this page with the TV's address after the #. It never leaves the phone.
const read=()=>{const p=new URLSearchParams(location.hash.slice(1)),id=p.get('tv'),key=p.get('key');if(/^familytv-[0-9a-f]{24}$/.test(id||'')&&/^[0-9a-f]{32}$/.test(key||''))return {id,key};try{return JSON.parse(localStorage.getItem(KEY))}catch{return null}}
const HELP={
 none:['No TV yet','On the TV, open Family TV and tap Remote. Then point your phone’s camera at the code and tap the link.'],
 'tv-off':['The TV isn’t answering','Make sure Family TV is open on the tablet and the tablet is online. If it still won’t connect, scan the code on the TV again.'],
 offline:['No connection','Check that this phone is on the internet, then try again.'],
 blocked:['The phone found the TV but couldn’t reach it','Put the phone and the TV on the same home Wi-Fi. Guest Wi-Fi and VPNs often block this.'],
 no:['This code is out of date','Scan the code on the TV again.']}
function help(why){$('help').hidden=!why;$('isTV').hidden=why!=='none';$('photosPage').classList.toggle('waiting',why==='none');if(why){[$('helpTitle').textContent,$('helpText').textContent]=HELP[why];$('retry').hidden=why==='none'||why==='no'}}
function paint(){
 const on=!!line?.ok;$('statusText').textContent=on?'Connected':trying?'Connecting to the TV…':'Not connected';$('status').classList.toggle('demo',on)
 for(const b of document.querySelectorAll('#power,[data-do],[data-nap],.channel-list button'))b.disabled=!on
 if(!state)return
 $('tvName').textContent=state.tv;const c=state.channels[state.at]
 $('ch').textContent=c?String(state.at+1).padStart(2,'0'):'--';$('now').textContent=!c?'The TV is on its menu':!state.powered?'Picture off':c.name
 $('power').setAttribute('aria-pressed',String(state.powered&&!!c))
 const off=!on||!c||!state.powered
 $('pause').disabled=$('menu').disabled=off;$('turn').disabled=off||!state.scene
 $('pause').querySelector('span').textContent=state.paused?'Play':'Pause';$('pause').querySelector('use').setAttribute('href',state.paused?'#i-play':'#i-pause')
 $('mute').querySelector('span').textContent=state.muted?'Sound on':'Mute';$('mute').querySelector('use').setAttribute('href',state.muted?'#i-sound':'#i-mute')
 $('turn').querySelector('span').textContent=state.turning?'Stop pan':'Slow pan'
 for(const b of $('naps').children){b.disabled=off;b.setAttribute('aria-pressed',String(state.nap?Math.abs(state.nap-b.dataset.nap)===Math.min(...[15,30,60,120].map(x=>Math.abs(state.nap-x)))&&b.dataset.nap!=='0':b.dataset.nap==='0'))}
 $('lookBox').hidden=off||!c.look;if(c?.look)mark($('nowLook'),c.look)
 const names=JSON.stringify(state.channels)
 if($('channels').dataset.names!==names){$('channels').dataset.names=names;$('channels').replaceChildren(...state.channels.map((c,i)=>{const b=document.createElement('button');b.type='button';const n=document.createElement('span'),t=document.createElement('strong');n.textContent=String(i+1).padStart(2,'0');t.textContent=c.name;b.append(n,t);if(c.count>1){const k=document.createElement('small');k.textContent=c.count+' files';b.append(k)}b.onclick=()=>say('channel',i);return b}));draw()}
 ;[...$('channels').children].forEach((b,i)=>{b.disabled=!on;b.setAttribute('aria-pressed',String(i===state.at))})
}
let askLook='collage'
const mark=(box,x)=>{for(const b of box.children)b.setAttribute('aria-pressed',String(b.dataset.look===x))}
for(const b of $('askLook').children)b.onclick=()=>{askLook=b.dataset.look;mark($('askLook'),askLook)}
for(const b of $('nowLook').children)b.onclick=()=>{mark($('nowLook'),b.dataset.look);say('look',b.dataset.look)}
mark($('askLook'),askLook)
const say=(d,value)=>line?.ok&&line.say({t:'do',do:d,value})
async function connect(){
 clearTimeout(retryTimer)
 if(line||trying)return
 tv=read();if(!tv){help('none');paint();return}
 trying=true;help();paint();let l
 try{l=await familyLink.call(tv.id)}catch(e){trying=false;help(HELP[e.message]?e.message:'offline');paint();if(!document.hidden)retryTimer=setTimeout(connect,8000);return}
 line=l
 l.onclose=()=>{const was=l.ok;line=null;trying=false;for(const f of waits.values())f({t:'gone'});waits.clear();paint();draw();if(l.refused)help('no');else if(!document.hidden)retryTimer=setTimeout(connect,was?800:8000)}
 l.onwords=o=>{
  if(o.t==='no'){l.refused=true;l.end();return}
  if(o.t==='welcome'){l.ok=true;trying=false;try{localStorage.setItem(KEY,JSON.stringify(tv))}catch{}help();paint();pump()}
  if(o.t==='state'){state=o;paint()}
  if(['send','got','bad'].includes(o.t)){const f=waits.get(o.id);waits.delete(o.id);f?.(o)}
  if(o.t==='saved'){const b=batches.find(b=>b.id===o.album);if(b){for(const i of b.items)if(o.ids.includes(i.id)){i.done='saved';i.file=null}b.full=o.full;draw()}waits.get('save'+o.album)?.(o);waits.delete('save'+o.album)}
 }
 l.say({t:'hello',key:tv.key})
}
// Photos are made TV-sized first, so they send fast and the tablet fills slowly. Videos go as they are.
async function shrink(file){
 if(!file.type.startsWith('image/')||file.type==='image/gif')return file
 const u=URL.createObjectURL(file)
 try{
  const im=new Image();im.src=u;await im.decode();const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas')
  c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height)
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));c.width=c.height=0
  return b?new File([b],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'}):file
 }catch{return file}finally{URL.revokeObjectURL(u)}
}
const hear=(id,ms)=>new Promise(r=>{const t=setTimeout(()=>{waits.delete(id);r({t:'gone'})},ms);waits.set(id,o=>{clearTimeout(t);r(o)})})
async function sendOne(b,item){
 const file=await shrink(item.file);let answer=hear(item.id,60000)
 if(!line?.ok)return 'gone'
 line.say({t:'file',album:b.id,name:b.name,look:b.look,id:item.id,file:file.name,type:file.type||(/\.(mov|mp4|m4v)$/i.test(file.name)?'video/mp4':''),size:file.size})
 let o=await answer;if(o.t==='got')return 'got';if(o.t!=='send')return o.why||'gone'
 const l=line;try{for(let at=0;at<file.size;){const piece=await file.slice(at,at+1048576).arrayBuffer();for(let j=0;j<piece.byteLength;j+=32768)await l.bytes(piece.slice(j,j+32768));at+=piece.byteLength;item.part=at/file.size;draw()}}catch{return 'gone'}
 answer=hear(item.id,60000);l.say({t:'end',id:item.id});o=await answer
 return o.t==='got'?'got':o.why||'gone'
}
async function pump(){
 if(pumping)return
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
function draw(){
 $('batches').replaceChildren(...batches.map(b=>{
  const total=b.items.length,saved=b.items.filter(i=>i.done==='saved').length,bad=b.items.filter(i=>i.done==='bad'),got=b.items.filter(i=>i.done).length,left=b.items.filter(i=>!i.done).length
  const el=document.createElement('div');el.className='settings-card batch';const h=document.createElement('strong');h.textContent=b.name;const p=document.createElement('p');p.className='help'
  const done=saved+bad.length===total
  p.textContent=b.full?'The TV is out of room. '+files(saved)+' saved.':done?(saved?files(saved)+' saved on the TV.':'Nothing was saved.'):left&&!line?.ok?'Waiting for the TV. '+saved+' of '+total+' saved.':left?'Sending '+(got+1)+' of '+total+'. Keep this page open.':'Saving on the TV…'
  if(bad.length)p.textContent+=' '+(bad.length===1?'The TV can’t play 1 of them: ':'The TV can’t play '+bad.length+' of them: ')+bad.slice(0,3).map(i=>i.name).join(', ')+(bad.length>3?' and more':'')+'.'
  const bar=document.createElement('progress');bar.max=total;bar.value=got+(left?b.now?.part||0:0);el.append(h,bar,p);el.dataset.done=String(done)
  if(done&&saved&&state){const n=state.channels.findLastIndex(c=>c.name===b.name||c.name.startsWith(b.name+' '));if(n>=0){const w=document.createElement('button');w.type='button';w.className='brass full';w.textContent='Watch it now';w.onclick=()=>{say('channel',n);page('remote')};el.append(w)}}
  return el
 }))
}
$('add').onclick=()=>$('files').click()
$('files').onchange=e=>{
 picked=Array.from(e.target.files);if(!picked.length)return
 $('album').value=new Date().toLocaleDateString([], {month:'long',day:'numeric'})+' photos';const v=picked.filter(f=>f.type.startsWith('video/')).length
 $('askCount').textContent=files(picked.length)+' picked'+(v?', '+v+(v===1?' of them a video. Videos take longer to send.':' of them videos. Videos take longer to send.'):'.');$('ask').hidden=false;$('ask').scrollIntoView({block:'center'})
}
$('addSongs').onclick=()=>$('songs').click()
$('songs').onchange=e=>{const l=Array.from(e.target.files);e.target.value='';if(l.length)queue('Songs',l)}
$('cancel').onclick=()=>{picked=[];$('files').value='';$('ask').hidden=true}
$('send').onclick=()=>{
 queue($('album').value.trim()||'From my phone',picked);picked=[];$('files').value='';$('ask').hidden=true
}
function queue(name,list){
 batches.unshift({id:familyLink.secret(8),name,look:askLook,items:list.map((file,i)=>({id:familyLink.secret(4)+i,file,name:file.name,done:'',part:0}))})
 draw();if(line?.ok)pump();else connect()
}
function page(p){pages=p;for(const n of ['photos','remote'])$(n+'Page').hidden=n!==p;for(const b of document.querySelectorAll('[data-page]'))b.dataset.page===p?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');scrollTo(0,0)}
for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>page(b.dataset.page)
for(const b of document.querySelectorAll('[data-do]'))b.onclick=()=>say(b.dataset.do)
for(const b of $('naps').children)b.onclick=()=>say('sleep',Number(b.dataset.nap))
$('power').onclick=()=>say('power');$('retry').onclick=connect
document.addEventListener('visibilitychange',()=>{if(!document.hidden)connect()})
addEventListener('online',connect);addEventListener('hashchange',()=>{line?.end();connect()})
addEventListener('beforeunload',e=>{if(batches.some(b=>!b.stop&&b.items.some(i=>!i.done||i.done==='got')))e.preventDefault()})
paint();connect()
})()
