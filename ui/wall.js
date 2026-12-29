// Works out how to fill the screen with pictures of different shapes. Pure arithmetic, no page access.
// a = width divided by height. Photos stand in columns, and a column can hold up to 3 on top of each other.
// Returns {full, tiles:[{who:-1 for the main picture or a number in others, x,y,w,h}]} in percent of the screen.
(root=>{
function wallPlan(main,others,target,movie=false,edge=false){
 const alone={full:false,tiles:[{who:-1,x:0,y:0,w:100,h:100,whole:true}]}
 if(!main||target<1.15)return alone
 const off=Math.log(main/target),limit=movie?.13:.2
 let best=Math.abs(off)<=limit?{cost:Math.abs(off)*10*(movie?.2:1),cols:[[-1]]}:null
 const shape=i=>i<0?main:others[i].a,wide=c=>1/c.reduce((s,i)=>s+1/shape(i),0)
 const room=movie?target-main:target
 // Tall pictures look squeezed in a row, so a square one goes beside them whenever there is one
 const tall=i=>shape(i)<.88,square=i=>shape(i)>=.88&&shape(i)<1.2
 function squeeze(picks){
  const all=[-1,...picks],t=all.filter(tall).length
  return (t&&!all.some(square)?.6:0)+(all.some(square)&&!t?.25:0)+Math.max(0,t-2)*.5
 }
 function judge(cols,picks){
  const all=cols.reduce((s,c)=>s+wide(c),0)
  const miss=Math.abs(Math.log((movie?all-main:all)/room))
  if(!(miss<=.2))return
  let cost=miss*10+.22*Math.max(0,picks.length-1)
  for(const i of picks)cost+=.03*i+(others[i].used?2.4:0)+(others[i].met?Math.min(2.1,.9+.3*others[i].met):0)+(others[i].a>=1.2?.5:0)+[0,.6,1.6][others[i].away||0]
  for(const c of cols)cost+=(c.length-1)*.18
  cost+=squeeze(picks)
  if(!best||cost<best.cost)best={cost,cols:cols.map(c=>[...c])}
 }
 function grow(cols,picks,from){
  if(picks.length)judge(cols,picks)
  if(picks.length>=4)return
  for(let i=from;i<others.length;i++){
   if(!others[i].a)continue
   for(let c=movie?1:0;c<cols.length;c++)if(cols[c].length<(movie?3:2)){cols[c].push(i);picks.push(i);grow(cols,picks,i+1);picks.pop();cols[c].pop()}
   if(cols.length<4){cols.push([i]);picks.push(i);grow(cols,picks,i+1);picks.pop();cols.pop()}
  }
 }
 if(!movie||room>.25)grow([[-1]],[],0)
 if(!best)return alone
 let cols=best.cols
 if(movie&&!edge&&cols.length>2){const [m,...rest]=cols,half=rest.length>>1;cols=[...rest.slice(0,half),m,...rest.slice(half)]}
 const all=cols.reduce((s,c)=>s+wide(c),0),tiles=[];let x=0
 for(const c of cols){
  const own=wide(c),w=cols.length===1?100:movie?(c[0]===-1?main/target*100:own/(all-main)*room/target*100):own/all*100;let y=0
  for(const i of c){const h=100*own/shape(i);tiles.push({who:i,x,y,w,h});y+=h}
  x+=w
 }
 return {full:true,tiles}
}
// A wide photo gets the whole screen. If its shape doesn't match, it is a little bigger than the screen and drifts, so all of it is seen
// Returns null for tall and square photos, or {w,h} in percent of the screen
root.soloPlan=(a,target)=>!a||target<1.15||a<1.2?null:a<target?{w:100,h:Math.min(150,100*target/a)}:{w:Math.min(260,100*a/target),h:100}
root.wallPlan=wallPlan
})(typeof module==='object'&&module.exports?module.exports:window)
