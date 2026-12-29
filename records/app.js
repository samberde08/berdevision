// Berdevision record store. Units are meters. The shop behind the counter is one rendered picture
// projected onto simple walls, so it keeps real light and depth; everything on the counter is live 3D.
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {tracks,pts} from './data.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

import {SHELVES,firstShelf,line} from './albums.js';
let shelf=firstShelf(),ALBUMS=shelf.a,N=ALBUMS.length;
const $=i=>document.getElementById(i),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=t=>{t=clamp(t);return t*t*(3-2*t)},seg=(t,a,b)=>ss((t-a)/(b-a));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=Math.min(innerWidth,innerHeight)<600;

/* ---------- renderer ---------- */
let R;try{R=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})}catch{location.replace('flat.html'+location.hash);throw 0}
$('stage').append(R.domElement);R.domElement.tabIndex=0;R.domElement.setAttribute('aria-label','Record store. Scroll or use the arrow keys to flip through records, Enter to play.');
R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.12;
const S=new T.Scene(),cam=new T.PerspectiveCamera(44,1,.03,20);S.background=new T.Color(0x050505);
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}),fx=new EffectComposer(R,rt);
fx.addPass(new RenderPass(S,cam));const bloom=new UnrealBloomPass(new T.Vector2(4,4),.13,.35,1.0);if(small){const z=bloom.setSize.bind(bloom);bloom.setSize=(w,h)=>z(w/2,h/2)}fx.addPass(bloom);fx.addPass(new OutputPass());

/* ---------- loading ---------- */
let got=0,want=1;const bump=()=>{$('lr').setAttribute('width',664*clamp(++got/want))};
const TL=new T.TextureLoader(),AN=R.capabilities.getMaxAnisotropy();
const tex=(u,srgb,rep)=>{want++;return new Promise((ok,no)=>TL.load(u,x=>{if(srgb)x.colorSpace=T.SRGBColorSpace;x.anisotropy=Math.min(8,AN);if(rep){x.wrapS=x.wrapT=T.RepeatWrapping;x.repeat.set(...rep)}bump();ok(x)},undefined,no))};
const wood=async(n,rep)=>{const [map,normalMap,roughnessMap]=await Promise.all([tex(`t_${n}_Diffuse.jpg`,1,rep),tex(`t_${n}_nor_gl.jpg`,0,rep),tex(`t_${n}_Rough.jpg`,0,rep)]);return{map,normalMap,roughnessMap}};
const loadCovers=s=>s.covers??=Promise.all(s.a.map(a=>tex(a.k+'.jpg',1)));
let [covers,plate,envT,wd,ok]=await Promise.all([loadCovers(shelf),tex('plate.jpg'),tex('env.jpg'),wood('wood',[2.4,.7]),wood('oak',[1,1]),document.fonts?.load('800 40px Archivo').catch(()=>{})]).catch(()=>{location.replace('flat.html'+location.hash);return new Promise(()=>{})});

// room picture is stored as sqrt(c/(1+c)) so lamps keep their real brightness
{const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.drawImage(envT.image,0,0);const d=g.getImageData(0,0,1024,512).data,f=new Float32Array(1024*512*4);
 for(let y=0;y<512;y++)for(let x=0;x<1024;x++){const i=(y*1024+x)*4,o=((511-y)*1024+x)*4;for(let q=0;q<3;q++){const e=Math.min(.985,(d[i+q]/255)**2);f[o+q]=e/(1-e)}f[o+3]=1}
 const t=new T.DataTexture(f,1024,512,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;
 const pm=new T.PMREMGenerator(R);S.environment=pm.fromEquirectangular(t).texture;S.environmentRotation.y=Math.PI/2*0;pm.dispose()}

/* ---------- the shop behind the counter ---------- */
const eye=new T.PerspectiveCamera(2*Math.atan(Math.tan(47.5*Math.PI/180)*plate.image.height/plate.image.width)*180/Math.PI,plate.image.width/plate.image.height,.1,20);
eye.position.set(0,1.42,1.5);eye.lookAt(0,1.12,-1);eye.updateMatrixWorld();
const roomM=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{m:{value:plate},vp:{value:new T.Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)},k:{value:0},tint:{value:new T.Color(1,1,1)},g:{value:0}},
 vertexShader:'varying vec4 p;uniform mat4 vp;void main(){vec4 w=modelMatrix*vec4(position,1.);p=vp*w;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:'varying vec4 p;uniform sampler2D m;uniform float k,g;uniform vec3 tint;void main(){vec2 u=p.xy/p.w*.5+.5;vec3 e=texture2D(m,clamp(u,.001,.999)).rgb;e=min(e*e,.985);vec3 c=e/(1.-e);float hot=smoothstep(.6,2.,max(c.r,max(c.g,c.b)));c*=mix(k,max(k,.55*step(.01,k)),hot);c+=e*tint*g;if(p.w<=0.)c=vec3(0.);gl_FragColor=vec4(c,1.);}'});
