// Matching songs and videos by ear: a bit of a video, then a bit of a song, over and over, while someone says on the phone which is louder
(()=>{
let now=null
const quick=k=>{musicTV.leave();musicTV.hush(true)}
// What was measured, in case it still sounds wrong: how loud each is, what was changed, and which way the sound goes
function info(f,song){const db=x=>x>0?Math.round(20*Math.log10(x)):-99,one=x=>{const r=levelTV.known(x);return r&&typeof r==='object'?Math.round(r.lufs)+(r.most!==undefined?'/'+Math.round(r.most):''):r||'not yet'};let was='';try{was=localStorage.getItem('family-tv-music')||'none'}catch{}
 return 'Video '+one(f)+', changed '+db(levelTV.gain(f))+', '+(levelTV.boosting?'boosted':'direct')+'. Song '+one(song)+', changed '+db(levelTV.gain(song))+', '+musicTV.path+'. Evening out '+(flag('even')?'on':'off')+'. Old slider '+was+', volume '+loud+'.'}
function step(){
 const m=now;if(!m)return;clearTimeout(m.t);m.part=m.part==='video'?'song':'video'
 if(m.part==='video'){quick();held=false;play()}else{held=true;v.pause();musicTV.sample(m.k)}
 m.line.say({t:'match',part:m.part,v:musicTV.level100});m.t=setTimeout(step,5500)
}
function start(line){
 end();if(bigTV.on)return line.say({t:'match',why:'big'})
 const c0=list[at],loudEnough=f=>movieFile(f)&&!f.hushed&&!(levelTV.known(f)?.lufs<-50),i=[at,...list.keys()].find(i=>list[i]&&(list[i].files||[list[i]]).some(loudEnough));if(i===undefined)return line.say({t:'match',why:'video'})
 const own=c0?.songs?.length?c0.songs:null,song=musicTV.file||musicTV.songs.find(f=>own?.includes(musicTV.songKey(f)))||musicTV.songs[0];if(!song)return line.say({t:'match',why:'song'})
 const back=s.hidden?null:{at,n:place.get(list[at])},c=list[i],files=c.files||[c],cur=files[place.get(c)||0],f=i===at&&loudEnough(cur)?cur:files.find(loudEnough);if(!powered)power(true);if(c.files)place.set(c,files.indexOf(f));stayUntil=Date.now()+6e5
 if(s.hidden)startChannel(i);else show(i);stayUntil=Date.now()+6e5
 now={line,back,k:musicTV.songKey(song),part:'video'};const src=v.src;v.addEventListener('loadedmetadata',()=>{if(v.src===src&&v.duration>12)v.currentTime=v.duration*.25},{once:true})
 line.say({t:'match',part:'video',v:musicTV.level100,info:info(f,song)});now.t=setTimeout(step,6500)
}
function end(){if(!now)return;const m=now;now=null;clearTimeout(m.t);quick();held=false;stayUntil=0;if(m.back&&list[m.back.at]){if(m.back.n!==undefined)place.set(list[m.back.at],m.back.n);show(m.back.at)}else if(!s.hidden)load()}
window.matchTV={get on(){return !!now},lost(l){if(now?.line===l)end()},
 hear(o,line){if(o.t==='match-go'){if(fullSongs())setFull(false);start(line)}else if(o.t==='match-set'){musicTV.balance(Number(o.v));if(now){now.part='video';step()}}else if(o.t==='match-end')end();else return false;return true}}
})()
