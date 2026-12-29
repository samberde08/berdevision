// Album dives by Berdevision: one crate of records and a record player. Units are meters.
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {tracks} from './data.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

import {SHELVES,firstShelf,line} from './albums.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
// one crate: every artist's records in a row, with a tabbed card behind each artist
const ALBUMS=SHELVES.flatMap(s=>s.a.map(a=>({...a,sh:s}))),N=ALBUMS.length;let shelf=firstShelf();const HASH=location.hash.slice(1);
SHELVES.forEach((s,j)=>{s.j=j;s.at=ALBUMS.findIndex(a=>a.sh===s);s.end=s.at+s.a.length-1});const slot=i=>i+.8*ALBUMS[Math.min(N-1,Math.floor(i))].sh.j;
const $=i=>document.getElementById(i),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=t=>{t=clamp(t);return t*t*(3-2*t)},seg=(t,a,b)=>ss((t-a)/(b-a));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=Math.min(innerWidth,innerHeight)<600;

/* ---------- renderer ---------- */
let R;try{R=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})}catch{location.replace('flat.html'+location.hash);throw 0}
$('stage').append(R.domElement);R.domElement.tabIndex=0;R.domElement.setAttribute('aria-label','Album dives. Scroll or use the arrow keys to flip through records, Enter to play.');
R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.12;
const S=new T.Scene(),cam=new T.PerspectiveCamera(44,1,.03,30);S.background=new T.Color(0x0b0b0b);
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}),fx=new EffectComposer(R,rt);
fx.addPass(new RenderPass(S,cam));
const bloom=new UnrealBloomPass(new T.Vector2(4,4),.13,.35,1.0);if(small){const z=bloom.setSize.bind(bloom);bloom.setSize=(w,h)=>z(w/2,h/2)}fx.addPass(bloom);fx.addPass(new OutputPass());

/* ---------- loading ---------- */
let got=0,want=1;const bump=()=>{$('lr').setAttribute('width',664*clamp(++got/want))};
const TL=new T.TextureLoader(),AN=R.capabilities.getMaxAnisotropy();
const tex=(u,srgb,rep)=>{want++;return new Promise((ok,no)=>TL.load(u,x=>{if(srgb)x.colorSpace=T.SRGBColorSpace;x.anisotropy=Math.min(8,AN);if(rep){x.wrapS=x.wrapT=T.RepeatWrapping;x.repeat.set(...rep)}bump();ok(x)},undefined,no))};
const wood=async(n,rep)=>{const [map,normalMap,roughnessMap]=await Promise.all([tex(`t_${n}_Diffuse.jpg`,1,rep),tex(`t_${n}_nor_gl.jpg`,0,rep),tex(`t_${n}_Rough.jpg`,0,rep)]);return{map,normalMap,roughnessMap}};
const covers=[];
let [,envT,wd,ok]=await Promise.all([Promise.all(ALBUMS.map((a,i)=>tex('s-'+a.k+'.jpg',1).then(t=>covers[i]=t))),tex('env.jpg'),wood('wood',[2.4,.7]),wood('oak',[1,1]),document.fonts?.load('800 40px Archivo').catch(()=>{})]).catch(()=>{location.replace('flat.html'+location.hash);return new Promise(()=>{})});

// room picture is stored as sqrt(c/(1+c)) so lamps keep their real brightness
{const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.drawImage(envT.image,0,0);const d=g.getImageData(0,0,1024,512).data,f=new Float32Array(1024*512*4);
 for(let y=0;y<512;y++)for(let x=0;x<1024;x++){const i=(y*1024+x)*4,o=((511-y)*1024+x)*4;for(let q=0;q<3;q++){const e=Math.min(.985,(d[i+q]/255)**2);f[o+q]=e/(1-e)}f[o+3]=1}
 const t=new T.DataTexture(f,1024,512,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;
 const pm=new T.PMREMGenerator(R);S.environment=pm.fromEquirectangular(t).texture;S.environmentRotation.y=Math.PI/2*0;pm.dispose()}

const add=(g,m,x=0,y=0,z=0,p=S)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};

/* ---------- lights ---------- */
const spot=(x,y,z,tx,tz,col,i,a=.55)=>{const l=new T.SpotLight(col,i,6,a,.7,1.6);l.position.set(x,y,z);l.target.position.set(tx,.95,tz);l.castShadow=true;l.shadow.mapSize.set(small?1024:2048,small?1024:2048);l.shadow.bias=-.0006;l.shadow.normalBias=.003;l.shadow.radius=5;l.shadow.camera.near=.4;l.shadow.camera.far=3;S.add(l,l.target);return l};
const L1=spot(-.75,2.15,.75,-.42,-.05,0xfff3e6,8.5),L2=spot(.75,2.2,.55,.35,-.05,0xfff4e9,8),fill=new T.DirectionalLight(0xe8edff,.55);fill.position.set(-.2,1.6,3);S.add(fill);
RectAreaLightUniformsLib.init();const glow=new T.RectAreaLight(0xffffff,0,.3,.3);S.add(glow);
const lamps=[[L1,8.5],[L2,8],[fill,.55]];

/* ---------- floor and crate ---------- */
const std=o=>new T.MeshStandardMaterial(o),phy=o=>new T.MeshPhysicalMaterial(o),Y0=.905;
const sh=(o,c=true,r=true)=>{o.traverse(q=>{if(q.isMesh){q.castShadow=c;q.receiveShadow=r}});return o};
const cvs=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,AN);return t};
// a plain dark floor that fades into the page, just enough to catch the shadows
{const m=std({color:0x1b1b1d,roughness:.95,envMapIntensity:.25,transparent:true,alphaMap:cvs(512,512,g=>{const q=g.createRadialGradient(256,256,0,256,256,256);for(let i=0;i<=16;i++){const e=i/16;q.addColorStop(e,`rgb(${[0,0,0].fill(Math.round(255*ss(1-e))).join()})`)}g.fillStyle=q;g.fillRect(0,0,512,512)})});
 m.alphaMap.colorSpace=T.NoColorSpace;const f=add(new T.PlaneGeometry(3.6,3),m,0,Y0,.05);f.rotation.x=-Math.PI/2;f.receiveShadow=true;f.renderOrder=-1;m.depthWrite=false}