const add=(g,m,x=0,y=0,z=0,p=S)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
const pl=(w,h,x,y,z,rx,ry)=>{const o=add(new T.PlaneGeometry(w,h),roomM,x,y,z);o.rotation.set(rx,ry,0)};
pl(5.4,3,0,1.5,-3,0,0);pl(5.4,6.2,0,0,0,-Math.PI/2,0);pl(5.4,6.2,0,3,0,Math.PI/2,0);pl(6.2,3,-2.7,1.5,0,0,Math.PI/2);pl(6.2,3,2.7,1.5,0,0,-Math.PI/2);
add(new T.BoxGeometry(4.87,1.22,.35),roomM,0,.61,-2.825);add(new T.BoxGeometry(1.05,1.02,.85),roomM,-1.75,.51,-1.15);add(new T.BoxGeometry(1.05,1.02,.85),roomM,1.8,.51,-1.35);
// live neon tubes on top of the pictured sign
const neonM=new T.MeshBasicMaterial({color:0});for(const s of pts){const k=.95/664,c=new T.CatmullRomCurve3(s.map(([a,b])=>new T.Vector3((a-332)*k,1.86-(b-167)*k,-2.925)),true,'catmullrom',.1);add(new T.TubeGeometry(c,s.length*2,.0055,6,true),neonM)}

/* ---------- lights ---------- */
const spot=(x,y,z,tx,tz,col,i,a=.55)=>{const l=new T.SpotLight(col,i,6,a,.7,1.6);l.position.set(x,y,z);l.target.position.set(tx,.95,tz);l.castShadow=true;l.shadow.mapSize.set(small?1024:2048,small?1024:2048);l.shadow.bias=-.0006;l.shadow.normalBias=.003;l.shadow.radius=5;l.shadow.camera.near=.4;l.shadow.camera.far=3;S.add(l,l.target);return l};
const L1=spot(-.75,2.15,.75,-.42,-.05,0xffe2c4,8.5),L2=spot(.75,2.2,.55,.35,-.05,0xffe4c8,8),fill=new T.DirectionalLight(0xe8edff,.55);fill.position.set(-.2,1.6,3);S.add(fill);
RectAreaLightUniformsLib.init();const glow=new T.RectAreaLight(0xffffff,0,.3,.3);S.add(glow);
const lamps=[[L1,8.5],[L2,8],[fill,.55]];

/* ---------- counter, crate, speakers ---------- */
const std=o=>new T.MeshStandardMaterial(o),phy=o=>new T.MeshPhysicalMaterial(o),Y0=.905;
const sh=(o,c=true,r=true)=>{o.traverse(q=>{if(q.isMesh){q.castShadow=c;q.receiveShadow=r}});return o};
const topM=sh(add(new RoundedBoxGeometry(3.4,.05,.8,3,.006),phy({...wd,color:0xc9bdb0,roughness:.8,normalScale:new T.Vector2(.5,.5),clearcoat:.35,clearcoatRoughness:.5}),0,Y0-.025,-.05),false);
const baseM=sh(add(new T.BoxGeometry(3.3,.86,.6),std({color:0x0a0a0a,roughness:.7}),0,.43,-.1),false);
const cvs=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,AN);return t};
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
const cones=[],spk=[];for(const s of[-1,1]){const g=new T.Group();g.position.set(s*.68,Y0+.15,-.24);spk.push(g);g.rotation.y=-s*.22;S.add(g);
 add(new RoundedBoxGeometry(.18,.3,.2,3,.006),std({map:wd.map,color:0xffffff,roughness:.5}),0,0,0,g);add(new T.BoxGeometry(.166,.286,.004),std({color:0x101010,roughness:.8}),0,0,.101,g);
 const ring=(r,y)=>add(new T.TorusGeometry(r,.004,12,48),std({color:0x8a8a8a,metalness:1,roughness:.35}),0,y,.104,g);ring(.064,-.05);ring(.02,.085);
 const c=add(new T.LatheGeometry([[0,-.004],[.02,-.003],[.024,-.012],[.052,.004],[.056,.007],[.062,.002]].map(p=>new T.Vector2(...p)),48),std({color:0x1c1c1c,roughness:.7,side:T.DoubleSide}),0,-.05,.108,g);c.rotation.x=Math.PI/2;cones.push(c);
 add(new T.SphereGeometry(.013,24,16),std({color:0x222222,roughness:.35}),0,.085,.098,g);sh(g)}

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
const arm=new T.Group(),lift=new T.Group();arm.position.set(AX,TOP+ARMY,AZ);arm.add(lift);tt.add(arm);
add(new T.CylinderGeometry(.0125,.0125,.02,40),metal,0,-.002,0,arm);
{const c=new T.CatmullRomCurve3([[-.035,0,0],[0,0,0],[.06,0,-.001],[.115,0,-.010],[.165,-.001,-.012],[.205,-.003,-.006],[HX-.014,-.0045,-.0045]].map(p=>new T.Vector3(...p)));add(new T.TubeGeometry(c,60,.0042,16),metal,0,0,0,lift);
 const w=add(new T.CylinderGeometry(.0155,.0155,.034,48),std({color:0x9a9a9a,metalness:1,roughness:.3}),-.052,0,0,lift);w.rotation.z=Math.PI/2;const w2=add(new T.CylinderGeometry(.0158,.0158,.006,48),blk,-.032,0,0,lift);w2.rotation.z=Math.PI/2;
 const h=new T.Group();h.position.set(HX,HY,0);h.rotation.y=-HA;lift.add(h);add(new RoundedBoxGeometry(.036,.004,.018,2,.0015),blk,0,0,0,h);add(new RoundedBoxGeometry(.022,.009,.014,2,.0015),wht,.004,-.006,0,h);add(new T.BoxGeometry(.012,.0015,.002),metal,.022,.001,.012,h);add(new T.ConeGeometry(.0009,.004,8),metal,.012,-.0125,0,h).rotation.x=Math.PI}
