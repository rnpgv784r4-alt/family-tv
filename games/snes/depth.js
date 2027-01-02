// The 3D look for Super Nintendo games: the layers a game draws anyway stand one behind the other, thick like cardboard, and shift when the phone is tilted. Everything is drawn here on the graphics chip
window.depthPicture=cv=>{
 const NAMES=7,W=256,H=240;let c=null,g=null,u={},tex=null,on=false,bad=false,x=0,y=0,tx=0,ty=0,lastTilt=0,power=1,run=0,lx=0,t0=performance.now()
 const VS='attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'
 // The part that is played on stands still. Everything behind it lies deep in a box whose inside walls can be seen, everything solid has thick, lit edges, and the light moves with the phone
 const FS=`precision highp float;varying vec2 v;uniform sampler2D s;uniform vec2 tilt;uniform float h,power;
 vec4 at(float k,vec2 q){q.x=clamp(q.x,.001,.999);q.y=clamp(q.y,.002,.998);return texture2D(s,vec2(q.x,(k*240.+floor(q.y*h)+.5)/1680.));}
 // Where the eye's line meets depth z: farther things look smaller and slide with the phone, the playing field (0) stays put
 vec2 see(float z){return (v-.5)*(1.-z*.05*power)+.5-tilt*z;}
 float solid(vec2 q){return max(at(3.,q).a,max(at(5.,q).a,at(4.,q).a));}
 vec3 far(float k,vec2 q,float b){vec3 c=at(k,q).rgb;if(b<=0.)return c;vec4 a=at(k,q+vec2(b,0.)),d=at(k,q-vec2(b,0.)),e=at(k,q+vec2(0.,b)),f=at(k,q-vec2(0.,b));return (c*2.+mix(c,a.rgb,a.a)+mix(c,d.rgb,d.a)+mix(c,e.rgb,e.a)+mix(c,f.rgb,f.a))/6.;}
 void main(){
  vec4 c=vec4(0.);float z=0.;bool hit=false;vec2 px=vec2(1./256.,1./h);
  c=at(6.,v);if(c.a>.5){gl_FragColor=vec4(c.rgb,1.);return;}
  if(at(6.,v-px*1.5).a>.5){hit=false;z=9.;}
  // Front to back through the solid things: pieces in front, figures, ground
  for(int i=0;i<3;i++){float k=i==0?5.:i==1?4.:3.,zi=i==0?.05:i==1?.10:0.,thick=(i==1?.16:.42)*power;
   for(int j=0;j<12;j++){float d=zi-thick*float(j)/11.;vec2 q=see(d);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;c=at(k,q);
    if(c.a>.5){if(j>0){/* The side has the color of the thing itself, not of its thin dark outline */float e=float(j)/11.;vec2 n=q-v;n/=max(length(n),.0001);vec3 m=c.rgb;for(int y=1;y<4;y++){vec4 w=at(k,q+n*px*float(y)*1.7);if(w.a>.5)m=max(m,w.rgb);}c.rgb=m*(.60-.30*e);}
     else{/* A thin light on the edge that faces the light, a darker one on the other side */vec2 l=normalize(vec2(-.5,-.8)+tilt*9.)*px*1.2;if(at(k,q+l).a<.5)c.rgb=min(vec3(1.),c.rgb*1.28+.10);else if(at(k,q-l).a<.5)c.rgb*=.80;}
     hit=true;z=d;break;}}
   if(hit)break;}
  if(!hit){
   float Z2=-1.15,Z1=-1.7,Z0=-2.3;vec2 q=see(Z2);vec2 o=abs(q-.5);bool in2=max(o.x,o.y)<.5;
   if(in2&&at(2.,q).a>.5){c.rgb=far(2.,q,.0022*power);z=Z2;}
   else{q=see(Z1);o=abs(q-.5);if(max(o.x,o.y)<.5&&at(1.,q).a>.5){c.rgb=far(1.,q,.003*power);z=Z1;}
    else{q=see(Z0);o=abs(q-.5);if(max(o.x,o.y)<.5){c.rgb=at(0.,q).rgb;z=Z0;}
     else{/* The inside wall of the box: what stands at the edge, drawn out into the depth and darker the deeper it goes */
      float zz=Z0;for(int j=1;j<=10;j++){float d=Z0*float(j)/10.;vec2 r=see(d);if(r.x<0.||r.x>1.||r.y<0.||r.y>1.){zz=d;break;}}
      vec2 r=clamp(see(zz),.004,.996);vec4 w=at(2.,r);if(w.a<.5)w=at(0.,r);float side=(r.x<.01||r.x>.99)?.78:(r.y<.5?1.05:.62);c.rgb=w.rgb*side*(1.+zz*.18);z=zz;}}}
   // Haze far away, and the shadow of what stands in front
   c.rgb=mix(c.rgb,vec3(dot(c.rgb,vec3(.3,.5,.2)))*.6+c.rgb*.5+.05,clamp(-z*.10,0.,.22)*power);
   vec2 g=see(z*.55)+vec2(-.014,-.022)*power-tilt*.5;float a=0.;a+=solid(g)+solid(g+vec2(.007,.004))+solid(g+vec2(-.007,.004))+solid(g+vec2(0.,-.009));c.rgb*=1.-.13*a*min(1.,power);
  }
  else if(z<=.02){/* Figures throw a small shadow on the ground behind them */vec2 g=v+vec2(-.008,-.010)-tilt*.25;if(at(4.,v).a<.5&&at(4.,g).a>.5)c.rgb*=.72;}
  gl_FragColor=vec4(c.rgb,1.);}`
 function make(){c=document.createElement('canvas');c.className='deep';c.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:3;display:none';g=c.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!g)throw 0
  const sh=(t,q)=>{const o=g.createShader(t);g.shaderSource(o,q);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));return o},p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,VS));g.attachShader(p,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('link');g.useProgram(p)
  const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const a=g.getAttribLocation(p,'p');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0)
  for(const n of ['tilt','h','power'])u[n]=g.getUniformLocation(p,n);tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);for(const [k,w] of [[g.TEXTURE_MIN_FILTER,g.NEAREST],[g.TEXTURE_MAG_FILTER,g.NEAREST],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,w)
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,W,H*NAMES,0,g.RGBA,g.UNSIGNED_BYTE,null);cv.after(c)}
 return {get on(){return on&&!bad},get bad(){return bad},
  /* 1 is soft, 2 is strong */set(v){on=!!v;power=v===2?1.7:1;if(!on&&c)c.style.display='none'},
  // The view leans a little into the way the player runs
  run(d){run=d},
  // Where the phone leans, from -1 to 1. Without that it sways a little by itself
  tilt(a,b){tx=Math.max(-1,Math.min(1,a));ty=Math.max(-1,Math.min(1,b));lastTilt=performance.now()},
  draw(sheets,h){if(!on||bad)return false;try{if(!c)make();const r=c.getBoundingClientRect(),q=Math.min(2,devicePixelRatio||1),w=Math.round(Math.max(256,Math.min(1280,r.width*q)))||804,k=Math.round(Math.max(224,Math.min(1120,r.height*q)))||676;if(c.width!==w||c.height!==k){c.width=w;c.height=k;g.viewport(0,0,w,k)}
   const now=performance.now();if(now-lastTilt>1500){const s=(now-t0)/1000;tx=Math.sin(s*.9)*.55;ty=Math.sin(s*.63)*.25}lx+=(run*.55-lx)*.035;x+=(tx-x)*.18;y+=(ty-y)*.18
   g.texSubImage2D(g.TEXTURE_2D,0,0,0,W,H*NAMES,g.RGBA,g.UNSIGNED_BYTE,sheets);g.uniform2f(u.tilt,(x+lx)*.055*power,y*.045*power);g.uniform1f(u.power,power);g.uniform1f(u.h,h);g.drawArrays(g.TRIANGLES,0,3);if(c.style.display!=='block')c.style.display='block';return true}catch(e){bad=true;console.warn('3D',e);if(c)c.style.display='none';return false}},
  flat(){if(c)c.style.display='none'},end(){g?.getExtension('WEBGL_lose_context')?.loseContext();c?.remove();c=g=null}}
}