const birdPath=new Path2D(document.querySelector('#bird path').getAttribute('d'));
const bird=(g,x,y,w,c)=>{g.save();g.translate(x,y);g.scale(w/664,w/664);g.fillStyle=c;g.fill(birdPath,'evenodd');g.restore()};
const decal=(w,h,x,y,z,t,p,rx=0,op=1)=>{const o=add(new T.PlaneGeometry(w,h),std({map:t,transparent:true,roughness:.6,opacity:op,polygonOffset:true,polygonOffsetFactor:-2}),x,y,z,p);o.rotation.x=rx;o.receiveShadow=true;return o};
const birdT=c=>cvs(1024,515,g=>bird(g,0,0,1024,c));
const crate=new T.Group();crate.position.set(-.5,Y0,-.04);S.add(crate);
{const m=std({...ok,color:0xd9b48c,normalScale:new T.Vector2(.6,.6)}),bx=(w,h,d,x,y,z)=>{const g=new RoundedBoxGeometry(w,h,d,2,.0025),uv=g.attributes.uv,q=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<uv.count;i++){const nx=Math.abs(n.getX(i)),nz=Math.abs(n.getZ(i));const a=nx>.6?q.getZ(i):q.getX(i),b=nx>.6||nz>.6?q.getY(i):q.getZ(i);uv.setXY(i,(b+y)*2.2,(a+x+z)*1.4)}add(g,m,x,y,z,crate)};
 const w=.365,f=.21,b=-.27;bx(w,.012,f-b,0,.008,(f+b)/2);
 bx(w,.052,.013,0,.031,f);bx(w,.052,.013,0,.089,f);
 for(const s of[-1,1]){bx(.013,.075,f-b,s*w/2,.046,(f+b)/2);bx(.013,.075,f-b,s*w/2,.128,(f+b)/2);bx(.02,.165,.02,s*(w/2-.014),.085,f-.017);bx(.02,.2,.02,s*(w/2-.014),.1,b+.017)}
 bx(w,.075,.013,0,.046,b);bx(w,.075,.013,0,.128,b);bx(w,.05,.013,0,.2,b);
 decal(.075,.0377,0,.089,f+.0075,birdT('#1c120a'),crate,0,.88)}sh(crate);
/* ---------- turntable ---------- */
const tt=new T.Group();tt.position.set(.2,Y0,-.03);S.add(tt);const metal=std({color:0xf2f2f2,metalness:1,roughness:.2,envMapIntensity:3}),blk=std({color:0x0d0d0d,roughness:.45}),wht=phy({color:0xf1f1ef,roughness:.32,clearcoat:.8,clearcoatRoughness:.12});
const PX=-.05,TOP=.072;                                                         // platter center, top of the base
for(const x of[-.19,.19])for(const z of[-.14,.14])add(new T.CylinderGeometry(.022,.024,.018,32),blk,x,.009,z,tt);
add(new RoundedBoxGeometry(.46,.054,.36,5,.009),wht,0,TOP-.027,0,tt);
decal(.066,.0332,.183,TOP+.0006,.142,birdT('#0b0b0b'),tt,-Math.PI/2);
const plat=new T.Group();plat.position.set(PX,TOP,0);tt.add(plat);
add(new T.CylinderGeometry(.155,.155,.004,96),blk,PX,TOP+.001,0,tt);
add(new T.CylinderGeometry(.152,.153,.016,128),std({color:0xbdbdbd,metalness:1,roughness:.3}),0,.011,0,plat);
const mat=decal(.2,.1006,0,.0213,0,birdT('#f4f4f2'),plat,-Math.PI/2);
{const dot=new T.InstancedMesh(new T.BoxGeometry(.0022,.0022,.001),std({color:0x111111,roughness:.5}),180),o=new T.Object3D();for(let r=0,i=0;r<2;r++)for(let j=0;j<90;j++){const a=j/90*2*Math.PI;o.position.set(Math.sin(a)*.1529,.008+r*.005,Math.cos(a)*.1529);o.rotation.y=a;o.updateMatrix();dot.setMatrixAt(i++,o.matrix)}plat.add(dot)}
add(new T.CylinderGeometry(.147,.147,.003,96),std({color:0x151515,roughness:.95}),0,.0195,0,plat);add(new T.CylinderGeometry(.0035,.0035,.016,16),metal,0,.026,0,plat);
const btn=new T.Group();btn.position.set(-.193,TOP,.143);tt.add(btn);add(new T.CylinderGeometry(.0205,.0205,.003,48),std({color:0xbbbbbb,metalness:1,roughness:.3}),0,.001,0,btn);const cap=add(new T.CylinderGeometry(.0165,.0165,.007,48),std({color:0xe6e6e6,metalness:1,roughness:.38}),0,.004,0,btn);
const led=add(new T.SphereGeometry(.0028,16,10),new T.MeshBasicMaterial({color:0x300000}),-.158,TOP+.001,.158,tt);
// tonearm: pivot back right, angles worked out from its real length
const AX=.172,AZ=-.105,HX=.238,HY=-.005,HA=.33,TIP={x:HX+.012*Math.cos(HA),y:HY-.0145,z:.012*Math.sin(HA)}; // head position, its inward angle, needle tip
const AL=Math.hypot(TIP.x,TIP.z),adx=PX-AX,adz=-AZ,ad=Math.hypot(adx,adz),a0=Math.atan2(adz,adx)-Math.atan2(TIP.z,TIP.x),angAt=r=>a0-Math.acos((AL*AL+ad*ad-r*r)/(2*AL*ad)),REST=angAt(.195);
const ARMY=.036,LP=.0238; // pivot height and the top of a playing record, both above the base
const DOWN=(()=>{let a=-.2,b=.2;for(let i=0;i<40;i++){const m=(a+b)/2;ARMY+TIP.x*Math.sin(m)+TIP.y*Math.cos(m)<LP?a=m:b=m}return b})();
add(new T.CylinderGeometry(.036,.038,.007,64),std({color:0xc9c9c9,metalness:1,roughness:.28}),AX,TOP+.0035,AZ,tt);add(new T.CylinderGeometry(.019,.021,.024,48),blk,AX,TOP+.016,AZ,tt);
const arm=new T.Group(),lift=new T.Group();arm.name='arm';lift.name='lift';arm.position.set(AX,TOP+ARMY,AZ);arm.add(lift);tt.add(arm);
add(new T.CylinderGeometry(.0125,.0125,.02,40),metal,0,-.002,0,arm);
{const c=new T.CatmullRomCurve3([[-.035,0,0],[0,0,0],[.06,0,-.001],[.115,0,-.010],[.165,-.001,-.012],[.205,-.003,-.006],[HX-.014,-.0045,-.0045]].map(p=>new T.Vector3(...p)));add(new T.TubeGeometry(c,60,.0042,16),metal,0,0,0,lift);
 const w=add(new T.CylinderGeometry(.0155,.0155,.034,48),std({color:0x9a9a9a,metalness:1,roughness:.3}),-.052,0,0,lift);w.rotation.z=Math.PI/2;const w2=add(new T.CylinderGeometry(.0158,.0158,.006,48),blk,-.032,0,0,lift);w2.rotation.z=Math.PI/2;
 const h=new T.Group();h.position.set(HX,HY,0);h.rotation.y=-HA;lift.add(h);add(new RoundedBoxGeometry(.036,.004,.018,2,.0015),blk,0,0,0,h);add(new RoundedBoxGeometry(.022,.009,.014,2,.0015),wht,.004,-.006,0,h);add(new T.BoxGeometry(.012,.0015,.002),metal,.022,.001,.012,h);add(new T.ConeGeometry(.0009,.004,8),metal,.012,-.0125,0,h).rotation.x=Math.PI}