add(new T.CylinderGeometry(.004,.005,.03,16),blk,AX+Math.cos(REST)*.1+Math.sin(REST)*.008,TOP+.015,AZ+Math.sin(REST)*.1-Math.cos(REST)*.008,tt);
{const p=add(new T.BoxGeometry(.012,.0012,.11),blk,.2,TOP+.0004,.03,tt);add(new RoundedBoxGeometry(.018,.009,.009,2,.002),metal,.2,TOP+.004,.03,tt)}
sh(tt);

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
let sleeves=[];const GAP=()=>Math.min(.021,.105/Math.max(1,N-1));
const makeSleeves=()=>{for(const s of sleeves){S.remove(s.g);const k=s.m.material[5];k.map.dispose();k.dispose();s.front.dispose()}const x0=crate.position.x;sleeves=ALBUMS.map((a,i)=>{const c=hot(a.k),st=`rgb(${[c.r,c.g,c.b].map(v=>Math.round(20+v*34))})`;
 const back=cvs(1024,1024,g=>{g.fillStyle=st;g.fillRect(0,0,1024,1024);g.fillStyle='#fff';g.font='800 76px Archivo,Arial';let y=140;const ws=a.t.split(' ');let l='';for(const w of ws){if(g.measureText(l+w).width>860){g.fillText(l,76,y);y+=84;l=''}l+=w+' '}g.fillText(l,76,y);g.font='500 46px Archivo,Arial';g.fillText(a.by||shelf.name,76,y+76);if(a.s)g.fillText(a.s,76,860);g.fillText('Album dive by Berdevision',76,924);bird(g,800,868,150,'#fff')});
 const front=std({map:covers[i],roughness:.42,envMapIntensity:.7}),bk=std({map:back,roughness:.5}),g=new T.Group(),m=add(sg,[edge,edge,edge,edge,front,bk],0,SZ/2,0,g);sh(g);S.add(g);m.userData={act:'sleeve',i};return{g,m,front,i,base:new T.Vector3(x0,Y0+.016,.045-i*GAP()),lift:0,hov:0}})};makeSleeves();
// the rest of the crate: a divider and plain sleeves
const rest=new T.Group();S.add(rest);
{const cols=[0x15130f,0xcfc7b4,0x6b1c14,0x1c2b3f,0x8a6a34,0x25382c,0x2a2a2c,0xb9b2a4,0x40222f,0x94402a,0x10100f,0xd8d3c6],q=new T.InstancedMesh(new T.BoxGeometry(SZ,SZ,TH),std({roughness:.6}),14),o=new T.Object3D();
 for(let i=0;i<14;i++){o.position.set((Math.sin(i*7.3)*.002),Y0+.016,-.092-i*.0082);o.rotation.x=-.2-(i%3)*.004;o.translateY(SZ/2+Math.sin(i*3.1)*.002);o.updateMatrix();q.setMatrixAt(i,o.matrix);q.setColorAt(i,new T.Color(cols[i%12]))}sh(q);rest.add(q);
 const card=()=>cvs(1024,1190,(g,w,h)=>{g.fillStyle='#f1f1ef';g.fillRect(0,110,w,h);g.beginPath();g.roundRect(330,0,364,160,18);g.fill();g.fillStyle='#0b0b0b';g.font='800 62px Archivo,Arial';g.textAlign='center';g.fillText(shelf.name,512,86)});let t=card();
 const d=new T.Group();d.position.set(0,Y0+.016,-.083);d.rotation.x=-.2;rest.add(d);const m=add(new T.PlaneGeometry(SZ,SZ*1190/1024),std({map:t,transparent:true,alphaTest:.5,side:T.DoubleSide,roughness:.7}),0,SZ*1190/2048,0,d);sh(d);rest.name2=()=>{t.dispose();m.material.map=t=card()}}
