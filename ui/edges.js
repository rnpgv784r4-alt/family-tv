// Colored borders around the pictures, chosen on the phone. They lie on top of the pictures' edges, so nothing moves or gets smaller, and between two pictures they are as wide as around them
(()=>{
const KEY='family-tv-border',WIDE={thinner:.0035,thin:.007,medium:.014,wide:.028};let set={c:'',w:'medium',s:false,o:false},box=null,sig='',late=false
const good=x=>x&&(x.c===''||/^#[0-9a-f]{6}$/i.test(x.c))&&Object.hasOwn(WIDE,x.w);try{const x=JSON.parse(localStorage.getItem(KEY));if(good(x))set={c:x.c,w:x.w,s:!!x.s,o:!!x.o}}catch{}
// With a border there is no dark gap between the pictures any more: the border itself keeps them apart
const close=()=>s.classList.toggle('edged',!!set.c);close()
const off=()=>{box?.remove();box=null;sig=''}
function rects(){
 const l=[...document.querySelectorAll('#screen>video,#screen>img,#wall>*')].filter(e=>!e.hidden&&!e.classList.contains('drifter')&&!e.classList.contains('lost')&&(e.tagName!=='IMG'||e.getAttribute('src')));if(!$('info').hidden)l.push($('info'))
 if(l.some(e=>e.getAnimations().some(a=>a.playState==='running'&&a.id!=='drift')))return null
 // A photo or video that fills the screen by itself has no border: borders are for what stands side by side
 const r=l.map(e=>e.getBoundingClientRect()).filter(b=>b.width>4&&b.height>4);if(s.classList.contains('fullclose')||s.classList.contains('direct')||r.some(b=>b.width>=innerWidth-2&&b.height>=innerHeight-2))return []
 return r.map(b=>[b.left,b.top,b.width,b.height].map(x=>Math.round(x*2)/2))
}
// The shimmer: one soft streak of light that crosses the screen slantwise and is only seen on the borders. Every side has its own little piece of it, and only that piece moves, so it costs the tablet next to nothing.
// It follows the clock, so it doesn't start over when the picture changes. On a light border white wouldn't show, so there it has the colors of mother-of-pearl
function shine(b,x,y,w,h,t,r,d,l){
 const W=innerWidth,H=innerHeight,L=Math.round(H*.55),c=set.c,lum=(parseInt(c.slice(1,3),16)*.3+parseInt(c.slice(3,5),16)*.59+parseInt(c.slice(5,7),16)*.11)/255,g=lum>.72?'#0000,#c79a4bcc 28%,#f3c9d2 42%,#fff 50%,#b9d3ee 58%,#6f93c4cc 72%,#0000':'#0000,#fff5 30%,#fffc 47%,#fff 50%,#fffc 53%,#fff5 70%,#0000'
 for(const [sx,sy,sw,sh,flat] of [[x,y,w,t,1],[x,y+h-d,w,d,1],[x,y+t,l,h-t-d,0],[x+w-r,y+t,r,h-t-d,0]]){
  if(sw<1||sh<1)continue
  const s=document.createElement('i'),m=document.createElement('b'),from=-L-sx-sy,to=W+H-sx-sy,ax=flat?'X':'Y';s.style.cssText=`left:${sx}px;top:${sy}px;width:${sw}px;height:${sh}px`
  m.style.cssText=flat?`width:${L}px;height:100%;background:linear-gradient(90deg,${g})`:`width:100%;height:${L}px;background:linear-gradient(180deg,${g})`;s.append(m);b.append(s)
  m.animate([{transform:`translate${ax}(${from}px)`},{transform:`translate${ax}(${to}px)`}],{duration:6000,iterations:Infinity}).startTime=0
 }
}
function draw(){
 if(!set.c||s.hidden||!powered||isScene()||!url){if(box)off();return}
 if(s.classList.contains('settling'))return;const l=rects();if(!l){if(box)off();late=true;return}if(!l.length)return off()
 const now=JSON.stringify([l,set,innerWidth,innerHeight]);if(now===sig&&box?.isConnected)return;const was=box,W=innerWidth,H=innerHeight,n=Math.max(2,Math.round(H*WIDE[set.w])),b=document.createElement('div');b.id='edges';b.setAttribute('aria-hidden','true')
 // Between two pictures both draw the whole line, one on top of the other. Two halves side by side left a dark hairline on screens that don't count in whole dots. Along the outside of the screen there is only a line when that was asked for
 for(const q of l){const d=document.createElement('div'),near=[q[0],q[1],W-q[0]-q[2],H-q[1]-q[3]].map(e=>e<=2.5),e=near.map(x=>x?set.o?n:0:n),o=near.map(x=>x?0:n/2),x=q[0]-o[0],y=q[1]-o[1],w=q[2]+o[0]+o[2],h=q[3]+o[1]+o[3]
  d.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px;border:solid ${set.c};border-width:${e[1]}px ${e[2]}px ${e[3]}px ${e[0]}px`;b.append(d);if(set.s)shine(b,x,y,w,h,e[1],e[2],e[3],e[0])}
 $('was').before(b);if(late&&!was)b.animate([{opacity:0},{opacity:1}],{duration:400});late=false;was?.remove();box=b;sig=now
}
setInterval(draw,300)
window.edgesTV={draw,off,get state(){return {...set}},
 set(x){x={c:String(x?.c??set.c).toLowerCase(),w:x?.w??set.w,s:!!(x?.s??set.s),o:!!(x?.o??set.o)};if(!good(x))return;const was=!!set.c;set=x;close();if(was!==!!x.c&&!s.hidden&&!isScene()){swayTV.stop();press(turn,0)};try{localStorage.setItem(KEY,JSON.stringify(set))}catch{}draw()},
 // For the picture that stays on until the next one is there
 paint(g){if(!box)return;g.save();g.filter='none';g.fillStyle=set.c;for(const d of box.querySelectorAll('div')){const r=d.getBoundingClientRect(),c=getComputedStyle(d),[t,R,B,L]=['Top','Right','Bottom','Left'].map(k=>parseFloat(c['border'+k+'Width']));g.fillRect(r.left,r.top,r.width,t);g.fillRect(r.left,r.bottom-B,r.width,B);g.fillRect(r.left,r.top,L,r.height);g.fillRect(r.right-R,r.top,R,r.height)}g.restore()}}
})()