add(new T.CylinderGeometry(.004,.005,.03,16),blk,AX+Math.cos(REST)*.1+Math.sin(REST)*.008,TOP+.015,AZ+Math.sin(REST)*.1-Math.cos(REST)*.008,tt);
{const p=add(new T.BoxGeometry(.012,.0012,.11),blk,.2,TOP+.0004,.03,tt);add(new RoundedBoxGeometry(.018,.009,.009,2,.002),metal,.2,TOP+.004,.03,tt)}
sh(tt);

/* ---------- the walls: a blurred projection of whatever is playing ---------- */
const PJ=(()=>{const o={type:T.HalfFloatType,depthBuffer:false},n=96,acc=new T.WebGLRenderTarget(n,n,o),a=new T.WebGLRenderTarget(n,n,o),b=new T.WebGLRenderTarget(n,n,o);b.texture.wrapS=b.texture.wrapT=T.MirroredRepeatWrapping;
 const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',flat={depthTest:false,depthWrite:false,vertexShader:vs};
 // each new frame is eased into the last ones, so fast cuts drift across the walls instead of flashing
 const m1=new T.ShaderMaterial({...flat,transparent:true,uniforms:{t:{value:null},k:{value:1}},fragmentShader:'varying vec2 u;uniform sampler2D t;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<16;i++)c+=pow(texture2D(t,u+(vec2(float(i%4),float(i/4))-1.5)/384.).rgb,vec3(2.2));gl_FragColor=vec4(c/16.,k);}'});
 const m2=new T.ShaderMaterial({...flat,uniforms:{t:{value:null},d:{value:new T.Vector2()}},fragmentShader:'varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-8;i<=8;i++){float g=exp(-float(i*i)/15.);c+=texture2D(t,clamp(u+d*float(i),.007,.993)).rgb*g;w+=g;}gl_FragColor=vec4(c/w,1.);}'});
 const q=new FullScreenQuad(m1),W=1.3,H=1.75,B=-1.45,F=2.4;
 const m=new T.ShaderMaterial({side:T.BackSide,uniforms:{t:{value:b.texture},k:{value:0},b:{value:new T.Vector4(W,H,B,Y0-.003)}},vertexShader:'varying vec3 p,n;void main(){p=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
  fragmentShader:`varying vec3 p,n;uniform sampler2D t;uniform float k;uniform vec4 b;
void main(){float h=p.y-b.w,z=p.z-b.z;vec2 q;float l;
 if(abs(n.z)>.5){q=vec2(p.x,h);l=1.;}else if(abs(n.x)>.5){q=vec2(sign(p.x)*(b.x+z),h);l=.8*exp(-z*.45);}else if(n.y<0.){q=vec2(p.x,-z*.8);l=.34*exp(-z*1.1);}else{q=vec2(p.x,b.y+z);l=.4*exp(-z*.9);}
 vec3 c=texture2D(t,vec2(q.x/2.7+.5,(q.y-.02)/1.8)).rgb;
 float e=min(min(h,b.y-h),min(z,b.x-abs(p.x)));if(abs(n.x)>.5)e=min(min(h,b.y-h),z);if(abs(n.z)>.5)e=min(min(h,b.y-h),b.x-abs(p.x));if(abs(n.y)>.5)e=min(z,b.x-abs(p.x));
 c*=l*mix(.42,1.,smoothstep(0.,.42,e));c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.006*step(.001,k);
 gl_FragColor=vec4(mix(vec3(.0033),max(c,0.)*1.05+.0033,k),1.);}`});
 const box=new T.Mesh(new T.BoxGeometry(2*W,H,F-B),m);box.position.set(0,Y0-.003+H/2,(F+B)/2);box.renderOrder=-2;box.visible=false;S.add(box);let first=true;
 return{m,reset(){first=true},draw(tex,dt,k){m.uniforms.k.value=k;box.visible=k>.004;if(!box.visible||!tex)return;const ac=R.autoClear,rt0=R.getRenderTarget();R.autoClear=false;
  m1.uniforms.t.value=tex;m1.uniforms.k.value=first?1:1-Math.exp(-dt*4.5);first=false;q.material=m1;R.setRenderTarget(acc);q.render(R);
  q.material=m2;m2.uniforms.t.value=acc.texture;m2.uniforms.d.value.set(1/n,0);R.setRenderTarget(a);q.render(R);m2.uniforms.t.value=a.texture;m2.uniforms.d.value.set(0,1/n);R.setRenderTarget(b);q.render(R);R.setRenderTarget(rt0);R.autoClear=ac}}})();

/* ---------- records ---------- */
const disc=new T.Group();S.add(disc);disc.visible=false;const spinG=new T.Group();disc.add(spinG);
{const n=512,d=new Uint8Array(n*n*4),r=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,q=Math.hypot(u,v)||1;d[i]=(u/q*.5+.5)*255;d[i+1]=(v/q*.5+.5)*255;d[i+2]=255;d[i+3]=255;
  const band=[.42,.55,.67,.78,.9].some(b=>Math.abs(q-b)<.006)?90:0;r[i]=r[i+1]=r[i+2]=150+Math.sin(q*420)*22+Math.sin(q*97)*14+band;r[i+3]=255}
 const mk=a=>{const t=new T.DataTexture(a,n,n);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=AN;t.needsUpdate=true;return t};
 const face=phy({color:0x060606,roughness:.62,roughnessMap:mk(r),anisotropy:.92,anisotropyMap:mk(d),specularIntensity:1,clearcoat:.25,clearcoatRoughness:.3});
 for(const s of[1,-1]){const f=add(new T.CircleGeometry(.15,128),face,0,s*.0009,0,spinG);f.rotation.x=-s*Math.PI/2}
 add(new T.CylinderGeometry(.15,.15,.0018,128,1,true),blk,0,0,0,spinG)}
const labM=phy({roughness:.55});for(const s of[1,-1]){const l=add(new T.CircleGeometry(.05,64),labM,0,s*.0011,0,spinG);l.rotation.x=-s*Math.PI/2}add(new T.CircleGeometry(.0036,20),blk,0,.0014,0,spinG).rotation.x=-Math.PI/2;sh(disc);
const hot=c=>{const k=tracks[c].c[0];return new T.Color(k[0]/99,k[1]/99,k[2]/99)};
const SZ=.315,TH=.0036,sg=new T.BoxGeometry(SZ,SZ,TH),edge=std({color:0x948e84,roughness:.9});
sg.clearGroups();sg.addGroup(0,24,0);sg.addGroup(24,6,1);sg.addGroup(30,6,2);
const ZF=.05,ZB=-.212,PG=Math.min(.0072,(ZF-ZB-.02)/(N+SHELVES.length)),X0={x:crate.position.x};
const sleeves=ALBUMS.map((a,i)=>{const c=hot(a.k),front=std({map:covers[i],roughness:.42,envMapIntensity:.7}),bk=std({color:new T.Color(.05+c.r*.08,.05+c.g*.08,.05+c.b*.08),roughness:.5}),g=new T.Group(),m=add(sg,[edge,front,bk],0,SZ/2,0,g);
 sh(g);S.add(g);m.userData={act:'sleeve',i};return{g,m,front,bk,i,at:slot(i),end:i,late:0,lift:0,hov:0}});
