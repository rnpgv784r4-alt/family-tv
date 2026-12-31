// Makes an enlarged part of a video or photo look crisper. The graphics chip enlarges it with sharper curves than usual and brings edges out,
// without halos and without lifting noise. It can't add detail that was never recorded. Nothing leaves the TV
(()=>{
const VS='attribute vec2 p;varying vec2 q;void main(){q=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}'
const FS=`precision highp float;varying vec2 q;uniform sampler2D t;uniform vec4 box;uniform vec2 size;uniform float k;
vec3 at(vec2 u){return texture2D(t,clamp(u,box.xy+.5/size,box.xy+box.zw-.5/size)).rgb;}
vec3 curve(vec2 u){vec2 s=u*size,c=floor(s-.5)+.5,f=s-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,m=c+w2/w;vec2 a=(c-1.)/size,b=m/size,d=(c+2.)/size;
 vec3 r=at(vec2(b.x,b.y))*w.x*w.y;float n=w.x*w.y;r+=at(vec2(a.x,b.y))*w0.x*w.y;n+=w0.x*w.y;r+=at(vec2(d.x,b.y))*w3.x*w.y;n+=w3.x*w.y;r+=at(vec2(b.x,a.y))*w.x*w0.y;n+=w.x*w0.y;r+=at(vec2(b.x,d.y))*w.x*w3.y;n+=w.x*w3.y;return r/n;}
void main(){vec2 u=box.xy+q*box.zw,o=1.1/size;vec3 c=curve(u),n=at(u-vec2(0,o.y)),s=at(u+vec2(0,o.y)),e=at(u+vec2(o.x,0)),w=at(u-vec2(o.x,0)),lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));vec3 g=vec3(.3,.59,.11);float d=dot(hi-lo,g);
 vec3 r=c+(c-(n+s+e+w)*.25)*k*smoothstep(.012,.07,d);gl_FragColor=vec4(clamp(r,lo-.012,hi+.012),1.);}`
// "Make it crisper" for a video: flat places are smoothed, which takes away blocks and speckles, and edges are brought out twice as wide and stronger
const STRONG=FS.slice(0,FS.indexOf('void main()'))+`void main(){vec2 u=box.xy+q*box.zw,o=1.1/size,z=2.3/size,m=.9/size;vec3 g=vec3(.3,.59,.11);vec3 c=curve(u),n=at(u-vec2(0,o.y)),s=at(u+vec2(0,o.y)),e=at(u+vec2(o.x,0)),w=at(u-vec2(o.x,0)),lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));
 vec3 b=(at(u+m)+at(u-m)+at(u+vec2(m.x,-m.y))+at(u+vec2(-m.x,m.y)))*.25,f=(at(u-vec2(0,z.y))+at(u+vec2(0,z.y))+at(u+vec2(z.x,0))+at(u-vec2(z.x,0)))*.25;float d=dot(hi-lo,g),t=smoothstep(.03,.11,d);
 vec3 r=mix(b,c,t)+((c-(n+s+e+w)*.25)*k*1.4+(b-f)*k*.6)*t;gl_FragColor=vec4(clamp(r,lo-.01,hi+.01),1.);}`
let off=false
// Answers a function that paints part (x,y,w,h in dots) of a picture onto the canvas, or null when this device can't
function crisp(c,strong){
 if(off)return null;let gl;try{gl=c.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:!!strong,powerPreference:'low-power'})}catch{}if(!gl)return null
 const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);return x},p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,strong?STRONG:FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return null
 gl.useProgram(p);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const l=gl.getAttribLocation(p,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0)
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
 const u=n=>gl.getUniformLocation(p,n),B=u('box'),S=u('size'),K=u('k'),most=gl.getParameter(gl.MAX_TEXTURE_SIZE);let had=null,looked=0
 const paint=(el,W,H,x,y,w,h,same)=>{if(gl.isContextLost()||W>most||H>most)return false;gl.viewport(0,0,c.width,c.height);if(!same||had!==el){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,el);had=same?el:null}
  const big=c.width/w;gl.uniform4f(B,x/W,y/H,w/W,h/H);gl.uniform2f(S,W,H);gl.uniform1f(K,Math.max(0,Math.min(.75,(big-.8)*.42)));gl.drawArrays(gl.TRIANGLES,0,3);return looked>4||++looked&&!gl.getError()}
 return paint
}
// One part of a photo or video at the wanted size, or null when it isn't enlarged enough to matter or this device can't. One canvas serves them all
let pad=null,brush=null,pad2=null,brush2=null
const ready=()=>{if(!pad&&!off){pad=document.createElement('canvas');pad.width=pad.height=16;brush=crisp(pad);if(!brush)off=true}return !!brush&&!off}
function crispPart(el,x,y,w,h,W,H,strong){W=Math.round(W);H=Math.round(H);
 if(strong&&!off&&W/w>=1.02){if(!pad2){pad2=document.createElement('canvas');brush2=crisp(pad2,true)}if(brush2){if(pad2.width!==W)pad2.width=W;if(pad2.height!==H)pad2.height=H;try{if(brush2(el,el.naturalWidth||el.videoWidth,el.naturalHeight||el.videoHeight,x,y,w,h,false))return pad2}catch{}brush2=null}}
 if(off||W/w<1.12||!ready())return null;if(pad.width!==W)pad.width=W;if(pad.height!==H)pad.height=H;try{if(brush(el,el.naturalWidth||el.videoWidth,el.naturalHeight||el.videoHeight,x,y,w,h,false))return pad}catch{}off=true;return null}
setTimeout(ready,3500)
window.crisp=crisp;window.crispPart=crispPart;Object.defineProperty(crisp,'off',{get:()=>off,set:x=>off=!!x})
})()