// little stand the playing sleeve leans on
const stand=new T.Group();S.add(stand);add(new RoundedBoxGeometry(.24,.013,.06,2,.003),std({...ok,color:0xd9b48c}),0,.0065,0,stand);add(new RoundedBoxGeometry(.24,.02,.006,2,.002),std({...ok,color:0xd9b48c}),0,.012,.027,stand);decal(.075,.0141,0,.0115,.0304,cvs(1024,192,(g,w)=>{g.fillStyle='#fff';g.font='700 150px Archivo,Arial';g.textAlign='center';g.fillText('Now playing',w/2,150)}),stand,0,.9);
for(const x of[-.08,.08]){const b=add(new T.CylinderGeometry(.0022,.0022,.13,12),metal,x,.075,-.022,stand);b.rotation.x=-.14}
sh(add(new RoundedBoxGeometry(.3,.09,.075,2,.003),std({...ok,color:0xd9b48c}),0,-.045,0,stand));sh(stand);

/* ---------- video and sound ---------- */
const v=document.createElement('video');v.loop=true;v.playsInline=true;v.preload='auto';v.volume=.8;v.crossOrigin='anonymous';
const vt=new T.VideoTexture(v);vt.colorSpace=T.SRGBColorSpace;vt.anisotropy=4;const vm=new T.MeshBasicMaterial({map:vt});
let AC=null;const vol=()=>+$('vol').value;
function wake(){try{AC??=new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch{}}
function noise(len,f,q,g,type='bandpass',at=0){if(!AC||AC.state!=='running')return;const n=AC.sampleRate*len|0,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/n*5);const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),a=AC.createGain();s.buffer=b;fl.type=type;fl.frequency.value=f;fl.Q.value=q;a.gain.value=g*vol();s.connect(fl).connect(a).connect(AC.destination);s.start(AC.currentTime+at)}
const flick=()=>noise(.07,1500+Math.random()*900,.8,.2),slide=()=>noise(.35,3200,.6,.09),thud=()=>{noise(.12,130,1,.9,'lowpass');noise(.03,2400,1,.16)};
function crackle(s){for(let t=0;t<s;t+=.02+Math.random()*.09)noise(.006,2500+Math.random()*3500,1.5,.05+Math.random()*.12,'bandpass',t)}

/* ---------- state ---------- */
let pos=0,goal=0,cur=0,mode='browse',play=-1,t0=0,clock=0,spin=0,spinV=0,armA=REST,armL=.05,dim=1,intro=0,used=false,near=false,pushed=false,pushT=-9,queue=null,swipe=null,paused=false,sweep=null,scr=null,kick=0,neon=0;
const port=()=>innerWidth/innerHeight<.85;
// beside the crate on a wide screen, right in front of it on a tall one
const standPos=()=>port()?new T.Vector3(0,Y0+.104,.18):new T.Vector3(.17,Y0+.09,-.275);
let fold=0;
function layout(){const p=port(),x=p?0:-.27;crate.position.x=rest.position.x=x;for(const s of sleeves)s.base.x=x;
 tt.position.set(p?.012:.2,Y0,p?.445:-.03);stand.visible=!p;spk[0].position.x=p?-.37:-.68;spk[1].position.x=p?.37:.68;
 topM.scale.z=p?1.5:1;topM.position.z=p?.15:-.05;baseM.position.z=p?.3:-.1;
 L1.target.position.set(x+.06,.95,p?.05:-.05);L2.target.position.set(p?.05:.2,.95,p?.4:-.05);L2.position.z=p?1.1:.55}
const FLIP=new T.Quaternion(0,1,0,0),q0=new T.Quaternion(),E=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
const mid=(row,b)=>b&&row.scrollTo({left:b.offsetLeft-row.offsetLeft-(row.clientWidth-b.offsetWidth)/2,behavior:calm?'auto':'smooth'});
function label(){stir();$('hud').classList.toggle('on',mode==='play');const a=ALBUMS[cur],o=mode!=='browse';$('kick').textContent='Album dives: '+shelf.name;$('title').textContent=a.t;$('sub').textContent=line(a,o)||'\u00a0';$('go').textContent=o?'Put it back':'Play it';$('pp').hidden=mode!=='play';$('pp').textContent=paused?'Resume':'Pause';$('zoom').hidden=mode!=='play';$('zoom').textContent=near?'Step back':'Watch up close';
 [...$('songs').children].forEach((b,i)=>{const on=i===cur,was=b.getAttribute('aria-current')==='true';b.setAttribute('aria-current',on);if(on&&!was)mid($('songs'),b)})}
function list(){$('songs').replaceChildren(...ALBUMS.map((a,i)=>{const b=document.createElement('button');b.textContent=a.t;b.setAttribute('aria-label','Play '+a.t);b.onclick=()=>pick(i);return b}));$('songs').scrollLeft=0;
 [...$('arts').children].forEach((b,i)=>{const on=SHELVES[i]===shelf;b.setAttribute('aria-pressed',on);if(on)mid($('arts'),b)})}