// the printed back is only drawn once somebody takes the record out
function back2(s){if(s.bk.map)return;const a=ALBUMS[s.i],c=hot(a.k),st=`rgb(${[c.r,c.g,c.b].map(v=>Math.round(20+v*34))})`;
 s.bk.map=cvs(1024,1024,g=>{g.fillStyle=st;g.fillRect(0,0,1024,1024);g.fillStyle='#fff';g.font='800 76px Archivo,Arial';let y=140;const ws=a.t.split(' ');let l='';for(const w of ws){if(g.measureText(l+w).width>860){g.fillText(l,76,y);y+=84;l=''}l+=w+' '}g.fillText(l,76,y);g.font='500 46px Archivo,Arial';g.fillText(a.by||a.sh.name,76,y+76);if(a.s)g.fillText(a.s,76,860);g.fillText('Album dive by Berdevision',76,924);bird(g,800,868,150,'#fff')});s.bk.color.set(0xffffff);s.bk.needsUpdate=true}
// full-size covers for the records near the front, small ones for the rest
let full=new Map();function sharp(){for(let i=Math.max(0,cur-1);i<=Math.min(N-1,cur+2);i++)if(!full.has(i)){full.set(i,null);TL.load(ALBUMS[i].k+'.jpg',t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,AN);full.set(i,t);sleeves[i].front.map=t;stir()})}
 if(full.size>14)for(const[i,t]of full)if(t&&i!==play&&Math.abs(i-cur)>5){sleeves[i].front.map=covers[i];t.dispose();full.delete(i)}}
// artist cards: the tabs step across the crate so every name can be read at once
const COL=Math.min(4,Math.max(3,SHELVES.length)),CH=1200/1024;
const cards=SHELVES.map(s=>{const w=1024/COL,x=(s.j%COL)*w,t=cvs(1024,1200,(g,W,H)=>{g.fillStyle='#f1f1ef';g.fillRect(0,120,W,H);g.beginPath();g.roundRect(x+5,0,w-10,170,18);g.fill();g.fillStyle='#0b0b0b';g.textAlign='center';const fit=L=>{let f=62;do g.font=`800 ${f--}px Archivo,Arial`;while(L.some(z=>g.measureText(z).width>w-34));return f};let L=[s.name],f=fit(L);if(f<46&&s.name.includes(' ')){L=s.name.split(/ (?=\S+$)/);f=Math.min(fit(L),50);g.font=`800 ${f}px Archivo,Arial`}L.forEach((z,i)=>g.fillText(z,x+w/2,62+f*.36+(i-(L.length-1)/2)*f*.98))});
 const g=new T.Group(),m=add(new T.PlaneGeometry(SZ,SZ*CH),std({map:t,transparent:true,alphaTest:.5,side:T.DoubleSide,roughness:.7}),0,SZ*CH/2,0,g);sh(g);S.add(g);m.userData={act:'card',s};return{g,m,at:slot(s.end)+.8,end:s.end,late:.12,lift:0,hov:0,card:1}});
// plain sleeves fill whatever room is left behind them
const fill2=new T.InstancedMesh(new T.BoxGeometry(SZ,SZ,TH),std({roughness:.6}),36);S.add(sh(fill2));
{const cols=[0x15130f,0xcfc7b4,0x6b1c14,0x1c2b3f,0x8a6a34,0x25382c,0x2a2a2c,0xb9b2a4,0x40222f,0x94402a,0x10100f,0xd8d3c6];for(let i=0;i<36;i++)fill2.setColorAt(i,new T.Color(cols[i%12]))}
const fo=new T.Object3D();let fp=-1,fx0=9;function fillers(){const p=slot2(pos);if(Math.abs(p-fp)<.002&&fx0===X0.x)return;fp=p;fx0=X0.x;const a=N+.8*SHELVES.length+.6-p;for(let i=0;i<36;i++){const z=ZF-(a+i*1.3)*PG,h=z<ZB;fo.position.set(X0.x+Math.sin(i*7.3)*.002,h?-3:Y0+.016,z);fo.rotation.set(-.2-(i%3)*.003,0,0);fo.translateY(SZ/2+Math.sin(i*3.1)*.002);fo.updateMatrix();fill2.setMatrixAt(i,fo.matrix)}fill2.instanceMatrix.needsUpdate=true}
const slot2=p=>{p=clamp(p,0,N-1);const i=Math.floor(p),f=p-i;return i+1<N?mix(slot(i),slot(i+1),f):slot(i)};
/* ---------- video and sound ---------- */
const v=document.createElement('video');v.loop=false;v.playsInline=true;v.preload='auto';v.volume=.8;v.crossOrigin='anonymous';
const vt=new T.VideoTexture(v);vt.colorSpace=T.SRGBColorSpace;vt.anisotropy=4;const vm=new T.MeshBasicMaterial({map:vt});
let AC=null;const vol=()=>+$('vol').value;
function wake(){try{AC??=new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch{}}
function noise(len,f,q,g,type='bandpass',at=0){if(!AC||AC.state!=='running')return;const n=AC.sampleRate*len|0,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/n*5);const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),a=AC.createGain();s.buffer=b;fl.type=type;fl.frequency.value=f;fl.Q.value=q;a.gain.value=g*vol();s.connect(fl).connect(a).connect(AC.destination);s.start(AC.currentTime+at)}
const flick=()=>noise(.07,1500+Math.random()*900,.8,.2),slide=()=>noise(.35,3200,.6,.09),thud=()=>{noise(.12,130,1,.9,'lowpass');noise(.03,2400,1,.16)};
function crackle(s){for(let t=0;t<s;t+=.02+Math.random()*.09)noise(.006,2500+Math.random()*3500,1.5,.05+Math.random()*.12,'bandpass',t)}

/* ---------- state ---------- */
let pos=0,goal=0,cur=0,mode='browse',play=-1,t0=0,clock=0,spin=0,spinV=0,armA=REST,armL=.05,dim=1,intro=0,used=false,near=false,pushed=false,pushT=-9,queue=null,swipe=null,paused=false,sweep=null,scr=null,kick=0,wall=0,idle=false,hold=false,tip=-1;
const port=()=>innerWidth/innerHeight<.85;
// beside the crate on a wide screen, right in front of it on a tall one
const standPos=()=>port()?new T.Vector3(0,Y0+.104,.18):new T.Vector3(.17,Y0+.09,-.275);
let fold=0;
function layout(){const p=port(),x=p?0:-.27;crate.position.x=X0.x=x;
 tt.position.set(p?.012:.2,Y0,p?.445:-.03);
 L1.target.position.set(x+.06,.95,p?.05:-.05);L2.target.position.set(p?.05:.2,.95,p?.4:-.05);L2.position.z=p?1.1:.55}
