// The picture on a game's card: size it, move it, and pick the color around it. All on this phone. What comes out is the part that shows, the color, and how much air it gets, so every card shows all of it, whatever its shape
window.gamePicture=(()=>{
const W=786,H=636,KEEP='family-tv-pic-edit',at=id=>new URL('../games/pic-edit/'+encodeURIComponent(id),location.href).href,known=new Set
caches.open(KEEP).then(c=>c.keys()).then(l=>l.forEach(r=>known.add(decodeURIComponent(r.url.split('/').pop())))).catch(()=>{})
const box=document.createElement('dialog');box.id='picSheet';box.className='sheet';box.setAttribute('aria-labelledby','picTitle')
box.innerHTML='<header><h2 id="picTitle">Picture</h2><button type="button" class="brown" id="picCancel">Cancel</button></header><div class="padIn"><div class="picCard"><canvas id="picView" width="'+W+'" height="'+H+'" role="img" aria-label="How the card will look"></canvas><strong id="picName"></strong></div><p class="help picHint">Drag to move it. Pinch or use the slider for the size.</p><label class="picSize"><span>Size</span><input type="range" id="picZoom" min="-100" max="100" step="1" aria-label="Size of the picture"></label><div class="two"><button type="button" class="brown" id="picAll">Show all of it</button><button type="button" class="brown" id="picFill">Fill the card</button></div><h3>Color around it</h3><div id="picColors" role="group" aria-label="Color around the picture"></div><button type="button" class="brass full" id="picSave">Save</button><button type="button" class="brown full" id="picOther">Choose another picture</button></div>'
document.body.append(box);const $=id=>document.getElementById(id),cv=$('picView'),g=cv.getContext('2d');let pic=null,z=1,x=0,y=0,bg='',auto='#24201d',done=null,other=null
const hex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')
// The background of a picture is the color that turns up most along its edges
function look(){
 const n=64,c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(pic,0,0,n,n);const d=q.getImageData(0,0,n,n).data,tally=f=>{const m=new Map;let clear=0,all=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){if(!f(i,j))continue;all++;const k=(j*n+i)*4;if(d[k+3]<128){clear++;continue}const key=(d[k]>>4)<<8|(d[k+1]>>4)<<4|d[k+2]>>4,e=m.get(key)||[0,0,0,0];e[0]++;e[1]+=d[k];e[2]+=d[k+1];e[3]+=d[k+2];m.set(key,e)}return {clear:clear/all,l:[...m.values()].sort((a,b)=>b[0]-a[0]).map(e=>[e[1]/e[0],e[2]/e[0],e[3]/e[0]])}}
 const edge=tally((i,j)=>i<2||j<2||i>n-3||j>n-3),all=tally(()=>true);auto=edge.clear>.4||!edge.l.length?'#24201d':hex(...edge.l[0])
 const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),out=[rgb(auto)];for(const c of [...edge.l.slice(0,12),...all.l.slice(0,40)])if(out.length<4&&out.every(o=>far(o,c)>70))out.push(c)
 const row=[['Same as the picture',auto],...out.slice(1).map((c,i)=>['Color '+(i+2)+' from the picture',hex(...c)]),['White','#ffffff'],['Black','#000000']]
 $('picColors').replaceChildren(...row.map(([t,c])=>{const b=document.createElement('button');b.type='button';b.style.setProperty('--c',c);b.dataset.c=c;b.setAttribute('aria-label',t);b.onclick=()=>{bg=c;draw()};return b}),(()=>{const l=document.createElement('label');l.className='any';l.innerHTML='<input type="color" aria-label="Any other color"><span>Any color</span>';const i=l.firstChild;i.value=bg||auto;i.oninput=()=>{bg=i.value;draw()};return l})())
}
const base=()=>Math.min(W/pic.width,H/pic.height),full=()=>Math.max(W/pic.width,H/pic.height)/base()
function place(){z=Math.max(.5,Math.min(4,z));const w=pic.width*base()*z,h=pic.height*base()*z,mx=Math.max(0,(w-W)/2),my=Math.max(0,(h-H)/2);x=Math.max(-mx,Math.min(mx,x));y=Math.max(-my,Math.min(my,y));return {w,h,l:(W-w)/2+x,t:(H-h)/2+y}}
function draw(){const p=place();g.fillStyle=bg;g.fillRect(0,0,W,H);g.imageSmoothingQuality='high';g.drawImage(pic,p.l,p.t,p.w,p.h);$('picZoom').value=z<1?(z-1)*200:Math.log(z)/Math.log(4)*100;for(const b of $('picColors').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.c===bg));const i=$('picColors').querySelector('input');i.parentElement.classList.toggle('sel',![...$('picColors').querySelectorAll('button')].some(b=>b.dataset.c===bg));i.parentElement.style.setProperty('--c',bg)}
$('picZoom').oninput=e=>{const v=+e.target.value;z=v<0?1+v/200:4**(v/100);draw()};$('picAll').onclick=()=>{z=1;x=y=0;draw()};$('picFill').onclick=()=>{z=full();draw()}
const fingers=new Map;cv.addEventListener('pointerdown',e=>{cv.setPointerCapture?.(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY])})
cv.addEventListener('pointermove',e=>{const was=fingers.get(e.pointerId);if(!was||!pic)return;const k=W/cv.getBoundingClientRect().width,l=[...fingers.entries()],now=[e.clientX,e.clientY];if(l.length>1){const o=l.find(([i])=>i!==e.pointerId)[1],a=Math.hypot(was[0]-o[0],was[1]-o[1]),b=Math.hypot(now[0]-o[0],now[1]-o[1]);if(a>8&&b>8){const q=b/a;z*=q;x*=q;y*=q}x+=(now[0]-was[0])*k/2;y+=(now[1]-was[1])*k/2}else{x+=(now[0]-was[0])*k;y+=(now[1]-was[1])*k}fingers.set(e.pointerId,now);draw()})
for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,e=>fingers.delete(e.pointerId))
$('picCancel').onclick=()=>box.close();box.addEventListener('close',()=>{pic=null;fingers.clear();done=null});$('picOther').onclick=()=>{const f=other;box.close();f?.()}
$('picSave').onclick=()=>{
 // Only the part inside the card is kept. Smaller than the card means air around it
 const p=place(),k=p.w/pic.width,sx=Math.max(0,-p.l)/k,sy=Math.max(0,-p.t)/k,sw=Math.min(pic.width-sx,W/k),sh=Math.min(pic.height-sy,H/k),s=Math.min(1,960/Math.max(sw,sh)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(sw*s));c.height=Math.max(1,Math.round(sh*s));const q=c.getContext('2d');q.fillStyle=bg;q.fillRect(0,0,c.width,c.height);q.imageSmoothingQuality='high';q.drawImage(pic,sx,sy,sw,sh,0,0,c.width,c.height)
 let u=.9,d;do{d=c.toDataURL('image/jpeg',u).split(',')[1];u-=.12}while(d.length>5e5&&u>.3)
 const f=done,id=box.dataset.id,edit={z,x,y,bg};caches.open(KEEP).then(async k=>{const r=await k.match(at(id));if(r)await k.put(at(id),new Response(await r.blob(),{headers:{'x-edit':JSON.stringify(edit)}}));known.add(id)}).catch(()=>{});box.close();f?.(d,{bg,pad:z<1?Math.round((1-z)*50*10)/10:0})}
