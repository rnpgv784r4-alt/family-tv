// Files that won't open. Copied or sent files are held in memory until the TV restarts, and a television has little of it, so they are
// swapped for the saved ones right after saving. One that still won't open is read again from what is saved, and then passed over: never an empty screen
(()=>{
const retried=new WeakSet(),odd=new Map();let row=0
const now=()=>{const c=list[at];return c&&(c.files?c.files[place.get(c)||0]:c)}
const slotOf=async c=>{const db=await box();try{return await new Promise((ok,no)=>{const q=db.transaction('channels').objectStore('channels').get(slots.get(c));q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})}finally{db.close()}}
// Everything that remembers a file by itself follows along to the new one
function swap(m){
 const to=f=>m.get(f)||f,has=l=>l.some(f=>m.has(f))
 for(const [f,g] of m){for(const k of Object.keys(f))if(k!=='light'&&k!=='lightRate')g[k]=f[k];if(slots.has(f))slots.set(g,slots.get(f));window.albumTV?.heir(f,g);for(const w of [known,shapes,tones,boxes])if(w.has(f))w.set(g,w.get(f))}
 if(has(list))list=list.map(to)
 for(const c of list){if(!c.files||!has(c.files))continue;c.files.splice(0,c.files.length,...c.files.map(to));if(decks.has(c))decks.set(c,decks.get(c).map(to));const t=trails.get(c);if(t)t.l=t.l.map(to);if(shown.has(c))shown.set(c,new Set([...shown.get(c)].map(to)))}
}
// The saved twins of these files, put in their place. What is on the screen now is left alone unless asked for
async function fromSaved(files,also){
 const m=new Map();for(const c of list){
  if(c.recent||!slots.has(c))continue;const l=(c.files||[c]).filter(f=>files.includes(f)&&!m.has(f)&&(also||s.hidden||f!==now()));if(!l.length)continue
  const r=await slotOf(c);if(!r)continue;const kept=unpack(r),from=c.files?[...kept.files||[]]:[kept]
  for(const f of l){const i=from.findIndex(g=>g.name===f.name&&g.size===f.size);if(i<0)continue;const g=from.splice(i,1)[0];try{await g.slice(0,16).arrayBuffer()}catch{continue}m.set(f,g)}
 }
 if(m.size)swap(m);return m
}
async function why(f,el){
 let b;try{b=new Uint8Array(await f.slice(0,32).arrayBuffer())}catch{return 'the TV can’t read it back from its storage'}
 if(!f.size)return 'the file is empty';const t=String.fromCharCode(...b);if(t.slice(4,8)==='ftyp'&&/hei[cfmsx]|hevc|mif1|msf1/.test(t.slice(8,32))&&!movieFile(f))return 'an iPhone HEIC photo, which this TV can’t show'
 if(b.every(x=>!x))return 'the file is damaged';const e=el.error;return movieFile(f)?(el.readyState>=2&&!el.videoWidth?'this TV plays its sound but can’t show the picture':'this TV can’t play the video')+(e?' ('+String(e.message||'code '+e.code).replace(/blob:\S+/g,'').slice(0,70)+')':''):'the picture can’t be opened'
}
const settled=()=>{row=0};for(const [e,k] of [[img,'load'],[v,'loadeddata']])e.addEventListener(k,()=>{if(row&&$('tag').textContent.startsWith('Cannot play'))setTimeout(()=>{if(!row)message('')},900);settled();e.classList.remove('lost');const f=now();if(f)odd.delete(f.name+'|'+f.size)})
// Some browsers open a video they can't decode without a word: sound, and no picture
v.addEventListener('loadeddata',()=>{const src=v.src;setTimeout(()=>{if(v.src===src&&!v.hidden&&!s.hidden&&v.readyState>=2&&!v.videoWidth)lost({target:v})},400)})
v.onerror=img.onerror=e=>lost(e)
async function lost(e){
 const el=e.target;if(!el.hasAttribute('src')||s.hidden)return;const src=el.src,c=list[at],f=now(),same=()=>el.hasAttribute('src')&&el.src===src&&list[at]===c&&!s.hidden&&!isScene();el.classList.add('lost')
 if(f&&!retried.has(f)){retried.add(f);let g;try{g=(await fromSaved([f],true)).get(f)}catch{}if(g)retried.add(g);if(!same())return;if(g){message('');return load()}}
 const w=f?await why(f,el):'';if(!same())return;if(f){odd.set(f.name+'|'+f.size,{name:f.name,why:w});if(odd.size>40)odd.delete(odd.keys().next().value);/* A plain copy made here may play where the original doesn't */if(movieFile(f)&&!f.light)try{window.smoothTV?.ask(f)}catch{}}
 badFile();row++;const on=()=>{if(!same())return;show(at+1);badFile()}
 if(demo())return void setTimeout(()=>demo()&&demoTV.next(),2500)
 if(inFolder()&&row<Math.min(looping()?loopsOn(c).length:c.files.length,8))return void setTimeout(()=>{if(same())looping()?loopAgain():advance()},700)
 if(list.length+scenes.length>1)setTimeout(on,2500)
}
window.oddTV={fromSaved,swap,get state(){return odd.size?{n:odd.size,l:[...odd.values()].slice(-4)}:undefined}}
})()