const FLIP=new T.Quaternion(0,1,0,0),q0=new T.Quaternion(),E=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
const mid=(row,b)=>b&&row.scrollTo({left:b.offsetLeft-row.offsetLeft-(row.clientWidth-b.offsetWidth)/2,behavior:calm?'auto':'smooth'});
function label(){stir();sharp();const a=ALBUMS[cur],o=mode!=='browse',on=mode==='play';if(a.sh!==shelf)list(a.sh);
 $('hud').classList.toggle('on',on);document.body.classList.toggle('near',mode==='pull'||mode==='back'||on&&near);$('kick').textContent=shelf.name;$('title').textContent=a.t;$('sub').textContent=line(a,o)||'\u00a0';
 $('go').textContent=o?'Put it back':'Play it';$('pp').hidden=!on;$('pp').textContent=paused?'Resume':'Pause';$('zoom').hidden=!on;$('zoom').textContent=near?'Step back':'Watch up close';
 document.body.classList.toggle('playing',on);marks.forEach((m,i)=>m.classList.toggle('on',i===cur));$('strip').setAttribute('aria-valuenow',cur+1);$('strip').setAttribute('aria-valuetext',a.t+', '+(a.by||a.sh.name));tall()}
const tall=()=>{const h=$('hud').offsetHeight;if(hudH!==h){hudH=h;hudT=1}};
let hudH=0,hudT=0,hudY=0;
// the whole crate as a row of thin lines, one for each record
const el2=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e},marks=[],heads=[];
SHELVES.forEach(s=>{const g=el2('div','gp'),h=el2('button','',s.name),l=el2('div','ln');g.style.flexGrow=s.a.length;h.onclick=()=>tab(s);heads.push(h);s.a.forEach(()=>{const m=el2('i');marks.push(m);l.append(m)});g.append(h,l);$('groups').append(g)});$('strip').setAttribute('aria-valuemax',N);
// point at a record, from the row or in the crate: it rises, and its name comes up on a thin line
function point(i,at=''){if(tip===i&&point.at===at)return;tip=i;point.at=at;stir();sleeves.forEach(s=>s.hov=mode==='browse'&&s.i===i?1:0);marks.forEach((m,j)=>m.classList.toggle('h',j===i));$('tip').hidden=at!=='row'||i<0;$('tag').hidden=at!=='crate'||i<0;if(i<0)return;
 const e=$(at==='row'?'tip':'tag'),a=ALBUMS[i];e.firstChild.lastChild.textContent=a.t;if(at==='row'){$('tipc').src='s-'+a.k+'.jpg';const r=marks[i].getBoundingClientRect(),x=r.x+r.width/2,w=e.firstChild.offsetWidth,m=innerWidth<769?14:32;e.style.left=x+'px';e.style.top=r.top+'px';e.firstChild.style.transform=`translateX(${clamp(x-w/2,m,innerWidth-m-w)-x}px)`}}
function tag(){if($('tag').hidden||tip<0)return;if(mode!=='browse')return point(-1);sleeves[tip].g.updateMatrixWorld();cam.updateMatrixWorld();const p=new T.Vector3(0,SZ,0).applyMatrix4(sleeves[tip].g.matrixWorld).project(cam),x=(p.x+1)/2*innerWidth,w=$('tag').firstChild.offsetWidth;$('tag').style.left=x+'px';$('tag').style.top=(1-p.y)/2*innerHeight+'px';$('tag').firstChild.style.transform=`translateX(${clamp(x-w/2,16,innerWidth-16-w)-x}px)`}
const near1=x=>{let b=0,d=1e9;marks.forEach((m,i)=>{const r=m.getBoundingClientRect(),q=Math.abs(r.x+r.width/2-x);if(q<d){d=q;b=i}});return b};
{const L=$('strip');let dn=false,tch=false;L.onpointerdown=e=>{if(e.button||e.target.closest('button'))return;dn=true;tch=e.pointerType==='touch';L.setPointerCapture(e.pointerId);const i=near1(e.clientX);point(i,'row');if(tch&&mode==='browse'){used=true;sweep=queue=null;goal=i}};
 L.onpointermove=e=>{if(!dn&&e.pointerType==='touch')return;if(!dn&&e.target.closest('button'))return point(-1);const i=near1(e.clientX);point(i,'row');if(dn&&tch&&mode==='browse')goal=i};
 // a click plays the record; a finger slides to it, and lifts to play only while another one is on
 L.onpointerup=e=>{if(!dn)return;dn=false;const i=near1(e.clientX);if(!tch||mode!=='browse')pick(i);if(tch)setTimeout(()=>{if(!dn)point(-1)},700)};L.onpointercancel=()=>{dn=false;point(-1)};L.onpointerleave=e=>{if(!dn&&e.pointerType!=='touch')point(-1)}}
const url=h=>{try{history.replaceState(null,'','#'+(HASH==='still'||HASH==='sharp'?HASH:h))}catch{}};
function list(s){shelf=s;url(s.id);heads.forEach((b,i)=>b.setAttribute('aria-pressed',SHELVES[i]===s));
 [...$('arts').children].forEach((b,i)=>{const on=SHELVES[i]===s;b.setAttribute('aria-pressed',on);if(on)mid($('arts'),b)})}
// while you watch up close, the controls step out of the way until you move
function rest(o){if(o&&document.activeElement?.matches?.(':focus-visible')&&document.activeElement!==R.domElement)o=false;if(o===idle)return;idle=o;hudT=1;document.body.classList.toggle('idle',o)}
SHELVES.forEach(s=>{const b=document.createElement('button');b.textContent=s.name;b.onclick=()=>tab(s);$('arts').append(b)});
// flick through the crate to an artist's tab
let tabTo=null;function tab(s){used=true;sweep=null;queue=null;stir();if(mode==='browse')goal=s.at;else{tabTo=s.at;back()}}
function prime(i){wake();if(play>=0){const s=sleeves[play];s.m.material=[edge,s.front,s.bk]}delete v.dataset.go;const a=ALBUMS[i];if(!a.v){v.removeAttribute('src');delete v.dataset.k;v.load();return}
 // the tap itself has to start playback or phones keep the sound off
 v.muted=false;v.volume=0;const first=v.dataset.k!==a.k;if(first){v.src=a.k+'.mp4';v.dataset.k=a.k}v.play().then(()=>{if(!v.dataset.go){v.pause();v.currentTime=0}}).catch(()=>{})}
