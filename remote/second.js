// The second way for a phone and a TV to find each other, so the remote doesn't hang on one free service. Approved by the owner on Dec 29, 2026.
// Supabase Realtime only passes notes between the two. The notes are locked with the code the phone scanned from the TV, so Supabase can't read them,
// and nothing is stored there. It does see the home's internet address. Photos, songs and buttons never go through it: they go straight from phone to TV.
(()=>{
const PLACE=()=>window.FAMILY_TV_SECOND!==undefined?window.FAMILY_TV_SECOND:window.FAMILY_TV_HELPER?null:{url:'wss://fixwvlsdebnytxhaewtz.supabase.co/realtime/v1/websocket',key:'sb_publishable_uaJ3IPfMgltdK_OCvuqWAw_TCKxB-s-'}
const ICE={iceServers:[{urls:['stun:stun.cloudflare.com:3478']}]},enc=new TextEncoder(),dec=new TextDecoder()
const hash=x=>crypto.subtle.digest('SHA-256',enc.encode(x)),hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')
const b64=u=>{let s='';for(const x of u)s+=String.fromCharCode(x);return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
// One room for each TV code. Its name can't be guessed or turned back into the code
async function room(id,secret,hear,status){
 const at=PLACE();if(!at)return null
 const topic='realtime:ftv-'+hex(await hash('room:'+id+':'+secret)).slice(0,40),lock=await crypto.subtle.importKey('raw',await hash('lock:'+id+':'+secret),'AES-GCM',false,['encrypt','decrypt'])
 let ws,beat,stopped=false,wait=1000,again,n=0,owed=0,joined=false,slow
 const say=(event,payload,top=topic)=>ws?.readyState===1&&ws.send(JSON.stringify({topic:top,event,payload,ref:String(++n),join_ref:top===topic?'1':null}))
 const lost=()=>{if(joined)status?.(false);joined=false;clearInterval(beat);clearTimeout(slow);if(stopped)return;clearTimeout(again);again=setTimeout(open,wait);wait=Math.min(20000,wait*1.7)}
 const drop=()=>{const old=ws;ws=null;if(old){old.onclose=old.onmessage=old.onopen=old.onerror=null;try{old.close()}catch{}}lost()}
 function open(){
  if(stopped)return;clearTimeout(again)
  try{ws=new WebSocket(at.url+'?apikey='+encodeURIComponent(at.key)+'&vsn=1.0.0')}catch{return lost()}
  const mine=ws;clearTimeout(slow);slow=setTimeout(()=>{if(mine===ws&&!joined)drop()},9000)
  ws.onclose=()=>{if(mine===ws){ws=null;lost()}};ws.onerror=()=>{}
  ws.onopen=()=>{owed=0;say('phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:false,key:''},postgres_changes:[],private:false}});clearInterval(beat)
   // Two missed answers mean the line is dead, even if it still looks open
   beat=setInterval(()=>{if(++owed>2)return drop();say('heartbeat',{},'phoenix')},at.beat||20000)}
  ws.onmessage=async e=>{
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.topic==='phoenix'){owed=0;return}
   if(m.topic!==topic)return
   if(m.event==='phx_reply'&&!joined){if(m.payload?.status==='ok'){joined=true;wait=1000;clearTimeout(slow);status?.(true)}else drop();return}
   if(m.event==='phx_close'||m.event==='phx_error')return drop()
   if(m.event==='broadcast'&&m.payload?.event==='note'){try{const x=m.payload.payload,o=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(x.i)},lock,un64(x.d))));hear(o)}catch{}}
  }
 }
 open()
 return {get up(){return joined},async tell(o){if(!joined)return;const iv=crypto.getRandomValues(new Uint8Array(12)),d=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},lock,enc.encode(JSON.stringify(o))));say('broadcast',{type:'broadcast',event:'note',payload:{i:b64(iv),d:b64(d)}})},
  fresh(){wait=1000;drop();clearTimeout(again);again=setTimeout(open,300)},stop(){stopped=true;joined=false;clearTimeout(again);clearTimeout(slow);clearInterval(beat);const old=ws;ws=null;try{old?.close()}catch{}}}
}
// The same shape as a PeerJS line, so the rest of the app can't tell them apart
function dress(pc,ch){
 const on={data:[],close:[],error:[],open:[]};let shut=false;const tell=(k,x)=>{for(const f of [...on[k]])f(x)}
 const conn={peerConnection:pc,dataChannel:ch,on:(k,f)=>on[k]?.push(f),send:d=>ch.send(d),close(){if(shut)return;shut=true;try{ch.close()}catch{}setTimeout(()=>{try{pc.close()}catch{}},200);tell('close')}}
 ch.binaryType='arraybuffer';ch.onmessage=e=>tell('data',e.data);ch.onclose=()=>conn.close();ch.onerror=()=>tell('error');ch.onopen=()=>tell('open');if(ch.readyState==='open')setTimeout(()=>tell('open'))
 pc.addEventListener('connectionstatechange',()=>{if(['failed','closed'].includes(pc.connectionState))conn.close()})
 return conn
}
// The internet line, for when the two can't reach each other directly, for example on two different routers. It is a line like the others, made of locked notes.
// Only words go over it (buttons, and what's on in names and numbers), never a photo, video or song. link.js holds back everything else.
// Notes can get lost or arrive in the wrong order, so each has a number, is sent again until the other side has it, and is handed on in order
function far(n,tell,mine){
 const on={data:[],close:[],error:[],open:[]};let shut=false,out=0,want=1,heard=Date.now(),ack=0;const wait=new Map(),early=new Map(),bits=[],BIT=40000
 const say=(k,x)=>{for(const f of [...on[k]])f(x)},put=(i,w)=>tell({t:'far',n,me:mine,i,d:w.d,more:w.more,got:want-1})
 const again=setInterval(()=>{const now=Date.now();for(const [i,w] of wait)if(now-w.at>1500){w.at=now;put(i,w)}},500)
 const alive=setInterval(()=>{if(Date.now()-heard>45000)return conn.close();tell({t:'far',n,me:mine,ping:1,got:want-1})},12000)
 const conn={relay:true,on:(k,f)=>on[k]?.push(f),
  send(d){if(typeof d!=='string'||shut)return;for(let a=0;a<d.length||!a;a+=BIT){const w={d:d.slice(a,a+BIT),more:a+BIT<d.length,at:Date.now()};wait.set(++out,w);put(out,w)}},
  hear(o){if(shut||o.me===mine)return;heard=Date.now();if(o.bye)return conn.close(true);if(Number.isInteger(o.got))for(const i of [...wait.keys()])if(i<=o.got)wait.delete(i)
   if(!Number.isInteger(o.i))return;if(o.i>=want&&early.size<400)early.set(o.i,o);let took=false
   while(early.has(want)){const x=early.get(want);early.delete(want);want++;took=true;bits.push(x.d);if(!x.more)say('data',bits.splice(0).join(''))}
   clearTimeout(ack);ack=setTimeout(()=>{if(!shut)tell({t:'far',n,me:mine,got:want-1})},took?250:20)},
  close(told){if(shut)return;shut=true;clearInterval(again);clearInterval(alive);clearTimeout(ack);if(!told)tell({t:'far',n,me:mine,bye:1});say('close')},open:()=>say('open')}
 return conn
}
// All the addresses are gathered first and sent in one note
const whole=pc=>new Promise(r=>{const end=()=>{clearTimeout(t);r(pc.localDescription.sdp)},t=setTimeout(end,1500);if(pc.iceGatheringState==='complete')return end();pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete')end()})})
function listen(id,secret,arrive,status){
 const calls=new Map(),fars=new Map();let r=null,stopped=false,up=false
 const hear=async o=>{
  if(typeof o.n!=='string'||stopped)return
  if(o.t==='far'&&o.me!=='tv'){fars.get(o.n)?.hear(o);return}
  if(o.t==='far?'){if(!fars.has(o.n)){const c=far(o.n,x=>r?.tell(x),'tv');fars.set(o.n,c);c.on('close',()=>setTimeout(()=>fars.delete(o.n),60000));arrive(c)}r.tell({t:'far!',n:o.n});return}
  if(o.t!=='offer')return
  const was=calls.get(o.n);if(was){r.tell({t:'here',n:o.n});if(was.sdp)r.tell({t:'answer',n:o.n,sdp:was.sdp});return}
  const c={sdp:''};calls.set(o.n,c);if(calls.size>40)calls.delete(calls.keys().next().value);r.tell({t:'here',n:o.n})
  const pc=new RTCPeerConnection(ICE);const late=setTimeout(()=>{if(pc.connectionState!=='connected')pc.close()},30000)
  pc.ondatachannel=e=>{const conn=dress(pc,e.channel);let once=false;conn.on('open',()=>{if(once)return;once=true;clearTimeout(late);arrive(conn)})}
  try{await pc.setRemoteDescription({type:'offer',sdp:o.sdp});await pc.setLocalDescription(await pc.createAnswer());c.sdp=await whole(pc);r.tell({t:'answer',n:o.n,sdp:c.sdp})}catch{pc.close();calls.delete(o.n)}
 }
 room(id,secret,hear,x=>{up=x;status(x)}).then(x=>{r=x;if(stopped)r?.stop()}).catch(()=>{})
 return {get up(){return up},fresh(){r?.fresh()},stop(){stopped=true;r?.stop()}}
}
// tell('reached') when the service answers, 'here' when the TV hears it, 'answer' when the TV picks up
function call(id,secret,won,tell){
 const n=hex(crypto.getRandomValues(new Uint8Array(8))),pc=new RTCPeerConnection(ICE),ch=pc.createDataChannel('family',{ordered:true}),conn=dress(pc,ch);let r=null,done=false,answered=false,rep
 const stop=()=>{if(done)return;done=true;clearInterval(rep);r?.stop();conn.close()}
 conn.on('open',()=>{if(done)return;done=true;clearInterval(rep);setTimeout(()=>r?.stop(),500);won(conn)})
 const offer=(async()=>{await pc.setLocalDescription(await pc.createOffer());return whole(pc)})()
 room(id,secret,async o=>{if(done||o.n!==n)return;if(o.t==='here')tell('here');if(o.t==='answer'&&!answered){answered=true;clearInterval(rep);tell('answer');try{await pc.setRemoteDescription({type:'answer',sdp:o.sdp})}catch{answered=false}}},x=>{
  if(!x||done)return;tell('reached');offer.then(sdp=>{const ring=()=>{if(!done&&!answered)r?.tell({t:'offer',n,sdp})};ring();clearInterval(rep);rep=setInterval(ring,2500)}).catch(()=>{})
 }).then(x=>{r=x;if(!x)tell('none');if(done)r?.stop()}).catch(()=>tell('none'))
 return {stop}
}
// Phone side of the internet line. Only opened after a yes on the phone
function longWay(id,secret,ms=9000){
 return new Promise((ok,no)=>{
  const n=hex(crypto.getRandomValues(new Uint8Array(8)));let r=null,c=null,rep;const end=()=>{clearInterval(rep);clearTimeout(t)},t=setTimeout(()=>{if(c)return;end();r?.stop();no(Error('offline'))},ms)
  room(id,secret,o=>{if(o.n!==n)return;if(o.t==='far!'&&!c){end();c=far(n,x=>r?.tell(x),'phone');c.on('close',()=>setTimeout(()=>r?.stop(),400));ok(c)}else if(o.t==='far'&&o.me!=='phone')c?.hear(o)},x=>{if(!x||c)return;const ask=()=>r?.tell({t:'far?',n});ask();clearInterval(rep);rep=setInterval(ask,1500)}).then(x=>{r=x;if(!x){end();no(Error('offline'))}}).catch(()=>{end();no(Error('offline'))})
 })
}
window.familySecond={listen,call,longWay,get on(){return !!PLACE()}}
})()
