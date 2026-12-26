// Keeps the movement even. It draws on every screen refresh while the tablet keeps up.
// If the tablet falls behind for 4 seconds, it first draws a slightly softer picture,
// then settles at a steady every-other-refresh, which looks smoother than an uneven mix.
export class Pace{
 detail=1;half=false;changed=false;last=0;sum=0;count=0;slow=0
 due(now){
  const gap=now-this.last;this.changed=false
  if(this.half&&gap<28)return false
  this.last=now
  if(gap>400||gap<=0){this.sum=this.count=0;return true} // just opened, paused or hidden
  this.sum+=gap;this.count++
  if(this.sum>=2000){
   const mean=this.sum/this.count;this.sum=this.count=0
   this.slow=mean>(this.half?40:20)?this.slow+1:0
   if(this.slow<2)return true // one slow spell, such as opening a picture, doesn't count
   this.slow=1
   if(this.detail>.6){this.detail=this.detail>.9?.8:.6;this.changed=true}
   else this.half=true
  }
  return true
 }
}
