// Rounds the steps along slanted edges in old games, on the graphics chip, while they run. The idea is Hyllian's xBR: find out in which direction an edge runs by comparing the dots around each corner. This is a version of its own, in two passes, so a television keeps up: the first looks for edges once per dot of the game, the second only draws.
// Everything stays on this screen. If the chip can't do it, the plain picture stays
window.smoothPicture=plain=>{
 const V='attribute vec2 p;varying vec2 t;void main(){t=p*.5+.5;gl_Position=vec4(p,0.,1.);}'
 // Each channel tells about one corner: 1 there is an edge, 2 it is a flat one, 4 a steep one, 8 the color comes from the side and not from above or below
 const FIND=`precision highp float;varying vec2 t;uniform sampler2D s;uniform vec2 z;
float d(vec3 a,vec3 b){vec3 c=abs(a-b);return dot(c,vec3(.35,.45,.3));}
bool e(vec3 a,vec3 b){return d(a,b)<.055;}
vec3 c0;vec3 P(float x,float y){return texture2D(s,(c0.xy+vec2(x,y))/z).rgb;}
float corner(float h,float v){
 vec3 E=P(0.,0.),F=P(h,0.),H=P(0.,v);if(e(E,F)||e(E,H))return 0.;
 vec3 I=P(h,v),B=P(0.,-v),D=P(-h,0.),C=P(h,-v),G=P(-h,v),F4=P(2.*h,0.),H5=P(0.,2.*v),I4=P(2.*h,v),I5=P(h,2.*v);
 float one=d(E,C)+d(E,G)+d(I,F4)+d(I,H5)+4.*d(H,F),two=d(H,D)+d(H,I5)+d(F,I4)+d(F,B)+4.*d(E,I);if(one>=two)return 0.;
 if(!(!e(F,B)&&!e(F,C)||!e(H,D)&&!e(H,G)||e(E,I)&&(!e(F,F4)&&!e(F,I4)||!e(H,H5)&&!e(H,I5))||e(E,G)||e(E,C)))return 0.;
 float k=1.,a=d(F,G),b=d(H,C);if(2.*a<=b&&!e(E,G)&&!e(D,G))k+=2.;if(a>=2.*b&&!e(E,C)&&!e(B,C))k+=4.;if(d(E,F)<=d(E,H))k+=8.;return k;}
void main(){c0=vec3(floor(t*z)+.5,0.);gl_FragColor=vec4(corner(1.,1.),corner(-1.,1.),corner(-1.,-1.),corner(1.,-1.))/255.;}`
 const DRAW=`precision highp float;varying vec2 t;uniform sampler2D s,m;uniform vec2 z,o;
vec3 mixin(vec3 now,float k,vec2 q,vec2 at,float h,float v,vec2 w){if(k<.5)return now;float side=step(7.5,k);k-=side*8.;float up=step(3.5,k);k-=up*4.;float flat_=step(1.5,k);
 float aa=(w.x+w.y)*.5,c=smoothstep(1.5-aa,1.5+aa,q.x+q.y);if(flat_>.5)c=max(c,smoothstep(1.-aa,1.+aa,q.y+.5*q.x));if(up>.5)c=max(c,smoothstep(1.-aa,1.+aa,q.x+.5*q.y));
 if(c<=0.)return now;return mix(now,texture2D(s,(at+(side>.5?vec2(h,0.):vec2(0.,v)))/z).rgb,c);}
void main(){vec2 p=vec2(t.x,1.-t.y)*z,c=floor(p)+.5,f=fract(p),w=z/o;
 // Dots keep clear edges, only softened over one dot of the screen
 vec3 col=texture2D(s,c/z).rgb;vec4 k=floor(texture2D(m,c/z)*255.+.5);
 vec2 g=clamp((abs(f-.5)-.5)/w+.5,0.,.5);vec2 n=sign(f-.5);if(k.r+k.g+k.b+k.a<.5){col=mix(col,texture2D(s,(c+vec2(n.x,0.))/z).rgb,g.x);col=mix(col,texture2D(s,(c+vec2(0.,n.y))/z).rgb,g.y);}
 col=mixin(col,k.r,f,c,1.,1.,w);col=mixin(col,k.g,vec2(1.-f.x,f.y),c,-1.,1.,w);col=mixin(col,k.b,1.-f,c,-1.,-1.,w);col=mixin(col,k.a,vec2(f.x,1.-f.y),c,1.,-1.,w);
 gl_FragColor=vec4(col,1.);}`
 let cv=null,g=null,find,draw,src,map,buf,w0=0,h0=0,on=false
 function start(){
  cv=document.createElement('canvas');cv.className='smooth';g=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});if(!g)return false
  if(!g.getShaderPrecisionFormat(g.FRAGMENT_SHADER,g.HIGH_FLOAT)?.precision)return false
  const make=f=>{const p=g.createProgram();for(const [k,c] of [[g.VERTEX_SHADER,V],[g.FRAGMENT_SHADER,f]]){const s=g.createShader(k);g.shaderSource(s,c);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(p,s)}g.bindAttribLocation(p,0,'p');g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('link');const u={};for(const n of ['s','m','z','o'])u[n]=g.getUniformLocation(p,n);return {p,u}}
  find=make(FIND);draw=make(DRAW);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0)
  const tex=()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(const [k,v] of [[g.TEXTURE_MIN_FILTER,g.NEAREST],[g.TEXTURE_MAG_FILTER,g.NEAREST],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);return t}
  src=tex();map=tex();buf=g.createFramebuffer();cv.addEventListener('webglcontextlost',()=>{off();g=null});plain.after(cv);size();addEventListener('resize',size);return true
 }
 function size(){if(!cv)return;const k=Math.min(devicePixelRatio||1,1536/innerWidth);cv.width=Math.max(1,Math.round(innerWidth*k));cv.height=Math.max(1,Math.round(innerHeight*k))}
 // Is this screen fast enough? Two seconds with the smooth picture; if it refreshed less than 50 times a second, two seconds without. Only when that is clearly faster does the plain picture stay, for as long as this game runs
 let beat=0,n=0,from=0,with_=0,step='';const count=t=>{beat=requestAnimationFrame(count);if(document.hidden||!from||t-from>4000){from=t;n=0;return}n++;if(t-from<2000)return;const rate=n*1000/(t-from);from=t;n=0
   if(step==='settle')step='smooth';else if(step==='smooth'){if(rate<50){with_=rate;step='rest';hide(true)}}else if(step==='rest')step='plain';else if(step==='plain'){if(rate>with_*1.2){slow=true;off()}else{step='fine';hide(false);cancelAnimationFrame(beat)}}}
 let slow=false,resting=false;const hide=x=>{resting=x;cv.style.display=x?'none':'';if(x)plain.style.visibility=''}
 const off=()=>{on=false;cancelAnimationFrame(beat);if(cv)cv.style.display='none';plain.style.visibility=''}
 return {
  get on(){return on},get slow(){return slow},
  set(x){if(!x)return off();try{if(!cv&&!start()){cv?.remove();return}if(!g||slow)return;on=true;hide(false);from=0;step='settle';cancelAnimationFrame(beat);beat=requestAnimationFrame(count)}catch(e){console.warn('smooth',e);off();g=null}},
  // data: the game's dots, four bytes each
  draw(data,w,h){if(!on||!g||resting)return;
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,src);if(w!==w0||h!==h0){g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,data);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,map);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);g.bindFramebuffer(g.FRAMEBUFFER,buf);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,map,0);w0=w;h0=h}else g.texSubImage2D(g.TEXTURE_2D,0,0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,data)
   g.useProgram(find.p);g.bindFramebuffer(g.FRAMEBUFFER,buf);g.viewport(0,0,w,h);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,null);g.uniform1i(find.u.s,0);g.uniform2f(find.u.z,w,h);g.drawArrays(g.TRIANGLES,0,3)
   g.useProgram(draw.p);g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,cv.width,cv.height);g.bindTexture(g.TEXTURE_2D,map);g.uniform1i(draw.u.s,0);g.uniform1i(draw.u.m,1);g.uniform2f(draw.u.z,w,h);g.uniform2f(draw.u.o,cv.width,cv.height);g.drawArrays(g.TRIANGLES,0,3)
   if(plain.style.visibility!=='hidden')plain.style.visibility='hidden';if(cv.style.left!==plain.style.left||cv.style.width!==plain.style.width){cv.style.left=plain.style.left;cv.style.width=plain.style.width}},
  end(){off();try{g?.getExtension('WEBGL_lose_context')?.loseContext()}catch{}g=null}
 }
}