function pick(i){used=true;if(mode==='browse'){prime(i);sweep=null;goal=i;queue=i}else if(i!==play){prime(i);queue=i;back()}}
function start(i){queue=null;pushed=false;play=i;cur=i;PJ.reset();point(-1);mode='pull';t0=clock;labM.map=covers[i];back2(sleeves[i]);labM.needsUpdate=true;sleeves[i].pull=null;slide();label();done={}}
function back(){if(mode!=='play'&&mode!=='pull')return;if(mode==='pull'&&clock-t0<3.1)return void(want2=true);mode='back';t0=clock;near=false;v.pause();paused=false;done={};label()}
let done={},want2=false;const once=(k,f)=>{if(!done[k]){done[k]=1;f()}};
const zoom=o=>{pushed=true;near=o;if(o)pushT=clock;label()};
function toggle(){if(mode!=='play')return;paused=!paused;wake();if(ALBUMS[play].v)paused?v.pause():v.play().catch(()=>{paused=true;label()});label()}
function shuffle(){if(N<2)return;used=true;let i;do i=Math.floor(Math.random()*N);while(i===cur);const go=()=>{sweep={t:clock,a:pos,to:i}};prime(i);if(mode==='browse'){queue=null;go()}else{queue=-1-i;back()}}
function browse(d){used=true;if(mode!=='browse')return;sweep=null;goal=clamp(goal+d,-.25,N-.75)}
v.onended=()=>{if(mode!=='play')return;if(document.hidden){v.currentTime=0;v.play().catch(()=>{});return}let i=play;do i=(i+1)%N;while(!ALBUMS[i].v&&i!==play);if(i===play){v.currentTime=0;v.play();return}prime(i);queue=i;back()};
const step=d=>{if(mode==='browse'){used=true;sweep=null;queue=null;goal=clamp(Math.round(goal)+d,0,N-1)}else pick((play+d+N)%N)};

/* ---------- camera ---------- */
const look=new T.Vector3(),cp=new T.Vector3(),C={p:new T.Vector3(.1,1.72,2.6),t:new T.Vector3(0,1.35,-1)};let px=0,py=0,mx=0,my=0;
function want3(){const P=port(),V=(a,b,c)=>new T.Vector3(a,b,c);
 if(near&&mode==='play'){const s=sleeves[play].g,c=V(0,SZ/2,0).applyMatrix4(s.matrixWorld),n=V(0,0,1).applyQuaternion(s.quaternion),d=P?.98:.56;const q=c.clone().addScaledVector(n,d);return P?[V(.01,1.7,1.68).lerp(q,.66),V(.01,1.06,.2).lerp(c,.72)]:[q,c]} // on a phone, keep the needle in view under the video
 if(mode==='pull'&&clock-t0<1.5&&!P)return[V(0,1.32,1.2),V(0,1.17,-.1)];
 if(mode==='pull'||mode==='play')return P?[V(.01,1.7,1.68),V(.01,1.1,.2),50]:[V(.05,1.29,1.05),V(.05,1.165,-.12)];
 if(used||P)return P?[V(.01,1.72,1.72),V(.01,1.13,.2),55]:[V(-.02,1.41,1.24),V(-.01,1.13,-.06)];
 return[V(0,1.4,1.34),V(-.01,1.12,-.05)]}
function frameCam(dt){let[p,t,f=44]=want3();const a=innerWidth/innerHeight;if(!port()&&a<1.5){p=t.clone().add(p.sub(t).multiplyScalar(1.5/a))}
 const k=calm?1:1-Math.exp(-dt*(intro<2.2?1.6:near?mix(.05,2.1,ss((clock-pushT)/1.6)):2.5));{C.p.lerp(p,k);C.t.lerp(t,k);if(Math.abs(cam.fov-f)>.01){cam.fov+=(f-cam.fov)*k;cam.updateProjectionMatrix()}}
 if(hudT){const h=idle?0:hudH;hudY+=(h-hudY)*(calm?1:Math.min(1,dt*(idle?1.6:5)));if(Math.abs(h-hudY)<.5){hudY=h;hudT=0}offs()}px+=(mx-px)*Math.min(1,dt*3);py+=(my-py)*Math.min(1,dt*3);
 const s=near?.012:calm?0:.045;cam.position.set(C.p.x+px*s,C.p.y-py*s*.6,C.p.z);cam.lookAt(C.t)}
let quality=1,act=0;const stir=()=>{act=clock};addEventListener('pointerdown',()=>{hold=idle},{capture:true});for(const k of['pointermove','pointerdown','pointerup','wheel','keydown','click','resize'])addEventListener(k,stir,{capture:true,passive:true});
function size(){layout();const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,small?2.5:2)*quality;R.setPixelRatio(d);R.setSize(w,h,false);fx.setPixelRatio(d);fx.setSize(w,h);cam.aspect=w/h;tall();hudY=hudH;offs()}
function offs(){const w=innerWidth,h=innerHeight;cam.setViewOffset(w,h,0,Math.round(hudY*(port()?.36:.17)),w,h);cam.updateProjectionMatrix()}

/* ---------- animation ---------- */
const tmp=new T.Vector3();
// d is how many records back from the front one: behind it they stand, in front of it they lie in a pile
function crateSleeve(s){const f=ss(clamp((pos-s.end-s.late)/(1-s.late))*(1-fold)),sel=mode==='browse'&&!s.card?clamp(1-Math.abs(s.i-pos)*1.6):0;s.lift+=(sel*.022+s.hov*(s.i===cur?.012:.055)-s.lift)*.2;const d=s.at-slot2(pos);
 const ang=mix(-.2,1.06,f)+Math.sin(f*Math.PI)*.05;return{p:tmp.set(X0.x,Y0+.016,d>=0?ZF-d*PG:ZF+Math.min(-d,7)*.0074).add(new T.Vector3(0,s.lift*Math.cos(ang)+Math.sin(f*Math.PI)*.012,s.lift*Math.sin(ang))).clone(),q:E(ang,0,0),on:d>-7}}
