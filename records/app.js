// Album dives by Berdevision: one crate of records and a record player. Units are meters.
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {tracks} from './data.js';
import {light} from './light.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

import {SHELVES,firstShelf,line} from './albums.js';
import {early,turnTo} from './early.js';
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
const bloom=new UnrealBloomPass(new T.Vector2(4,4),.13,.35,1.0);{const z=bloom.setSize.bind(bloom);bloom.setSize=(w,h)=>z(w/2,h/2)}fx.addPass(bloom);fx.addPass(new OutputPass());

/* ---------- loading ---------- */
const TL=new T.TextureLoader(),AN=R.capabilities.getMaxAnisotropy(),nap=()=>new Promise(r=>setTimeout(r));
// pictures are unpacked away from the main thread, so a new cover never holds up a moving one
const flips=(async()=>{try{const c=document.createElement('canvas');c.width=1;c.height=2;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,1,1);const b=await createImageBitmap(await new Promise(r=>c.toBlob(r)),{imageOrientation:'flipY'});g.clearRect(0,0,1,2);g.drawImage(b,0,0);return g.getImageData(0,1,1,1).data[0]>200}catch{return false}})();
const image=async u=>{if(!await flips)return TL.loadAsync(u);const q=await fetch(u);if(!q.ok)throw u;const t=new T.Texture(await createImageBitmap(await q.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'}));t.flipY=false;t.needsUpdate=true;return t};
const tex=async(u,srgb,rep)=>{const x=await image(u);if(srgb)x.colorSpace=T.SRGBColorSpace;x.anisotropy=Math.min(8,AN);if(rep){x.wrapS=x.wrapT=T.RepeatWrapping;x.repeat.set(...rep)}return x};
const wood=async(n,rep,flat)=>{const [map,normalMap,roughnessMap]=await Promise.all([tex(`t_${n}_Diffuse.jpg`,1,rep),tex(`t_${n}_nor_gl.jpg`,0,rep),flat?null:tex(`t_${n}_Rough.jpg`,0,rep)]);return flat?{map,normalMap}:{map,normalMap,roughnessMap}};
const covers=[];
let [,envT,wallT,floorT,ok]=await Promise.all([Promise.all(ALBUMS.map((a,i)=>tex('s-'+a.k+'.jpg',1).then(t=>covers[i]=t))),TL.loadAsync('env.jpg'),wood('wall',[5,2.2],1),wood('floor',[3.6,2]),wood('oak',[1,1]),document.fonts?.load('800 40px Archivo').catch(()=>{})]).catch(()=>{location.replace('flat.html'+location.hash);return new Promise(()=>{})});

// room picture is stored as sqrt(c/(1+c)) so lamps keep their real brightness
{const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.drawImage(envT.image,0,0);const d=g.getImageData(0,0,1024,512).data,f=new Float32Array(1024*512*4);
 for(let y=0;y<512;y++)for(let x=0;x<1024;x++){const i=(y*1024+x)*4,o=((511-y)*1024+x)*4;for(let q=0;q<3;q++){const e=Math.min(.985,(d[i+q]/255)**2);f[o+q]=e/(1-e)}f[o+3]=1}
 const t=new T.DataTexture(f,1024,512,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;
 const pm=new T.PMREMGenerator(R);S.environment=pm.fromEquirectangular(t).texture;S.environmentRotation.y=Math.PI/2*0;pm.dispose()}

const add=(g,m,x=0,y=0,z=0,p=S)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};

/* ---------- lights ---------- */
const spot=(x,y,z,tx,tz,col,i,a=.55)=>{const l=new T.SpotLight(col,i,6,a,.7,1.6);l.position.set(x,y,z);l.target.position.set(tx,.95,tz);l.castShadow=true;l.shadow.mapSize.set(small?1024:2048,small?1024:2048);l.shadow.bias=-.0006;l.shadow.normalBias=.003;l.shadow.radius=5;l.shadow.camera.near=.4;l.shadow.camera.far=3;S.add(l,l.target);return l};
const L1=spot(-.75,2.15,.75,-.42,-.05,0xfff3e6,8.5),L2=spot(.75,2.2,.55,.35,-.05,0xfff4e9,8),fill=new T.DirectionalLight(0xe8edff,.55);fill.position.set(-.2,1.6,3);S.add(fill);
RectAreaLightUniformsLib.init();const glow=new T.RectAreaLight(0x000000,1,1,1);S.add(glow);
// one more lamp runs down the wall, so the plaster shows
const L3=new T.SpotLight(0xfff6ee,30,8,1.15,1,1.4);L3.position.set(0,3.6,-1.05);L3.target.position.set(0,1.2,-1.7);S.add(L3,L3.target);
const lamps=[[L1,8.5],[L2,8],[fill,.3],[L3,8]]; // (Dec 29, Sam) the overhead lamp on the wall is low, so what the projector throws stands out

/* ---------- the video, and what is on its way down the cables ---------- */
const v=document.createElement('video');v.loop=false;v.playsInline=true;v.preload='auto';v.volume=.8;v.crossOrigin='anonymous';
const vt=new T.VideoTexture(v);vt.colorSpace=T.SRGBColorSpace;vt.anisotropy=8;
const EN={eT:{value:0},eF:{value:0},eB:{value:0},eK:{value:0},c0:{value:new T.Color()},c1:{value:new T.Color()},c2:{value:new T.Color()}};
// t runs from the record player (0) to the projector (1); light travels between the tail eB and the front eF
const ENG=`uniform float eT,eF,eB,eK;uniform vec3 c0,c1,c2;
float en(float t,float p){float a=fract(t*1.5-eT+p),b=fract(t*2.7-eT*1.6+p*2.3);return smoothstep(eF,eF-.08,t)*smoothstep(eB-.08,eB,t)*(.17+(2.3*pow(a,4.)*smoothstep(1.,.96,a)+.6*pow(b,9.)*smoothstep(1.,.95,b))*(.75+eK*.7));}`;
/* ---------- floor and crate ---------- */
const std=o=>new T.MeshStandardMaterial(o),phy=o=>new T.MeshPhysicalMaterial(o),Y0=.905;
const sh=(o,c=true,r=true)=>{o.traverse(q=>{if(q.isMesh){q.castShadow=c;q.receiveShadow=r}});return o};
const cvs=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,AN);return t};
// PIC is the picture on the wall: center x, center y, size. WB is where the wall stands.
const WB=-1.6,PIC=new T.Vector3(0,1.9,1.5),GEAR=[0,1,2].map(()=>new T.Vector4(0,0,.1,.1)),GH=new T.Vector3(.2,.1,.1),glowT={value:null};
const PU={pT:{value:vt},pM:{value:null},pB:{value:null},pK:{value:0},pG:{value:0},pA:{value:new T.Color(0)},pR:{value:PIC},pL:{value:new T.Vector3()},gB:{value:GEAR},gH:{value:GH},gT:glowT};
const hook=(m,head,body)=>{m.onBeforeCompile=q=>{Object.assign(q.uniforms,PU,EN);q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wP;').replace('#include <project_vertex>','#include <project_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;');
 q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 wP;uniform sampler2D pT,pM,pB,gT;uniform float pK,pG;uniform vec3 pR,pL,gH,pA;uniform vec4 gB[3];'+ENG+head).replace('#include <emissivemap_fragment>',body)};return m};
{// plaster: the projector's picture lands on it, so the grain and trowel marks show through
 const m=hook(std({...wallT,color:0x9a9ca0,roughness:.93,envMapIntensity:.8,normalScale:new T.Vector2(.85,.85)}),'',`vec2 q=(wP.xy-pR.xy)/pR.z+.5,e=fwidth(q)*.8+.0016,a=smoothstep(-e,e,q)*smoothstep(-e,e,1.-q);float on=a.x*a.y;
 vec3 L=normalize((viewMatrix*vec4(pL,1.)).xyz+vViewPosition);float g=1.+(dot(normal,L)-dot(nonPerturbedNormal,L))*.75;g*=mix(1.,dot(diffuseColor.rgb,vec3(.333))/.128,.35);
 vec3 pic=pow(texture2D(pT,clamp(q,.001,.999)).rgb,vec3(2.2));vec2 o=max(abs(q-.5)-.5,0.);
 float lo=smoothstep(0.,.1,wP.y-${Y0.toFixed(3)});diffuseColor.rgb*=mix(.8,1.,lo);
 totalEmissiveRadiance+=pK*g*(pic*on*1.02+pG*on*(texture2D(pM,clamp(q,.01,.99)).rgb*.1+texture2D(pB,clamp(q,.03,.97)).rgb*.42)+lo*(mix(1.,.45,on)*texture2D(pB,.5+(clamp(q,0.,1.)-.5)*.86/(1.+length(o)*2.2)).rgb*.17*exp(-length(o)*4.)+pA*.085*exp(-length(o)*1.2)));`);
 const w=add(new T.PlaneGeometry(10,4.4),m,0,Y0+2.2,WB);w.receiveShadow=true;w.name='wall';
 // sealed concrete: it mirrors the picture, softer the further it is from the wall, and catches the light of the cables
 const f=hook(std({...floorT,color:0xe6e6ea,roughness:.7,envMapIntensity:.7,normalScale:new T.Vector2(.7,.7)}),`
 float bx(vec3 p,vec3 d,vec4 b,float h){vec3 lo=vec3(b.x-b.z,${Y0.toFixed(3)}-.1,b.y-b.w),hi=vec3(b.x+b.z,${Y0.toFixed(3)}+h,b.y+b.w),i=1./d,t0=(lo-p)*i,t1=(hi-p)*i,n=min(t0,t1),f=max(t0,t1);return min(f.x,min(f.y,f.z))-max(0.,max(n.x,max(n.y,n.z)));}`,`
 float ao=1.;for(int i=0;i<3;i++){vec2 d=abs(wP.xz-gB[i].xy)-gB[i].zw;float D=length(max(d,0.))+min(max(d.x,d.y),0.);ao*=1.-.72*exp(-max(D,0.)/.035)*step(-.004,D)-.9*step(D,-.004);}ao*=1.-.22*exp(-(wP.z-(${WB.toFixed(2)}))/.09);diffuseColor.rgb*=ao;
 vec3 nm=texture2D(normalMap,vNormalMapUv).xyz*2.-1.,V=normalize(wP-cameraPosition),N=normalize(vec3(nm.x*.05,1.,-nm.y*.05)),D=reflect(V,N);
 if(D.z<-.02){float s=(${WB.toFixed(2)}-wP.z)/D.z,rr=.016+s*.04*roughnessFactor;vec2 h=((wP+D*s).xy-pR.xy)/pR.z+.5,k=smoothstep(-rr,rr,h)*smoothstep(-rr,rr,1.-h);float oc=0.;for(int i=0;i<3;i++)oc=max(oc,smoothstep(0.,.05,bx(wP,D,gB[i],i==0?gH.x:i==1?gH.y:gH.z)));
  float F=.05+.95*pow(1.-max(dot(-V,N),0.),5.);totalEmissiveRadiance+=pK*F*(1.35-roughnessFactor)*(1.-oc*.92)*k.x*k.y*mix(texture2D(pM,clamp(h,.01,.99)).rgb,texture2D(pB,clamp(h,.03,.97)).rgb,smoothstep(.05,.2,rr))*4.6;}
 {float gx=(wP.x-pR.x)/pR.z+.5,dz=wP.z-(-1.6);vec3 bc=vec3(0.);for(int i=0;i<5;i++)bc+=texture2D(pB,vec2(clamp(gx,.03,.97),.1+.2*float(i))).rgb;float ex=max(abs(gx-.5)-.5,0.);totalEmissiveRadiance+=diffuseColor.rgb*bc*.2*pK*exp(-dz/.8)*exp(-ex*2.2)*2.4*(1.+pG*5.);}
 vec4 w=texture2D(gT,vec2((wP.x+1.2)/2.4,(wP.z+.6)/1.8));totalEmissiveRadiance+=diffuseColor.rgb*(c0*w.r*en(w.a,0.)+c1*w.g*en(w.a,.37)+c2*w.b*en(w.a,.71))*1.5;`);
 const fl=add(new T.PlaneGeometry(10,5.6),f,0,Y0,WB+2.8);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;
}
const birdPath=new Path2D(document.querySelector('#bird path').getAttribute('d'));
const bird=(g,x,y,w,c)=>{g.save();g.translate(x,y);g.scale(w/664,w/664);g.fillStyle=c;g.fill(birdPath,'evenodd');g.restore()};
// (Dec 29, Sam) with no record playing the projector shows the Berdevision bird on the wall
// it sits low on the wall, right above the crate and the record player, where the opening view can see all of it
const logoT=cvs(1024,1024,()=>{}),logoC=new T.Color(.04,.04,.04),LOGO=.9,LG=new T.Vector3();
function logoDraw(){const p=port(),w=p?.5:.74,h=w*334/664;LG.set(p?.06:-.03,p?1.36:1.43,w);const g=logoT.image.getContext('2d'),k=1024/PIC.z;g.fillStyle='#000';g.fillRect(0,0,1024,1024);bird(g,((LG.x-w/2-PIC.x)/PIC.z+.5)*1024,(.5-(LG.y+h/2-PIC.y)/PIC.z)*1024,w*k,'#fff');logoT.needsUpdate=true}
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
/* ---------- projector, wired to the record player ---------- */
const prj=new T.Group();S.add(prj);const PW=.25,PH=.098,PD=.22;let lens,lampLed;
{const y=.012+PH/2;add(new RoundedBoxGeometry(PW,PH,PD,6,.016),wht,0,y,0,prj);
 for(const x of[-1,1])for(const z of[-1,1])add(new T.CylinderGeometry(.013,.015,.014,24),blk,x*(PW/2-.03),.007,z*(PD/2-.03),prj);
 // back panel, facing the room: vents, sockets, a small light
 add(new RoundedBoxGeometry(PW-.03,PH-.026,.004,2,.0015),blk,0,y,PD/2,prj);
 const sl=new T.InstancedMesh(new RoundedBoxGeometry(.003,.05,.0024,1,.001),std({color:0x2b2b2d,roughness:.5}),11),o=new T.Object3D();for(let i=0;i<11;i++){o.position.set(.028+i*.0068,y,PD/2+.0025);o.updateMatrix();sl.setMatrixAt(i,o.matrix)}prj.add(sl);
 const sd=new T.InstancedMesh(new T.BoxGeometry(.0016,.045,.0035),blk,40);for(let i=0;i<40;i++){o.position.set((i<20?-1:1)*(PW/2),y,-.065+(i%20)*.0068);o.updateMatrix();sd.setMatrixAt(i,o.matrix)}prj.add(sd);
 lampLed=add(new T.SphereGeometry(.0026,16,10),new T.MeshBasicMaterial({color:0x300000}),-.1,y+.025,PD/2+.003,prj);
 // lens, facing the wall
 const cy=(r1,r2,h,m,z)=>{const c=add(new T.CylinderGeometry(r1,r2,h,64),m,.045,y+.002,z,prj);c.rotation.x=-Math.PI/2;return c};
 cy(.043,.043,.012,blk,-PD/2-.004);cy(.036,.038,.03,metal,-PD/2-.02);cy(.033,.033,.012,blk,-PD/2-.038);
 lens=add(new T.CircleGeometry(.028,48),new T.MeshBasicMaterial({color:0x050505}),.045,y+.002,-PD/2-.0445,prj);lens.rotation.y=Math.PI;
 // focus ring on top, and the bird
 add(new T.CylinderGeometry(.0255,.0255,.003,48),blk,.045,.012+PH+.0008,-.062,prj);add(new T.CylinderGeometry(.022,.022,.009,64),metal,.045,.012+PH+.004,-.062,prj);
 decal(.075,.0377,-.0,.012+PH+.0006,.055,birdT('#0b0b0b'),prj,-Math.PI/2);sh(prj)}
const cabs=[0,1,2].map(i=>{const m=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({uniforms:{...EN,ph:{value:[0,.37,.71][i]},am:{value:1}},vertexShader:'varying vec3 n,p;varying float t;void main(){t=uv.x;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}',
 // clear tube with a lit core
 fragmentShader:`varying vec3 n,p;varying float t;uniform float ph,am;${ENG}
 void main(){vec3 N=normalize(n),V=normalize(-p);float f=max(dot(N,V),0.),e=en(t,ph),up=N.y*.5+.5;vec3 c=c${i};
 vec3 L=normalize((viewMatrix*vec4(.3,1.,.35,0.)).xyz);float s=pow(max(dot(N,normalize(L+V)),0.),70.);
 vec3 g=vec3(.012,.012,.014)+am*(vec3(.09)*up*up+vec3(.3)*pow(1.-f,2.5)*up+s*.9);g+=am*vec3(.16,.16,.17)*smoothstep(.9,.98,f);
 float k=smoothstep(.1,.95,f);g+=e*(c*(.22+1.15*k*k)+vec3(.55)*max(c.r,max(c.g,c.b))*pow(f,14.)*smoothstep(.7,2.,e));gl_FragColor=vec4(g,1.);}`}));m.castShadow=true;m.frustumCulled=false;S.add(m);return m});
const plugs=new T.Group();S.add(plugs);let wired='';
function wire(){const P=port(),key=P+'';if(key===wired)return;wired=key;plugs.clear();const V=(x,y,z)=>new T.Vector3(x,Y0+y,z),r=.0078,GX=96,GZ=80,G=new Float32Array(GX*GZ*4),A=new Float32Array(GX*GZ);
 cabs.forEach((m,i)=>{const k=i-1,e=new T.Vector3(-.07+i*.034,.046,PD/2+.004).applyMatrix4(prj.matrix);e.y-=Y0;let a,pts;
  // (Dec 29, Sam) the three cables run as lanes of one road, side by side the whole way, so they can never pass through each other
  const tx=tt.position.x,tz=tt.position.z,lanes=(C,us)=>{const c=new T.CatmullRomCurve3(C.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');return us.map(([u,s])=>{const p=c.getPointAt(u),t=c.getTangentAt(u);return V(p.x-k*t.z*s,r,p.z+k*t.x*s)})};
  if(P){a=V(tx+.1+i*.036,.045,tz-.182);const px=e.x-k*.034,pz=e.z+k*.0025;
   pts=[a,V(a.x,.038,a.z-.022),V(a.x+.001,.012,a.z-.055),...lanes([[tx+.136,tz-.182],[tx+.138,tz-.25],[tx+.158,tz-.34],[tx+.2,tz-.425],[px+.014,pz+.185],[px+.004,pz+.1],[px,pz]],[[.22,.036],[.36,.036],[.5,.035],[.64,.034],[.76,.034]]),V(e.x+.002,.02,e.z+.05),V(e.x,.042,e.z+.022),V(e.x,e.y,e.z)]}
  // out of the side, one sweep over the floor, and up into the back of the projector
  else{a=V(tx+.232,.043,tz-.02+i*.042);const px=e.x-k*.034,pz=e.z+k*.0045;
   pts=[a,V(a.x+.028,.037,a.z),V(a.x+.07,.012,a.z+.006),...lanes([[tx+.232,tz+.022],[tx+.3,tz+.028],[tx+.4,tz+.058],[tx+.52,tz+.075],[tx+.6,tz+.02],[tx+.585,tz-.075],[px+.045,pz+.14],[px+.008,pz+.07],[px,pz]],[[.2,.042],[.32,.04],[.44,.038],[.55,.036],[.66,.035],[.77,.034]]),V(e.x+.003,.02,e.z+.05),V(e.x,.042,e.z+.022),V(e.x,e.y,e.z)]}
  const c=new T.CatmullRomCurve3(pts,false,'centripetal');m.geometry.dispose();m.geometry=new T.TubeGeometry(c,160,r,14);
  for(const[p,d]of[[pts[0],pts[1]],[pts.at(-1),pts.at(-2)]]){const dir=d.clone().sub(p).normalize();for(const[rr,h,at,mt]of[[.0128,.005,.002,metal],[.0112,.02,.013,blk],[.0118,.003,.0215,metal]]){const q=add(new T.CylinderGeometry(rr,rr,h,28),mt,0,0,0,plugs);q.position.copy(p).addScaledVector(dir,at);q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir)}}
  // how much of each cable's light reaches each spot of the floor
  const q=c.getSpacedPoints(110);for(let z=0;z<GZ;z++)for(let x=0;x<GX;x++){const o=(z*GX+x)*4,wx=(x+.5)/GX*2.4-1.2,wz=(z+.5)/GZ*1.8-.6;let w=0;for(let j=0;j<=110;j++){const h=q[j].y-Y0+.012,d=(q[j].x-wx)**2+(q[j].z-wz)**2+h*h,g=h/(d*Math.sqrt(d));w+=g;G[o+3]+=g*j/110;A[z*GX+x]+=g}G[o+i]=w*.00022}});
 for(let i=0;i<GX*GZ;i++)G[i*4+3]/=A[i]||1;glowT.value?.dispose();const t=new T.DataTexture(G,GX,GZ,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;glowT.value=t;sh(plugs)}
// the album's own colors, read off its cover
const pal={};function colors(i){const k=ALBUMS[i].k;if(pal[k])return pal[k];const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(covers[i].image,0,0,32,32);const d=g.getImageData(0,0,32,32).data,b={};
 for(let j=0;j<d.length;j+=4){const m=Math.max(d[j],d[j+1],d[j+2]),n=Math.min(d[j],d[j+1],d[j+2]),q=m?(m-n)/m:0;if(m<28)continue;const h=new T.Color(d[j]/255,d[j+1]/255,d[j+2]/255).getHSL({}).h,key=q<.16?'g':Math.floor(h*14),w=q<.16?.1*m/255:q*q*(m/255);const e=b[key]??=[0,0,0,0];e[0]+=d[j]*w;e[1]+=d[j+1]*w;e[2]+=d[j+2]*w;e[3]+=w}
 let L=Object.values(b).sort((x,y)=>y[3]-x[3]);L=L.filter(x=>x[3]>L[0][3]*.07).slice(0,3).map(e=>{const m=Math.max(e[0],e[1],e[2]),h=[0,1,2].map(q=>e[q]/m);const lo=Math.min(...h);return new T.Color().setRGB(...h.map(z=>lo>.84?z:clamp((z-lo*.45)/(1-lo*.45))),T.SRGBColorSpace)});
 if(!L.length)L=[new T.Color(1,1,1)];while(L.length<3)L.push(L[L.length%Math.min(2,L.length)].clone());return pal[k]=L}

/* ---------- the beam: the picture's own light, seen in the air between the lens and the wall ---------- */
const BU={pB:PU.pB,pR:PU.pR,bL:{value:new T.Vector3()},bI:{value:0},bT:{value:0}},beam=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({uniforms:BU,side:T.BackSide,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
 vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 w;uniform sampler2D pB;uniform vec3 pR,bL;uniform float bI,bT;const float H0=.016;
 void cl(float a,float b,inout vec2 r){if(abs(b)<1e-6){if(a<0.)r.y=-1.;return;}float t=-a/b;if(b>0.)r.x=max(r.x,t);else r.y=min(r.y,t);}
 void main(){vec3 o=cameraPosition,d=normalize(w-o);float Z=${WB.toFixed(2)}-bL.z,s0=(o.z-bL.z)/Z,s1=d.z/Z;vec2 r=vec2(0.,length(w-o)+.001);cl(s0,s1,r);cl(1.-s0,-s1,r);
 vec2 k=pR.xy-bL.xy;float hk=pR.z*.5-H0;vec2 a=o.xy-bL.xy-k*s0,b=d.xy-k*s1;float h0=H0+hk*s0,h1=hk*s1;
 cl(h0-a.x,h1-b.x,r);cl(h0+a.x,h1+b.x,r);cl(h0-a.y,h1-b.y,r);cl(h0+a.y,h1+b.y,r);if(r.y<=r.x)discard;
 // walk through the lit air; every step has the color of the part of the picture that passes there
 float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 c=vec3(0.);
 for(int i=0;i<10;i++){vec3 p=o+d*mix(r.x,r.y,(float(i)+n)/10.);float s=(p.z-bL.z)/Z,h=H0+hk*s;vec2 q=(p.xy-bL.xy-k*s)/h;
  float e=smoothstep(1.,.72,abs(q.x))*smoothstep(1.,.72,abs(q.y)),air=1.+.16*sin(p.x*9.+bT*.21+2.*sin(p.y*5.-bT*.13))*sin(p.z*7.-bT*.17+p.y*6.);
  c+=(texture2D(pB,q*.46+.5).rgb+.012)*e*air*pow(.12/(h+.05),1.15)*(1.-.75*smoothstep(.35,1.,s));}
 gl_FragColor=vec4(c*(r.y-r.x)/10.*bI,1.);}`}));beam.frustumCulled=false;beam.visible=false;beam.renderOrder=5;S.add(beam);
function aim(){prj.updateMatrixWorld(true);lens.getWorldPosition(BU.bL.value);const L=BU.bL.value,c=[],q=[[-1,-1],[1,-1],[1,1],[-1,1]],z=WB+.004;for(const[x,y]of q)c.push(L.x+x*.016,L.y+y*.016,L.z);for(const[x,y]of q)c.push(PIC.x+x*PIC.z/2,PIC.y+y*PIC.z/2,z);
 beam.geometry.dispose();beam.geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(c,3)).setIndex([0,1,2,0,2,3,4,6,5,4,7,6,0,5,1,0,4,5,1,6,2,1,5,6,2,7,3,2,6,7,3,4,0,3,7,4])}
// a lamp is never perfectly steady: a slow drift, a faint shimmer, and now and then a small dip
let lit=1,dipT=2,dipA=0,bn=1;function lamp(dt){if(calm)return lit=1;const t=BU.bT.value+=dt;dipT-=dt;if(dipT<0){dipT=1.6+Math.random()*4;dipA=.5+Math.random()*.5}dipA*=Math.exp(-dt*9);
 const sh=Math.sin(t*61.3)*Math.sin(t*23.7+1.3)+.6*Math.sin(t*41.9+Math.sin(t*7.1)*2);return lit=1+.028*sh+.03*Math.sin(t*1.7+Math.sin(t*.9))-.13*dipA}

/* ---------- soft copies of the picture, for the light it throws ---------- */
const PJ=(()=>{const o={type:T.HalfFloatType,depthBuffer:false},n=96,acc=new T.WebGLRenderTarget(n,n,o),a=new T.WebGLRenderTarget(n,n,o),b=new T.WebGLRenderTarget(n,n,o);
 const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',flat={depthTest:false,depthWrite:false,vertexShader:vs};
 // each new frame is eased into the last ones, so fast cuts drift across the walls instead of flashing
 const m1=new T.ShaderMaterial({...flat,transparent:true,uniforms:{t:{value:null},k:{value:1}},fragmentShader:'varying vec2 u;uniform sampler2D t;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<16;i++)c+=pow(texture2D(t,u+(vec2(float(i%4),float(i/4))-1.5)/384.).rgb,vec3(2.2));gl_FragColor=vec4(c/16.,k);}'});
 const m2=new T.ShaderMaterial({...flat,uniforms:{t:{value:null},d:{value:new T.Vector2()}},fragmentShader:'varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-8;i<=8;i++){float g=exp(-float(i*i)/15.);c+=texture2D(t,clamp(u+d*float(i),.007,.993)).rgb*g;w+=g;}gl_FragColor=vec4(c/w,1.);}'});
 const q=new FullScreenQuad(m1),N=192,[x,y,z]=[0,1,2].map(()=>new T.WebGLRenderTarget(N,N,o));PU.pB.value=b.texture;PU.pM.value=z.texture;let first=true;
 const blur=(src,n,a,b)=>{q.material=m2;m2.uniforms.t.value=src.texture;m2.uniforms.d.value.set(1/n,0);R.setRenderTarget(a);q.render(R);m2.uniforms.t.value=a.texture;m2.uniforms.d.value.set(0,1/n);R.setRenderTarget(b);q.render(R)};
 return{reset(){first=true},draw(tex,dt,k){PU.pK.value=k;if(k<.004||!tex)return;const ac=R.autoClear,rt0=R.getRenderTarget();R.autoClear=false;
  m1.uniforms.t.value=tex;m1.uniforms.k.value=first?1:1-Math.exp(-dt*7);q.material=m1;R.setRenderTarget(acc);q.render(R);blur(acc,n,a,b);first=false;
  m1.uniforms.k.value=1;q.material=m1;R.setRenderTarget(x);q.render(R);blur(x,N,y,z);R.setRenderTarget(rt0);R.autoClear=ac}}})();

/* ---------- records ---------- */
const disc=new T.Group();S.add(disc);disc.visible=false;const spinG=new T.Group();disc.add(spinG);
{const n=512,d=new Uint8Array(n*n*4),r=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,q=Math.hypot(u,v)||1;d[i]=(u/q*.5+.5)*255;d[i+1]=(v/q*.5+.5)*255;d[i+2]=255;d[i+3]=255;
  const band=[.42,.55,.67,.78,.9].some(b=>Math.abs(q-b)<.006)?90:0;r[i]=r[i+1]=r[i+2]=150+Math.sin(q*420)*22+Math.sin(q*97)*14+band;r[i+3]=255}
 const mk=a=>{const t=new T.DataTexture(a,n,n);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=AN;t.needsUpdate=true;return t};
 const face=phy({color:0x060606,roughness:.62,roughnessMap:mk(r),anisotropy:.92,anisotropyMap:mk(d),specularIntensity:1,clearcoat:.25,clearcoatRoughness:.3});
 for(const s of[1,-1]){const f=add(new T.CircleGeometry(.15,128),face,0,s*.0009,0,spinG);f.rotation.x=-s*Math.PI/2}
 add(new T.CylinderGeometry(.15,.15,.0018,128,1,true),blk,0,0,0,spinG)}
const labM=phy({roughness:.55,map:covers[0]});for(const s of[1,-1]){const l=add(new T.CircleGeometry(.05,64),labM,0,s*.0011,0,spinG);l.rotation.x=-s*Math.PI/2}add(new T.CircleGeometry(.0036,20),blk,0,.0014,0,spinG).rotation.x=-Math.PI/2;sh(disc);
const hot=c=>{const k=tracks[c].c[0];return new T.Color(k[0]/99,k[1]/99,k[2]/99)};
const SZ=.315,TH=.0036,sg=new T.BoxGeometry(SZ,SZ,TH),edge=std({color:0x948e84,roughness:.9});
sg.clearGroups();sg.addGroup(0,24,0);sg.addGroup(24,6,1);sg.addGroup(30,6,2);
const ZF=.05,ZB=-.212,PG=Math.min(.0072,(ZF-ZB-.02)/(N+SHELVES.length)),X0={x:crate.position.x};
const BLANK=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);BLANK.colorSpace=T.SRGBColorSpace;BLANK.needsUpdate=true;
const sleeves=ALBUMS.map((a,i)=>{const c=hot(a.k),front=std({map:covers[i],roughness:.42,envMapIntensity:.7}),bk=std({map:BLANK,color:new T.Color(.05+c.r*.08,.05+c.g*.08,.05+c.b*.08),roughness:.5}),g=new T.Group(),m=add(sg,[edge,front,bk],0,SZ/2,0,g);
 sh(g);S.add(g);m.userData={act:'sleeve',i};return{g,m,front,bk,i,at:slot(i),end:i,late:0,lift:0,hov:0}});
// the printed back is only drawn once somebody takes the record out
function back2(s){if(s.bk.map!==BLANK)return;const a=ALBUMS[s.i],c=hot(a.k),st=`rgb(${[c.r,c.g,c.b].map(v=>Math.round(20+v*34))})`;
 s.bk.map=cvs(1024,1024,g=>{g.fillStyle=st;g.fillRect(0,0,1024,1024);g.fillStyle='#fff';g.font='800 76px Archivo,Arial';let y=140;const ws=a.t.split(' ');let l='';for(const w of ws){if(g.measureText(l+w).width>860){g.fillText(l,76,y);y+=84;l=''}l+=w+' '}g.fillText(l,76,y);g.font='500 46px Archivo,Arial';g.fillText(a.by||a.sh.name,76,y+76);if(a.s)g.fillText(a.s,76,860);g.fillText('Album dive by Berdevision',76,924);bird(g,800,868,150,'#fff')});s.bk.color.set(0xffffff);R.initTexture(s.bk.map)}
// full-size covers for the records near the front, small ones for the rest
// they are fetched once the crate comes to rest, and go up to the graphics chip one at a time while nothing moves
let full=new Map(),ups=[],shT=0;function sharp(){clearTimeout(shT);shT=setTimeout(()=>{for(const i of[cur,cur+1,cur-1,cur+2])if(i>=0&&i<N&&!full.has(i)){full.set(i,null);image(ALBUMS[i].k+'.jpg').then(t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,AN);ups.push([i,t])},()=>full.delete(i))}
 if(full.size>14)for(const[i,t]of full)if(t&&i!==play&&Math.abs(i-cur)>5){sleeves[i].front.map=covers[i];t.dispose();full.delete(i)}
 if(mode==='browse'&&pos===goal)back2(sleeves[cur])},220)}
function upload(){if(!ups.length||!(mode==='browse'&&pos===goal&&!sweep&&queue===null||mode==='play'))return;const[i,t]=ups.shift();R.initTexture(t);full.set(i,t);sleeves[i].front.map=t;stir()}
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
let AC=null;const vol=()=>+$('vol').value;
function wake(){try{AC??=new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch{}}
function noise(len,f,q,g,type='bandpass',at=0){if(!AC||AC.state!=='running')return;const n=AC.sampleRate*len|0,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/n*5);const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),a=AC.createGain();s.buffer=b;fl.type=type;fl.frequency.value=f;fl.Q.value=q;a.gain.value=g*vol();s.connect(fl).connect(a).connect(AC.destination);s.start(AC.currentTime+at)}
const flick=()=>noise(.07,1500+Math.random()*900,.8,.2),slide=()=>noise(.35,3200,.6,.09),thud=()=>{noise(.12,130,1,.9,'lowpass');noise(.03,2400,1,.16)};
function crackle(s){for(let t=0;t<s;t+=.02+Math.random()*.09)noise(.006,2500+Math.random()*3500,1.5,.05+Math.random()*.12,'bandpass',t)}

/* ---------- state ---------- */
let pos=0,goal=0,cur=0,mode='browse',play=-1,t0=0,clock=0,spin=0,spinV=0,armA=REST,armL=.05,dim=1,intro=0,used=false,near=false,pushed=false,pushT=-9,queue=null,swipe=null,paused=false,sweep=null,scr=null,kick=0,wall=0,idle=false,hold=false,tip=-1;
const port=()=>innerWidth/innerHeight<.85;
let fold=0;
function layout(){const p=port(),x=p?-.13:-.47;crate.position.x=X0.x=x;
 tt.position.set(p?.012:.0,Y0,p?.445:-.03);prj.position.set(p?.235:.46,Y0,p?-.36:-.4);prj.rotation.y=p?.08:.13;prj.updateMatrix();
 PIC.set(p?0:0,p?Y0+.2+.62:Y0+.2+.77,p?1.24:1.54);logoDraw();PU.pL.value.copy(prj.position).add(new T.Vector3(.04,.06,-.15));
 GEAR[0].set(x,-.07,.185,.24);GEAR[1].set(tt.position.x,tt.position.z,.23,.18);GEAR[2].set(prj.position.x,prj.position.z,PW/2,PD/2);GH.set(.2,TOP,PH+.012);
 glow.position.set(PIC.x,PIC.y,WB+.01);glow.width=glow.height=PIC.z;glow.rotation.set(0,Math.PI,0);wire();aim();
 L1.target.position.set(x+.06,.95,p?.05:-.05);L2.target.position.set(p?.05:.2,.95,p?.4:-.05);L2.position.z=p?1.1:.75}
// a spring that speeds up and slows down softly and never overshoots: [where, how fast]
const damp=(x,g,v,w,dt)=>{const d=x-g,j=v+w*d,e=Math.exp(-w*dt);return[g+(d+j*dt)*e,(v-w*j*dt)*e]};let pv=0;
const FLIP=new T.Quaternion(0,1,0,0),q0=new T.Quaternion(),E=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
const mid=(row,b)=>b&&row.scrollTo({left:b.offsetLeft-row.offsetLeft-(row.clientWidth-b.offsetWidth)/2,behavior:calm?'auto':'smooth'});
function label(){stir();sharp();const a=ALBUMS[cur],o=mode!=='browse',on=mode==='play';if(a.sh!==shelf&&(o||!sweep&&Math.abs(goal-pos)<1.2))list(a.sh);
 document.body.classList.toggle('close',o&&near);
 if(o!==document.body.classList.contains('near'))rowAt=-1;document.body.classList.toggle('near',o);document.body.classList.toggle('playing',on);$('pick').hidden=o&&near;$('now').hidden=!o;$('kick').textContent=[a.by||a.sh.name,a.s,a.n].filter(Boolean).join(' · ');$('title').textContent=a.t;if(o&&$('art').dataset.k!==a.k){$('art').dataset.k=a.k;$('art').src='s-'+a.k+'.jpg'}
 for(const b of['prev','next','pp','zoom','seek','shuf2'])$(b).disabled=!on;const say=(b,t)=>{$(b).title=t;$(b).setAttribute('aria-label',t)};say('pp',paused?'Play':'Pause');say('zoom',near?'Step back':'Get closer');for(const[k,h]of[['ipause',paused],['iplay',!paused],['iin',near],['iout',!near]])$(k).toggleAttribute('hidden',h);
 CB.forEach((b,i)=>b.setAttribute('aria-current',i===cur));tall()}
// another record is in front: only what changes, so flipping stays light
function front(c){CB[cur].setAttribute('aria-current',false);cur=c;CB[c].setAttribute('aria-current',true);stir();sharp();const a=ALBUMS[c];if(a.sh!==shelf&&!sweep&&Math.abs(goal-pos)<1.2)list(a.sh)}
const tall=()=>{const h=$('hud').offsetHeight;if(hudH!==h){hudH=h;hudT=1}};
let hudH=0,hudT=0,hudY=0,hf=.2;
// point at a record, in the row of covers or in the crate: it rises, and its name comes up
function point(i){if(tip===i)return;tip=i;stir();sleeves.forEach(s=>s.hov=mode==='browse'&&s.i===i?1:0);CB.forEach((b,j)=>b.classList.toggle('h',j===i));if(i>=0)soon(i,220);$('tag').hidden=i<0;if(i>=0)$('tag').firstChild.lastChild.textContent=ALBUMS[i].t}
function tag(){if($('tag').hidden||tip<0)return;if(mode!=='browse')return point(-1);sleeves[tip].g.updateMatrixWorld();cam.updateMatrixWorld();const p=new T.Vector3(0,SZ,0).applyMatrix4(sleeves[tip].g.matrixWorld).project(cam),x=(p.x+1)/2*innerWidth,w=$('tag').firstChild.offsetWidth;$('tag').style.left=x+'px';$('tag').style.top=(1-p.y)/2*innerHeight+'px';$('tag').firstChild.style.transform=`translateX(${clamp(x-w/2,16,innerWidth-16-w)-x}px)`}
const url=h=>{try{history.replaceState(history.state,'','#'+(HASH==='still'||HASH==='sharp'?HASH:h))}catch{}};
// the artist list: scroll it, drag it, use the up and down keys or press a name. It turns by itself as you go through the albums
const dial=$('arts'),names=[...dial.children];names.forEach((b,j)=>b.onclick=()=>{if(!dd?.on)tab(SHELVES[j])});
const turn=()=>turnTo(SHELVES.indexOf(shelf));
function artist(d){const j=clamp(SHELVES.indexOf(shelf)+d,0,SHELVES.length-1);if(SHELVES[j]!==shelf){tab(SHELVES[j]);flick()}}
let dd=null,dw=0,dt0=0;
dial.addEventListener('pointerdown',e=>{if(!e.button)dd={y:e.clientY}});
addEventListener('pointermove',e=>{if(!dd||!e.buttons)return;const m=dd.y-e.clientY;if(Math.abs(m)>30){dd.on=true;dd.y=e.clientY;artist(Math.sign(m))}});
function list(s){shelf=s;url(s.id);turn()}
// every album in one row: scroll it and the crate flips along, flip the crate and the row follows.
// the record in front is the first in the row, under its artist's label; over the last screenful it moves across to the end
const cv=$('covers');let rowT=-9e9,rowAt=-1,rowDrag=null;const now=()=>performance.now();
const CB=[...cv.children];CB.forEach((b,i)=>{
 b.onclick=()=>{if(rowDrag?.on)return;rowT=-9e9;pick(i)};b.onpointerenter=e=>{if(e.pointerType!=='touch')point(i)};b.onpointerleave=()=>point(-1)});
function ends(){const m=cv.scrollWidth-cv.clientWidth;$('cl').disabled=cv.scrollLeft<4;$('cr').disabled=cv.scrollLeft>m-4}
function follow(){const i=sweep?sweep.to:mode==='browse'?clamp(Math.round(goal),0,N-1):cur;if(i===rowAt)return;rowAt=i;if(now()-rowT<700)return;if(mode==='browse')cv.scrollTo({left:CB[i].offsetLeft-cv.offsetLeft-pad(),behavior:calm?'auto':'smooth'});else mid(cv,CB[i])}
const pad=()=>parseFloat(getComputedStyle(cv).paddingLeft);
cv.addEventListener('scroll',()=>{ends();if(now()-rowT>500)return;rowT=now();if(mode!=='browse')return;
 const m=cv.scrollWidth-cv.clientWidth,w=cv.clientWidth,near0=pad()+CB[0].offsetWidth/2,x=cv.offsetLeft+cv.scrollLeft+near0+(w-2*near0)*clamp((cv.scrollLeft-m+w)/Math.min(w,m));let n=0,d=1e9;CB.forEach((b,i)=>{const q=Math.abs(b.offsetLeft+b.offsetWidth/2-x);if(q<d){d=q;n=i}});if(n!==Math.round(goal)){used=true;sweep=null;queue=null;goal=n}},{passive:true});
cv.addEventListener('touchmove',()=>{rowT=now()},{passive:true});
cv.addEventListener('pointerdown',e=>{rowDrag=e.pointerType==='mouse'&&!e.button?{x:e.clientX,s:cv.scrollLeft}:null});
addEventListener('pointermove',e=>{if(!rowDrag||!(e.buttons&1))return;const d=e.clientX-rowDrag.x;if(!rowDrag.on&&Math.abs(d)<7)return;rowDrag.on=true;rowT=now();cv.scrollLeft=rowDrag.s-d});
for(const[k,d]of[['cl',-1],['cr',1]])$(k).onclick=()=>{rowT=now();cv.scrollBy({left:d*cv.clientWidth*.8,behavior:calm?'auto':'smooth'})};
// while you watch up close, the controls step out of the way until you move
function rest(o){if(o&&document.activeElement?.matches?.(':focus-visible')&&document.activeElement!==R.domElement)o=false;if(o===idle)return;idle=o;hudT=1;document.body.classList.toggle('idle',o)}
// flick through the crate to an artist's tab
let tabTo=null;function tab(s){used=true;sweep=null;queue=null;stir();rowT=-9e9;if(mode==='browse'){goal=s.at;if(s!==shelf)list(s);label()}else{tabTo=s.at;back()}}
// videos are fetched ahead when a record is pointed at or up next, and the last few stay in memory
const kept=new Map();let load=null,ask=0;
const help=(()=>{try{const w=new Worker(URL.createObjectURL(new Blob([`let c;onmessage=async({data:{u,id}})=>{c?.abort();if(!u)return;const me=c=new AbortController();try{const r=await fetch(u,{signal:me.signal});if(!r.ok)throw 0;const all=+r.headers.get('content-length')||0,rd=r.body.getReader(),b=[];let n=0,s=0;for(;;){const{done,value}=await rd.read();if(done)break;b.push(value);n+=value.length;if(all&&n/all-s>.1)postMessage({id,p:s=n/all})}postMessage({id,b:new Blob(b,{type:'video/mp4'})})}catch{postMessage({id,b:null})}}`])));
 w.onmessage=({data:d})=>{if(load?.id!==d.id)return;if('p'in d)load.p=d.p;else load.end(d.b)};w.onerror=()=>load?.end(null);return w}catch{return null}})();let vid=0;
function fetchV(k){if(kept.has(k))return Promise.resolve(kept.get(k));if(load?.k===k)return load.done;drop();if(!help)return Promise.resolve(null);const me=load={k,id:++vid,p:0};
 me.done=new Promise(ok=>{me.end=b=>{if(load===me)load=null;if(!b)return ok(null);const u=URL.createObjectURL(b);kept.set(k,u);for(const q of kept.keys()){if(kept.size<=4)break;if(q!==k&&q!==v.dataset.k){URL.revokeObjectURL(kept.get(q));kept.delete(q)}}ok(u)}});help.postMessage({u:new URL(k+'.mp4',location.href).href,id:me.id});return me.done}
function drop(){if(!load)return;const l=load;help.postMessage({});l.end(null)}
const lean=!!navigator.connection?.saveData,whole=()=>v.src.startsWith('blob:')||v.duration&&v.buffered.length&&v.buffered.end(v.buffered.length-1)>v.duration-.6;
// never compete with the video that is playing
function soon(i,ms){clearTimeout(ask);if(lean||!ALBUMS[i].v)return;ask=setTimeout(()=>{if(mode==='browse'&&queue===null&&!sweep||mode==='play'&&whole())fetchV(ALBUMS[i].k)},ms)}
function roll(){const go=!!v.dataset.go;v.muted=false;v.volume=go?vol():0;v.play().then(()=>{if(!v.dataset.go){v.pause();if(v.currentTime>.25)v.currentTime=0}}).catch(e=>{if(e.name==='NotAllowedError'&&v.dataset.go){paused=true;label()}})}
function whenIn(k){fetchV(k).then(u=>{if(v.dataset.k!==k)return;if(!u){if(!v.getAttribute('src')){v.src=k+'.mp4';roll()}else failed=true;return}v.src=u;if(!paused)roll()})}
let failed=false,swapped=false;
function prime(i){wake();clearTimeout(ask);delete v.dataset.go;const a=ALBUMS[i],k=a.k;if(!a.v){v.removeAttribute('src');delete v.dataset.k;v.load();return}
 // the tap itself has to start playback or phones keep the sound off
 if(v.dataset.k!==k){v.dataset.k=k;failed=swapped=false;if(kept.has(k))v.src=kept.get(k);else if(load?.k===k&&load.p>.4){v.removeAttribute('src');v.load();whenIn(k);return}else{drop();v.src=k+'.mp4'}}
 roll()}
// some hosts can't send a video in pieces, which stops Safari: take the whole file instead
function swap(){if(swapped||!v.dataset.k||v.src.startsWith('blob:'))return;swapped=true;whenIn(v.dataset.k)}
v.addEventListener('error',()=>{if(v.getAttribute('src'))v.src.startsWith('blob:')?failed=true:swap()});
let dry=0;function waiting(dt){const w=mode==='play'&&!paused&&!!ALBUMS[play].v&&!scr&&v.readyState<3&&!v.ended;dry=w?dry+dt:0;if(dry>4&&v.readyState===0)swap();const o=dry>.45;if(o)act=clock;if($('wait').hidden===o){$('wait').hidden=!o}
 if(o){$('wait').textContent=failed?'This video could not load':'Loading the video';const p=PIC.clone().setZ(WB).project(cam);$('wait').style.left=(p.x+1)*50+'%';$('wait').style.top=(1-p.y)*50+'%'}
 if(mode==='play'&&v.currentTime>4&&whole()&&!ask2){ask2=1;soon((play+1)%N,0)}if(mode!=='play')ask2=0}let ask2=0;
function pick(i){used=true;if(mode==='browse'){prime(i);sweep=null;goal=i;queue=i}else if(i!==play){prime(i);queue=i;back()}}
// ways out. A record that comes out gets its own step in the browser's history, so Back puts it away; Back again leaves the page
let ours=false;const inRec=()=>!!history.state?.rec;
function leave(){queue=null;tabTo=null;if(mode==='browse'){sweep=null;home()}else back()}
// (Dec 29, Sam) Back leaves the room for the page people came from, where they were on it; with no such page, the Work page
function home(){const n=inRec()?-2:-1;let ok=false;try{const u=new URL(document.referrer);ok=u.origin===location.origin&&!u.pathname.startsWith('/records')&&history.length>-n}catch{}if(ok)history.go(n);else location.href='../'}
addEventListener('popstate',()=>{if(ours){ours=false;url(shelf.id);return}if(!inRec()){if(mode!=='browse'){queue=null;back()}else sweep=queue=null}else if(mode==='browse'){const i=ALBUMS.findIndex(a=>a.k===location.hash.slice(1));if(i>=0)pick(i)}});
function start(i){if(!inRec())try{history.pushState({rec:1},'')}catch{}queue=null;pushed=false;play=i;cur=i;PJ.reset();point(-1);mode='pull';t0=clock;labM.map=covers[i];back2(sleeves[i]);sleeves[i].pull=null;slide();label();done={}}
function back(){if(mode!=='play'&&mode!=='pull')return;if(mode==='pull'&&clock-t0<3.1)return void(want2=true);mode='back';t0=clock;near=false;v.pause();paused=false;done={};label()}
let done={},want2=false;const once=(k,f)=>{if(!done[k]){done[k]=1;f()}};
const zoom=o=>{pushed=true;near=o;if(o)pushT=clock;label()};
function toggle(){if(mode!=='play')return;paused=!paused;wake();if(ALBUMS[play].v)paused?v.pause():v.play().catch(()=>{paused=true;label()});label()}
function shuffle(){if(N<2)return;used=true;let i;do i=Math.floor(Math.random()*N);while(i===cur);const go=()=>{sweep={t:clock,a:pos,to:i}};prime(i);if(mode==='browse'){queue=null;go()}else{queue=-1-i;back()}}
function browse(d){used=true;if(mode!=='browse')return;sweep=null;goal=clamp(goal+d,-.25,N-.75)}
v.onended=()=>{if(mode!=='play')return;if(document.hidden){v.currentTime=0;v.play().catch(()=>{});return}let i=play;do i=(i+1)%N;while(!ALBUMS[i].v&&i!==play);if(i===play){v.currentTime=0;v.play();return}prime(i);queue=i;back()};
const step=d=>{if(mode==='browse'){used=true;sweep=null;queue=null;goal=clamp(Math.round(goal)+d,0,N-1)}else pick((play+d+N)%N)};

/* ---------- camera ---------- */
const look=new T.Vector3(),cp=new T.Vector3(),C={p:new T.Vector3(.1,1.72,2.6),t:new T.Vector3(0,1.35,-1),vp:new T.Vector3(),vt:new T.Vector3(),vf:0};let px=0,py=0,mx=0,my=0;
function want3(){const P=port(),V=(a,b,c)=>new T.Vector3(a,b,c);
 const A=innerWidth/innerHeight;
 if(near&&mode==='play'){const d=PIC.z/(2*Math.tan(T.MathUtils.degToRad(P?25:22))*Math.min(1,A))*(P?1.04:1.07);return[V(PIC.x,PIC.y,WB+d),PIC.clone().setZ(WB),P?50:44]} // the picture, edge to edge
 if(mode==='pull'&&clock-t0<1.7)return P?[V(.01,1.72,1.72),V(.01,1.13,.2),55]:[V(-.1,1.38,1.2),V(-.1,1.15,-.1)];
 if(mode==='pull'||mode==='play')return P?[V(.03,1.78,1.9),V(.03,1.42,WB+2),50]:[V(.04,1.5,1.62),V(.04,1.475,WB)];
 if(used||P)return P?[V(.01,1.72,1.72),V(.01,1.13,.2),55]:[V(-.03,1.42,1.36),V(-.02,1.14,-.06)];
 return[V(0,1.41,1.46),V(-.01,1.14,-.05)]}
function frameCam(dt){let[p,t,f=44]=want3();const a=innerWidth/innerHeight;if(!port()&&a<1.5&&!(near&&mode==='play')){p=t.clone().add(p.sub(t).multiplyScalar(1.5/a))}
 const w=near?mix(1.4,4.4,ss((clock-pushT)/1.4)):5,k=calm?1:1-Math.exp(-dt*3);
 if(calm){C.p.copy(p);C.t.copy(t)}else for(const[a,b,v]of[[C.p,p,C.vp],[C.t,t,C.vt]])for(const q of['x','y','z'])[a[q],v[q]]=damp(a[q],b[q],v[q],w,dt);
 if(Math.abs(cam.fov-f)>.005||Math.abs(C.vf)>.005){if(calm)cam.fov=f;else[cam.fov,C.vf]=damp(cam.fov,f,C.vf,w,dt);cam.updateProjectionMatrix()}
 {const g=!port()?.17:mode==='play'&&!near?.16:.25;if(Math.abs(g-hf)>.002){hf+=(g-hf)*k;hudT=1}}
 if(hudT){const h=idle?0:hudH;hudY+=(h-hudY)*(calm?1:Math.min(1,dt*(idle?1.6:5)));if(Math.abs(h-hudY)<.5){hudY=h;hudT=0}offs()}px+=(mx-px)*Math.min(1,dt*3);py+=(my-py)*Math.min(1,dt*3);
 const s=near?.012:calm?0:.045;cam.position.set(C.p.x+px*s,C.p.y-py*s*.6,C.p.z);cam.lookAt(C.t)}
let quality=1,act=0;const stir=()=>{act=clock};addEventListener('pointerdown',()=>{hold=idle},{capture:true});for(const k of['pointermove','pointerdown','pointerup','wheel','keydown','click','resize'])addEventListener(k,stir,{capture:true,passive:true});
function size(){layout();turn();ends();rowAt=-1;const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,small?2:1.6)*quality;R.setPixelRatio(d);R.setSize(w,h,false);fx.setPixelRatio(d);fx.setSize(w,h);cam.aspect=w/h;tall();hudY=hudH;offs()}
function offs(){const w=innerWidth,h=innerHeight;cam.setViewOffset(w,h,0,hudY*hf,w,h);cam.updateProjectionMatrix()}

/* ---------- animation ---------- */
let dOff=0; // where the record was turned to when it touched down
const tmp=new T.Vector3();
// d is how many records back from the front one: behind it they stand, in front of it they lie in a pile
function crateSleeve(s){const f=ss(clamp((pos-s.end-s.late)/(1-s.late))*(1-fold)),sel=mode==='browse'&&!s.card?clamp(1-Math.abs(s.i-pos)*1.6):0;{const g=sel*.022+s.hov*(s.i===cur?.012:.055)-s.lift;if(Math.abs(g)>1e-5){s.lift+=g*(1-Math.exp(-DT*13));shift=2}}const d=s.at-slot2(pos);
 const ang=mix(-.2,1.06,f)+Math.sin(f*Math.PI)*.05;return{p:tmp.set(X0.x,Y0+.016,d>=0?ZF-d*PG:ZF+Math.min(-d,7)*.0074).add(new T.Vector3(0,s.lift*Math.cos(ang)+Math.sin(f*Math.PI)*.012,s.lift*Math.sin(ang))).clone(),q:E(ang,0,0),on:d>-7}}
const bez=(a,b,c,t)=>a.clone().multiplyScalar((1-t)**2).addScaledVector(b,2*t*(1-t)).addScaledVector(c,t*t);
let DT=.016,shift=2;
function step3(dt){DT=dt;clock+=dt;intro+=dt;
 // the lights come on, then give way to the video while a record plays
 const on=calm?1:clamp((intro-.35)*1.1)*(intro<1.25?.55+.45*Math.sign(Math.sin(intro*31)):1),playing=mode==='play'&&!paused,tr=tracks[ALBUMS[Math.max(0,play)].k];
 let e=0;if(playing&&tr.e.length)e=tr.e[Math.floor(v.currentTime*30)%tr.e.length]/99;kick+=(e-kick)*(e>kick?.6:.16);
 fold=clamp(fold+dt*3*(port()&&(mode==='play'||mode==='pull'&&clock-t0>.35||mode==='back'&&clock-t0<.85)?1:-1));dim+=((mode==='play'?.3:mode==='pull'?.5:.6)-dim)*Math.min(1,dt*2);
 for(const[l,i]of lamps)l.intensity=i*on*mix(.2,1,(dim-.3)/.7);S.environmentIntensity=.6*on*mix(.34,1,(dim-.3)/.7);cabs.forEach(m=>m.material.uniforms.am.value=on*mix(.45,1,(dim-.3)/.7));
 // crate
 if(sweep){const u=(clock-sweep.t)/2.1,n=N-1;goal=pos=u<.3?mix(sweep.a,n,ss(u/.3)):u<.66?mix(n,0,ss((u-.3)/.36)):mix(0,sweep.to,ss((u-.66)/.3));if(u>=1){goal=pos=sweep.to;const i=sweep.to;sweep=null;start(i)}}
 const was=Math.round(pos-.5),was2=pos;if(calm)pos=goal;else if(!sweep)[pos,pv]=damp(pos,pos+clamp(goal-pos,-3,3),pv,16,dt);if(sweep)pv=0;if(Math.abs(goal-pos)<.002&&Math.abs(pv)<.03){pos=goal;pv=0}if(pos!==was2)shift=2;if(Math.round(pos-.5)!==was)flick();
 if(mode==='browse'){const c=clamp(Math.round(pos),0,N-1);if(c!==cur){front(c);if(!small)soon(c,900)}if(queue!==null&&queue>=0&&Math.abs(pos-queue)<.02)start(queue)}
 const t=calm&&mode==='pull'?Math.max(clock-t0,2.5):clock-t0;
 fillers();for(const s of cards){const c=crateSleeve(s);s.g.position.copy(c.p);s.g.quaternion.copy(c.q);s.g.visible=c.on}
 for(const s of sleeves){if(s.i===play){s.g.visible=true;continue}const c=crateSleeve(s);s.g.position.copy(c.p);s.g.quaternion.copy(c.q);s.g.visible=c.on}
 const onP=new T.Vector3(tt.position.x+PX,Y0+TOP+.0229,tt.position.z);
 if(play>=0){const s=sleeves[play],h=crateSleeve(s),top=h.p.clone().add(new T.Vector3(0,.36,-.06)),up=new T.Vector3(0,.035,-.007),show=port()?new T.Vector3(-.09,Y0+.2,.5):new T.Vector3(-.23,Y0+.17,.3);
  if(mode==='pull'){
   const a=seg(t,0,.55),b=seg(t,.42,1.15),c=seg(t,1.6,2.2);let p=h.p.clone().lerp(top,a),q=h.q.clone();
   if(b>0){p=bez(p,top.clone().lerp(show,.5).add(new T.Vector3(0,.09,.1)),show,b);q=h.q.clone().slerp(E(-.12,0,0),b).premultiply(E(0,b*Math.PI*2,0))}
   // once the vinyl is out, the sleeve goes back in the crate, a little higher than the rest
   if(c>0){const hi=top.clone().setY(top.y-.03),d=seg(t,2.12,2.6);p=bez(show,show.clone().lerp(hi,.5).add(new T.Vector3(0,.14,.1)),hi,c).lerp(h.p.clone().add(up),d);q=E(-.12,0,0).slerp(h.q,c)}s.g.position.copy(p);s.g.quaternion.copy(q);
   // vinyl slides out of the sleeve, swings flat and lands on the platter
   const o=seg(t,1.2,1.62),l=seg(t,1.5,2.45);disc.visible=t>1.19;const mid=p.clone().add(new T.Vector3(0,SZ/2,-.002).applyQuaternion(q)),out=show.clone().add(new T.Vector3(0,SZ/2,-.002).applyQuaternion(E(-.12,0,0))).add(new T.Vector3(port()?.26:.31,-.004,0));
   {const from=mid.clone().lerp(out,o);disc.position.copy(bez(from,new T.Vector3(mix(out.x,onP.x,.6),Y0+.38,onP.z+.15),onP,l));disc.quaternion.copy(E(Math.PI/2-.12,0,0)).slerp(q0.identity(),ss(l*1.15))}
   if(t>1.2)once('s',slide);if(t>2.42)once('l',()=>noise(.09,220,1,.5,'lowpass'));
   armL=mix(.05,.12,seg(t,2.1,2.45))-.12*seg(t,2.95,3.15);armA=mix(REST,angAt(.141),seg(t,2.45,2.97));
   if(t>3.1)once('n',()=>{thud();crackle(1.6)});
   if(t>3.2){mode='play';t0=clock;paused=false;url(ALBUMS[play].k);if(ALBUMS[play].v){v.dataset.go=1;if(v.currentTime>.3)v.currentTime=0;if(v.getAttribute('src'))roll()}label();if(want2){want2=false;back()}}
  }else if(mode==='play'){
   s.g.position.copy(h.p).add(up);s.g.quaternion.copy(h.q);disc.position.copy(onP);disc.quaternion.identity();const u=v.duration&&ALBUMS[play].v?v.currentTime/v.duration:.1;armA+=(angAt(mix(.141,.075,u))-armA)*Math.min(1,dt*4);armL=.0004+Math.sin(spin)*.0004;
  }else if(mode==='back'){
   armL=.12*seg(t,0,.2)-.07*seg(t,.6,.8);armA+=(REST-armA)*Math.min(1,dt*7);
   const d=seg(t,.95,1.4),l=seg(t,.3,.92),p=t<.95?h.p.clone().add(up).lerp(top,seg(t,0,.5)):top.clone().lerp(h.p,d),q=h.q;s.g.position.copy(p);s.g.quaternion.copy(q);
   const mid=p.clone().add(new T.Vector3(0,SZ/2,-.001).applyQuaternion(q));disc.position.copy(bez(onP,mid.clone().add(new T.Vector3(.4,.02,0)),mid,l));disc.quaternion.copy(q0.identity()).slerp(q.clone().multiply(E(Math.PI/2,0,0)),ss(l*1.9));disc.visible=l<.99;if(l>.6)once('s',slide);if(d>.6)once('f',flick);
   if(t>=1.42){mode='browse';play=-1;disc.visible=false;if(queue===null&&inRec()){ours=true;history.back()}else url(shelf.id);if(queue!==null&&queue<0){sweep={t:clock,a:pos,to:-1-queue};queue=null}else if(queue!==null)goal=queue;else if(tabTo!==null)goal=tabTo;tabTo=null;label()}}
 }
 upload();follow();waiting(dt);
 // platter
 const run=(mode==='pull'&&t>2.35)||playing&&!scr;spinV+=((run?1:0)*3.49-spinV)*Math.min(1,dt*(run?2.2:3.2));spin-=spinV*dt;plat.rotation.y=spin;if(!disc.visible||mode==='pull'&&t<=2.46){dOff=-spin;spinG.rotation.y=0}else if(mode==='play'||mode==='pull')spinG.rotation.y=spin+dOff;
 arm.rotation.y=-armA;lift.rotation.z=armL+DOWN;mat.visible=!(mode==='play'||mode==='pull'&&t>2.4);led.material.color.setRGB(spinV>.3?2.2:.25,spinV>.3?.08:.01,.02);cap.position.y=.004-.002*(mode==='play'&&!paused?1:0);
 wires(dt,playing);
 rest(mode==='play'&&!paused&&!scr&&clock-act>3.2);if(mode==='play'&&v.duration)$('prog').style.transform=`scaleX(${v.currentTime/v.duration})`;tag();if(mode!=='browse')bar();
 frameCam(dt)}
// the needle goes down, light runs to the projector, and the picture comes on
// how bright the picture is right now comes from a list made ahead of time: reading it off the video stalls the graphics chip and drops frames
const avgC=new T.Color(0),avg=()=>{const l=play>=0&&light[ALBUMS[play].k];if(l&&v.readyState>1){const n=l.length/3-1,t=clamp(v.currentTime*5-.5,0,n),i=Math.floor(t),j=Math.min(n,i+1),f=t-i,g=q=>mix((l[i*3+q]/99)**2,(l[j*3+q]/99)**2,f);avgC.setRGB(g(0),g(1),g(2))}return avgC};
const BEAM=1.05;let flow=0,topY=-1;function wires(dt,playing){const live=mode==='play'&&!!ALBUMS[play].v,feed=live||mode==='pull'&&clock-t0>3.05;
 if(feed&&!flow){flow=1;EN.eF.value=EN.eB.value=0;colors(play).forEach((c,i)=>EN['c'+i].value.copy(c))}if(!feed)flow=0;
 EN.eF.value=calm&&feed?1.2:Math.min(1.2,EN.eF.value+dt*2.1);if(!feed)EN.eB.value=calm?1.3:Math.min(1.3,EN.eB.value+dt*2.4);
 EN.eT.value+=dt*(playing?.75+kick*.9:feed?.75:.6)*(paused?0:1);EN.eK.value=paused?0:kick;
 const idleOn=mode==='browse'&&(PU.pT.value===logoT||wall<.02);if(idleOn){if(PU.pT.value!==logoT){PU.pT.value=logoT;PJ.reset()}}else if(PU.pT.value===logoT&&wall<.02){PU.pT.value=vt;PJ.reset()}const onLogo=PU.pT.value===logoT;
 if(onLogo&&$('top')){const q=LG.clone().setZ(WB);q.y-=LG.z*334/664/2+.035;q.project(cam);const y=Math.round((1-q.y)*innerHeight/2);if(y!==topY){topY=y;$('top').style.setProperty('top',y+'px','important')}}
 const arrived=EN.eF.value>=1&&EN.eB.value<1&&v.readyState>1,g=onLogo?(idleOn?LOGO:0):live&&arrived?(paused?.55:1):0;wall+=(g-wall)*(calm?1:1-Math.exp(-dt*(g>wall?5:6)));if(wall<.004&&!g)wall=0;const fk=lamp(dt);PU.pG.value=onLogo?1:0;PJ.draw(onLogo?logoT:live&&v.readyState>1?vt:null,dt,wall*(1+(fk-1)*(onLogo?1.7:.22)));bn+=((near?0:1)-bn)*(calm?1:Math.min(1,dt*3));BU.bI.value=wall*wall*bn*fk*BEAM;beam.visible=BU.bI.value>.004;
 const a=onLogo?logoC:avg();glow.color.lerp(a,calm?1:Math.min(1,dt*7));glow.intensity=wall*1.5;PU.pA.value.copy(glow.color);lens.material.color.copy(glow.color).multiplyScalar(wall*6).addScalar(.01+wall*.5);lampLed.material.color.setRGB(flow?.1:.35,flow?1.6:.02,flow?.5:.02)}
// shadows are redrawn only while something moves
function render(){if(mode==='pull'||mode==='back'||fold%1)shift=2;R.shadowMap.needsUpdate=mode==='play'?clock-t0<.6:shift>0;shift--;fx.render()}

/* ---------- input ---------- */
const el=R.domElement,ray=new T.Raycaster(),m2=new T.Vector2();
function hit(e){m2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(m2,cam);
 const o=ray.intersectObjects([...sleeves.map(s=>s.m),...cards.map(s=>s.m),tt,prj,...(disc.visible?[disc]:[])],true)[0];if(!o){const r=ray.ray,t=(WB-r.origin.z)/r.direction.z,x=r.origin.x+r.direction.x*t,y=r.origin.y+r.direction.y*t;return mode==='play'&&t>0&&Math.max(Math.abs(x-PIC.x),Math.abs(y-PIC.y))<PIC.z/2?{pic:1}:null}if(o.object.userData.act==='card')return{card:o.object.userData.s};if(o.object.userData.act)return{sleeve:o.object.userData.i};let q=o.object;while(q){if(q===disc||q===plat)return{disc:1,p:o.point};if(q===btn||q===cap)return{btn:1};q=q.parent}return{deck:1}}
let snap=0,put=0,drag=null,moved=false;const settle=d=>{const n=Math.round(goal);goal=clamp(d&&Math.abs(goal-n)>.12?(d>0?Math.ceil(goal):Math.floor(goal)):n,0,N-1)};
addEventListener('wheel',e=>{if(e.ctrlKey)return;if(e.target.closest?.('#arts')){e.preventDefault();const t=now();if(t-dt0>260)dw=0;dt0=t;dw+=e.deltaY*(e.deltaMode?30:1);if(Math.abs(dw)>50){artist(Math.sign(dw));dw=0;dt0=t+140}return}if(e.target.closest?.('#covers')){rowT=now();if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();cv.scrollLeft+=e.deltaY*(e.deltaMode?30:1)}return}e.preventDefault();let d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(e.deltaMode)d*=30;d=clamp(d,-160,160);
 if(mode!=='browse'){put+=d;clearTimeout(snap);snap=setTimeout(()=>put=0,200);if(mode==='play'&&Math.abs(put)>120){put=0;queue=null;back()}return}
 queue=null;browse(d/340);clearTimeout(snap);snap=setTimeout(()=>settle(d),140)},{passive:false});
const angle=e=>{const h=ray;m2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);h.setFromCamera(m2,cam);const p=new T.Vector3();if(!h.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-(Y0+TOP+.02)),p))return 0;return Math.atan2(p.z-tt.position.z,p.x-tt.position.x-PX)};
el.addEventListener('pointerdown',e=>{if(e.button)return;moved=false;point(-1);const h=hold?null:hit(e);drag={x:e.clientX,y:e.clientY,g:goal,p:0,v:0,t:e.timeStamp,h};if(h?.disc&&mode==='play'&&ALBUMS[play].v)drag.a=angle(e);el.setPointerCapture?.(e.pointerId)});
el.addEventListener('pointermove',e=>{mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1;
 if(!drag){if(pos!==goal||sweep||mode==='pull'||mode==='back'){point(-1);return}const h=hit(e);point(mode==='browse'&&h?.sleeve!==undefined&&e.pointerType!=='touch'?h.sleeve:-1);el.style.cursor=h&&(h.sleeve!==undefined||h.btn||h.disc||h.card||h.pic)?'pointer':mode==='browse'?'grab':'default';return}
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y,m=Math.abs(dx)>Math.abs(dy)?-dx:dy;if(!moved&&Math.abs(m)<7)return;moved=true;
 if(drag.a!==undefined){ // hold the record and turn it, the video follows
  if(!scr){scr={on:!paused};v.pause()}let a=angle(e),d=a-drag.a;d=Math.atan2(Math.sin(d),Math.cos(d));drag.a=a;spin-=d;spinV=0;if(v.duration&&!v.seeking)v.currentTime=((v.currentTime+d/3.49)%v.duration+v.duration)%v.duration;if(Math.abs(d)>.03)noise(.05,700+Math.abs(d)*4000,1.2,.14);return}
 if(mode!=='browse')return;used=true;queue=null;sweep=null;const p=m/(Math.min(innerWidth,innerHeight)*.24);drag.v=(p-drag.p)/Math.max(1,e.timeStamp-drag.t);drag.p=p;drag.t=e.timeStamp;goal=clamp(drag.g+p,-.25,N-.75)});
const up=e=>{if(!drag)return;const d=drag;drag=null;if(scr){const o=scr.on;scr=null;if(o)v.play().catch(()=>{});return}
 if(moved){if(mode==='browse'){const s=e.timeStamp-d.t<80?d.v:0;goal+=clamp(s*150,-2,2);settle(s)}return}
 const h=d.h;if(!h)return;if(h.card)return tab(h.card);if(h.sleeve!==undefined)mode==='browse'?pick(h.sleeve):h.sleeve===play&&mode==='play'&&(queue=null,back());else if(h.pic)zoom(!near);else if(h.btn||h.disc)mode==='browse'?pick(cur):toggle()};
el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('shuf').onclick=$('shuf2').onclick=shuffle;$('pp').onclick=toggle;$('zoom').onclick=()=>zoom(!near);
$('go').onclick=leave;if($('out'))$('out').onclick=e=>{e.preventDefault();queue=null;tabTo=null;sweep=null;home()};$('vol').oninput=()=>{v.volume=vol();$('vol').style.setProperty('--v',vol()*100+'%')};
let sk=false;$('seek').oninput=()=>{sk=true;stir();if(v.duration){skT=Math.min(v.duration-.1,$('seek').value/1000*v.duration);if(can(skT))v.currentTime=skT}bar()};$('seek').onchange=()=>{if(v.duration&&!can(skT))return jump(skT);sk=false};
// where the host can't jump inside a video, take the whole file first and jump in that
let skT=0;const can=t=>v.src.startsWith('blob:')||v.seekable.length>0&&v.seekable.end(v.seekable.length-1)>=t-.2;
function jump(t){const k=v.dataset.k;fetchV(k).then(u=>{if(!u||v.dataset.k!==k||mode!=='play'){sk=false;return}v.src=u;v.addEventListener('loadedmetadata',()=>{v.currentTime=t;sk=false;if(!paused)roll()},{once:true})})}
function bar(){const d=v.duration||0,t=mode==='play'?v.currentTime:0,m=x=>`${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,'0')}`,q=d?t/d:0;if(!sk)$('seek').value=q*1000;$('seek').style.setProperty('--v',(sk?$('seek').value/10:q*100)+'%');const a=m(t),b=m(d);if($('t0').textContent!==a){$('t0').textContent=a;$('seek').setAttribute('aria-valuetext',a+' of '+b)}if($('t1').textContent!==b)$('t1').textContent=b}
addEventListener('keydown',e=>{if(e.target.type==='range'||e.metaKey||e.ctrlKey||e.target.closest?.('dialog,select'))return;const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];if(d){e.preventDefault();mode==='browse'&&e.key[5]!=='L'&&e.key[5]!=='R'?artist(d):step(d)}else if(e.key==='Escape'){e.preventDefault();if(mode==='browse')leave();else if(near)zoom(false);else leave()}else if(e.key==='Enter'&&e.target===el)pick(cur);else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();mode==='play'?toggle():pick(cur)}});
addEventListener('resize',size);document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play'&&!paused)toggle();}});

/* ---------- go ---------- */
let fresh=false,drawn=0;const perFrame='requestVideoFrameCallback'in v;if(perFrame){const f=()=>{fresh=true;v.requestVideoFrameCallback(f)};v.requestVideoFrameCallback(f)}
{const i=ALBUMS.findIndex(a=>a.k===HASH);cur=pos=goal=i<0?shelf.at:i}{const s=shelf;shelf=null;list(s)}size();label();intro=7;{const[p,t,f=44]=want3(),a=innerWidth/innerHeight;C.p.copy(!port()&&a<1.5?t.clone().add(p.sub(t).multiplyScalar(1.5/a)):p);C.t.copy(t);cam.fov=f;hf=port()?.25:.17;size()}
// everything that shows up later is drawn once now, behind the picture, so nothing has to be prepared in the middle of a move
for(const t of covers){R.initTexture(t);await nap()}step3(.016);step3(.5);disc.visible=beam.visible=true;R.shadowMap.needsUpdate=true;fx.render();PJ.draw(covers[cur],.016,1);PU.pK.value=0;PJ.reset();await nap();disc.visible=beam.visible=false;shift=2;render();
if(document.prerendering)await new Promise(r=>document.addEventListener('prerenderingchange',r,{once:true}));
if(!small)soon(cur,2500);
if(HASH!=='still'&&HASH!=='sharp'){let last=performance.now(),cap=0,resize=0,sum=0,cnt=0,before=0,held=false,crawl=0,half=false;R.setAnimationLoop(n=>{if(n-last<cap)return;const raw=n-last,dt=Math.min(.05,raw/1000);last=n;
 // a computer with no graphics chip gets the simple version instead
 crawl=raw>450?crawl+1:0;if(crawl>7&&mode==='browse')return location.replace('flat.html'+location.hash);
 // drop the resolution a little on machines that can't keep up, unless that turns out not to help
 if(raw<60&&!held&&mode!=='play'){sum+=raw;if(++cnt>=90){const m=sum/cnt;sum=cnt=0;if(m>9.5&&m<15)cap=11;if(m>21){if(quality<1&&m>before*.93){quality+=.13;held=true;resize=1}else if(quality>.6){before=m;quality-=.13;resize=1}}}}if(resize&&mode==='browse'&&pos===goal){resize=0;size()}
 step3(dt);
 // once a video is running and nobody is moving, the room is drawn exactly once per video frame, so the two never fight over the graphics chip
 if(perFrame&&mode==='play'&&!paused&&!v.paused&&clock-t0>2.5&&clock-act>1&&clock-pushT>3.5){if(fresh||n-drawn>90){fresh=false;drawn=n;render()}return}
 if(mode!=='browse'||sweep||intro<6||clock-act<3||pos!==goal||(half=!half)){drawn=n;render()}})}
else Object.assign(window,{kept,step3,render,pick,shuffle,browse,back,V:v,put:o=>{if('near'in o)near=o.near},shot:(p,t,f)=>{cam.clearViewOffset();cam.position.set(...p);cam.lookAt(...t);cam.fov=f||cam.fov;cam.updateProjectionMatrix();fx.render()},info:()=>R.info.render,tab:i=>tab(SHELVES[i]),go:i=>point(i),st:()=>({eF:EN.eF.value,eB:EN.eB.value,pal:colors(Math.max(0,play)).map(c=>c.getHexString()),idle,tip,wall,beam:BU.bI.value,lit,shelf:shelf.id,n:N,mode,cur,play,pos,clock,armA,REST})});
early.gone=true;$('still').classList.add('done');setTimeout(()=>$('still').remove(),900);if(early.pick>=0)pick(early.pick);window.ready=1;
