// The lounge around the record counter. The still parts of the room carry light worked out ahead of time
// (house.webp = the lamps, show.webp = the screens and the neon); people, beams and screens are live.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.js';

export const PRINTS=[
 {k:'monarch',t:'Monarch',s:'From The Butterfly Effect'},{k:'moth',t:'Moth to monarch',s:'From The Butterfly Effect'},{k:'sun',t:'Sun',s:'From The Butterfly Effect'},
 {k:'cloud',t:'Above the clouds',s:'From Dreams'},{k:'eye',t:'Eye',s:'From Underwater'},{k:'swim',t:'Below the surface',s:'From Underwater'}];
const HOUSE=2,SHOW=1; // brightness the two light pictures were stored against
const V=(x,y,z)=>new T.Vector3(x,y,z);

/* ---------- shared light ---------- */
export const U={uShow:{value:new T.Color(0,0,0)},uNeon:{value:0},uH:{value:0},uT:{value:0},uBall:{value:0},uBP:{value:[]},uBD:{value:[]},uBC:{value:[]},uScr:{value:null},uScrK:{value:0},uZB:{value:-9}};
const STAGE=`
uniform vec3 uShow,uBP[4],uBD[4],uBC[4];uniform float uH,uT,uBall,uNeon,uZB;
vec3 stage(vec3 p,vec3 n){vec3 c=vec3(0.);
 for(int i=0;i<4;i++){vec3 d=p-uBP[i];float r=length(d);d/=r;float a=smoothstep(.955,.992,dot(d,uBD[i]));c+=uBC[i]*a*max(0.,dot(n,-d))*6./(2.+r*r*.35);}
 if(uBall>.001){vec3 b=p-vec3(0.,2.95,-4.7);float r=length(b);vec3 d=b/r;float up=max(0.,dot(n,-d));float lat=asin(clamp(d.y,-1.,1.))*9.,row=floor(lat);float m=max(3.,floor(cos((row+.5)/9.)*30.));float lon=(atan(d.z,d.x)+uT*.16)/6.2831853*m;vec2 q=vec2(fract(lon)-.5,fract(lat)-.5);float h=fract(sin(dot(vec2(mod(floor(lon),m),row),vec2(12.9898,78.233)))*43758.5453);
  c+=vec3(1.,.96,.9)*uBall*up*step(.45,h)*(1.-smoothstep(.10,.20,length(q*vec2(1.,1.))))*(.5+.5*h)*4./(1.+r*r*.25);}
 return c;}`;

/* ---------- baked surfaces ---------- */
const VS=`attribute vec2 uv1;varying vec2 vU,vL;varying vec3 vP,vN;
#ifdef VC
attribute vec3 tint;varying vec3 vC;
#endif
void main(){vU=uv;vL=uv1;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;
#ifdef VC
vC=tint;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`varying vec2 vU,vL;varying vec3 vP,vN;uniform sampler2D uHouse,uShowT,uMap,uScr;uniform vec3 uCol;uniform float uScrK;
#ifdef VC
varying vec3 vC;
#endif
${STAGE}
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453);}
void main(){vec3 a=uCol;
#ifdef MAP
vec4 t=texture2D(uMap,vU);
#ifdef CUT
if(t.a<.5)discard;
#endif
a*=t.rgb;
#endif
#ifdef VC
a*=vC;
#endif
 vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
 vec3 h=texture2D(uHouse,vL).rgb;h=h*h*${HOUSE.toFixed(1)};float s=texture2D(uShowT,vL).g;s=s*s*${SHOW.toFixed(1)};
 vec3 c=a*(h*uH+s*(uShow*2.2+uNeon*vec3(.6,.57,.54))+stage(vP,n));
 if(vP.z<uZB+.03){vec2 q=vec2(max(0.,abs(abs(vP.x)-3.45)-.9),max(0.,abs(vP.y-2.02)-.9));c+=a*(uNeon*vec3(1.,.95,.9)*2.6*exp(-3.*max(0.,length((vP.xy-vec2(0.,2.5))/vec2(1.,.6))-.55))+uShow*1.5*exp(-3.2*length(q)));}
#ifdef FLOOR
 // the polished boards pick up the screens and the neon
 vec3 e=normalize(vP-cameraPosition);float fr=.035+.5*pow(1.-max(0.,-e.y),4.);vec3 g=vec3(0.);
 for(int i=0;i<TAPS;i++){float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 j=vec2(fract(ig+float(i)*.618),(float(i)+ig)/float(TAPS))-.5;vec3 r=normalize(vec3(e.x+j.x*.03,-e.y*(1.+j.y*.45),e.z));if(r.z>-.02)continue;float k=(uZB-vP.z)/r.z;vec2 q=vP.xy+r.xy*k;
  vec2 b=vec2((abs(q.x)-3.45)/1.8+.5,(q.y-2.02)/1.8+.5);if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.){if(q.x<0.)b.x=1.-b.x;vec3 w=texture2D(uScr,b).rgb;g+=w*uScrK;}
  g+=vec3(1.,.94,.88)*uNeon*.5*(1.-smoothstep(.2,1.,length((q-vec2(0.,2.5))/vec2(1.,.52))));}
 c+=g/float(TAPS)*fr*(.6+.8*a.r*8.);
