// Asks the finder who is in a photo or a video frame, and remembers the answer so each photo is only looked at once.
(()=>{
const KEY='family-tv-people-1',MOST=3000;let memory={},worker=null,n=0,dead=location.protocol==='file:'||!window.Worker||!window.OffscreenCanvas,saveTimer
try{memory=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
const waits=new Map(),jobs=new WeakMap(),r3=x=>Math.round(x*1000)/1000
const pack=l=>l.map(p=>[p.x,p.y,p.w,p.h,p.s,...(p.body?[p.body.x0,p.body.y0,p.body.x1,p.body.y1]:[])].map(r3)),open=l=>l.map(a=>({x:a[0],y:a[1],w:a[2],h:a[3],s:a[4],...(a.length>5?{body:{x0:a[5],y0:a[6],x1:a[7],y1:a[8]}}:{})}))
function keep(k,l){delete memory[k];memory[k]=pack(l);const all=Object.keys(memory);for(const x of all.slice(0,Math.max(0,all.length-MOST)))delete memory[x];clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(memory))}catch(e){}},1500)}
const fail=()=>{dead=true;worker?.terminate();worker=null;for(const f of waits.values())f({people:[],bad:'gone'});waits.clear()}
// The finder takes a lot of memory, so it is put away when nobody has asked for 45 seconds
let restT;function rest_(){clearTimeout(restT);restT=setTimeout(()=>{if(!waits.size&&worker){worker.terminate();worker=null}},45000)}
function ask(pic,quick){
 if(dead){pic.close?.();return Promise.resolve({people:[],bad:'off'})}
 if(!worker){try{worker=new Worker('ui/people-worker.js')}catch(e){fail();return Promise.resolve({people:[],bad:'off'})}worker.onmessage=e=>{const f=waits.get(e.data.id);waits.delete(e.data.id);f?.(e.data)};worker.onerror=fail}
 return new Promise(ok=>{const id=++n,t=setTimeout(()=>{waits.delete(id);ok({people:[],bad:'slow'})},45000);clearTimeout(restT);waits.set(id,x=>{clearTimeout(t);ok(x);rest_()});worker.postMessage({id,pic,quick},[pic])})
}
const canvasOf=(el,box,most)=>{const k=Math.min(1,most/Math.max(box[2],box[3])),c=new OffscreenCanvas(Math.max(1,Math.round(box[2]*k)),Math.max(1,Math.round(box[3]*k)));c.getContext('2d').drawImage(el,...box,0,0,c.width,c.height);return c.transferToImageBitmap()}
window.peopleTV={get awake(){return !!worker},get able(){return !dead},
 find(f){
  const k=f.name+'|'+f.size;if(memory[k])return Promise.resolve(open(memory[k]));if(dead)return Promise.resolve([]);if(jobs.has(f))return jobs.get(f)
  const job=(async()=>{try{const b=await createImageBitmap(f),pic=canvasOf(b,[0,0,b.width,b.height],1280);b.close();const a=await ask(pic,false);if(!a.bad)keep(k,a.people);return a.people}catch(e){return []}finally{jobs.delete(f)}})()
  jobs.set(f,job);return job
 },
 async look(video,box){try{return (await ask(canvasOf(video,box,800),true)).people}catch(e){return []}}
}
})()
