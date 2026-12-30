// Copies every album, photo and video on this Family TV to another one, for example from the tablet to the television.
// It goes the way a phone sends pictures: straight from here to the other TV, which keeps them. Nothing is removed here.
// The other TV shows an 8-letter code on its Remote page; that is typed in here once
(()=>{
if(window.FamilyTVApp)return // a television has no keyboard for the code
const css=document.createElement('style');css.textContent='#copyBox{width:min(620px,calc(100% - 40px))}#copyBox ol{margin:6px 0 14px;padding-left:22px;line-height:1.5}#copyCode{text-transform:uppercase;letter-spacing:.12em;font-weight:700}#copyBar{display:block;width:100%;height:14px;margin:14px 0 8px;accent-color:#d3b06b}#copyNote{min-height:3em;font-weight:700}#copyBox .row2{display:flex;gap:12px;flex-wrap:wrap;margin-top:12px}';document.head.append(css)
const sec=document.createElement('div');sec.innerHTML='<h3>Copy to another TV</h3><p class="small">Sends every album, photo and video on this device to another Family TV, like the one on your television. Nothing is removed here.</p><button type="button" id="copyOpen">Copy everything to another TV</button>'
const stuck=[...$('panel-settings').querySelectorAll('h3')].find(h=>h.textContent.includes('stuck'));stuck?$('panel-settings').insertBefore(sec,stuck):$('panel-settings').append(sec)
const box=document.createElement('dialog');box.id='copyBox';box.setAttribute('aria-labelledby','copyTitle')
box.innerHTML='<header class="dialog-head"><h2 id="copyTitle">Copy to another TV</h2><button type="button" id="copyDone">Done</button></header><div id="copyAsk"><ol><li>On the other TV, open Family TV and choose <b>Remote</b>.</li><li>Under the picture code it shows 8 letters and numbers. Type them here.</li></ol><input type="text" id="copyCode" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD 2345" aria-label="The other TV’s code"><div class="row2"><button type="button" id="copyGo">Start copying</button></div></div><progress id="copyBar" max="1" value="0" hidden></progress><p id="copyNote" role="status"></p><p class="small" id="copyHint">Keep Family TV open on both until it says it’s finished. Videos take the longest. Close-ups and trims you made here aren’t copied, only the photos and videos themselves.</p><div class="row2"><button type="button" id="copyStop" hidden>Stop</button></div>'
document.body.append(box)
const say=t=>$('copyNote').textContent=t
let line=null,run=0,waits=new Map(),lock=null
const hear=(k,ms)=>new Promise(r=>{const t=setTimeout(()=>{waits.delete(k);r({t:'gone'})},ms);waits.set(k,o=>{clearTimeout(t);waits.delete(k);r(o)})})
const hash=s=>{let h=5381;for(const c of String(s))h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)}
// What there is to copy: each album as it is, and the single photos and videos together in one album
function plan(){
 const out=[],singles=[]
 for(const c of list){if(c.recent||c.demo)continue;if(c.files){const f=c.files.filter(f=>f instanceof Blob&&(photoFile(f)||movieFile(f)));if(f.length)out.push({id:c.from||'copy-'+hash(c.name),name:c.name,look:c.look,files:f})}else if(c instanceof Blob&&(photoFile(c)||movieFile(c)))singles.push(c)}
 if(singles.length)out.push({id:'copy-singles',name:'From the tablet',files:singles})
 return out
}
const open=()=>{const p=plan(),n=p.reduce((a,b)=>a+b.files.length,0);$('copyAsk').hidden=false;$('copyBar').hidden=true;$('copyStop').hidden=true;$('copyGo').disabled=!n;say(n?n+(n===1?' photo or video':' photos and videos')+' in '+p.length+(p.length===1?' album':' albums')+' will be copied.':'There are no photos or videos on this device to copy.');for(const d of document.querySelectorAll('dialog[open]'))d.close();box.showModal()}
async function awake(on){try{if(on&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null})}else if(!on){lock?.release().catch(()=>{});lock=null}}catch{lock=null}}
function end(note){run++;const l=line;line=null;l?.end();waits.forEach(f=>f({t:'gone'}));awake(false);$('copyStop').hidden=true;$('copyBar').hidden=true;$('copyAsk').hidden=false;$('copyGo').disabled=false;if(note)say(note)}
async function sendOne(l,a,f,id,tick){
 let answer=hear(id,60000);l.say({t:'file',album:a.id,name:a.name,look:a.look,id,file:f.name,type:f.type||(/\.(mov|mp4|m4v)$/i.test(f.name)?'video/mp4':''),size:f.size})
 let o=await answer;if(o.t==='got')return 'got';if(o.t!=='send')return o.why||'gone'
 try{for(let at=0;at<f.size;){const piece=await f.slice(at,at+1048576).arrayBuffer();for(let j=0;j<piece.byteLength;j+=32768)await l.bytes(piece.slice(j,j+32768));at+=piece.byteLength;tick(at/f.size)}}catch{return 'gone'}
 answer=hear(id,120000);l.say({t:'end',id});o=await answer;return o.t==='got'?'got':o.why||'gone'
}
async function go(){
 const code=$('copyCode').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==8)return say('The code has 8 letters and numbers.')
 const me=++run,p=plan(),total=p.reduce((a,b)=>a+b.files.length,0);if(!total)return
 $('copyGo').disabled=true;say('Looking for that TV…');let l
 try{
  const d=await familyLink.call('family-tv-join-'+code,9000),o=await new Promise((ok,no)=>{d.onwords=ok;d.onclose=()=>no(Error('x'));setTimeout(()=>no(Error('x')),8000);d.say({t:'hi'})});d.end()
  if(o.t!=='join'||!/^familytv-[0-9a-f]{24}$/.test(o.id||'')||!/^[0-9a-f]{32}$/.test(o.key||''))throw Error('x')
  if(me!==run)return
  say('Found '+(String(o.name||'').slice(0,40)||'the TV')+'. Connecting…');l=await familyLink.call(o.id,15000,o.key);if(me!==run){l.end();return}
  l.onwords=w=>{if(w.t==='welcome'||w.t==='no')waits.get('hello')?.(w);else if(['send','got','bad'].includes(w.t))waits.get(w.id)?.(w);else if(w.t==='saved')waits.get('save'+w.album)?.(w)}
  l.onclose=()=>{if(line===l)end('The connection to the other TV was lost. Start again: what already arrived is not sent twice.')}
  const hi=hear('hello',10000);l.say({t:'hello',key:o.key});if((await hi).t!=='welcome')throw Error('x')
 }catch{l?.end();if(me===run){$('copyGo').disabled=false;say('That TV didn’t answer. Check the code, and that its Remote page is still open, then try again.')}return}
 line=l;awake(true);$('copyAsk').hidden=true;$('copyBar').hidden=false;$('copyStop').hidden=false
 let done=0,skipped=0,bad=0,full=false
 const show=part=>{$('copyBar').value=(done+skipped+bad+part)/total;say('Copying '+Math.min(total,done+skipped+bad+1)+' of '+total+'…')}
 for(const a of p){
  for(const f of a.files){
   if(me!==run)return;show(0)
   const r=await sendOne(l,a,f,a.id+'|'+f.name+'|'+f.size,show);if(me!==run)return
   if(r==='got')done++;else if(r==='full'){full=true;break}else if(r==='gone'){if(line===l)end('The other TV stopped answering after '+done+' of '+total+'. Start again: what already arrived is not sent twice.');return}else bad++
  }
  const s=hear('save'+a.id,120000);l.say({t:'save',album:a.id});const w=await s;if(me!==run)return;if(w.full)full=true
  if(full)break
 }
 const left=total-done-bad
 end(full?'The other TV is full. '+done+' of '+total+' were copied.':'Finished. '+done+' of '+total+' are on the other TV'+(bad?', and '+bad+(bad===1?' couldn’t be played there, so it was left out.':' couldn’t be played there, so they were left out.'):'.'))
 if(!full&&!left)$('copyBar').value=1
}
$('copyOpen').onclick=open;$('copyGo').onclick=go;$('copyStop').onclick=()=>end('Stopped. What already arrived stays on the other TV.')
$('copyDone').onclick=()=>box.close();box.addEventListener('close',()=>{if(line)end('')})
$('copyCode').addEventListener('keydown',e=>{if(e.key==='Enter')go()})
window.copyTV={plan,get busy(){return !!line}}
})()
