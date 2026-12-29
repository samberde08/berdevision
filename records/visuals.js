// What the two big screens show while no record is playing: four moving pictures that follow the radio.
import * as T from 'three';
const FS=`precision highp float;varying vec2 u;uniform sampler2D uCov,uBird,uImg;uniform float t,b,k,mx;uniform int A,B;uniform vec3 c1,c2;uniform float cells;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float pul(){return k*exp(-3.2*fract(b));}
// a corridor papered with every album cover
vec3 v0(vec2 p){float ro=.25*sin(t*.13);p=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*p;vec2 a=abs(p);float r=max(a.x,a.y)+1e-3,o=a.x>a.y?p.y:p.x,w=a.x>a.y?(p.x>0.?0.:1.):(p.y>0.?2.:3.);float d=.9/r+t*.55+.06*pul();vec2 q=vec2(o/r+1.,d);vec2 id=floor(q),f=fract(q);if(w==0.||w==3.)f.x=1.-f.x;float n=floor(h21(id+w*17.)*cells);vec2 c=vec2(mod(n,6.),floor(n/6.));
 float lod=clamp(log2(.5/r),0.,5.);vec3 x=textureLod(uCov,(c+.02+f*.96)/6.,lod).rgb;float e=step(.03,f.x)*step(f.x,.97)*step(.03,f.y)*step(f.y,.97);float lit=.35+.65*step(.55,h21(id+w*3.1+floor(b)));return x*e*mix(1.,lit*1.5,k)*smoothstep(.04,.5,r);}
// a film still folded into itself
vec3 v1(vec2 p){float r=length(p),a=atan(p.y,p.x)+t*.05,s=6.2831853/6.;a=abs(mod(a,s)-s*.5);r*=1.-.08*pul();vec2 q=vec2(cos(a),sin(a))*r;vec2 uv=vec2(.5+.07*sin(t*.11),.5+.07*cos(t*.09))+q*vec2(.30,.5)*.72*(.8+.2*sin(t*.17));float sp=.004+.012*pul();vec3 x=vec3(texture2D(uImg,uv+vec2(sp,0.)).r,texture2D(uImg,uv).g,texture2D(uImg,uv-vec2(sp,0.)).b);return pow(x,vec3(1.15))*1.35;}
// the bird in printed dots
vec3 v2(vec2 p){float n=44.;vec2 g=(p*.5+.5)*n,i=floor(g),f=fract(g)-.5;vec2 c=(i+.5)/n*2.-1.;float bd=texture2D(uBird,vec2(c.x*.5+.5,.5-c.y*.99)*1.).r;if(abs(c.y)>.5)bd=0.;float w=fbm(c*2.2+vec2(t*.22,-t*.16));float ring=exp(-abs(length(c)-fract(b*.5)*2.)*9.)*k;float v=bd*(.75+.35*pul()+.25*w)+(1.-bd)*(.42*smoothstep(.42,.75,w)+.35*ring);float d=length(f);return vec3(1.,.985,.96)*smoothstep(.06,-.02,d-.52*sqrt(clamp(v,0.,1.)));}
// slow liquid light
vec3 v3(vec2 p){p*=1.15;vec2 q=vec2(fbm(p+t*.09),fbm(p+vec2(5.2,1.3)-t*.07));vec2 r=vec2(fbm(p+2.6*q+vec2(1.7,9.2)+.12*t),fbm(p+2.6*q+vec2(8.3,2.8)-.1*t));float f=fbm(p+2.8*r);float e=pow(abs(sin(f*9.+t*.4)),14.);vec3 c=mix(c1*.05,c1,smoothstep(.25,.75,f));c=mix(c,c2,smoothstep(.35,.95,length(r)*.8));return c*(.55+.5*pul())*f*1.7+vec3(1.,.97,.93)*e*.55*smoothstep(.45,.8,f);}
vec3 pick(int m,vec2 p){return m==0?v0(p):m==1?v1(p):m==2?v2(p):v3(p);}
void main(){vec2 p=u*2.-1.;vec3 a=pick(A,p);if(mx>0.){float w=smoothstep(0.,.25,mx*1.25-ns(u*7.));a=mix(a,pick(B,p),w);}gl_FragColor=vec4(a,1.);}`;
export function visuals({R,covers,bird,cvs,small}){
 const n=covers.length,atlas=cvs(1152,1152,g=>{for(let i=0;i<n&&i<36;i++)g.drawImage(covers[i].image,(i%6)*192,(5-Math.floor(i/6))*192,192,192)});
 const bt=cvs(256,256,g=>{g.fillStyle='#000';g.fillRect(0,0,256,256);g.filter='blur(1.2px)';bird(g,18,72,220,'#fff')});bt.flipY=false;bt.colorSpace=T.NoColorSpace;bt.needsUpdate=true;
 const U={u0:{},uCov:{value:atlas},uBird:{value:bt},uImg:{value:atlas},t:{value:0},b:{value:0},k:{value:0},mx:{value:0},A:{value:0},B:{value:1},c1:{value:new T.Color(.9,.25,.1)},c2:{value:new T.Color(.1,.25,.9)},cells:{value:Math.min(36,n)}};delete U.u0;
 const S=new T.Scene(),C=new T.OrthographicCamera(-1,1,1,-1,0,1),q=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS,depthTest:false,depthWrite:false,toneMapped:false}));q.frustumCulled=false;S.add(q);
 const z=small?448:720,rt=new T.WebGLRenderTarget(z,z,{type:T.HalfFloatType,depthBuffer:false});
 // stills from the personal films, one at a time
 const IM=['p-monarch','p-eye','p-sun','p-cloud'].map(k=>({k})),L=new T.TextureLoader();let im=0;const need=i=>{const m=IM[i];if(m.t)return m;m.t=atlas;L.load(`room/${m.k}.jpg`,x=>{x.colorSpace=T.SRGBColorSpace;x.wrapS=x.wrapT=T.MirroredRepeatWrapping;m.t=x;const c=document.createElement('canvas');c.width=c.height=1;const g=c.getContext('2d');g.drawImage(x.image,0,0,1,1);const d=g.getImageData(0,0,1,1).data;m.c=new T.Color(d[0]/255,d[1]/255,d[2]/255)});return m};need(0);
 const PAL=[[[.95,.42,.12],[.25,.10,.55]],[[.1,.55,.95],[.75,.1,.7]],[[.9,.06,.1],[.25,.02,.4]],[[.85,.25,.45],[.35,.15,.8]],[[.1,.45,.5],[.1,.15,.5]]];
 const ORD=[2,0,1,3],HOLD=15;let s=0,at=0,col=new T.Color(1,1,1),f=0;
 return{tex:rt.texture,set:i=>{s=i;at=-99},get now(){return ORD[s%4]},
  draw(t,beat,k,st,cov){if(at===0)at=t;if(at===-99){at=t}const e=t-at;U.t.value=t;U.b.value=beat;U.k.value=k;const p=PAL[Math.max(0,st)%5];U.c1.value.setRGB(...p[0]);U.c2.value.setRGB(...p[1]);
   if(e>HOLD+1.4){s++;at=t;U.mx.value=0;if(ORD[s%4]===1)im=im;if(ORD[(s+3)%4]===1)im=(im+1)%4}U.A.value=ORD[s%4];U.B.value=ORD[(s+1)%4];U.mx.value=Math.max(0,Math.min(1,(t-at-HOLD)/1.4));U.uImg.value=need(im).t;
   const m=ORD[s%4];col.copy(m===0?cov:m===1?IM[im].c||cov:m===2?new T.Color(1,.96,.9):U.c1.value);
   if(!small||f++%2===0){const o=R.getRenderTarget();R.setRenderTarget(rt);R.render(S,C);R.setRenderTarget(o)}return col}}}
