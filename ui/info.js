// Clock, day, date and weather tiles that fill the space beside a video or photo.
// Weather comes from open-meteo.com and is only asked for after someone types a ZIP code or city.
(()=>{
const KEY='family-tv-weather',read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}},keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(w))}catch(e){}}
let w=read(),busy=false,heard=[]
const LOOKS=[[0,'Clear','☀️','🌙'],[2,'Partly cloudy','⛅'],[3,'Cloudy','☁️'],[48,'Fog','🌫️'],[57,'Drizzle','🌦️'],[67,'Rain','🌧️'],[77,'Snow','❄️'],[82,'Showers','🌧️'],[86,'Snow showers','🌨️'],[99,'Storms','⛈️']]
const tell=()=>{for(const f of heard)f();draw()}
const ask=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout?.(12000)});if(!r.ok)throw Error('weather');return r.json()}
async function look(force){
 if(!w.lat||busy||!force&&Date.now()-(w.at||0)<30*60e3)return
 busy=true
 try{const d=await ask('https://api.open-meteo.com/v1/forecast?latitude='+w.lat.toFixed(2)+'&longitude='+w.lon.toFixed(2)+'&current=temperature_2m,weather_code,is_day'+(w.f?'&temperature_unit=fahrenheit':'')),c=d.current;Object.assign(w,{temp:Math.round(c.temperature_2m),code:c.weather_code,day:c.is_day,at:Date.now(),said:''});keep()}
 catch(e){w.said='Can’t get the weather right now. It keeps trying.'}finally{busy=false;tell()}
}
async function place(text){
 text=text.trim();if(!text){w={};keep();tell();return}
 const us=/^\d{5}$/.test(text),[name,more='']=text.split(',').map(x=>x.trim().toLowerCase())
 try{
  const d=await ask('https://geocoding-api.open-meteo.com/v1/search?count=10&name='+encodeURIComponent(name)+(us?'&countryCode=US':'')),all=d.results||[]
  const p=all.find(x=>more&&[x.admin1,x.country,x.country_code].some(y=>y&&y.toLowerCase().startsWith(more)))||all[0]
  if(!p){w={text,said:'I couldn’t find that place. Try a ZIP code.'};tell();return}
  w={text,name:[p.name,p.admin1].filter(Boolean).join(', '),lat:p.latitude,lon:p.longitude,f:p.country_code==='US',said:''};keep();await look(true)
 }catch(e){w={...w,text,said:'No internet right now. Try again in a minute.'};tell()}
}
function draw(){
 const box=document.getElementById('info');if(!box||box.hidden)return
 const t=new Date(),time=t.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}).match(/^(\S+)\s*(.*)$/)||['','',''],fresh=w.temp!==undefined&&Date.now()-w.at<3*3600e3
 const kind=LOOKS.find(l=>w.code<=l[0])||LOOKS[9],tiles=[['time',time[1],time[2]],...(fresh?[['temp',w.temp+'°',(w.day===0&&kind[3]||kind[2])+' '+kind[1]]]:[]),['date',t.getDate(),t.toLocaleDateString([], {month:'long'})],['day',t.toLocaleDateString([], {weekday:'long'}),'']]
 box.dataset.tiles=tiles.length
 const key=JSON.stringify(tiles);if(box.dataset.key===key)return
 box.dataset.key=key;box.replaceChildren(...tiles.map(([name,big,small])=>{const d=document.createElement('div');d.className='bit '+name;const b=document.createElement('b');b.textContent=big;d.append(b);if(small){const i=document.createElement('span');i.textContent=small;d.append(i)}return d}))
}
setInterval(()=>{draw();if(!document.hidden)look()},5000)
window.infoTV={draw,place,look,on:f=>heard.push(f),get status(){return w.said||(w.name?'Showing '+w.name+(w.temp!==undefined?', '+w.temp+'°':''):'')},get text(){return w.text||''}}
})()