#endif
 gl_FragColor=vec4(c,1.);}`;
export function baked(o){const d={...o.def};if(o.map)d.MAP=1;return new T.ShaderMaterial({defines:d,side:T.DoubleSide,vertexShader:VS,fragmentShader:FS,uniforms:{...U,uHouse:{value:o.house},uShowT:{value:o.show},uMap:{value:o.map||null},uCol:{value:o.col||new T.Color(1,1,1)}}})}

/* ---------- people and other things that move ---------- */
const PV=`#include <common>
#include <skinning_pars_vertex>
varying vec2 vU;varying vec3 vP,vN;
#ifdef VL
attribute vec3 color;varying float vB;
#endif
void main(){vU=uv;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);
#ifdef INST
w=modelMatrix*instanceMatrix*vec4(transformed,1.);objectNormal=mat3(instanceMatrix)*objectNormal;
#endif
#ifdef VL
vB=color.r;
#endif
vP=w.xyz;vN=mat3(modelMatrix)*objectNormal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const PF=`varying vec2 vU;varying vec3 vP,vN;uniform sampler2D uMap;uniform vec3 uAmb,uCol;uniform float uNear;
#ifdef VL
varying float vB;
#endif
${STAGE}
void main(){float dc=length(vP-cameraPosition);if(uNear>0.){float f=(dc-.45)/.5;if(f<fract(dot(floor(gl_FragCoord.xy),vec2(.7548,.5698))))discard;}
 vec4 t=vec4(1.);
#ifdef MAP
t=texture2D(uMap,vU);
#endif
#ifdef CUT
if(t.a<.45)discard;
#endif
 vec3 a=t.rgb*uCol,n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 e=normalize(cameraPosition-vP);
#ifdef VL
 vec3 c=a*uAmb*uH*.3*vB;
#else
 vec3 c=a*uAmb*uH*.3*(.32+.68*pow(clamp(n.y*.5+.5,0.,1.),1.5)+.18*max(0.,n.z));
#endif

#ifdef CUT
 float rim=0.;
#else
 float rim=pow(1.-max(0.,dot(n,e)),3.);
#endif

 for(int i=-1;i<2;i++){vec3 s=vec3(float(i)*3.45,i==0?2.5:2.02,uZB)-vP;float r=length(s);s/=r;float w=max(0.,(dot(n,s)+.25)/1.25)/(1.+r*r*.22);vec3 k=i==0?uNeon*vec3(1.,.95,.9)*.9:uShow*1.5;c+=(a*w*1.4+rim*max(0.,dot(-e,s))*.16/(1.+r*.25))*k;}
 c+=a*stage(vP,n);
 gl_FragColor=vec4(c,1.);}`;
export function lit(o){const d={...o.def};if(o.map)d.MAP=1;return new T.ShaderMaterial({defines:d,side:o.side??T.FrontSide,vertexShader:PV,fragmentShader:PF,uniforms:{...U,uMap:{value:o.map||null},uCol:{value:o.col||new T.Color(1,1,1)},uAmb:{value:o.amb||new T.Color(.5,.4,.3)},uNear:{value:o.near??0}}})}