// changing artist: this set of records lifts out of the crate and the next set comes down
let swap=null,want4=null;
SHELVES.forEach(s=>{const b=document.createElement('button');b.textContent=s.name;b.onclick=()=>go2(s);$('arts').append(b)});
function go2(s){if(s===shelf&&!swap)return void(want4=null);used=true;want4=s;loadCovers(s).catch(()=>{s.covers=null;if(want4===s)want4=null});[...$('arts').children].forEach((b,i)=>b.setAttribute('aria-pressed',SHELVES[i]===s));queue=null;if(mode!=='browse')back()}
function swapStep(){if(!swap&&want4&&mode==='browse'&&!sweep){swap={t:clock,out:1};flick()}
 if(!swap)return;const u=(clock-swap.t)/(calm?.01:swap.out?.5:.65);if(u<1||swap.wait)return;
 if(swap.out){const s=want4;if(!s||s===shelf){want4=null;swap={t:clock,out:0};list();return}swap.wait=1;
  Promise.resolve(s.covers??loadCovers(s)).then(c=>{shelf=s;want4=want4===s?null:want4;ALBUMS=s.a;N=ALBUMS.length;covers=c;cur=pos=goal=0;play=-1;makeSleeves();rest.name2();try{history.replaceState(null,'','#'+s.id)}catch{};list();label();swap={t:clock,out:0};slide()},()=>{want4=null;swap={t:clock,out:0};list()})}
 else swap=null}
const rise=i=>{if(!swap)return 0;if(swap.wait)return 1;const d=.25*i/Math.max(1,N-1),u=clamp((clock-swap.t)/(calm?.01:swap.out?.5:.65)*1.25-d);return swap.out?u*u*u:1-(1-(1-u)**3)};
function prime(i){wake();if(play>=0){const s=sleeves[play];s.m.material=[edge,edge,edge,edge,s.front,s.m.material[5]]}delete v.dataset.go;const a=ALBUMS[i];if(!a.v){v.removeAttribute('src');delete v.dataset.k;v.load();return}
 // the tap itself has to start playback or phones keep the sound off
 v.muted=false;v.volume=0;const first=v.dataset.k!==a.k;if(first){v.src=a.k+'.mp4';v.dataset.k=a.k}v.play().then(()=>{if(!v.dataset.go){v.pause();v.currentTime=0}}).catch(()=>{})}
function pick(i){if(swap||want4)return;used=true;if(mode==='browse'){prime(i);sweep=null;goal=i;queue=i}else if(i!==play){prime(i);queue=i;back()}}
function start(i){queue=null;pushed=false;play=i;cur=i;mode='pull';t0=clock;labM.map=covers[i];labM.needsUpdate=true;sleeves[i].pull=null;slide();label();done={}}
function back(){if(mode!=='play'&&mode!=='pull')return;if(mode==='pull'&&clock-t0<3.1)return void(want2=true);mode='back';t0=clock;near=false;v.pause();paused=false;done={};label()}
let done={},want2=false;const once=(k,f)=>{if(!done[k]){done[k]=1;f()}};
const zoom=o=>{pushed=true;near=o;if(o)pushT=clock;label()};
function toggle(){if(mode!=='play')return;paused=!paused;wake();if(ALBUMS[play].v)paused?v.pause():v.play().catch(()=>{paused=true;label()});label()}
function shuffle(){if(N<2||swap||want4)return;used=true;let i;do i=Math.floor(Math.random()*N);while(i===cur);const go=()=>{sweep={t:clock,a:pos,to:i}};prime(i);if(mode==='browse'){queue=null;go()}else{queue=-1-i;back()}}
function browse(d){used=true;if(mode!=='browse'||swap)return;sweep=null;goal=clamp(goal+d,-.25,N-.75)}
const step=d=>{if(mode==='browse'){used=true;sweep=null;queue=null;goal=clamp(Math.round(goal)+d,0,N-1)}else pick((play+d+N)%N)};

/* ---------- camera ---------- */
const look=new T.Vector3(),cp=new T.Vector3(),C={p:new T.Vector3(.1,1.72,2.6),t:new T.Vector3(0,1.35,-1)};let px=0,py=0,mx=0,my=0;
function want3(){const P=port(),V=(a,b,c)=>new T.Vector3(a,b,c);
 if(near&&mode==='play'){const s=sleeves[play].g,c=V(0,SZ/2,0).applyMatrix4(s.matrixWorld),n=V(0,0,1).applyQuaternion(s.quaternion),d=P?.98:.56;const q=c.clone().addScaledVector(n,d);return P?[V(.01,1.7,1.68).lerp(q,.66),V(.01,1.06,.2).lerp(c,.6)]:[q,c]} // on a phone, keep the needle in view under the video
 if(mode==='pull'&&clock-t0<1.5&&!P)return[V(0,1.32,1.2),V(0,1.17,-.1)];
 if(mode==='pull'||mode==='play')return P?[V(.01,1.7,1.68),V(.01,1.06,.2)]:[V(.05,1.29,1.05),V(.05,1.165,-.12)];
 if(used||P)return P?[V(.01,1.7,1.7),V(.01,1.05,.2)]:[V(-.06,1.36,1.1),V(-.04,1.175,-.12)];
 return[V(0,1.37,1.32),V(0,1.185,-.2)]}
