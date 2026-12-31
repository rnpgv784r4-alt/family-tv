// Colored borders around the pictures, chosen on the phone. They lie on top of the pictures' edges, so nothing moves or gets smaller, and between two pictures they are as wide as around them
(()=>{
const KEY='family-tv-border',WIDE={thin:.007,medium:.014,wide:.028};let set={c:'',w:'medium'},box=null,sig='',late=false
const good=x=>x&&(x.c===''||/^#[0-9a-f]{6}$/i.test(x.c))&&Object.hasOwn(WIDE,x.w);try{const x=JSON.parse(localStorage.getItem(KEY));if(good(x))set={c:x.c,w:x.w}}catch{}
const off=()=>{box?.remove();box=null;sig=''}
function rects(){
 const l=[...document.querySelectorAll('#screen>video,#screen>img,#wall>*')].filter(e=>!e.hidden&&!e.classList.contains('drifter')&&!e.classList.contains('lost')&&(e.tagName!=='IMG'||e.getAttribute('src')));if(!$('info').hidden)l.push($('info'))
 if(l.some(e=>e.getAnimations().some(a=>a.playState==='running'&&a.id!=='drift')))return null
 const whole=l.some(e=>e.classList.contains('close'))&&(s.classList.contains('fullclose')||s.classList.contains('direct')),r=l.map(e=>e.getBoundingClientRect()).filter(b=>b.width>4&&b.height>4);if(whole||r.some((b,i)=>i&&b.width>=innerWidth-2&&b.height>=innerHeight-2))return [[0,0,innerWidth,innerHeight]]
 return r.map(b=>[b.left,b.top,b.width,b.height].map(x=>Math.round(x*2)/2))
}
function draw(){
 if(!set.c||s.hidden||!powered||isScene()||!url){if(box)off();return}
 if(s.classList.contains('settling'))return;const l=rects();if(!l){if(box)off();late=true;return}if(!l.length)return off()
 const now=JSON.stringify([l,set,innerWidth,innerHeight]);if(now===sig&&box?.isConnected)return;const was=box,W=innerWidth,H=innerHeight,n=Math.max(2,Math.round(H*WIDE[set.w])),b=document.createElement('div');b.id='edges';b.setAttribute('aria-hidden','true')
 // Between two pictures each one carries half
 for(const [x,y,w,h] of l){const d=document.createElement('div'),e=edge=>edge<=2.5?n:n/2;d.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px;border:solid ${set.c};border-width:${e(y)}px ${e(W-x-w)}px ${e(H-y-h)}px ${e(x)}px`;b.append(d)}
 $('was').before(b);if(late&&!was)b.animate([{opacity:0},{opacity:1}],{duration:400});late=false;was?.remove();box=b;sig=now
}
setInterval(draw,300)
window.edgesTV={draw,off,get state(){return {...set}},
 set(x){x={c:String(x?.c??set.c).toLowerCase(),w:x?.w??set.w};if(!good(x))return;set=x;try{localStorage.setItem(KEY,JSON.stringify(set))}catch{}draw()},
 // For the picture that stays on until the next one is there
 paint(g){if(!box)return;g.save();g.filter='none';g.fillStyle=set.c;for(const d of box.children){const r=d.getBoundingClientRect(),c=getComputedStyle(d),[t,R,B,L]=['Top','Right','Bottom','Left'].map(k=>parseFloat(c['border'+k+'Width']));g.fillRect(r.left,r.top,r.width,t);g.fillRect(r.left,r.bottom-B,r.width,B);g.fillRect(r.left,r.top,L,r.height);g.fillRect(r.right-R,r.top,R,r.height)}g.restore()}}
})()