const bez=(a,b,c,t)=>a.clone().multiplyScalar((1-t)**2).addScaledVector(b,2*t*(1-t)).addScaledVector(c,t*t);
function step3(dt){clock+=dt;intro+=dt;
 // the lights come on, then give way to the video while a record plays
 const on=calm?1:clamp((intro-.35)*1.1)*(intro<1.25?.55+.45*Math.sign(Math.sin(intro*31)):1),playing=mode==='play'&&!paused,tr=tracks[ALBUMS[Math.max(0,play)].k];
 let e=0;if(playing&&tr.e.length)e=tr.e[Math.floor(v.currentTime*30)%tr.e.length]/99;kick+=(e-kick)*(e>kick?.6:.16);
 fold=clamp(fold+dt*3*(port()&&(mode==='play'||mode==='pull'&&clock-t0>.35||mode==='back'&&clock-t0<.85)?1:-1));dim+=((mode==='play'?.34:mode==='pull'?.7:1)-dim)*Math.min(1,dt*2);
 for(const[l,i]of lamps)l.intensity=i*on*mix(.42,1,(dim-.34)/.66);S.environmentIntensity=.85*on*mix(.5,1,(dim-.34)/.66);
 // crate
 if(sweep){const u=(clock-sweep.t)/2.1,n=N-1;goal=pos=u<.3?mix(sweep.a,n,ss(u/.3)):u<.66?mix(n,0,ss((u-.3)/.36)):mix(0,sweep.to,ss((u-.66)/.3));if(u>=1){goal=pos=sweep.to;const i=sweep.to;sweep=null;start(i)}}
 const was=Math.round(pos-.5),mv=(goal-pos)*(calm?1:1-Math.exp(-dt*11));pos+=calm?mv:clamp(mv,-dt*24,dt*24);if(Math.abs(goal-pos)<.001)pos=goal;if(Math.round(pos-.5)!==was)flick();
 if(mode==='browse'){const c=clamp(Math.round(pos),0,N-1);if(c!==cur){cur=c;label()}if(queue!==null&&queue>=0&&Math.abs(pos-queue)<.02)start(queue)}
 const t=calm&&mode==='pull'?Math.max(clock-t0,2.5):clock-t0,sp=standPos();
 fillers();for(const s of cards){const c=crateSleeve(s);s.g.position.copy(c.p);s.g.quaternion.copy(c.q);s.g.visible=c.on}
 for(const s of sleeves){if(s.i===play){s.g.visible=true;continue}const c=crateSleeve(s);s.g.position.copy(c.p);s.g.quaternion.copy(c.q);s.g.visible=c.on;s.m.material[1]!==s.front&&(s.m.material=[edge,s.front,s.bk])}
 const onP=new T.Vector3(tt.position.x+PX,Y0+TOP+.0229,tt.position.z),stQ=E(-.14,port()?0:.03,0),stP=sp.clone().add(new T.Vector3(0,.0145,.012));
 if(play>=0){const s=sleeves[play],h=crateSleeve(s),top=h.p.clone().add(new T.Vector3(0,.36,-.06)),show=port()?new T.Vector3(-.09,Y0+.2,.5):new T.Vector3(-.03,Y0+.17,.3);
  if(mode==='pull'){
   const a=seg(t,0,.55),b=seg(t,.42,1.15),c=seg(t,1.52,2.2);let p=h.p.clone().lerp(top,a),q=h.q.clone();
   if(b>0){p=bez(top,top.clone().lerp(show,.5).add(new T.Vector3(0,.09,.1)),show,b);q=h.q.clone().slerp(E(-.12,0,0),b).premultiply(E(0,b*Math.PI*2,0))}
   if(c>0){p=bez(show,show.clone().lerp(stP,.5).add(new T.Vector3(port()?0:-.05,port()?.1:.26,0)),stP,c);q=E(-.12,0,0).slerp(stQ,c)}s.g.position.copy(p);s.g.quaternion.copy(q);
   // vinyl slides out of the sleeve, swings flat and lands on the platter
   const o=seg(t,1.2,1.62),l=seg(t,1.72,2.45);disc.visible=t>1.19;const mid=p.clone().add(new T.Vector3(0,SZ/2,-.002).applyQuaternion(q)),out=show.clone().add(new T.Vector3(0,SZ/2,-.002).applyQuaternion(E(-.12,0,0))).add(new T.Vector3(port()?.26:.31,-.004,0));
   if(l<=0){disc.position.copy(mid).lerp(out,o);disc.quaternion.copy(E(Math.PI/2-.12,0,0))}else{disc.position.copy(bez(out,new T.Vector3(mix(out.x,onP.x,.6),Y0+.38,onP.z+.15),onP,l));disc.quaternion.copy(E(Math.PI/2-.12,0,0)).slerp(q0.identity(),ss(l*1.15))}
   if(t>1.2)once('s',slide);if(t>2.42)once('l',()=>noise(.09,220,1,.5,'lowpass'));
   armL=mix(.05,.12,seg(t,2.1,2.45))-.12*seg(t,2.95,3.15);armA=mix(REST,angAt(.141),seg(t,2.45,2.97));
   if(t>3.1)once('n',()=>{thud();crackle(1.6)});
   if(t>3.2){mode='play';t0=clock;paused=false;url(ALBUMS[play].k);if(ALBUMS[play].v){v.dataset.go=1;try{v.currentTime=0}catch{}v.volume=vol();v.play().then(()=>{s.m.material=[edge,vm,s.bk]}).catch(()=>{paused=true;label()})}label();if(want2){want2=false;back()}}
  }else if(mode==='play'){
   // once the needle is down and the dive is running, the camera moves in by itself
   if(!pushed&&t>.45&&!paused&&ALBUMS[play].v&&!v.paused&&v.readyState>2)zoom(true);
   s.g.position.copy(stP);s.g.quaternion.copy(stQ);disc.position.copy(onP);disc.quaternion.identity();const u=v.duration&&ALBUMS[play].v?v.currentTime/v.duration:.1;armA+=(angAt(mix(.141,.075,u))-armA)*Math.min(1,dt*4);armL=.0004+Math.sin(spin)*.0004;
  }else if(mode==='back'){
   if(s.m.material[1]!==s.front&&t>.25)s.m.material=[edge,s.front,s.bk];
   armL=.12*seg(t,0,.2)-.07*seg(t,.6,.8);armA+=(REST-armA)*Math.min(1,dt*7);
   const c=seg(t,.3,.95),d=seg(t,.95,1.4),l=seg(t,.25,.9);const p=c<1?bez(stP,stP.clone().lerp(top,.5).add(new T.Vector3(0,port()?.12:.32,.1)),top,c):top.clone().lerp(h.p,d),q=stQ.clone().slerp(h.q,c);s.g.position.copy(p);s.g.quaternion.copy(q);
   const mid=p.clone().add(new T.Vector3(0,SZ/2,-.001).applyQuaternion(q));disc.position.copy(bez(onP,mid.clone().add(new T.Vector3(.4,.02,0)),mid,l));disc.quaternion.copy(q0.identity()).slerp(q.clone().multiply(E(Math.PI/2,0,0)),ss(l*1.9));disc.visible=l<.99;if(l>.6)once('s',slide);if(d>.6)once('f',flick);
   if(t>=1.42){mode='browse';play=-1;disc.visible=false;url(shelf.id);if(queue!==null&&queue<0){sweep={t:clock,a:pos,to:-1-queue};queue=null}else if(queue!==null)goal=queue;else if(tabTo!==null)goal=tabTo;tabTo=null;label()}}
 }
 // platter
 const run=(mode==='pull'&&t>2.35)||playing&&!scr;spinV+=((run?1:0)*3.49-spinV)*Math.min(1,dt*(run?2.2:3.2));spin-=spinV*dt;plat.rotation.y=spin;spinG.rotation.y=disc.visible&&(mode==='play'||mode==='pull'&&t>2.46)?spin:0;
 arm.rotation.y=-armA;lift.rotation.z=armL+DOWN;mat.visible=!(mode==='play'||mode==='pull'&&t>2.4);led.material.color.setRGB(spinV>.3?2.2:.25,spinV>.3?.08:.01,.02);cap.position.y=.004-.002*(mode==='play'&&!paused?1:0);
 // the video lights the counter
 const s=sleeves[Math.max(0,play)],gi=mode==='play'?(ALBUMS[play].v&&!paused?1:.25):0;if(mode==='play'){const cs=tr.c,cc=cs[Math.floor(v.currentTime*5)%cs.length]||cs[0];glow.color.lerp(new T.Color(cc[0]/99,cc[1]/99,cc[2]/99),.12)}
 glow.intensity+=(gi*(1.1+kick*1.3)-glow.intensity)*.15;if(play>=0){glow.position.copy(tmp.set(0,.157,.004).applyMatrix4(s.g.matrixWorld));glow.quaternion.copy(s.g.quaternion).multiply(FLIP)}

 {const on=mode==='play'&&!!ALBUMS[play].v,g=on?(paused?.45:near?1:.55):0;wall+=(g-wall)*(calm?1:1-Math.exp(-dt*(g>wall?1.5:3)));if(wall<.004&&!g)wall=0;PJ.draw(on&&v.readyState>1?vt:null,dt,wall)}
 rest(mode==='play'&&near&&!paused&&!scr&&clock-act>3.2);if(mode==='play'&&v.duration)$('prog').style.transform=`scaleX(${v.currentTime/v.duration})`;tag();
 vm.color.setScalar(paused?.6:1);
 frameCam(dt)}