async function open(id,name,blob,edit,save,again){
 pic=await createImageBitmap(blob);box.dataset.id=id;$('picName').textContent=name;done=save;other=again;z=edit?.z||1;x=edit?.x||0;y=edit?.y||0;bg='';look();bg=edit?.bg||auto;box.showModal();box.scrollTop=0;draw()
}
return {
 // A picture was worked on before on this phone: go on with that one
 has:id=>known.has(id),
 async again(id,name,save,pick){const r=await (await caches.open(KEEP)).match(at(id));if(!r)return pick();let e={};try{e=JSON.parse(r.headers.get('x-edit'))||{}}catch{}await open(id,name,await r.blob(),e,save,pick)},
 async start(id,name,file,save,pick){const b=await createImageBitmap(file),s=Math.min(1,1400/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.width*s));c.height=Math.max(1,Math.round(b.height*s));c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close();const blob=await new Promise(r=>c.toBlob(r,/png|webp|gif|svg/i.test(file.type)?'image/png':'image/jpeg',.92));try{await (await caches.open(KEEP)).put(at(id),new Response(blob,{headers:{'x-edit':'{}'}}))}catch{}await open(id,name,blob,null,save,pick)},
 forget(id){known.delete(id);caches.open(KEEP).then(c=>c.delete(at(id))).catch(()=>{})}
}
})()
