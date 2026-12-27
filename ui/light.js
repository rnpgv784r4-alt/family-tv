// Brightness. A web page can't change the tablet's own light, so this lays a see-through dark sheet over everything.
// Two levels, day and night, and the time each one starts. 100 is as bright as the tablet is set.
(()=>{
const KEY='family-tv-light',ok=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t),level=x=>Math.max(10,Math.min(100,Math.round(x)))
let set={day:100,night:100,dayAt:'07:00',nightAt:'20:00'},peek='',timer
const take=o=>{for(const k of ['day','night'])if(Number.isFinite(o?.[k]))set[k]=level(o[k]);for(const k of ['dayAt','nightAt'])if(ok(o?.[k]))set[k]=o[k]}
try{take(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
const sheet=document.createElement('div');sheet.id='dim';sheet.setAttribute('aria-hidden','true');sheet.style.cssText='position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:2147483647;transition:opacity .25s'
const home=()=>(document.fullscreenElement||document.body).append(sheet);home();document.addEventListener('fullscreenchange',home)
// Which level applies at a time of day. Works when night starts before or after midnight
function part(t,dayAt,nightAt){return dayAt===nightAt?'day':dayAt<nightAt?(t>=dayAt&&t<nightAt?'day':'night'):(t>=nightAt&&t<dayAt?'night':'day')}
const clock=(d=new Date())=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')
const now=()=>part(clock(),set.dayAt,set.nightAt)
const dark=x=>x>=100?0:1-(.12+.88*x/100)
let was=''
function paint(){
 const k=peek||now(),slow=was&&was!==k&&!peek;sheet.style.transitionDuration=slow?'4s':'.25s';sheet.style.opacity=dark(set[k]).toFixed(3);if(!peek)was=k
 for(const f of heard)f()
}
const heard=[]
window.lightTV={
 part,dark,get now(){return now()},get state(){return {...set,now:now()}},on(f){heard.push(f);f()},
 // Changing the level that isn't in use shows it for a few seconds
 set(o){take(o);try{localStorage.setItem(KEY,JSON.stringify(set))}catch(e){}
  clearTimeout(timer);const k=['day','night'].find(k=>Number.isFinite(o?.[k]));peek=k&&k!==now()?k:'';if(peek)timer=setTimeout(()=>{peek='';paint()},3500);paint()}
}
paint();setInterval(()=>{if(!peek&&now()!==was)paint()},5000)
})()
