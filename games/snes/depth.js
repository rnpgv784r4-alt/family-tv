// The 3D look for Super Nintendo games: the layers a game draws anyway stand one behind the other, thick like cardboard, and shift when the phone is tilted. Everything is drawn here on the graphics chip
window.depthPicture=cv=>{
 const NAMES=7,W=256,H=240;let c=null,g=null,u={},tex=null,on=false,bad=false,x=0,y=0,tx=0,ty=0,lastTilt=0,t0=performance.now()
 const VS='attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'
 // From the front to the back: the first thing that isn't see-through is what's seen. Behind each front there are a few darker slices, which make the edge
 const FS=`precision highp float;varying vec2 v;uniform sampler2D s;uniform vec2 tilt;uniform float h;
 vec4 at(float k,vec2 q){q.x=clamp(q.x,.001,.999);q.y=clamp(q.y,.002,.998);return texture2D(s,vec2(q.x,(k*240.+floor(q.y*h)+.5)/1680.));}
 vec2 see(float z){return (v-.5)*(.945-z*.05)+.5-tilt*z;}
 void main(){
  float Z[7];Z[0]=-1.5;Z[1]=-1.2;Z[2]=-.85;Z[3]=0.;Z[4]=.12;Z[5]=.3;Z[6]=.62;
  vec4 c=vec4(0.);float z=0.;int hit=0;
  for(int i=6;i>=1;i--){float k=float(i),thick=i==3||i==5?.2:i==4?.09:i==6?.05:.0;float zi=i==6?Z[6]:i==5?Z[5]:i==4?Z[4]:i==3?Z[3]:i==2?Z[2]:Z[1];
   for(int j=0;j<6;j++){float d=zi-thick*float(j)/5.;/* The score line stays where it is */c=at(k,i==6?v-tilt*(.12-d*.1)*.6:see(d));if(c.a>.5){if(j>0)c.rgb*=.62-.04*float(j);z=d;hit=i;break;}if(thick==0.)break;}
   if(hit>0)break;}
  if(hit==0){c=at(0.,see(-1.5));z=-1.5;}
  // What stands in front throws a soft shadow on what is behind
  if(z<-.3){vec2 q=see(z)+vec2(-.012,-.02)+tilt*.25;float a=0.;a+=at(3.,q).a+at(4.,q).a+at(5.,q).a;a+=at(3.,q+vec2(.006,.006)).a+at(4.,q+vec2(.006,.006)).a;c.rgb*=1.-.3*min(a,2.)*.5;}
  gl_FragColor=vec4(c.rgb,1.);}`
 function make(){c=document.createElement('canvas');c.className='deep';c.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:3;display:none';g=c.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!g)throw 0
  const sh=(t,q)=>{const o=g.createShader(t);g.shaderSource(o,q);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));return o},p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,VS));g.attachShader(p,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('link');g.useProgram(p)
  const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const a=g.getAttribLocation(p,'p');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0)
  for(const n of ['tilt','h'])u[n]=g.getUniformLocation(p,n);tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);for(const [k,w] of [[g.TEXTURE_MIN_FILTER,g.NEAREST],[g.TEXTURE_MAG_FILTER,g.NEAREST],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,w)
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,W,H*NAMES,0,g.RGBA,g.UNSIGNED_BYTE,null);cv.after(c)}
 return {get on(){return on&&!bad},get bad(){return bad},
  set(v){on=!!v;if(!on&&c)c.style.display='none'},
  // Where the phone leans, from -1 to 1. Without that it sways a little by itself
  tilt(a,b){tx=Math.max(-1,Math.min(1,a));ty=Math.max(-1,Math.min(1,b));lastTilt=performance.now()},
  draw(sheets,h){if(!on||bad)return false;try{if(!c)make();const r=c.getBoundingClientRect(),q=Math.min(2,devicePixelRatio||1),w=Math.round(Math.max(256,Math.min(1280,r.width*q)))||804,k=Math.round(Math.max(224,Math.min(1120,r.height*q)))||676;if(c.width!==w||c.height!==k){c.width=w;c.height=k;g.viewport(0,0,w,k)}
   const now=performance.now();if(now-lastTilt>1500){const s=(now-t0)/1000;tx=Math.sin(s*.9)*.55;ty=Math.sin(s*.63)*.25}x+=(tx-x)*.18;y+=(ty-y)*.18
   g.texSubImage2D(g.TEXTURE_2D,0,0,0,W,H*NAMES,g.RGBA,g.UNSIGNED_BYTE,sheets);g.uniform2f(u.tilt,x*.045,y*.04);g.uniform1f(u.h,h);g.drawArrays(g.TRIANGLES,0,3);if(c.style.display!=='block')c.style.display='block';return true}catch(e){bad=true;console.warn('3D',e);if(c)c.style.display='none';return false}},
  flat(){if(c)c.style.display='none'},end(){g?.getExtension('WEBGL_lose_context')?.loseContext();c?.remove();c=g=null}}
}