function frameCam(dt){let[p,t]=want3();const a=innerWidth/innerHeight;if(!port()&&a<1.5){p=t.clone().add(p.sub(t).multiplyScalar(1.5/a))}
 const k=calm?1:1-Math.exp(-dt*(intro<2.2?1.6:near?mix(.05,2.1,ss((clock-pushT)/1.6)):2.5));C.p.lerp(p,k);C.t.lerp(t,k);px+=(mx-px)*Math.min(1,dt*3);py+=(my-py)*Math.min(1,dt*3);
 const s=near?.012:calm?0:.045;cam.position.set(C.p.x+px*s,C.p.y-py*s*.6,C.p.z);cam.lookAt(C.t)}
let quality=1,act=0;const stir=()=>{act=clock};for(const k of['pointermove','pointerdown','pointerup','wheel','keydown','click','resize'])addEventListener(k,stir,{capture:true,passive:true});
function size(){layout();const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,small?2.5:2)*quality;R.setPixelRatio(d);R.setSize(w,h,false);fx.setPixelRatio(d);fx.setSize(w,h);cam.aspect=w/h;cam.setViewOffset(w,h,0,Math.round($('hud').offsetHeight*(port()?.36:.17)),w,h);cam.updateProjectionMatrix()}

/* ---------- animation ---------- */
const tmp=new T.Vector3();
function crateSleeve(s){const f=ss(clamp(pos-s.i)*(1-fold)),sel=mode==='browse'?clamp(1-Math.abs(s.i-pos)*1.6):0;s.lift+=(sel*.022+s.hov*.018-s.lift)*.2;
 const ang=mix(-.2,1.06,f)+Math.sin(f*Math.PI)*.05;return{p:tmp.copy(s.base).add(new T.Vector3(0,s.lift*Math.cos(ang)+Math.sin(f*Math.PI)*.012+rise(s.i)*1.15,s.lift*Math.sin(ang))).clone(),q:E(ang,0,0)}}
