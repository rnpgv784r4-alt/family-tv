// The controller's buttons, set up on the TV with the controller itself. Opens from the Games page, or in a game by holding Options (Menu on an Xbox controller).
// Works the same for a controller paired with this TV and for one that is paired with the phone: the phone passes the presses on
(()=>{
const css=document.createElement('style');css.textContent=`#padSet{width:min(1120px,calc(100% - 40px));max-height:calc(100% - 28px);box-sizing:border-box;padding:20px 24px;border:2px solid #b98b45;border-radius:22px;background:#231a15;color:#f6ead2;font-family:"DM Sans",system-ui,sans-serif;overflow:hidden}#padSet::backdrop{background:#0c0705d9}#padSet h2{margin:0 0 2px;font:800 28px/1.15 "DM Sans",system-ui,sans-serif}#padSetSay{margin:0 0 14px;min-height:27px;font-size:20px;line-height:1.3;color:#dccdb0}#padSetSay.ask{color:#ffd257;font-weight:800}#padSetSay.good{color:#6fe79c;font-weight:800}#padSetIn{display:grid;grid-template-columns:36% 1fr;gap:22px;align-items:center}#padSetKeys{display:grid;grid-template-columns:1fr 1fr;gap:9px}#padSetKeys button{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px;padding:5px 15px;border:2px solid #d5a13f55;border-radius:13px;background:#17100d;color:#f6ead2;font:600 19px/1.15 "DM Sans",system-ui,sans-serif;text-align:left}#padSetKeys b{color:#ffd257;font-weight:800;font-size:21px;white-space:nowrap}#padSetKeys b.soft{font-size:16px;color:#bda988}#padSetKeys .wide{grid-column:1/-1}#padSetKeys button.here{border-color:#ffd257;background:#4a3418;box-shadow:0 0 0 3px #ffd25755}#padSetKeys button.ask{background:#e9b53c;color:#22160a;animation:padWait 1.1s ease-in-out infinite}#padSetKeys button.ask b{color:#22160a}#padSetGo[hidden]{display:none}#padSetGo{margin:2px 4px 12px}`;document.head.append(css)
const box=document.createElement('dialog');box.id='padSet';box.setAttribute('aria-labelledby','padSetTitle');box.innerHTML='<h2 id="padSetTitle"></h2><p id="padSetSay" role="status"></p><div id="padSetIn"><div id="padSetPic"></div><div id="padSetKeys"></div></div>';document.body.append(box)
const say=(t,c='')=>{$('padSetSay').textContent=t;$('padSetSay').className=c},ORDER=['b','a','y','x','l','r','start','select']
let on=false,G=null,rows=[],at=0,ask=null,ready=false,every=true,resume=false,closing=false,names=[],down={},last={i:-1,t:0,from:''},byPhone=[]
const pads=()=>window.tvPadNames?.length?window.tvPadNames:byPhone,mark=i=>padMark(pads()[0]||names[0]||'PlayStation',i)||'–'
const bare=n=>/^[A-Z]$/.test(n)||n==='Select',real=b=>{const n=ORDER.filter(k=>b[k]),six=n.length>2,some=six&&n.some(k=>!bare(b[k])&&b[k]!=='Start');return n.filter(k=>!(some&&bare(b[k])))}
// What the buttons of the game on the screen do while it is being played, also when it is paused or still on its title
function play(){const g=tvGames.on&&tvGames.peek.game;if(!g)return null;let b={};try{b=g.buttons||(g.cart?{a:g.sega?g.a||'Button 1':'Fire',b:g.sega?g.b||'Button 2':'Start'}:g.keys())||{}}catch{}const keys=Object.fromEntries(real(b).map(k=>[k,b[k]]));return Object.keys(keys).length?{id:g.id,name:g.name,six:!!g.snes,keys}:null}
// Without a game: everything that the games on this TV do with a button, the most common first
function common(){const m=new Map([['jump','Jump'],['hit','Hit or shoot'],['run','Run']]);for(const g of tvGames.dad.mine)if(g.buttons)for(const k of real(g.buttons)){const r=padMaps.role(g.buttons[k]);if(r&&r!=='start'&&r!=='select'&&!m.has(r)&&m.size<10)m.set(r,g.buttons[k])}return [...m].map(([role,name])=>({role,name}))}
function paint(){
 const m=G&&padMaps.of(G.id,G.six,G.keys),w=padMaps.all.wish
 rows=[...(G?Object.keys(G.keys).map(k=>({k,name:bare(G.keys[k])&&G.keys[k]!=='Select'?G.keys[k]+' button':G.keys[k],i:padMaps.best(m,k,G.keys[k])})):common().map(r=>({...r,i:w[r.role]}))),...(G?[{act:'every',name:'Same button in every game',text:every?'Yes':'No',wide:1}]:[]),{act:'reset',name:'Back to the usual buttons'},{act:'done',name:G?'Done, back to the game':'Done'}]
 at=Math.max(0,Math.min(at,rows.length-1));$('padSetTitle').textContent=G?G.name+': controller buttons':'Controller buttons for every game'
 $('padSetKeys').replaceChildren(...rows.map((r,q)=>{const b=document.createElement('button'),t=document.createElement('b'),n=document.createElement('span');b.type='button';n.textContent=r.name;b.append(n);if(!r.act||r.text){t.textContent=r.text||(ask===r.name?'?':r.i===undefined?'usual':mark(r.i));if(!r.act&&r.i===undefined)t.className='soft';b.append(t)}b.dataset.row=r.act||r.k||r.role;b.classList.toggle('wide',!!r.wide);b.classList.toggle('here',q===at);b.classList.toggle('ask',ask===r.name);b.onclick=()=>{at=q;choose()};return b}))
 padPair($('padSetPic'),pads().length?pads().slice(0,1):['PlayStation controller']);glow()}
// The drawing lights up where this is now
const glow=()=>padShow($('padSetPic').firstElementChild,rows[at]?.i!==undefined&&!ask?[rows[at].i]:[])
const help=()=>say('The arrows move. Press '+mark(0)+' on one, then press the button you want for it. '+mark(1)+' goes back.')
function choose(){const r=rows[at];if(!r)return;if(r.act==='done')return shut();if(r.act==='every'){every=!every;paint();return say(every?'What you choose now counts in every game.':'What you choose now counts only in '+G.name+'.','good')}
 if(r.act==='reset'){padMaps.reset(G?.id||'',!G||every);paint();return say('The usual buttons are back'+(!G||every?' in every game.':' in this game.'),'good')}
 if(ask===r.name){ask=null;paint();return help()}
 ask=r.name;ready=!Object.values(down).some(l=>l.length);paint();say('Press the button you want for '+r.name+'.','ask')}
function give(i){const r=rows[at];if(i===8&&r.k!=='select')return say(mark(8)+' stays free, because holding it leaves the game. Press another one.','ask');if(i>11)return
 const all=!G||every&&!!padMaps.role(G.keys[r.k]);if(G)padMaps.put(G.id,G.six,r.k,i,G.keys,every);else padMaps.wish(r.role,i);ask=null;paint();say(r.name+' is now on '+mark(i)+(all?' in every game.':' in this game.'),'good')}
function move(d){const l=[...$('padSetKeys').children],c=e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r]},[x,y]=c(l[at]),[dx,dy]={12:[0,-1],13:[0,1],14:[-1,0],15:[1,0]}[d];let best=-1,far=1e9;l.forEach((e,q)=>{if(q===at)return;const [u,v,r]=c(e),go=(u-x)*dx+(v-y)*dy;if(dx?Math.abs(v-y)>8||(u-x)*dx<8:(v-y)*dy<8)return;const off=dx?0:Math.max(0,Math.max(r.left-x,x-r.right)),s=go*4+off;if(s<far){far=s;best=q}});if(best>=0){at=best;l.forEach((e,q)=>e.classList.toggle('here',q===at));glow()}}
// One press. The same one can arrive twice, from the television's keys and from the controller itself
function press(i,from){const t=performance.now();if(i===last.i&&from!==last.from&&t-last.t<180)return;last={i,t,from}
 if(ask){if(i>11)return;return give(i)}if(i>11&&i<16)return move(i);if(i===0)return choose();if(i===1||i===9)return shut()}