let fr=0;function render(){R.shadowMap.needsUpdate=mode!=='play'||clock-t0<.6||fr++%20===0;fx.render()}

/* ---------- input ---------- */
const el=R.domElement,ray=new T.Raycaster(),m2=new T.Vector2();
function hit(e){m2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(m2,cam);
 const o=ray.intersectObjects([...sleeves.map(s=>s.m),...cards.map(s=>s.m),tt,...(disc.visible?[disc]:[])],true)[0];if(!o)return null;if(o.object.userData.act==='card')return{card:o.object.userData.s};if(o.object.userData.act)return{sleeve:o.object.userData.i};let q=o.object;while(q){if(q===disc||q===plat)return{disc:1,p:o.point};if(q===btn||q===cap)return{btn:1};q=q.parent}return{deck:1}}
let snap=0,put=0,drag=null,moved=false;const settle=d=>{const n=Math.round(goal);goal=clamp(d&&Math.abs(goal-n)>.12?(d>0?Math.ceil(goal):Math.floor(goal)):n,0,N-1)};
addEventListener('wheel',e=>{if(e.ctrlKey||e.target.closest?.('#arts'))return;e.preventDefault();let d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(e.deltaMode)d*=30;d=clamp(d,-160,160);
 if(mode!=='browse'){put+=d;clearTimeout(snap);snap=setTimeout(()=>put=0,200);if(mode==='play'&&Math.abs(put)>120){put=0;queue=null;back()}return}
 queue=null;browse(d/340);clearTimeout(snap);snap=setTimeout(()=>settle(d),140)},{passive:false});
const angle=e=>{const h=ray;m2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);h.setFromCamera(m2,cam);const p=new T.Vector3();if(!h.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-(Y0+TOP+.02)),p))return 0;return Math.atan2(p.z-tt.position.z,p.x-tt.position.x-PX)};
el.addEventListener('pointerdown',e=>{if(e.button)return;moved=false;point(-1);const h=hold?null:hit(e);drag={x:e.clientX,y:e.clientY,g:goal,p:0,v:0,t:e.timeStamp,h};if(h?.disc&&mode==='play'&&ALBUMS[play].v)drag.a=angle(e);el.setPointerCapture?.(e.pointerId)});
el.addEventListener('pointermove',e=>{mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1;
 if(!drag){const h=hit(e);point(mode==='browse'&&h?.sleeve!==undefined&&e.pointerType!=='touch'?h.sleeve:-1,'crate');el.style.cursor=h&&(h.sleeve!==undefined||h.btn||h.disc||h.card)?'pointer':mode==='browse'?'grab':'default';return}
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y,m=Math.abs(dx)>Math.abs(dy)?-dx:dy;if(!moved&&Math.abs(m)<7)return;moved=true;
 if(drag.a!==undefined){ // hold the record and turn it, the video follows
  if(!scr){scr={on:!paused};v.pause()}let a=angle(e),d=a-drag.a;d=Math.atan2(Math.sin(d),Math.cos(d));drag.a=a;spin-=d;spinV=0;if(v.duration&&!v.seeking)v.currentTime=((v.currentTime+d/3.49)%v.duration+v.duration)%v.duration;if(Math.abs(d)>.03)noise(.05,700+Math.abs(d)*4000,1.2,.14);return}
 if(mode!=='browse')return;used=true;queue=null;sweep=null;const p=m/(Math.min(innerWidth,innerHeight)*.24);drag.v=(p-drag.p)/Math.max(1,e.timeStamp-drag.t);drag.p=p;drag.t=e.timeStamp;goal=clamp(drag.g+p,-.25,N-.75)});
const up=e=>{if(!drag)return;const d=drag;drag=null;if(scr){const o=scr.on;scr=null;if(o)v.play().catch(()=>{});return}
 if(moved){if(mode==='browse'){const s=e.timeStamp-d.t<80?d.v:0;goal+=clamp(s*150,-2,2);settle(s)}return}
 const h=d.h;if(!h)return;if(h.card)return tab(h.card);if(h.sleeve!==undefined)mode==='browse'?pick(h.sleeve):h.sleeve===play&&mode==='play'&&zoom(!near);else if(h.btn||h.disc)mode==='browse'?pick(cur):toggle()};
el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('shuf').onclick=shuffle;$('pp').onclick=toggle;$('zoom').onclick=()=>zoom(!near);
$('go').onclick=()=>mode==='browse'?pick(cur):(queue=null,back());$('vol').oninput=()=>{v.volume=vol()};
addEventListener('keydown',e=>{if(e.target.type==='range'||e.metaKey||e.ctrlKey||e.target.closest?.('dialog,select'))return;const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];if(d){e.preventDefault();step(d)}else if(e.key==='Escape'){if(near)zoom(false);else{queue=null;back()}}else if(e.key==='Enter'&&e.target===el)pick(cur);else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();mode==='play'?toggle():pick(cur)}});
addEventListener('resize',size);document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play'&&!paused)toggle();}});

/* ---------- go ---------- */
{const i=ALBUMS.findIndex(a=>a.k===HASH);cur=pos=goal=i<0?shelf.at:i}{const s=shelf;shelf=null;list(s)}size();label();bump();if(calm||HASH==='still')intro=3;step3(.016);
if(HASH!=='still'&&HASH!=='sharp'){let last=performance.now(),slow=0,crawl=0,half=false;R.setAnimationLoop(n=>{const raw=n-last,dt=Math.min(.05,raw/1000);last=n;
 // a computer with no graphics chip gets the simple version instead
 crawl=raw>450?crawl+1:0;if(crawl>7&&mode==='browse')return location.replace('flat.html'+location.hash);
 // drop the resolution a little on machines that can't keep up
 if(raw<250)slow=slow*.97+raw*.03;if(slow>34&&intro>3&&quality>.7){quality-=.15;slow=16;size()}
 step3(dt);if(mode!=='browse'||sweep||intro<6||clock-act<3||pos!==goal||(half=!half))render()})}
else Object.assign(window,{step3,render,pick,shuffle,browse,back,V:v,put:o=>{if('near'in o)near=o.near},shot:(p,t,f)=>{cam.position.set(...p);cam.lookAt(...t);cam.fov=f||cam.fov;cam.updateProjectionMatrix();fx.render()},info:()=>R.info.render,tab:i=>tab(SHELVES[i]),go:(i,a)=>point(i,a),st:()=>({idle,tip,wall,shelf:shelf.id,n:N,mode,cur,play,pos,clock,armA,REST})});
$('load').classList.add('done');window.ready=1;