const bez=(a,b,c,t)=>a.clone().multiplyScalar((1-t)**2).addScaledVector(b,2*t*(1-t)).addScaledVector(c,t*t);
function step3(dt){clock+=dt;intro+=dt;swapStep();
 // shop lights come on, then give way to the video while a record plays
 const on=calm?1:clamp((intro-.35)*1.1)*(intro<1.25?.55+.45*Math.sign(Math.sin(intro*31)):1),playing=mode==='play'&&!paused,tr=tracks[ALBUMS[Math.max(0,play)].k];
 let e=0;if(playing&&tr.e.length)e=tr.e[Math.floor(v.currentTime*30)%tr.e.length]/99;kick+=(e-kick)*(e>kick?.6:.16);
 fold=clamp(fold+dt*3*(port()&&(mode==='play'||mode==='pull'&&clock-t0>.35||mode==='back'&&clock-t0<.85)?1:-1));dim+=((mode==='play'?.34:mode==='pull'?.7:1)-dim)*Math.min(1,dt*2);const li=on*dim;
 roomM.uniforms.k.value=li*1.15;for(const[l,i]of lamps)l.intensity=i*on*mix(.42,1,(dim-.34)/.66);S.environmentIntensity=.85*on*mix(.5,1,(dim-.34)/.66);
 neon=on*(mode==='play'?.8+kick*.9:1);neonM.color.setRGB(2.6*neon,2.42*neon,2.25*neon);
 // crate
 if(sweep){const u=(clock-sweep.t)/2.1,n=N-1;goal=pos=u<.3?mix(sweep.a,n,ss(u/.3)):u<.66?mix(n,0,ss((u-.3)/.36)):mix(0,sweep.to,ss((u-.66)/.3));if(u>=1){goal=pos=sweep.to;const i=sweep.to;sweep=null;start(i)}}
 const was=Math.round(pos-.5);pos+=(goal-pos)*(calm?1:1-Math.exp(-dt*11));if(Math.abs(goal-pos)<.001)pos=goal;if(Math.round(pos-.5)!==was)flick();
 if(mode==='browse'){const c=clamp(Math.round(pos),0,N-1);if(c!==cur){cur=c;label()}if(queue!==null&&queue>=0&&Math.abs(pos-queue)<.02)start(queue)}
 const t=calm&&mode==='pull'?Math.max(clock-t0,2.5):clock-t0,sp=standPos();stand.position.copy(sp);
 for(const s of sleeves){if(s.i===play)continue;const c=crateSleeve(s);s.g.position.copy(c.p);s.g.quaternion.copy(c.q);s.m.material[4]!==s.front&&(s.m.material=[edge,edge,edge,edge,s.front,s.m.material[5]])}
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
   if(t>3.2){mode='play';t0=clock;paused=false;if(ALBUMS[play].v){v.dataset.go=1;try{v.currentTime=0}catch{}v.volume=vol();v.play().then(()=>{s.m.material=[edge,edge,edge,edge,vm,s.m.material[5]]}).catch(()=>{paused=true;label()})}label();if(want2){want2=false;back()}}
  }else if(mode==='play'){
   // once the needle is down and the dive is running, the camera moves in by itself
   if(!pushed&&t>.45&&!paused&&ALBUMS[play].v&&!v.paused&&v.readyState>2)zoom(true);
   s.g.position.copy(stP);s.g.quaternion.copy(stQ);disc.position.copy(onP);disc.quaternion.identity();const u=v.duration&&ALBUMS[play].v?v.currentTime/v.duration:.1;armA+=(angAt(mix(.141,.075,u))-armA)*Math.min(1,dt*4);armL=.0004+Math.sin(spin)*.0004;
  }else if(mode==='back'){
   if(s.m.material[4]!==s.front&&t>.25)s.m.material=[edge,edge,edge,edge,s.front,s.m.material[5]];
   armL=.12*seg(t,0,.2)-.07*seg(t,.6,.8);armA+=(REST-armA)*Math.min(1,dt*7);
   const c=seg(t,.3,.95),d=seg(t,.95,1.4),l=seg(t,.25,.9);const p=c<1?bez(stP,stP.clone().lerp(top,.5).add(new T.Vector3(0,port()?.12:.32,.1)),top,c):top.clone().lerp(h.p,d),q=stQ.clone().slerp(h.q,c);s.g.position.copy(p);s.g.quaternion.copy(q);
   const mid=p.clone().add(new T.Vector3(0,SZ/2,-.001).applyQuaternion(q));disc.position.copy(bez(onP,mid.clone().add(new T.Vector3(.4,.02,0)),mid,l));disc.quaternion.copy(q0.identity()).slerp(q.clone().multiply(E(Math.PI/2,0,0)),ss(l*1.9));disc.visible=l<.99;if(l>.6)once('s',slide);if(d>.6)once('f',flick);
   if(t>=1.42){mode='browse';play=-1;disc.visible=false;if(queue!==null&&queue<0){sweep={t:clock,a:pos,to:-1-queue};queue=null}else if(queue!==null)goal=queue;label()}}
 }
 // platter
 const run=(mode==='pull'&&t>2.35)||playing&&!scr;spinV+=((run?1:0)*3.49-spinV)*Math.min(1,dt*(run?2.2:3.2));spin-=spinV*dt;plat.rotation.y=spin;spinG.rotation.y=disc.visible&&(mode==='play'||mode==='pull'&&t>2.46)?spin:0;
 arm.rotation.y=-armA;lift.rotation.z=armL+DOWN;mat.visible=!(mode==='play'||mode==='pull'&&t>2.4);led.material.color.setRGB(spinV>.3?2.2:.25,spinV>.3?.08:.01,.02);cap.position.y=.004-.002*(mode==='play'&&!paused?1:0);
 for(const c of cones)c.position.z=.108+kick*.006;
 // the video lights the counter
 const s=sleeves[Math.max(0,play)],gi=mode==='play'?(ALBUMS[play].v&&!paused?1:.25):0;if(mode==='play'){const cs=tr.c,cc=cs[Math.floor(v.currentTime*5)%cs.length]||cs[0];glow.color.lerp(new T.Color(cc[0]/99,cc[1]/99,cc[2]/99),.12)}
 glow.intensity+=(gi*(1.1+kick*1.3)-glow.intensity)*.15;if(play>=0){glow.position.copy(tmp.set(0,.157,.004).applyMatrix4(s.g.matrixWorld));glow.quaternion.copy(s.g.quaternion).multiply(FLIP)}
 roomM.uniforms.tint.value.copy(glow.color);roomM.uniforms.g.value=glow.intensity*.045;vm.color.setScalar(paused?.6:1);
 frameCam(dt)}
let fr=0;function render(){R.shadowMap.needsUpdate=mode!=='play'||clock-t0<.6||fr++%20===0;fx.render()}

/* ---------- input ---------- */
const el=R.domElement,ray=new T.Raycaster(),m2=new T.Vector2();
function hit(e){m2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(m2,cam);
 const o=ray.intersectObjects([...sleeves.map(s=>s.m),tt,...(disc.visible?[disc]:[])],true)[0];if(!o)return null;if(o.object.userData.act)return{sleeve:o.object.userData.i};let q=o.object;while(q){if(q===disc||q===plat)return{disc:1,p:o.point};if(q===btn||q===cap)return{btn:1};q=q.parent}return{deck:1}}