function open(held,who){if(on||!window.tvGames)return;if(who?.length)byPhone=who;G=play();if(tvGames.on&&!G&&tvGames.state?.busy)return
 const was=!!tvGames.state?.paused;resume=false;if(tvGames.on){if(!was)tvGames.free(true);resume=held||!was}
 on=true;at=0;ask=null;every=!G||!padMaps.solo(G.id);box.showModal();paint();help();document.activeElement?.blur?.();tell_()}
function shut(){if(!on)return;on=false;ask=null;delete down.phone;closing=Object.values(down).some(l=>l.length);if(box.open)box.close();tell_();if(tvGames.on){if(resume&&tvGames.state?.paused)tvGames.key('pause',true)}else window.steerTV?.show?.()}
const tell_=()=>dispatchEvent(new Event('padset'));box.addEventListener('close',shut);box.addEventListener('cancel',e=>{e.preventDefault();ask?(ask=null,paint(),help()):shut()})
// Sticks count as arrows
const flat=(b,ax)=>{const l=[...b],x=ax?.[0]||0,y=ax?.[1]||0;if(Math.max(Math.abs(x),Math.abs(y))>.6){const i=Math.abs(x)>Math.abs(y)?x<0?14:15:y<0?12:13;if(!l.includes(i))l.push(i)}return l}
let holdT=0
window.tvPadSet={get on(){return on},/* The press that closed it still counts for nothing else */get quiet(){return on||closing},get far(){return byPhone.length},open,shut,
 // Everything that is pressed on controller q. Held for most of a second, Options opens this page
 raw(q,b,ax,from='pad'){const was=down[q]||[],l=flat(b,ax);down[q]=l;if(closing&&!Object.values(down).some(l=>l.length))closing=false;if(l.includes(9)!==was.includes(9)){clearTimeout(holdT);if(l.includes(9)&&!on&&tvGames.on)holdT=setTimeout(()=>{if(down[q]?.includes(9))open(true)},850)}
  if(!on)return;if(ask&&!ready){if(!Object.values(down).some(l=>l.length))ready=true;return}for(const i of l)if(!was.includes(i))press(i,from)},
 // The television's own remote, and the two round buttons the first TV app passes on as keys
 key(k){if(!on)return false;const i={up:12,down:13,left:14,right:15}[k],old=window.tvPadOld&&window.tvPadNames?.length;if(i)ask||press(i,'tv');else if(k==='ok'){if(ask&&!old)say('Press a button on the controller for '+ask+'.','ask');else press(0,'tv')}else if(k==='b'&&old)press(1,'tv');else if(k==='back'){if(ask){ask=null;paint();help()}else shut()}return true},
 // From the phone: its controllers, and that Options was held there
 phone(o){if(Array.isArray(o.names))byPhone=o.names.slice(0,2);if(o.set)open(true,byPhone);else if(Array.isArray(o.btn))this.raw('phone',o.btn.filter(i=>Number.isInteger(i)&&i>=0&&i<17).slice(0,17),null,'phone');show()}}
// A way in from the Games page
const go=document.createElement('button');go.type='button';go.id='padSetGo';go.textContent='Change what the buttons do';go.onclick=()=>open(false);$('padHow')?.after(go)
const show=()=>{go.hidden=!pads().length};show();addEventListener('padnames',show)
})()
