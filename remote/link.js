// Connects a phone to a TV. Everything about the outside "helper" stays in this file, so it can be swapped later.
// The helper (PeerJS) only introduces the two. Photos and buttons then go straight between phone and TV, encrypted.
(()=>{
const HELPER={debug:0,config:{iceServers:[{urls:['stun:stun.cloudflare.com:3478']}]}}
const here=document.currentScript.src
let loading
const library=()=>loading||=window.Peer?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src=new URL('peerjs.min.js',here);s.onload=ok;s.onerror=()=>{loading=null;no(Error('offline'))};document.head.append(s)})
const options=()=>({...HELPER,...(window.FAMILY_TV_HELPER||{})})
const secret=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('')
// Every message has its own number, so one that turns up twice is only obeyed once. "repeats" counts those, for the tests
const ECHO='family-tv-echo',me=secret(4),heard=new Set(),met=new WeakSet();let sent=0,repeats=0
const again_=n=>{if(typeof n!=='string')return false;if(heard.has(n)){repeats++;return true}heard.add(n);if(heard.size>2000)heard.delete(heard.values().next().value);return false}
function pipe(conn){ // one open line. Words are sent as JSON and file pieces as raw bytes
 // Over the internet line only these words may go, so no picture, song or file can slip through
 const FAR=['hello','welcome','no','state','do','pad'];let px=0,py=0,pl=null,pT=0
 const line={open:true,far:!!conn.relay,onwords:null,onbytes:null,onclose:null,
  say(o){if(conn.relay&&!FAR.includes(o.t))return
   // A sliding finger makes sixty notes a second; over the internet they are added up to seven
   if(conn.relay&&o.t==='pad'&&'x' in o){px+=o.x;py+=o.y;pl=o;pT||=setTimeout(()=>{pT=0;const q=pl;pl=null;const x=px,y=py;px=py=0;if(q&&line.open)conn.send(JSON.stringify({...q,x,y,msg:me+'-'+(++sent)}))},140);return}
   if(line.open)try{conn.send(JSON.stringify({...o,msg:me+'-'+(++sent)}))}catch{line.end()}},
  // Waits until what was said is on its way, so a big game file doesn't pile up
  async calm(){const ch=conn.dataChannel;while(line.open&&ch?.bufferedAmount>4e5)await new Promise(r=>setTimeout(r,15));return line.open},
  async bytes(b){
   if(conn.relay)throw Error('far')
   const ch=conn.dataChannel
   while(line.open&&ch.bufferedAmount>1e6)await new Promise(r=>setTimeout(r,15))
   if(!line.open||ch.readyState!=='open')throw Error('closed')
   conn.send(b)
  },
  end(){if(!line.open)return;line.open=false;try{conn.close()}catch{}line.onclose?.()}}
 conn.on('data',d=>{if(typeof d==='string'){let o;try{o=JSON.parse(d)}catch{return}if(!again_(o?.msg))line.onwords?.(o)}else line.onbytes?.(d)})
 conn.on('close',()=>line.end());conn.on('error',()=>line.end())
 const pc=conn.peerConnection
 pc?.addEventListener('connectionstatechange',()=>{if(['failed','closed'].includes(pc.connectionState))line.end()})
 return line
}
// TV side: wait for phones. Keeps trying by itself if the internet or the helper drops out.
// The moment Wi-Fi comes back it signs in again, even if the old line still looks fine. Phones already connected stay connected.
// The same pass is shown every time. After a crash the helper still knows the old TV for a minute, and with this pass it lets the new one in right away
function pass(){try{let p=localStorage.getItem('family-tv-pass');if(!p)localStorage.setItem('family-tv-pass',p=secret(10));return p}catch{return secret(10)}}
function listen(id,arrive,status_,stuck,secret,extra){
 // Ready as long as one of the two introducers knows this TV
 let one='',second=null;const paint=()=>{if(!extra)listen.ways=(one==='ready'?1:0)+(second?.up?1:0);status_(one==='ready'||second?.up?'ready':one)},status=x=>{one=x;paint()}
 let peer,timer,stopped=false,wait=3000,sure,slack=4000;const live=new Set()
 const take=c=>{if(met.has(c)){repeats++;return}met.add(c);live.add(c);c.on('close',()=>live.delete(c));c.peerConnection?.addEventListener('connectionstatechange',()=>{if(['failed','closed'].includes(c.peerConnection?.connectionState))live.delete(c)});arrive(pipe(c))}
 if(secret&&window.familySecond?.on)second=familySecond.listen(id,secret,take,paint)
 const up=()=>!!peer&&!peer.destroyed&&(peer.open||peer.fine)
 const again=()=>{if(stopped)return;clearTimeout(timer);timer=setTimeout(start,wait);wait=Math.min(15000,wait*1.6)}
 async function start(){
  if(stopped)return
  try{await library()}catch{status('offline');return again()}
  if(stopped)return
  if(up())return
  if(peer&&!peer.destroyed&&peer.disconnected){try{peer.reconnect();return again()}catch{}} // keeps phones that are already connected
  peer?.destroy()
  const p=peer=new window.Peer(id,{...options(),token:pass()})
  // When the helper still knew the old TV, it lets this one in without saying so. Then sign off and on once more, so both sides are sure. Not while a phone is on the line
  clearTimeout(sure);sure=setTimeout(()=>{if(stopped||p!==peer||p.open||p.destroyed)return;if(live.size){p.fine=true;status('ready');return}slack=Math.min(20000,slack*2);p.destroy();clearTimeout(timer);timer=setTimeout(start,400)},slack)
  p.on('open',()=>{slack=4000;clearTimeout(sure);wait=3000;clearTimeout(timer);status('ready')})
  p.on('connection',c=>{if(c.label===ECHO){setTimeout(()=>c.close(),4000);return}c.on('open',()=>take(c))})
  p.on('disconnected',()=>{if(p===peer){status('offline');again()}})
  p.on('error',e=>{if(p!==peer||['peer-unavailable','webrtc'].includes(e.type))return;status('offline');again()})
 }
 // The TV now and then rings itself, through the helper, the way a phone would. If it doesn't pick up, it signs in from scratch, and after three misses the page starts over.
 // So a TV that looks ready but doesn't answer mends itself, also when it's built into its case. Not while a phone is on the line
 let misses=0,echoT;const every=window.FAMILY_TV_ECHO||240000
 const later_=ms=>{clearTimeout(echoT);if(!stopped)echoT=setTimeout(echo,ms)}
 async function echo(){
  if(stopped)return;if(live.size||document.hidden||!up())return later_(live.size||document.hidden?every:Math.min(every,20000))
  const mine=peer,ok=await new Promise(done=>{
   const q=new window.Peer(options());let c;const end=x=>{clearTimeout(a);clearInterval(b);q.destroy();done(x)}
   // null: the helper itself can't be reached, which says nothing about this TV
   const a=setTimeout(()=>end(c?false:null),Math.min(20000,every*3));const b=setInterval(()=>{if(c?.peerConnection?.remoteDescription)end(true)},200)
   q.on('open',()=>{c=q.connect(id,{label:ECHO,serialization:'raw'})});q.on('error',e=>end(e.type==='peer-unavailable'?false:null))
  })
  if(stopped)return;if(ok===null||mine!==peer||live.size)return later_(every);if(ok){misses=0;return later_(every)}
  misses++;listen.misses=(listen.misses||0)+1;if(misses>=3){misses=0;if(!second?.up)stuck?.()}
  wait=3000;clearTimeout(timer);clearTimeout(sure);peer?.destroy();peer=null;timer=setTimeout(start,1500);later_(Math.min(every,20000))
 }
 later_(Math.min(every,45000))
 const fresh=()=>{if(stopped)return;second?.fresh();wait=3000;if(peer?.open)peer.disconnect();clearTimeout(timer);timer=setTimeout(start,500)}
 const seen=()=>{if(!document.hidden&&!up()&&!stopped){wait=3000;clearTimeout(timer);timer=setTimeout(start,500)}}
 addEventListener('online',fresh);document.addEventListener('visibilitychange',seen)
 start()
 return {stop(){stopped=true;second?.stop();removeEventListener('online',fresh);document.removeEventListener('visibilitychange',seen);clearTimeout(timer);clearTimeout(sure);clearTimeout(echoT);peer?.destroy()}}
}
// Phone side: ring one TV, over both introducers at once; the first that gets through wins and the other hangs up. secret: the TV's code, for the second one.
// Fails with 'offline' (neither service can be reached), 'tv-off' (the TV isn't there), 'quiet' (nobody picks up: after a crash the helper keeps the old TV's name for a while) or 'blocked' (the TV did pick up, but the two can't reach each other). patience: how long to let it ring. A busy TV can take a while
function call(id,patience=8000,secret,soon=9000){
 return new Promise((ok,no)=>{
  const two=!!secret&&!!window.familySecond?.on,why={one:'',two:two?'':'none'};let over=false,peer,c,met2=false,met3=false,back,t,early,gone
  // It has picked up. On one network the straight line is there within a second or two, so don't wait long
  const hurry=()=>{if(over||met3)return;met3=true;clearTimeout(t);clearTimeout(early);t=setTimeout(lose,soon)}
  const stop=()=>{over=true;clearTimeout(t);clearTimeout(early);clearTimeout(gone)}
  const win=(conn,other)=>{if(over){conn.close();return}stop();other();const line=pipe(conn);if(conn!==c)ok(line);else{const end=line.end;line.end=()=>{end();peer.destroy()};ok(line)}}
  // What to tell the person: the best news from either side
  const lose=()=>{if(over)return;stop();back?.stop();peer?.destroy();const w=[why.one,why.two];no(Error(['blocked','quiet','tv-off'].find(x=>w.includes(x))||'offline'))}
  const mark=(k,x)=>{if(over)return;why[k]=x;if(why.one&&why.two&&![why.one,why.two].some(x=>x==='blocked'||x==='quiet'||x==='wait'))lose()}
  if(two)back=familySecond.call(id,secret,conn=>win(conn,()=>peer?.destroy()),x=>{if(x==='reached'){met2=true;clearTimeout(gone);gone=setTimeout(()=>{if(!why.two)mark('two','tv-off')},5000)}if(x==='none')mark('two','none');if(x==='here')why.two='quiet';if(x==='answer'){why.two='blocked';hurry()}})
  library().then(()=>{
   if(over)return;peer=new window.Peer(options())
   peer.on('open',()=>{if(over)return;c=peer.connect(id,{serialization:'raw',reliable:true});why.one='quiet';c.on('open',()=>win(c,()=>back?.stop()))
    c.peerConnection?.addEventListener('signalingstatechange',()=>{if(c.peerConnection?.remoteDescription){why.one='blocked';hurry()}})})
   peer.on('error',e=>{if(over)return;why.one='';mark('one',e.type==='peer-unavailable'?'tv-off':e.type==='webrtc'?'blocked':'offline')})
  }).catch(()=>mark('one','offline'))
  // Neither service reached in 6 seconds: say so now instead of waiting. The next tries wait longer, for a slow line
  early=setTimeout(()=>{if(!c&&!met2&&why.one!=='tv-off')lose()},patience*.75)
  t=setTimeout(()=>{
   if(met2&&!why.two)why.two='tv-off'
   lose()},patience)
 })
}
const longWay=async(id,key)=>pipe(await familySecond.longWay(id,key))
window.familyLink={listen,call,library,options,pipe,longWay,secret,get repeats(){return repeats},get ways(){return listen.ways||0},get misses(){return listen.misses||0}}
})()
