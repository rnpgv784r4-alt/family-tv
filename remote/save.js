// Brings photos and videos back from the TV to this phone. They come straight from the TV. A web app can't write into Photos by itself,
// so the last step is the phone's own Share menu, where Save Image or Save Video puts them there
(()=>{
const $=id=>document.getElementById(id),MOST=250e6,MANY=20,link=()=>window.phoneLink,KIND={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',heic:'image/heic',heif:'image/heif',webp:'image/webp',gif:'image/gif',avif:'image/avif',mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm'}
let queue=[],ready=[],now=null,total=0,saved=0,skipped=0,state='',links=[]
const word=n=>n===1?(ready[0]?.type.startsWith('video')?'this video':'this photo'):'these '+n
function draw(note){
 const n=ready.length,size=now?.size||0,part=size?Math.floor(now.got/size*100):0
 $('saveTitle').textContent=state==='get'?(total>1?'Getting '+(saved+skipped+n+1)+' of '+total:'Getting it from the TV'):state==='ready'?'Ready to save':state==='done'?'Done':'Save to this phone'
 $('saveBar').hidden=state!=='get';$('saveBar').value=part
 $('saveNote').textContent=note||(state==='get'?'Keep this page open.'+(size>2e7?' It’s '+Math.round(size/1e6)+' MB.':''):state==='ready'?(shares()?'Tap the button. In the menu that opens, choose '+(n>1?'Save '+n+' Items (or Images, or Videos)':ready[0].type.startsWith('video')?'Save Video':'Save Image')+'.':'Tap each one to download it.')+(queue.length?' Then come back here for the other '+queue.length+'.':''):'')
 $('saveGo').hidden=state!=='ready'||!shares();$('saveGo').textContent='Save '+word(n)+' to Photos';$('saveMore').hidden=state!=='ready'||!queue.length||shares();$('saveClose').textContent=state==='done'?'Done':'Cancel'
 $('saveLinks').hidden=state!=='ready'||shares()
}
const shares=()=>{try{return !!navigator.canShare?.({files:ready})}catch{return false}}
function next(){
 const sum=ready.reduce((a,f)=>a+f.size,0)
 if(!queue.length||ready.length>=MANY||sum>=MOST){
  if(!ready.length){state='done';return draw(skipped?'The TV couldn’t send '+(skipped>1?'them':'it')+'. Try again.':'')}
  state='ready';if(!shares()){for(const u of links)URL.revokeObjectURL(u);links=[];$('saveLinks').replaceChildren(...ready.map(f=>{const a=document.createElement('a'),u=URL.createObjectURL(f);links.push(u);a.href=u;a.download=f.name;a.className='brass full';a.textContent='Download '+f.name;return a}))}return draw()
 }
 state='get';now={f:queue.shift(),got:0,size:0,parts:[],small:[],held:0};link().send({t:'get',f:now.f});draw()
}
function start(files){
 if(!link()?.ok||!files.length)return;queue=[...files];ready=[];now=null;total=files.length;saved=skipped=0;$('saveBox').showModal();next()
}
function stop(){if(now)link()?.send({t:'get-stop'});now=null;queue=[];ready=[];state='';for(const u of links)URL.revokeObjectURL(u);links=[];$('saveLinks').replaceChildren();if($('saveBox').open)$('saveBox').close()}
$('saveClose').onclick=stop;$('saveBox').addEventListener('cancel',()=>setTimeout(stop))
$('saveMore').onclick=()=>{saved+=ready.length;ready=[];next()}
$('saveGo').onclick=async()=>{
 window.jog?.tick();const n=ready.length;try{await navigator.share({files:ready})}catch(e){return draw(e.name==='AbortError'?'Nothing was saved. Tap the button to try again.':'The phone didn’t open its menu. Try again.')}
 if(state!=='ready')return;saved+=n;ready=[];if(queue.length)return next();state='done';draw('If you chose Save, '+(total>1?'they’re':'it’s')+' in your Photos now.')
}
window.phoneSave={start,
 bytes(b){if(!now?.size)return;now.got+=b.byteLength;now.small.push(b);now.held+=b.byteLength;if(now.held>4e6){now.parts.push(new Blob(now.small));now.small=[];now.held=0;}if(Date.now()-(now.said||0)>250){now.said=Date.now();draw()}},
 hear(o){
  if(!['sending','sent','nosend'].includes(o.t))return false;if(!now||o.f!==now.f)return true
  if(o.t==='sending'){now.size=o.size;now.name=o.name;now.type=o.type;draw();return true}
  const d=now;now=null;if(o.t==='sent'&&d.size&&d.got===d.size){
   const ext=(/\.([a-z0-9]+)$/i.exec(d.name)||[])[1]?.toLowerCase(),type=KIND[ext]||d.type||(o.movie?'video/mp4':'image/jpeg'),name=KIND[ext]?d.name:d.name+(Object.entries(KIND).find(([,t])=>t===type)?.[0].replace(/^/,'.')||'')
   ready.push(new File([...d.parts,...d.small],name,{type}))}else skipped++
  next();return true},
 lost(){if(state==='get'){now=null;queue=[];if(ready.length){next();draw('The TV’s connection dropped. You can save what has arrived.')}else{state='done';draw('The connection to the TV dropped. Try again.')}}},get state(){return state},get ready(){return ready}}
})()
