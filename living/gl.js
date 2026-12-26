// Draws the living pictures with the tablet's graphics chip (WebGL 2).
// It copies the few canvas commands the scenes use, so the scene code is the same for both.
// Returns null when WebGL 2 is missing, and the caller then uses an ordinary canvas.
const VS=`#version 300 es
in vec2 p;in vec2 t;in vec4 c;in vec2 m;out vec2 T;out vec4 C;flat out vec2 M;uniform vec2 s;
void main(){T=t;C=c;M=m;gl_Position=vec4(p.x*s.x-1.,1.-p.y*s.y,0,1);}`
// m.x: 0 plain colour, 1 picture, 2 straight fade, 3 round fade, 4 disc. m.y: row in the fade table.
const FS=`#version 300 es
precision highp float;in vec2 T;in vec4 C;flat in vec2 M;out vec4 o;uniform sampler2D pic,fades;
void main(){
 if(M.x<.5){o=C;return;}
 if(M.x<1.5){vec4 q=texture(pic,T);o=vec4(q.rgb*C.r,q.a*C.a);return;}
 if(M.x>3.5){float d=length(T),w=fwidth(d);o=C*(1.-smoothstep(1.-w,1.+w*.5,d));return;}
 vec4 g=texture(fades,vec2(((M.x<2.5?T.x:length(T))*255.+.5)/256.,M.y));
 float a=g.a*C.a;o=vec4(g.rgb*a,a*C.r);
}`
const MAX=6000,SIZE=10,ROWS=64
export function glContext(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,stencil:true,depth:false,powerPreference:'high-performance'})
 if(!gl)return null
 const data=new Float32Array(MAX*SIZE)
 let n=0,textures,fades,rows,bound,size,ok=false
 function shader(type,text){const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(s));return s}
 function init(){
  const prog=gl.createProgram()
  gl.attachShader(prog,shader(gl.VERTEX_SHADER,VS));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,FS))
  ;['p','t','c','m'].forEach((name,i)=>gl.bindAttribLocation(prog,i,name))
  gl.linkProgram(prog);gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
  let at=0;[2,2,4,2].forEach((k,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,k,gl.FLOAT,false,SIZE*4,at);at+=k*4})
  size=gl.getUniformLocation(prog,'s')
  gl.uniform1i(gl.getUniformLocation(prog,'pic'),0);gl.uniform1i(gl.getUniformLocation(prog,'fades'),1)
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  textures=new Map();rows=new Map();bound=null
  gl.activeTexture(gl.TEXTURE1);fades=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,fades)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,ROWS,0,gl.RGBA,gl.UNSIGNED_BYTE,null);wrap(gl.LINEAR,gl.NEAREST)
  gl.activeTexture(gl.TEXTURE0);n=0;ok=true
 }
 function wrap(min,mag=min){
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mag)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 }
 init()
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false})
 canvas.addEventListener('webglcontextrestored',init)
 function flush(){if(n&&ok){gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,n*SIZE);gl.drawArrays(gl.TRIANGLES,0,n)}n=0}
 function picture(img){ // each picture is sent to the graphics chip once and kept there
  if(bound===img)return
  flush();bound=img
  let t=textures.get(img)
  if(t)return gl.bindTexture(gl.TEXTURE_2D,t)
  textures.set(img,t=gl.createTexture());gl.bindTexture(gl.TEXTURE_2D,t)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
  gl.generateMipmap(gl.TEXTURE_2D);wrap(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR)
 }
 function put(x,y,u,v,r,g,b,a,mode,row){
  let k=n++*SIZE
  data[k]=x;data[k+1]=y;data[k+2]=u;data[k+3]=v;data[k+4]=r;data[k+5]=g;data[k+6]=b;data[k+7]=a;data[k+8]=mode;data[k+9]=row
 }
 const room=k=>{if(n+k>MAX)flush()}
 const known=new Map()
 function color(s){
  let c=known.get(s);if(c)return c
  if(s[0]==='#'){
   const h=s.length<6?[...s.slice(1)].map(x=>x+x).join(''):s.slice(1)
   c=[0,2,4,6].map(i=>i<h.length?parseInt(h.slice(i,i+2),16)/255:1)
  }else if(s==='white')c=[1,1,1,1]
  else if(s==='transparent')c=[0,0,0,0]
  else{const q=s.match(/[\d.]+(?:e-?\d+)?/g).map(Number);c=[q[0]/255,q[1]/255,q[2]/255,q[3]??1]}
  if(known.size>800)known.clear()
  known.set(s,c);return c
 }
 function fade(stops){
  const key=stops.join();let row=rows.get(key)
  if(row!==undefined)return row
  flush()
  if(rows.size>=ROWS)rows.clear()
  const i=rows.size,line=new Uint8Array(1024),list=stops.map(([at,c])=>[at,color(c)])
  for(let x=0;x<256;x++){
   const t=x/255;let j=0
   while(j<list.length-1&&t>list[j+1][0])j++
   const [a,c]=list[j],[b,d]=list[Math.min(j+1,list.length-1)],f=b>a?Math.max(0,Math.min(1,(t-a)/(b-a))):0
   for(let k=0;k<4;k++)line[x*4+k]=Math.round(255*(c[k]+(d[k]-c[k])*f))
  }
  gl.activeTexture(gl.TEXTURE1);gl.texSubImage2D(gl.TEXTURE_2D,0,0,i,256,1,gl.RGBA,gl.UNSIGNED_BYTE,line);gl.activeTexture(gl.TEXTURE0)
  rows.set(key,row=(i+.5)/ROWS);return row
 }
 // Current position, turn and size, plus the colour settings saved by save()
 let A=1,B=0,C=0,D=1,E=0,F=0,clipped=false,stack=[]
 let paths=[],path=null,round=null
 const point=(x,y)=>{round=null;if(!path)paths.push(path=[]);path.push(A*x+C*y+E,B*x+D*y+F)}
 const cross=(q,a,b,c)=>(q[b*2]-q[a*2])*(q[c*2+1]-q[a*2+1])-(q[b*2+1]-q[a*2+1])*(q[c*2]-q[a*2])
 function triangles(q){ // cut any simple outline into triangles
  const out=[],k=q.length/2;let area=0,hull=true,sign=0
  for(let i=0;i<k;i++){
   const j=(i+1)%k;area+=q[i*2]*q[j*2+1]-q[j*2]*q[i*2+1]
   const s=Math.sign(cross(q,i,j,(i+2)%k));if(s){if(sign&&s!==sign)hull=false;sign=s}
  }
  if(hull){for(let i=1;i<k-1;i++)out.push(0,i,i+1);return out}
  const left=Array.from({length:k},(_,i)=>i),turn=Math.sign(area)||1
  while(left.length>3){
   let cut=-1
   for(let i=0;i<left.length&&cut<0;i++){
    const a=left[(i+left.length-1)%left.length],b=left[i],c=left[(i+1)%left.length]
    if(cross(q,a,b,c)*turn<=0)continue
    if(left.some(p=>p!==a&&p!==b&&p!==c&&cross(q,a,b,p)*turn>=0&&cross(q,b,c,p)*turn>=0&&cross(q,c,a,p)*turn>=0))continue
    cut=i
   }
   if(cut<0)cut=0
   const l=left.length;out.push(left[(cut+l-1)%l],left[cut],left[(cut+1)%l]);left.splice(cut,1)
  }
  out.push(...left);return out
 }
 function brush(style){ // returns a function that adds one corner in device pixels
  const alpha=ctx.globalAlpha,glow=ctx.globalCompositeOperation==='lighter'?0:1
  if(typeof style==='string'){
   const c=color(style),a=c[3]*alpha
   return (x,y)=>put(x,y,0,0,c[0]*a,c[1]*a,c[2]*a,a*glow,0,0)
  }
  const g=style,row=fade(g.stops),det=A*D-B*C
  return (x,y)=>{
   const dx=x-E,dy=y-F,ux=(D*dx-C*dy)/det,uy=(A*dy-B*dx)/det
   if(g.r)put(x,y,(ux-g.x)/g.r,(uy-g.y)/g.r,glow,0,0,alpha,3,row)
   else put(x,y,((ux-g.x)*g.dx+(uy-g.y)*g.dy)/(g.dx*g.dx+g.dy*g.dy),0,glow,0,0,alpha,2,row)
  }
 }
 function solid(style,shapes){
  const add=brush(style)
  for(const q of shapes){
   if(q.length<6)continue
   const t=triangles(q);room(t.length)
   for(const i of t)add(q[i*2],q[i*2+1])
  }
 }
 function disc(cx,cy,ax,ay,bx,by,style){ // a smooth-edged circle or ellipse
  const c=color(style),a=c[3]*ctx.globalAlpha,glow=ctx.globalCompositeOperation==='lighter'?0:1,e=1.0+1.5/Math.max(.3,Math.min(Math.hypot(ax,ay),Math.hypot(bx,by)))
  room(6)
  for(const [i,j] of [[-e,-e],[e,-e],[e,e],[-e,-e],[e,e],[-e,e]])put(cx+ax*i+bx*j,cy+ay*i+by*j,i,j,c[0]*a,c[1]*a,c[2]*a,a*glow,4,0)
 }
 function gradient(g){g.stops=[];g.addColorStop=(at,c)=>g.stops.push([at,c]);return g}
 const ctx={
  gl,fillStyle:'#000',strokeStyle:'#000',lineWidth:1,lineCap:'butt',lineJoin:'miter',globalAlpha:1,globalCompositeOperation:'source-over',
  get working(){return ok},
  begin(){ // start one picture
   A=D=1;B=C=E=F=0;stack=[];n=0;bound=null;clipped=false;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
   gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(size,2/canvas.width,2/canvas.height)
   gl.disable(gl.STENCIL_TEST);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.STENCIL_BUFFER_BIT)
  },
  flush,
  free(){flush();ok=false;gl.getExtension('WEBGL_lose_context')?.loseContext()},
  save(){stack.push([A,B,C,D,E,F,ctx.fillStyle,ctx.strokeStyle,ctx.lineWidth,ctx.lineCap,ctx.globalAlpha,ctx.globalCompositeOperation,clipped])},
  restore(){
   if(!stack.length)return
   const was=clipped
   ;[A,B,C,D,E,F,ctx.fillStyle,ctx.strokeStyle,ctx.lineWidth,ctx.lineCap,ctx.globalAlpha,ctx.globalCompositeOperation,clipped]=stack.pop()
   if(was&&!clipped){flush();gl.disable(gl.STENCIL_TEST)}
  },
  translate(x,y){E+=A*x+C*y;F+=B*x+D*y},
  scale(x,y){A*=x;B*=x;C*=y;D*=y},
  rotate(r){const c=Math.cos(r),s=Math.sin(r);[A,B,C,D]=[A*c+C*s,B*c+D*s,C*c-A*s,D*c-B*s]},
  createLinearGradient:(x,y,x1,y1)=>gradient({x,y,dx:x1-x,dy:y1-y}),
  createRadialGradient:(x,y,r0,x1,y1,r)=>gradient({x:x1,y:y1,r}),
  beginPath(){paths=[];path=round=null},
  closePath(){if(path)path.closed=true},
  moveTo(x,y){path=null;point(x,y)},
  lineTo:point,
  quadraticCurveTo(x1,y1,x2,y2){
   const [x0,y0]=ctx.here
   for(let i=1;i<=6;i++){const t=i/6,s=1-t;point(s*s*x0+2*s*t*x1+t*t*x2,s*s*y0+2*s*t*y1+t*t*y2)}
  },
  bezierCurveTo(x1,y1,x2,y2,x3,y3){
   const [x0,y0]=ctx.here
   for(let i=1;i<=9;i++){const t=i/9,s=1-t;point(s*s*s*x0+3*s*s*t*x1+3*s*t*t*x2+t*t*t*x3,s*s*s*y0+3*s*s*t*y1+3*s*t*t*y2+t*t*t*y3)}
  },
  get here(){const l=path.length,dx=path[l-2]-E,dy=path[l-1]-F,det=A*D-B*C;return [(D*dx-C*dy)/det,(A*dy-B*dx)/det]},
  arc(x,y,r,from,to){ctx.ellipse(x,y,r,r,0,from,to)},
  ellipse(x,y,rx,ry,turn,from,to){
   const c=Math.cos(turn),s=Math.sin(turn),fresh=!paths.length,span=Math.min(Math.PI*2,to-from),k=Math.max(3,Math.ceil(28*span/6.29))
   for(let i=0;i<=k;i++){const a=from+span*i/k,i1=rx*Math.cos(a),j1=ry*Math.sin(a);point(x+c*i1-s*j1,y+s*i1+c*j1)}
   if(fresh&&span>6.28)round=[A*x+C*y+E,B*x+D*y+F,(A*c+C*s)*rx,(B*c+D*s)*rx,(C*c-A*s)*ry,(D*c-B*s)*ry]
  },
  fill(){if(round&&typeof ctx.fillStyle==='string')disc(...round,ctx.fillStyle);else solid(ctx.fillStyle,paths)},
  stroke(){
   const add=brush(ctx.strokeStyle),width=ctx.lineWidth*Math.sqrt(Math.abs(A*D-B*C))/2,clear=typeof ctx.strokeStyle==='string'&&color(ctx.strokeStyle)[3]*ctx.globalAlpha<.99
   for(const q of paths){
    const k=q.length/2,last=q.closed?k:k-1
    for(let i=0;i<last;i++){
     const j=(i+1)%k,x=q[i*2],y=q[i*2+1],X=q[j*2],Y=q[j*2+1],l=Math.hypot(X-x,Y-y)
     if(!l)continue
     const a=-(Y-y)/l*width,b=(X-x)/l*width
     room(6);add(x+a,y+b);add(x-a,y-b);add(X+a,Y+b);add(X+a,Y+b);add(x-a,y-b);add(X-a,Y-b)
    }
    if(ctx.lineCap==='round'&&!clear&&width>.7)for(let i=0;i<k;i++)disc(q[i*2],q[i*2+1],width,0,0,width,ctx.strokeStyle)
   }
  },
  clip(){
   flush();gl.enable(gl.STENCIL_TEST);gl.clear(gl.STENCIL_BUFFER_BIT);gl.colorMask(false,false,false,false)
   gl.stencilFunc(gl.ALWAYS,1,255);gl.stencilOp(gl.REPLACE,gl.REPLACE,gl.REPLACE);solid('#fff',paths);flush()
   gl.colorMask(true,true,true,true);gl.stencilFunc(gl.EQUAL,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);clipped=true
  },
  fillRect(x,y,w,h){
   const q=[A*x+C*y+E,B*x+D*y+F,A*(x+w)+C*y+E,B*(x+w)+D*y+F,A*(x+w)+C*(y+h)+E,B*(x+w)+D*(y+h)+F,A*x+C*(y+h)+E,B*x+D*(y+h)+F]
   const add=brush(ctx.fillStyle);room(6)
   for(const i of [0,1,2,0,2,3])add(q[i*2],q[i*2+1])
  },
  drawImage(img,...r){
   const W=img.naturalWidth||img.width,H=img.naturalHeight||img.height
   let [sx,sy,sw,sh,x,y,w,h]=r.length>4?r:[0,0,W,H,...r]
   if(w===undefined){w=sw;h=sh}
   picture(img);room(6)
   const a=ctx.globalAlpha,b=ctx.globalCompositeOperation==='lighter'?0:a
   for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    const X=x+w*i,Y=y+h*j;put(A*X+C*Y+E,B*X+D*Y+F,(sx+sw*i)/W,(sy+sh*j)/H,a,a,a,b,1,0)
   }
  }
 }
 return ctx
}