/* ---------- loading ---------- */
const GL=new GLTFLoader();GL.setMeshoptDecoder(MeshoptDecoder);const TL=new T.TextureLoader();
const glb=async u=>{const g=await GL.loadAsync('room/'+u),m=new Set();g.scene.traverse(o=>o.isMesh&&m.add(o.material)); // a material named name|picture carries that picture
 await Promise.all([...m].map(async x=>{const[n,p]=x.name.split('|');x.name=n;if(p){x.map=await raw(p,false,true);x.map.wrapS=x.map.wrapT=T.RepeatWrapping}}));return g},raw=(u,flip=false,srgb=false)=>TL.loadAsync('room/'+u).then(t=>{t.flipY=flip;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;return t});

export async function room({S,pts,small,bird,cvs,tick}){
 const W=await (await fetch('room/room.json')).json(),ZB=W.ZB;U.uZB.value=ZB;tick();
 const [g,hA,hB,sA,sB]=await Promise.all([glb('r.glb'),raw('houseA.webp'),raw('houseB.webp'),raw('showA.webp'),raw('showB.webp')].map(p=>p.then(x=>(tick(),x))));for(const t of[hA,hB,sA,sB]){t.generateMipmaps=false;t.minFilter=T.LinearFilter}const house=hB,show=sB;
 const G=new T.Group();S.add(G);let quads=[];
 const fixed=g.scene;fixed.updateMatrixWorld(true);const list=[];fixed.traverse(o=>o.isMesh&&list.push(o));
 for(const o of list){const m=o.material,n=m.name;let q=o,A=false;while(q){if(/^setA/.test(q.name))A=true;q=q.parent}const house=A?hA:hB,show=A?sA:sB;o.material=baked({house,show,map:m.map,col:m.color,def:{...(n==='floor'?{FLOOR:1,TAPS:small?5:10}:{}),...(/leaves|fringe/.test(n)?{CUT:1}:{})}});
  if(m.map){m.map.anisotropy=8;m.map.wrapS=m.map.wrapT=T.RepeatWrapping}
  if(n==='print')o.visible=false;if(n==='recs'){quads.push(o)}}
 G.add(fixed);
 // what light falls at a point on one of the flat stand-in panels, as a place in the light pictures
 const tris=[];for(const o of quads){const q=o.geometry,p=q.attributes.position,l=q.attributes.uv1,ix=q.index;for(let i=0;i<ix.count;i+=3){const k=[0,1,2].map(j=>ix.getX(i+j));tris.push({p:k.map(j=>V(0,0,0).fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld)),u:k.map(j=>new T.Vector2(l.getX(j),l.getY(j)))})}o.visible=false}
 const b3=V(0,0,0),at=p=>{let best=null,bd=9;for(const t of tris){const c=t.p[0].clone().add(t.p[1]).add(t.p[2]).divideScalar(3),d=c.distanceTo(p);T.Triangle.getBarycoord(p,...t.p,b3);const e=Math.max(0,-b3.x,-b3.y,-b3.z)*4+d*.05;if(e<bd){bd=e;best=[t,b3.x,b3.y,b3.z]}}const[t,x,y,z]=best;return[t.u[0].x*x+t.u[1].x*y+t.u[2].x*z,t.u[0].y*x+t.u[1].y*y+t.u[2].y*z]};
 {const P=[],N=[],C=[],L=[],I=[];const q=(a,n,c,l)=>{const k=P.length/3;a.forEach((v,i)=>{P.push(...v);N.push(...n);C.push(...c);L.push(...l[i%l.length])});I.push(k,k+1,k+2,k,k+2,k+3)};
  for(const[x0,y0,x1,y1,z,r,g,b]of W.recs){const l=at(V((x0+x1)/2,(y0+y1)/2,z));q([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],[0,0,1],[r,g,b],[l])}
  let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,pal=[[.02,.02,.02],[.75,.72,.65],[.5,.06,.04],[.6,.25,.05],[.05,.12,.3],[.04,.2,.18],[.12,.12,.13],[.55,.5,.45],[.7,.2,.2],[.65,.45,.1]];
  for(const[x,z,w,d,h]of W.bins){const n=Math.max(1,Math.round(w/.345));for(let i=0;i<n;i++){const cx=x-w/2+(i+.5)*w/n;let zz=z+d/2-.03,j=0;while(zz>z-d/2+.02){const tab=j++%17===8,c=tab?[.8,.78,.72]:pal[Math.floor(rnd()*pal.length)].map(v=>v*(.7+rnd()*.6)),y=h+(tab?.03:rnd()*.008)-.006,l=at(V(cx,h-.02,zz)),e=.0045;q([[cx-.156,y-.14,zz],[cx+.156,y-.14,zz],[cx+.156,y,zz],[cx-.156,y,zz]],[0,0,1],c.map(v=>v*.55),[l]);q([[cx-.156,y,zz],[cx+.156,y,zz],[cx+.156,y,zz-e],[cx-.156,y,zz-e]],[0,1,0],c,[l]);zz-=.008+rnd()*.007}}}
  const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(P,3));m.setAttribute('normal',new T.Float32BufferAttribute(N,3));m.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));m.setAttribute('uv1',new T.Float32BufferAttribute(L,2));m.setAttribute('tint',new T.Float32BufferAttribute(C,3));m.setIndex(I);G.add(new T.Mesh(m,baked({house,show,def:{VC:1}})))}
 // screens either side of the neon
 const scr=[],bz=lit({col:new T.Color(.02,.02,.02),amb:new T.Color(.5,.4,.3)});
 const sm=new T.ShaderMaterial({uniforms:{uScr:U.uScr,k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D uScr;uniform float k;void main(){gl_FragColor=vec4(texture2D(uScr,u).rgb*k,1.);}'});
 for(const s of[-1,1]){const f=new T.Mesh(new T.BoxGeometry(1.88,1.88,.07),bz);f.position.set(s*3.45,2.02,ZB+.05);G.add(f);const p=new T.Mesh(new T.PlaneGeometry(1.8,1.8),sm);p.position.set(s*3.45,2.02,ZB+.0875);p.userData.go='dj';G.add(p);scr.push(p)}
 const neonM=new T.MeshBasicMaterial({color:0});for(const s of pts){const k=1.95/664,c=new T.CatmullRomCurve3(s.map(([a,b])=>V((a-332)*k,2.5-(b-167)*k,ZB+.09)),true,'catmullrom',.1);G.add(new T.Mesh(new T.TubeGeometry(c,s.length*2,.0125,6,true),neonM))}
 // lamps that glow
 const bulb=new T.InstancedMesh(new T.SphereGeometry(.035,16,12),new T.MeshBasicMaterial({color:0}),W.bulbs.length),o3=new T.Object3D();W.bulbs.forEach((b,i)=>{o3.position.set(...b);o3.updateMatrix();bulb.setMatrixAt(i,o3.matrix)});G.add(bulb);
 // booth: bird on the front, two decks and a mixer on top
 const by=W.RY+1.0325,amb=new T.Color(.95,.78,.6);
 {const t=cvs(512,258,c=>bird(c,0,0,512,'#fff')),m=new T.Mesh(new T.PlaneGeometry(.5,.252),new T.MeshBasicMaterial({map:t,transparent:true,color:0x000000}));m.position.set(0,W.RY+.56,W.BZ+.345);G.add(m);G.userData.sign=m.material;
  const wh=lit({col:new T.Color(.5,.5,.49),amb}),bk=lit({col:new T.Color(.03,.03,.032),amb}),gy=lit({col:new T.Color(.16,.16,.17),amb});const bx=(w,h,d,x,y,z,m)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,by+y,W.BZ+z);G.add(q);return q},cy=(r,h,x,y,z,m)=>{const q=new T.Mesh(new T.CylinderGeometry(r,r,h,40),m);q.position.set(x,by+y,W.BZ+z);G.add(q);return q};
  G.userData.plats=[];const lab=cvs(256,256,c=>{c.fillStyle='#0a0a0a';c.fillRect(0,0,256,256);c.fillStyle='#e9e6dd';c.beginPath();c.arc(128,128,44,0,7);c.fill();c.fillStyle='#111';c.fillRect(112,96,32,8)});
  for(const s of[-1,1]){bx(.46,.07,.36,s*.62,.045,0,wh);const p=cy(.152,.016,s*.62-.04,.09,0,gy);const d=new T.Mesh(new T.CircleGeometry(.15,48),lit({map:lab,amb}));d.rotation.x=-Math.PI/2;d.position.y=.009;p.add(d);G.userData.plats.push(p);const a=bx(.012,.01,.23,s*.62+.16,.115,.0,gy);a.rotation.y=-.35}
  bx(.34,.09,.38,0,.045,0,bk);for(let i=0;i<4;i++)for(let j=0;j<3;j++)cy(.012,.02,-.11+i*.073,.1,-.13+j*.06,gy);for(let i=0;i<4;i++)bx(.014,.014,.022,-.11+i*.073,.095,.07+(i%2)*.03,wh);
  const ledT=cvs(8,64,c=>{const q=c.createLinearGradient(0,64,0,0);q.addColorStop(0,'#3f6');q.addColorStop(.7,'#fc3');q.addColorStop(1,'#f33');c.fillStyle=q;c.fillRect(0,0,8,64)});G.userData.vu=[-1,1].map(s=>{const m=new T.Mesh(new T.PlaneGeometry(.012,.12),new T.MeshBasicMaterial({map:ledT}));m.rotation.x=-Math.PI/2;m.position.set(s*.015,by+.092,W.BZ-.03);G.add(m);return m})}
 // speakers on the stacks
 const coneT=cvs(256,256,c=>{const q=c.createRadialGradient(128,128,0,128,128,128);[[0,'#4a4a4c'],[.2,'#3a3a3c'],[.24,'#0c0c0d'],[.6,'#2c2c2e'],[.8,'#19191a'],[.83,'#4c4c4e'],[.9,'#1c1c1d'],[.93,'#6a6a6c'],[1,'#3a3a3b']].forEach(k=>q.addColorStop(...k));c.fillStyle=q;c.fillRect(0,0,256,256)});
 for(const s of[-1,1])for(const[y,r]of[[.36,.22],[1.0,.2],[1.22,.07]]){const q=new T.Mesh(new T.CircleGeometry(r,40),lit({map:coneT,amb}));q.position.set(s*1.98,W.RY+y,-7.44);G.add(q)}
 // moving lights and their beams
 const heads=[],beamM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{c:{value:null}},vertexShader:'varying vec3 n,w;varying float y;void main(){y=uv.y;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:'varying vec3 n,w;varying float y;uniform vec3 c;void main(){float e=abs(dot(normalize(n),normalize(cameraPosition-w)));gl_FragColor=vec4(c*pow(e,2.2)*pow(y,1.6)*.1,1.);}'});
 for(let i=0;i<4;i++){const x=[-2.3,-.8,.8,2.3][i],y=2.72,z=-5.6,h=new T.Group();h.position.set(x,y,z);const b=new T.Mesh(new T.CylinderGeometry(.07,.09,.22,20),lit({col:new T.Color(.03,.03,.03)}));b.rotation.x=Math.PI/2;h.add(b);const l=new T.Mesh(new T.CircleGeometry(.062,24),new T.MeshBasicMaterial({color:0}));l.position.z=.112;h.add(l);
  const c=new T.CylinderGeometry(.06,.62,5.2,40,1,true);c.translate(0,-2.6,0);c.rotateX(-Math.PI/2);const m=beamM.clone(),bm=new T.Mesh(c,m);bm.position.z=.11;h.add(bm);G.add(h);const col=new T.Color(0);m.uniforms.c.value=col;U.uBP.value.push(V(x,y,z));U.uBD.value.push(V(0,-1,0));U.uBC.value.push(col);heads.push({h,l,col,bm})}
 // mirror ball
 const ball=new T.Mesh(new T.IcosahedronGeometry(.19,4),new T.ShaderMaterial({uniforms:U,vertexShader:'varying vec3 n,w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normalize(position));gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:'varying vec3 n,w;uniform float uT,uBall,uH;uniform vec3 uShow;void main(){vec3 d=normalize(n);float la=asin(d.y)*11.,r=floor(la),m=max(4.,floor(cos((r+.5)/11.)*34.)),lo=(atan(d.z,d.x)+uT*.16)/6.2831853*m;vec2 q=fract(vec2(lo,la));float h=fract(sin(dot(vec2(mod(floor(lo),m),r),vec2(12.99,78.23)))*43758.5);float g=step(.07,q.x)*step(.07,q.y);vec3 c=vec3(.03)+vec3(1.,.9,.78)*uH*pow(h,5.)*.27+uShow*pow(fract(h*7.),4.)*1.2;gl_FragColor=vec4(c*g,1.);}'}));ball.position.set(0,2.95,-4.7);G.add(ball);const rod=new T.Mesh(new T.CylinderGeometry(.004,.004,.5),bz);rod.position.set(0,3.35,-4.7);G.add(rod);
 // prints
 const art=await Promise.all(PRINTS.map(p=>raw('p-'+p.k+'.jpg',true,true)));tick();const prints=[];W.prints.forEach(([z,y],i)=>{const m=new T.Mesh(new T.PlaneGeometry(W.pw,W.ph),lit({map:art[i],amb:new T.Color(2.1,1.95,1.8)}));m.rotation.y=-Math.PI/2;m.position.set(W.XW-.014,y,z);m.userData={print:i};G.add(m);prints.push(m)});
 // shirts
 const [tg,tt]=await Promise.all([glb('t.glb'),raw('tee.jpg',false,true)]);tick();const by3={};tg.scene.updateMatrixWorld(true);tg.scene.traverse(o=>{if(o.isMesh)by3[o.name]=o});
 const teeM=d=>lit({map:tt,amb:new T.Color(1.5,1.38,1.22),side:T.DoubleSide,def:{VL:1,...d}}),forms=[];
 for(const[z,ry,id]of[[-3.75,Math.PI/2,0],[-.65,-Math.PI/2,1]]){const q=new T.Group();q.position.set(W.XW-.8,.0,z);q.rotation.y=ry;for(const n of['worn','form']){const o=by3[n].clone();o.applyMatrix4(by3[n].parent.matrixWorld);o.material=n==='worn'?teeM():lit({col:new T.Color(.10,.10,.105),amb:new T.Color(1,.9,.8),def:{VL:1}});q.add(o)}const p=new T.Mesh(new T.CylinderGeometry(.018,.018,.55,16),bz);p.position.y=.27;q.add(p);q.traverse(o=>o.userData.tee=id);G.add(q);forms.push(q)}
 {const n=9,h=by3.hang,m=new T.InstancedMesh(h.geometry,teeM({INST:1}),n),hk=new T.InstancedMesh(new T.TorusGeometry(.03,.0025,6,20,4.2),bz,n),bar=new T.InstancedMesh(new T.CylinderGeometry(.006,.006,.40,8),bz,n);const[rx,ry,z0,z1]=W.rail;for(let i=0;i<n;i++){const z=z0+.16+(z1-z0-.32)*i/(n-1)+Math.sin(i*5)*.02;o3.position.set(rx,ry-.085,z);o3.rotation.set(0,Math.sin(i*2.7)*.10,0);o3.scale.setScalar(1);o3.updateMatrix();m.setMatrixAt(i,o3.matrix.clone().multiply(h.matrixWorld));o3.position.y=ry-.03;o3.rotation.set(0,Math.PI/2,.6);o3.updateMatrix();hk.setMatrixAt(i,new T.Matrix4());const a=new T.Matrix4().makeTranslation(rx,ry-.013,z).multiply(new T.Matrix4().makeRotationZ(-.5));hk.setMatrixAt(i,a);bar.setMatrixAt(i,new T.Matrix4().makeTranslation(rx,ry-.10,z).multiply(new T.Matrix4().makeRotationZ(Math.PI/2)))}m.userData.tee=2;m.frustumCulled=false;G.add(m,hk,bar);bar.visible=false;G.userData.rack=m}
 return{G,W,scr,sm,neonM,bulb,heads,ball,prints,forms,house,show}}

/* ---------- people ---------- */
// model, place, facing, usual movement, movement while a record plays, warm light where they stand
const CAST=[
 ['male17',0,-7.62,0,'m_headphones_idle','m_headphones_idle',[1.25,1.08,.9],{y:.22,dj:1}],
 ['male04',-1.3,-5.25,3.35,'m_idle_neutral_03','m_dancing_cool',[.42,.33,.25]],
 ['femaleparty02',1.25,-5.0,2.95,'f_idle_neutral_01','f_dancing_cool',[.42,.33,.25]],
 ['male18',2.35,-3.85,3.5,'m_drink_idle','m_drink_idle',[.9,.62,.38]],
 ['female12',2.95,-4.55,-1.9,'f_gestic_listen_relaxed_01','f_dancing_neutral',[.8,.56,.36]],
 ['male12',-5.42,-4.75,1.57,'m_sit_chair_idle_relaxed_01','m_sit_chair_idle_relaxed_01',[1.1,.78,.5],{sit:1}],
 ['female08',-5.42,-3.95,1.45,'f_sit_chair_idle_relaxed_01','f_sit_chair_idle_relaxed_01',[1.1,.78,.5],{sit:1}],
 ['male09',.55,-5.75,3.0,'m_gestic_listen_relaxed_01','m_dancing_neutral',[.42,.33,.25]],
 ['female13',-.75,-5.95,3.4,'f_idle_neutral_01','f_dancing_affective',[.42,.33,.25]],
 ['female04',-1.5,-3.3,-1.9,'f_drink_idle','f_drink_idle',[.8,.56,.36]],
 ['male20',4.35,-4.2,1.75,'m_idle_neutral_03','m_idle_neutral_03',[.9,.8,.68]],
 ['female03',-2.3,-3.15,2.2,'f_gestic_listen_relaxed_01','f_dancing_neutral',[.8,.56,.36]]];
export async function people({G,small,on}){
 const b=await (await fetch('room/moves.bin')).arrayBuffer(),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),nb=h.bones.length,clips={};
 for(const c of h.clips){const q=new Int16Array(b,4+n+c.o,c.f*nb*4+c.f*3),t=Float32Array.from({length:c.f+1},(_,i)=>i/h.fps),tr=[];
  for(let k=0;k<nb;k++){const a=new Float32Array((c.f+1)*4);for(let f=0;f<=c.f;f++){const s=((f%c.f)*nb+k)*4;let sg=1;if(f){let d=0;for(let j=0;j<4;j++)d+=a[f*4-4+j]*q[s+j];sg=d<0?-1:1}for(let j=0;j<4;j++)a[f*4+j]=q[s+j]/32767*sg}tr.push(new T.QuaternionKeyframeTrack(h.bones[k].replace(/ /g,'_')+'.quaternion',t,a))}
  const p=new Float32Array((c.f+1)*3),o=c.f*nb*4;for(let f=0;f<=c.f;f++)for(let j=0;j<3;j++)p[f*3+j]=q[o+(f%c.f)*3+j]/8000;tr.push(new T.VectorKeyframeTrack('Bip01.position',t,p));clips[c.n]=new T.AnimationClip(c.n,c.f/h.fps,tr)}
 const cast=[],blob=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,32);q.addColorStop(0,'rgba(0,0,0,.75)');q.addColorStop(.5,'rgba(0,0,0,.35)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
 for(const[k,x,z,ry,a,d,amb,o={}]of CAST.slice(0,small?9:12)){const m=await glb(k+'.glb'),p=m.scene;p.position.set(x,o.y||0,z);p.rotation.y=ry;
  p.traverse(q=>{if(q.isMesh){const s=q.material;q.material=lit({map:s.map,amb:new T.Color(...amb),near:o.dj?0:1,side:s.name==='opacity'?T.DoubleSide:T.FrontSide,def:s.name==='opacity'?{CUT:1}:{}});q.frustumCulled=false;q.userData.go=o.dj?'dj':x<-3?'lounge':undefined}});
  if(!o.sit){const f=new T.Mesh(new T.PlaneGeometry(.85,.7),new T.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));f.rotation.x=-Math.PI/2;f.position.set(x,(o.y||0)+.004,z);G.add(f)}
  const mx=new T.AnimationMixer(p),A=mx.clipAction(clips[a]),D=a===d?A:mx.clipAction(clips[d]);A.play();D.play();A.time=Math.random()*A.getClip().duration;if(D!==A){D.time=Math.random()*D.getClip().duration;D.setEffectiveWeight(0)}
  const bone=q=>p.getObjectByName(q),me={k,p,mx,A,D,w:0,o,head:bone('Bip01_Head'),neck:bone('Bip01_Neck'),spine:bone('Bip01_Spine1'),lag:Math.random()*.12-.06,amt:.6+Math.random()*.6};
  if(o.dj&&me.head){const u=100,dk=lit({col:new T.Color(.035,.035,.037),amb:new T.Color(...amb)}),hp=new T.Group(),bd=new T.Mesh(new T.TorusGeometry(.098*u,.0085*u,10,28,Math.PI),dk);hp.add(bd);for(const s of[-1,1]){const c=new T.Mesh(new T.CylinderGeometry(.042*u,.042*u,.03*u,24),dk);c.rotation.z=Math.PI/2;c.position.set(s*.094*u,-.006*u,0);hp.add(c)}me.hp=hp;me.head.add(hp)}
  G.add(p);cast.push(me);on?.(me)}
 return{cast,update(dt,{beat,dance,live}){const nod=live?Math.pow(Math.max(0,Math.cos(beat*2*Math.PI)),2):0;
  cast.forEach((c,i)=>{c.w+=((dance?1:0)-c.w)*Math.min(1,dt*1.2);if(c.D!==c.A){c.A.setEffectiveWeight(1-c.w);c.D.setEffectiveWeight(c.w)}
   c.mx.update(dt*(dance?.82+.5*nod:.9));const n=Math.pow(Math.max(0,Math.cos((beat+c.lag)*2*Math.PI)),2)*(live?1:0)*c.amt;if(c.head){const k=c.o.sit?.10:c.o.dj?.2:.11;c.head.rotateZ(-n*k);c.spine&&c.spine.rotateZ(-n*k*.35)}})}}}

/* ---------- sound ---------- */
export function sound(){let C=null,mus,crw,buf={},on=true,lvl=.8,mt=0,ct=0,t0=0,dead=false;
 const get=async u=>{const a=await (await fetch('room/'+u)).arrayBuffer();return new Promise((y,n)=>C.decodeAudioData(a,y,n))};
 const play=(b,g)=>{const s=C.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.5;s.loopEnd=b.duration<40?30.5:.5+41.73913832;const n=C.createGain();n.gain.value=0;s.connect(n).connect(g);s.start(0,.5);return n};
 const set=()=>{if(!C||!mus)return;const t=C.currentTime;mus.gain.setTargetAtTime(on?mt*lvl:0,t,.5);crw.gain.setTargetAtTime(on?ct*lvl:0,t,.6)};
 return{async start(){if(C){if(C.state==='suspended'&&on&&!document.hidden)C.resume();return}if(dead)return;try{C=new(window.AudioContext||window.webkitAudioContext)();C.resume();const[a,b,w]=await Promise.all([get('loop.mp3'),get('crowd.mp3'),get('woo.mp3')]);buf.w=w;t0=C.currentTime;mus=play(a,C.destination);crw=play(b,C.destination);set()}catch(e){dead=true;C=null}},
  mix(m,c){if(m===mt&&c===ct)return;mt=m;ct=c;set()},level(v){lvl=v;set()},toggle(){on=!on;set();return on},get on(){return on},get live(){return!!mus&&on&&C.state==='running'},beat(){return mus?(C.currentTime-t0)*92/60:0},
  woo(){if(!C||!buf.w||!on)return;const s=C.createBufferSource(),g=C.createGain(),f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=2600;s.buffer=buf.w;g.gain.value=.16*lvl;s.connect(f).connect(g).connect(C.destination);s.start()},
  hide(h){if(!C)return;h?C.suspend():on&&C.resume()}}}

// tempo of a dive, from how its loudness rises and falls (30 readings a second)
export function tempo(e){if(!e||e.length<90)return null;const n=e.length,d=new Float32Array(n);for(let i=1;i<n;i++)d[i]=Math.max(0,e[i]-e[i-1]);const m=d.reduce((a,b)=>a+b)/n;for(let i=0;i<n;i++)d[i]-=m;
 let best=0,per=18;for(let l=11;l<=27;l+=.1){let s=0;for(let i=0;i+2*l<n;i++){const a=i+l,k=Math.floor(a),f=a-k,b=i+2*l,q=Math.floor(b),g=b-q;s+=d[i]*((d[k]*(1-f)+(d[k+1]||0)*f)+.5*(d[q]*(1-g)+(d[q+1]||0)*g))}s*=1-Math.abs(Math.log2(l/19.5))*.35;if(s>best){best=s;per=l}}
 let off=0,bs=-1;for(let o=0;o<per;o+=.5){let s=0;for(let i=o;i<n;i+=per)s+=d[Math.round(i)]||0;if(s>bs){bs=s;off=o}}return{per:per/30,off:off/30}}
