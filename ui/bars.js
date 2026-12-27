// Finds black bars that are part of a video file, so the TV can trim them. Pure arithmetic on small copies of the picture.
// findBars(pixels,w,h) returns null when the frame can't tell (too dark), or the real picture's box as fractions: {x,y,w,h}
(root=>{
function findBars(d,W,H){
 const lit=(x,y)=>{const i=(y*W+x)*4;return Math.max(d[i],d[i+1],d[i+2])}
 const col=(x,a,b)=>{let n=0,sum=0;for(let y=a;y<b;y++){const q=lit(x,y);sum+=q;if(q>30)n++}return {dark:n<=(b-a)*.02,mean:sum/(b-a)}}
 const row=(y,a,b)=>{let n=0;for(let x=a;x<b;x++)if(lit(x,y)>30)n++;return n<=(b-a)*.02}
 let l=0,r=0,t=0,b=0
 while(l<W/2&&col(l,0,H).dark)l++;if(l>=W/2)return null
 while(r<W/2&&col(W-1-r,0,H).dark)r++;if(r>=W/2)return null
 const whole={x:0,y:0,w:1,h:1}
 if(l<W*.05&&r<W*.05)return whole
 // Real bars match left and right, and the picture starts suddenly. Anything else is just a dark scene
 const sharp=x=>col(x,0,H).mean
 if(Math.abs(l-r)>Math.max(2,W*.015)||Math.min(sharp(Math.min(l+2,W-1)),sharp(Math.max(W-3-r,0)))<34)return null
 while(t<H/2&&row(t,l,W-r))t++;while(b<H/2&&row(H-1-b,l,W-r))b++
 if(t>=H/2||b>=H/2)return null
 if(t<H*.03||b<H*.03)t=b=0
 const e=1;return {x:(l+e)/W,y:t?(t+e)/H:0,w:(W-l-r-2*e)/W,h:t?(H-t-b-2*e)/H:1}
}
const sameBox=(a,b)=>['x','y','w','h'].every(k=>Math.abs(a[k]-b[k])<.02)
root.findBars=findBars;root.sameBox=sameBox
})(typeof module==='object'&&module.exports?module.exports:window)