let snap=0,put=0,drag=null,moved=false;const settle=d=>{const n=Math.round(goal);goal=clamp(d&&Math.abs(goal-n)>.12?(d>0?Math.ceil(goal):Math.floor(goal)):n,0,N-1)};
addEventListener('wheel',e=>{if(e.ctrlKey||e.target.closest?.('#songs,#arts'))return;e.preventDefault();let d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(e.deltaMode)d*=30;d=clamp(d,-160,160);
 if(mode!=='browse'){put+=d;clearTimeout(snap);snap=setTimeout(()=>put=0,200);if(mode==='play'&&Math.abs(put)>120){put=0;queue=null;back()}return}
 queue=null;browse(d/340);clearTimeout(snap);snap=setTimeout(()=>settle(d),140)},{passive:false});
const angle=e=>{const h=ray;m2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);h.setFromCamera(m2,cam);const p=new T.Vector3();if(!h.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-(Y0+TOP+.02)),p))return 0;return Math.atan2(p.z-tt.position.z,p.x-tt.position.x-PX)};
el.addEventListener('pointerdown',e=>{if(e.button)return;moved=false;const h=hit(e);drag={x:e.clientX,y:e.clientY,g:goal,p:0,v:0,t:e.timeStamp,h};if(h?.disc&&mode==='play'&&ALBUMS[play].v)drag.a=angle(e);el.setPointerCapture?.(e.pointerId)});
el.addEventListener('pointermove',e=>{mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1;
 if(!drag){const h=hit(e);sleeves.forEach(s=>s.hov=mode==='browse'&&h?.sleeve===s.i?1:0);el.style.cursor=h&&(h.sleeve!==undefined||h.btn||h.disc)?'pointer':mode==='browse'?'grab':'default';return}
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y,m=Math.abs(dx)>Math.abs(dy)?-dx:dy;if(!moved&&Math.abs(m)<7)return;moved=true;
 if(drag.a!==undefined){ // hold the record and turn it, the video follows
  if(!scr){scr={on:!paused};v.pause()}let a=angle(e),d=a-drag.a;d=Math.atan2(Math.sin(d),Math.cos(d));drag.a=a;spin-=d;spinV=0;if(v.duration&&!v.seeking)v.currentTime=((v.currentTime+d/3.49)%v.duration+v.duration)%v.duration;if(Math.abs(d)>.03)noise(.05,700+Math.abs(d)*4000,1.2,.14);return}
 if(mode!=='browse')return;used=true;queue=null;sweep=null;const p=m/(Math.min(innerWidth,innerHeight)*.24);drag.v=(p-drag.p)/Math.max(1,e.timeStamp-drag.t);drag.p=p;drag.t=e.timeStamp;goal=clamp(drag.g+p,-.25,N-.75)});
const up=e=>{if(!drag)return;const d=drag;drag=null;if(scr){const o=scr.on;scr=null;if(o)v.play().catch(()=>{});return}
 if(moved){if(mode==='browse'){const s=e.timeStamp-d.t<80?d.v:0;goal+=clamp(s*150,-2,2);settle(s)}return}
 const h=d.h;if(!h)return;if(h.sleeve!==undefined)mode==='browse'?pick(h.sleeve):h.sleeve===play&&mode==='play'&&zoom(!near);else if(h.btn||h.disc)mode==='browse'?pick(cur):toggle()};
el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('shuf').onclick=shuffle;$('pp').onclick=toggle;$('zoom').onclick=()=>zoom(!near);
$('go').onclick=()=>mode==='browse'?pick(cur):(queue=null,back());$('vol').oninput=()=>v.volume=vol();
addEventListener('keydown',e=>{if(e.target.type==='range'||e.metaKey||e.ctrlKey)return;const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];if(d){e.preventDefault();step(d)}else if(e.key==='Escape'){if(near)zoom(false);else{queue=null;back()}}else if(e.key==='Enter'&&e.target===el)pick(cur);else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();mode==='play'?toggle():pick(cur)}});
addEventListener('resize',size);document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play'&&!paused)toggle()});

/* ---------- go ---------- */
list();size();label();bump();step3(.016);
if(location.hash!=='#still'){let last=performance.now(),slow=0,crawl=0;R.setAnimationLoop(n=>{const raw=n-last,dt=Math.min(.05,raw/1000);last=n;
 // a computer with no graphics chip gets the simple version instead
 crawl=raw>450?crawl+1:0;if(crawl>7&&mode==='browse')return location.replace('flat.html'+location.hash);
 // drop the resolution a little on machines that can't keep up
 if(raw<250)slow=slow*.97+raw*.03;if(slow>50&&intro>3&&quality>.7){quality-=.15;slow=16;size()}
 step3(dt);if(mode!=='browse'||swap||want4||sweep||intro<6||clock-act<3)render()})}
else Object.assign(window,{step3,render,pick,shuffle,browse,back,V:v,put:o=>{if('near'in o)near=o.near},go2:i=>go2(SHELVES[i]),st:()=>({shelf:shelf.id,swap:!!swap,n:N,mode,cur,play,pos,clock,armA,REST})});
$('load').classList.add('done');window.ready=1;
