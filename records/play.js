// What a visitor can do in each part of the lounge away from the record counter:
// play the decks, watch the films, handle the shirt, try a print, pick up the phone, change the lights.
import * as T from 'three';
import {FILMS} from './films.js';
import {decks} from './dj.js';
import {RADIO,PRINTS,DIM} from './lounge.js';
import {openForm} from './desk.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=t=>{t=clamp(t);return t*t*(3-2*t)};
const $=i=>document.getElementById(i),mk=(t,o={},...c)=>{const e=Object.assign(document.createElement(t),o);e.append(...c);return e};
export const SIZES=[['24 x 13.5 in',24],['36 x 20 in',36],['48 x 27 in',48]],FRAMES=[['Black frame','black'],['Oak frame','oak'],['No frame','none']];
export function play(X){
 const{S,cam,LG,U,snd,small,calm,port,ALBUMS,tracks,covers,tt,TOP,PX,Y0,angAt,REST,stir,label,go3,vol,cast}=X,W=LG.W,RY=W.RY,by=LG.by,ray=new T.Raycaster(),m2=new T.Vector2();
 let area='records',item=-1,t=0,tA=0;

 /* ---------- films ---------- */
 const TL=new T.TextureLoader(),still={},F=LG.film;let watch=false,down=0,blocked=false;
 const film=i=>{const id=FILMS[i].id;if(still[id])return;still[id]=1;TL.load(`film/${id}.jpg`,x=>{x.colorSpace=T.SRGBColorSpace;x.anisotropy=4;still[id]=x;stir()})};
 const vimeo=(i,h='')=>`https://vimeo.com/${FILMS[i].id}${FILMS[i].h?'/'+FILMS[i].h:''}`;
 addEventListener('securitypolicyviolation',e=>{if(/frame|child/.test(e.effectiveDirective||e.violatedDirective)&&watch){blocked=true;const i=item;stopFilm();window.open(vimeo(i),'_blank','noopener')}});
 function startFilm(){if(blocked)return window.open(vimeo(item),'_blank','noopener');watch=true;const f=FILMS[item],b=$('film');b.replaceChildren(mk('iframe',{src:`https://player.vimeo.com/video/${f.id}?${f.h?'h='+f.h+'&':''}autoplay=1&dnt=1&title=0&byline=0&portrait=0`,allow:'autoplay; fullscreen; picture-in-picture',title:f.t}));b.hidden=true;b.dataset.at=t;X.hush();X.retrip(1);label()}
 function stopFilm(){if(!watch)return;watch=false;X.retrip(.9);$('film').hidden=true;$('film').replaceChildren();label()}
 function rect(){F.fs.updateWorldMatrix(true,false);cam.updateMatrixWorld();const p=V(0,0,0),c=(x,y)=>{p.set(x*F.FW/2,y*F.FH/2,0).applyMatrix4(F.fs.matrixWorld).project(cam);return[(p.x+1)/2*innerWidth,(1-p.y)/2*innerHeight]},[x0,y0]=c(-1,1),[x1,y1]=c(1,-1);return[Math.min(x0,x1),y0,Math.abs(x1-x0),y1-y0]}

 /* ---------- the booth ---------- */
 let dj=null;const DK=[],DX=.44,dz=W.BZ-.02;
 function booth(){if(dj)return;dj=decks({ctx:()=>snd.ctx(),albums:ALBUMS,tracks,change:panel,cheer:()=>snd.woo()});dj.level(vol());
  for(let n=0;n<2;n++){const g=tt.clone();g.position.set(n?-DX:DX,by,dz);g.rotation.y=Math.PI;g.scale.setScalar(1);g.traverse(o=>{o.castShadow=false;o.receiveShadow=false});LG.G.add(g);const d=dj.D[n],vt=new T.VideoTexture(d.v);vt.colorSpace=T.SRGBColorSpace;
   const m=new T.ShaderMaterial({uniforms:{m:{value:covers[0]},l:{value:covers[0]},k:{value:1},s:{value:0}},vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:'varying vec2 u;varying vec3 w;uniform sampler2D m,l;uniform float k,s;void main(){vec2 p=u*2.-1.;float r=length(p);vec3 c=r<.33?texture2D(l,p/.33*.35+.5).rgb*.9:texture2D(m,p*.35+.5).rgb;float g=.86+.14*sin(r*420.);if(r>.35)c*=mix(1.,g,smoothstep(3.,.6,length(cameraPosition-w)));vec3 e=normalize(cameraPosition-w);float a=atan(p.y,p.x)-s;c+=vec3(.10,.095,.09)*pow(abs(cos(a-.7)),26.)*step(.35,r);c*=smoothstep(1.,.985,r)*step(.024,r)*(1.-.75*smoothstep(.012,.0,abs(r-.34)));gl_FragColor=vec4(c*k,1.);}'});
   const disc=new T.Group();disc.position.set(PX,TOP+.0225,0);g.add(disc);const f=new T.Mesh(new T.CircleGeometry(.15,96),m);f.rotation.x=-Math.PI/2;f.position.y=.0012;disc.add(f);const rim=new T.Mesh(new T.CylinderGeometry(.15,.15,.0022,96,1,true),new T.MeshBasicMaterial({color:0x050505}));disc.add(rim);disc.visible=false;
   DK.push({g,d,vt,m,disc,arm:g.getObjectByName('arm'),lift:g.getObjectByName('lift'),a:REST,cx:(n?-DX:DX)+(-PX),n,ang:0,last:0})}}
 // two dives whose tempo sits close together make an easy first mix
 function firstPair(){const V1=ALBUMS.map((a,i)=>i).filter(i=>ALBUMS[i].v),a=ALBUMS[X.cur()].v?X.cur():V1[0],T0=X.tempoOf(a);let b=V1[0],bd=9;for(const i of V1)if(i!==a){let r=X.tempoOf(i)/T0;while(r>1.42)r/=2;while(r<.71)r*=2;const e=Math.abs(Math.log(r));if(e<bd){bd=e;b=i}}return[a,b]}
 const hold=new Map(),pad=(id,txt,on,off)=>{const b=mk('button',{textContent:txt,className:'pad'});const go=()=>{b.dataset.on=1;on()},end=()=>{if(b.dataset.on){delete b.dataset.on;off?.()}};b.addEventListener('pointerdown',e=>{b.setPointerCapture?.(e.pointerId);go()});for(const k of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,end);b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();go()}});b.addEventListener('keyup',end);b.addEventListener('blur',end);return b};
 const ui=[];function buildPanel(){if(ui.length)return;const box=$('djp'),decksUI=[0,1].map(n=>{const sel=mk('select',{ariaLabel:`Album on deck ${n+1}`});for(const s of X.SHELVES){const g=mk('optgroup',{label:s.name});s.a.forEach((a,i)=>a.v&&g.append(mk('option',{value:s.at+i,textContent:a.t})));sel.append(g)}sel.onchange=()=>dj.load(n,+sel.value,dj.D[n].on);
   const w=mk('canvas',{className:'wv'});w.onpointerdown=e=>{const r=w.getBoundingClientRect(),f=x=>dj.seek(n,clamp((x-r.left)/r.width,0,.995));f(e.clientX);w.setPointerCapture(e.pointerId);w.onpointermove=q=>f(q.clientX);w.onpointerup=()=>w.onpointermove=null};
   const p=mk('button',{className:'pl',textContent:'Play'});p.onclick=()=>dj.toggle(n);const sy=mk('button',{className:'sy',textContent:'Match beat'});sy.onclick=()=>dj.sync(n);const o=mk('div',{className:'dk'},mk('span',{className:'dn',textContent:`Deck ${n+1}`}),sel,w,mk('div',{className:'dr'},p,sy));ui.push({sel,w,p,sy});return o});
  const xf=mk('input',{type:'range',min:0,max:1,step:.01,value:.5,ariaLabel:'Crossfader, deck 1 to deck 2'});xf.oninput=()=>{dj.xf=+xf.value;stir()};ui.xf=xf;
  const pads=mk('div',{className:'pads'},pad('e','Echo',()=>dj.echo(true),()=>dj.echo(false)),pad('f','Filter',()=>dj.filter(true),()=>dj.filter(false)),pad('b','Brake',()=>dj.brake(true),()=>dj.brake(false)),pad('c','Crowd',()=>{cheerT=t;dj.cheer()}));
  box.append(decksUI[0],mk('div',{className:'mx'},mk('p',{textContent:'Drag a record to scratch. Hold a button for the effect.'}),mk('label',{className:'xf'},mk('span',{textContent:'1'}),xf,mk('span',{textContent:'2'})),pads),decksUI[1])}
 let cheerT=-9;
 function panel(){stir();ui.forEach((u,n)=>{const d=dj.D[n];if(+u.sel.value!==d.i&&d.i>=0)u.sel.value=d.i;u.p.textContent=d.load?'Loading':d.bad?'Not available':d.on?'Pause':'Play';u.p.disabled=!!(d.load||d.bad);u.p.setAttribute('aria-pressed',d.on);u.sy.disabled=!d.wave||!dj.D[1-n].wave;u.dirty=1})}
 function wave(u,d){const c=u.w,r=devicePixelRatio||1,w=c.clientWidth*r|0,h=c.clientHeight*r|0;if(!w)return;if(c.width!==w||c.height!==h){c.width=w;c.height=h}const g=c.getContext('2d');g.clearRect(0,0,w,h);const n=Math.min(110,w/(4*r)|0),p=d.wave?d.pos/d.dur:0;for(let i=0;i<n;i++){const v=d.wave?d.wave[i/n*220|0]:.08;g.fillStyle=i/n<p?'#fff':'#fff6';const q=Math.max(2*r,v*v*h*.95);g.fillRect(i*w/n,(h-q)/2,w/n-1.5*r,q)}g.fillStyle='#ff4a2e';g.fillRect(p*w-r,0,2*r,h)}

 /* ---------- the shirt ---------- */
 const H=LG.hero,from=new T.Matrix4(),hp=V(0,0,0),hq=new T.Quaternion(),hS=V(1,1,1),HK=3;let took=0,spin=0,sv=0,close=false,shown=false,spun=false;from.copy(LG.place[HK]).decompose(hp,hq,hS);
 const shirtAt=()=>V(W.XW-2.02,1.74,-2.2);

 /* ---------- prints ---------- */
 let size=1,frame=0;const PZ=-5.7;

 /* ---------- lights ---------- */
 const LT={on:1,dim:1,c:0,ball:1,bird:1,h:1,tint:new T.Color(1,1,1),party:-99,n:new T.Color(1,1,1)};
 const COL=[['Warm','#ffd9b0',[.88,.98,1.16]],['Daylight','#eaf1ff',[.82,1.02,1.45]],['Red','#ff3b30',[1.25,.16,.12]],['Violet','#a65bff',[.72,.24,1.7]],['Blue','#2f7bff',[.2,.5,1.9]],['Green','#2fd27a',[.24,1.1,.42]]].map(([n,h,c])=>({n,h,c:new T.Color(...c)}));
 function setLight(o){Object.assign(LT,o);stir();sync()}
 function sync(){$('lsw').setAttribute('aria-checked',!!LT.on);$('ldm').value=LT.dim;[...$('lco').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===LT.c));$('lba').setAttribute('aria-pressed',!!LT.ball);$('lbi').setAttribute('aria-pressed',!!LT.bird)}
 COL.forEach((c,i)=>{const b=mk('button',{ariaLabel:c.n+' light',title:c.n});b.style.setProperty('--c',c.h);b.onclick=()=>setLight({c:i,on:1});$('lco').append(b)});
 $('lsw').onclick=()=>setLight({on:LT.on?0:1});$('ldm').oninput=()=>setLight({dim:+$('ldm').value,on:1});$('lba').onclick=()=>setLight({ball:LT.ball?0:1});$('lbi').onclick=()=>setLight({bird:LT.bird?0:1});

 /* ---------- radio ---------- */
 const NAMES=RADIO.map(r=>r[0]);function tune(i){snd.start();snd.tune(i);LG.desk.dial(NAMES,i);[...$('rst').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===(i<0?NAMES.length:i)));$('rnow').textContent=i<0?'Radio off':NAMES[i];X.tuned?.(i);stir()}
 [...NAMES,'Off'].forEach((n,i)=>{const b=mk('button',{textContent:n});b.onclick=()=>tune(i<NAMES.length?i:-1);$('rst').append(b)});
 // the buttons on the edge of the screen open one small panel at a time
 const tools=['radio','light'];const shut=(k)=>tools.forEach(q=>{const o=q===k&&$('p-'+q).hidden;$('p-'+q).hidden=!o;$('b-'+q).setAttribute('aria-expanded',o)});tools.forEach(k=>$('b-'+k).onclick=()=>shut(k));

 /* ---------- things that answer to a touch ---------- */
 const box=(k,x,y,z,w,h,d,tip)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d));m.position.set(x,y,z);m.updateMatrixWorld();m.userData={do:k,tip};return m},[kx,ky,kz]=W.desk;
 const props=[box('ball',0,2.95,-4.7,.6,.6,.6),box('bird',0,2.5,W.ZB+.1,2.1,1.1,.2),box('phone',kx+.14,ky+.08,kz-.12,.34,.22,.34),box('radio',kx+.02,ky+.1,kz-.68,.3,.26,.52),...W.bulbs.map(b=>box('lamp',b[0],b[1]+.04,b[2],.5,.36,.5)),box('lamp',-5.75,.82,-6.1,.4,.6,.4),box('lamp',-5.75,.82,-2.75,.4,.6,.4),box('lamp',kx,ky+.35,kz+.86,.4,.7,.5)];
 let lifted=0,calling=false;function phone(){calling=true;openForm(()=>{calling=false;stir();label()});label()}
 const DO={ball(){LT.party=t;setLight({ball:1});if(snd.live||dj?.playing)snd.woo()},bird(){setLight({bird:1,nc:((LT.nc||0)+1)%NC.length})},lamp(){setLight({on:LT.on?0:1})},phone(){if(area!=='desk')go3('desk');phone()},radio(){if(area!=='desk'){go3('desk')}tune(((snd.station<0?-1:snd.station)+1)%NAMES.length)}};
 const NC=[[1,1,1],[1.25,.25,.15],[.25,.6,1.5],[.95,.35,1.35],[.3,1.15,.5]];

 /* ---------- markers ---------- */
 const PIN={records:['Records',0,1.42,0],dj:['DJ booth',0,1.98,-7.1],lounge:['Films',-4.7,1.5,-4.35],clothing:['Clothing',5.35,1.98,-2.2],prints:['Prints',6.1,2.72,-6.2],desk:['Front desk',-4.75,1.62,.55]},pins=Object.entries(PIN).map(([k,[n,x,y,z]])=>{const b=mk('button',{},mk('i'),mk('span',{textContent:n}));b.onclick=()=>go3(k);$('pins').append(b);return{k,b,p:V(x,y,z),q:V(0,0,0),w:0}});
 function marks(show){$('pins').classList.toggle('off',!show);if(!show||innerWidth<769&&(area==='dj'||area==='lounge'))return void $('pins').classList.add('off');const w=innerWidth,h=innerHeight,ph=w<769,top=ph?136:112,bot=h-X.hudH()+(w<769?30:44),side=[];for(const o of pins){const b=o.b;if(o.k===area){b.hidden=true;continue}b.hidden=false;o.w=o.w||b.offsetWidth;o.q.copy(o.p).applyMatrix4(cam.matrixWorldInverse);const beh=o.q.z>-.3;const c=V(0,0,0).copy(o.p).project(cam);let x=(c.x+1)/2*w,y=(1-c.y)/2*h,e=0;if(area==='lounge'&&!beh)x=x<w/2?-99:w+99;const m=o.w/2+12;if(beh||x<m||x>w-m){e=beh?(o.q.x<0?-1:1):x<m?-1:1;if(beh)y=h*.42;x=e<0?14:w-14}
   const rt=ph?w-160:w-190,hi=x+m>rt;if(ph&&!e&&hi&&y<top+48)x=rt-m;y=clamp(y,top+(e>0||hi&&!ph?ph?58:78:0),Math.max(top+190,bot));if(b.dataset.e!==String(e)){b.dataset.e=e;o.w=0}side.push({o,x,y,e,g:Math.abs(Math.atan2(o.q.x,-o.q.z))})}
  // on a phone only the nearest place on each side gets an arrow, the menu has the rest
  if(ph)for(const e of[-1,1]){const l=side.filter(s=>s.e===e).sort((a,b)=>a.g-b.g).slice(1);for(const s of l){s.o.b.hidden=true;side.splice(side.indexOf(s),1)}}
  // keep the labels off each other
  side.sort((a,b)=>a.y-b.y);for(let i=0;i<side.length;i++)for(let j=0;j<i;j++){const a=side[j],b=side[i],near=a.e&&a.e===b.e||!a.e&&!b.e&&Math.abs(a.x-b.x)<(a.o.w+b.o.w)/2+8||a.e!==b.e&&Math.abs(a.x-b.x)<a.o.w+b.o.w;if(near&&b.y-a.y<46)b.y=a.y+46}
  for(const s of side)s.o.b.style.transform=`translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(${s.e<0?0:s.e>0?-100:-50}%,-50%)`}

 /* ---------- where to stand ---------- */
 function view(){const P=port(),a=innerWidth/innerHeight;
  if(area==='dj')return P?[V(0,RY+2.34,-8.62),V(0,1.42,-6.98),clamp(2*Math.atan(.40/a)*180/Math.PI,50,82)]:[V(0,RY+1.72,-8.02),V(0,1.2,-6.62),mix(66,56,clamp((a-1.2)/.6))];
  if(area==='lounge'){const y=1.42,f=watch?1.16:1.5,need=2*Math.atan(F.FW/2*(P?1.03:f)/(2.9*a))*180/Math.PI;return[V(-5.25,y,-4.35),V(-2.35,y,-4.35),P?Math.min(100,need):Math.max(watch?46:54,need)]}
  if(area==='clothing'){if(item>=0){const s=shirtAt(),d=close?(P?.85:.66):P?2.1:1.62;return[V(s.x-d,close?1.32:1.42,-2.2),V(s.x,close?1.36:1.36,-2.2),P?50:46]}return P?[V(1.0,1.6,-2.2),V(W.XW-.6,1.15,-2.2),64]:[V(2.0,1.5,-2.2),V(W.XW-.6,1.12,-2.2),50]}
  if(area==='desk')return P?[V(-2.35,1.62,.9),V(-5,1.12,.42),62]:[V(-2.6,1.52,1.0),V(-5,1.18,.42),calling?46:48];
  if(item>=0){if(P){const d=clamp(SIZES[size][1]*.0254*.68/(Math.tan(27*Math.PI/180)*a),2.9,4.6);return[V(W.XW-d,1.55,PZ+.1),V(W.XW,1.6,PZ+.1),54]}const wide=SIZES[size][1]*.0254,span=Math.max(1.75,wide*.5+1.55),z=PZ+wide*.0+span/2-wide*.32,d=span/2/(Math.tan((P?27:23)*Math.PI/180)*a)*1.08;return[V(W.XW-clamp(d,2.3,P?4.6:3.4),1.52,z),V(W.XW,1.5,z),P?54:46]}
  return P?[V(1.7,1.75,-6.2),V(W.XW,1.72,-6.2),62]:[V(2.35,1.72,-6.2),V(W.XW,1.72,-6.2),50]}

 /* ---------- words and buttons ---------- */
 function hud(){
  if(area==='lounge'){const f=FILMS[item];return{kick:`Screening room, ${item+1} of ${FILMS.length}`,t:f.t,s:f.s,nav:1,go:watch?'Stop':'Watch the film'}}
  if(area==='clothing')return item<0?{kick:'Clothing',t:'Dreams tee',s:'One design so far. Not on sale yet.',go:'Take one off the rail'}:{kick:'Clothing',t:'Dreams tee',s:'Drag to turn it. Cropped, boxy fit. Size L is 25 in wide and 26 in long. Not on sale yet.',go:'Hang it back',alt:close?'Step back':'Look closer'};
  if(area==='desk')return{kick:'Front desk',t:'Start a project',s:'Pick up the phone and tell Sam what you have in mind.',go:'Pick up the phone'};
  if(area==='prints')return item<0?{kick:'Prints',t:'Images from the films',s:'Choose one to try it on the wall. Not on sale yet.',nav:1}:{kick:'Prints',t:PRINTS[item].t,s:PRINTS[item].s+'. Shown at real size. Not on sale yet.',nav:1,go:'Back to all prints',opt:1};
  return{kick:'DJ booth',t:'DJ booth',s:''}}
 {const g=(L,set,get)=>mk('div',{className:'ch',role:'group'},...L.map(([n],i)=>{const b=mk('button',{textContent:n});b.onclick=()=>{set(i);opts();stir()};b.dataset.i=i;return b}));const a=g(SIZES,i=>size=i),b=g(FRAMES,i=>frame=i);a.setAttribute('aria-label','Print size');b.setAttribute('aria-label','Frame');$('opts').append(a,b)}
 function opts(){[...$('opts').children].forEach((g,j)=>[...g.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===(j?frame:size))))}opts();
 const go=()=>{if(area==='lounge')watch?stopFilm():startFilm();else if(area==='clothing')go3('clothing',item<0?0:-1);else if(area==='desk')phone();else if(area==='prints')go3('prints',-1)};
 const alt=()=>{close=!close;X.retrip(.9);label()};

 /* ---------- changing places ---------- */
 function enter(a,i){const was=area;if(watch&&(a!=='lounge'||i!==item))stopFilm();if(was==='dj'&&a!=='dj'){dj?.stop();dj&&(dj.echo(false),dj.filter(false));hold.clear()}area=a;item=i;tA=t;shut();
  $('djp').hidden=a!=='dj';if(a==='dj')buildPanel();if(a==='lounge'){X.hush();film(i);film((i+1)%FILMS.length);F.u.m.value=still[FILMS[i].id]?.isTexture?still[FILMS[i].id]:F.u.m.value;fadeT=t}
  if(a==='dj'&&was!=='dj'){X.hush();booth();buildPanel();if(dj.D[0].i<0){const[p,q]=firstPair();dj.load(0,p,!calm);dj.load(1,q);}panel()}
  if(a==='clothing'){if(i<0)close=false;else if(!shown){sv=0;spun=false}}else close=false}
 let fadeT=0;

 /* ---------- every frame ---------- */
 const q1=new T.Quaternion(),q2=new T.Quaternion(),tmp=V(0,0,0),up=V(0,1,0);let ballK=1,birdK=1,nT=new T.Color(1,1,1);
 function step(dt,clock,on){t=clock;
  // lights
  const mood=area==='lounge'&&trOK()?(watch?.10:.42):1;LT.h+=((LT.on?LT.dim:.1)*mood-LT.h)*Math.min(1,dt*3.2);LT.tint.lerp(COL[LT.c].c,Math.min(1,dt*3.5));U.uTint.value.copy(LT.tint);ballK+=((LT.ball?1:0)*(watch?0:1)*(1+2.2*ss(1-(t-LT.party-6)/2)*(t-LT.party<8?1:0))-ballK)*Math.min(1,dt*3);birdK+=((LT.bird?1:0)*(area==='lounge'?(watch?.05:.35):1)-birdK)*Math.min(1,dt*6);nT.lerp(tmpC.setRGB(...NC[LT.nc||0]),Math.min(1,dt*5));
  // film screen
  down=clamp(down+dt*(area==='lounge'&&trOK()?.75:-1.3));if(calm)down=area==='lounge'?1:0;F.g.visible=down>.001;if(F.g.visible){F.drop.scale.y=Math.max(.002,ss(down));const s=still[FILMS[Math.max(0,item)]?.id];if(area==='lounge'&&s?.isTexture&&F.u.m.value!==s){F.u.k.value=0;F.u.m.value=s;F.u.a.value=s.image.width/s.image.height}const g=down>.985&&F.u.m.value?(watch?.0:.95):0;F.u.k.value+=(g-F.u.k.value)*Math.min(1,dt*4)}
  if(watch){const b=$('film');if(b.hidden&&!X.tripping()&&down>=1&&t-b.dataset.at>.5)b.hidden=false;if(!b.hidden){const[x,y,w,h]=rect().map(Math.round),k=[x,y,w,h].join();if(b.dataset.k!==k){b.dataset.k=k;b.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`}}}
  // decks
  if(dj&&area==='dj'){for(const[id,h]of hold)if(performance.now()-h.t>45)dj.push(h.n,0);dj.tick();DK.forEach((k,n)=>{const d=k.d,u=ui[n];k.disc.visible=d.i>=0;if(d.i<0)return;const a=-d.pos*3.49;k.disc.rotation.y=a;k.m.uniforms.s.value=-a;const cv=covers[d.i];k.m.uniforms.l.value=cv;k.m.uniforms.m.value=d.v.readyState>1&&d.wave?k.vt:cv;const live=d.on||Math.abs(d.spd)>.05;k.m.uniforms.k.value=live?1:.62;k.a+=((d.wave?angAt(mix(.141,.075,d.pos/d.dur)):REST)-k.a)*Math.min(1,dt*5);k.arm.rotation.y=-k.a;k.lift.rotation.z=(d.wave&&!d.load?0:.1)+X.DOWN;if(u&&(d.on||d.hold||u.dirty||d.load)){wave(u,d);u.dirty=0}});LG.G.userData.xf.position.x=-(dj.xf-.5)*.076}
  DIM.value+=((area==='dj'?.2:.42)-DIM.value)*Math.min(1,dt*3);const me=cast()?.find(c=>c.o.dj);if(me)me.p.visible=!(area==='dj');
  // shirt
  took=clamp(took+dt*(area==='clothing'&&item>=0?1.25:-1.6));const e=ss(took);if((took>0)!==shown){shown=took>0;H.visible=shown;LG.rack(shown?HK:-1);if(!shown)spin=0}
  if(shown){if(!drag&&area==='clothing'&&item>=0){if(!spun)spin=calm?Math.PI:Math.PI*ss((t-tA-1.6)/2.6);else{sv*=Math.exp(-dt*1.6);spin+=sv*dt}}const s=shirtAt();H.position.lerpVectors(hp,s,e);H.position.y+=Math.sin(e*Math.PI)*.05+(calm?0:Math.sin(t*1.1)*.003*e);q1.setFromAxisAngle(up,-Math.PI/2+spin);H.quaternion.slerpQuaternions(hq,q1,e)}
  // prints
  const tr=area==='prints'&&item>=0;LG.prints.forEach((g,i)=>{const d=g.userData,mine=tr&&i===item,k=mine?SIZES[size][1]*.0254/W.pw:tr?0:1,r=Math.min(1,dt*(calm?60:7));d.k+=(k-d.k)*r;g.visible=d.k>.02;g.scale.setScalar(Math.max(.001,d.k));g.position.z+=((mine?PZ:d.z)-g.position.z)*r;g.position.y+=((mine?1.52:d.y)-g.position.y)*r;const f=mine?FRAMES[frame][1]:'black';if(d.fr!==f){d.fr=f;d.f.visible=f!=='none';if(f!=='none')d.f.children.forEach(m=>m.material=LG.FR[f])}});
  // desk
  lifted+=((calling?1:0)-lifted)*Math.min(1,dt*5);LG.desk.hs.position.set(0,.105+lifted*.2,-.072+lifted*.03);LG.desk.hs.rotation.set(lifted*.5,0,lifted*.35);LG.desk.sign.color.setScalar(on*(.35+.5*LT.h));LG.desk.face.color.setScalar(on*(snd.station>=0?1.05:.12));
  // markers
  marks(!X.tripping()&&!X.quiet()&&!(area!=='records'&&(item>=0&&area!=='lounge'||watch||calling))&&t>4.2||calm)}
 const tmpC=new T.Color(),trOK=()=>t-tA>.7;

 /* ---------- touch ---------- */
 let drag=null;const aim=e=>{m2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(m2,cam);return ray};
 function touch(r){const o=r.intersectObjects(props)[0];return o?{do:o.object.userData.do,d:o.distance}:null}
 function hit(e){aim(e);if(area==='dj'){const n=deck(e);if(n)return{deck:n.n}}
  if(area==='lounge'&&!watch&&ray.intersectObject(F.fs)[0])return{act:go};
  if(area==='clothing'){if(shown&&item>=0){return ray.intersectObject(H,true)[0]||e.clientX>innerWidth*.2&&e.clientX<innerWidth*.8?{shirt:1}:null}if(ray.intersectObjects([LG.rackM,...LG.forms],true)[0])return{act:go}}
  if(area==='prints'){const p=ray.intersectObjects(LG.prints,true).find(o=>o.object.userData.print!==undefined);if(p)return{act:()=>go3('prints',item===p.object.userData.print?-1:p.object.userData.print)}}
  if(area==='lounge'&&down>.5)return null;const w=touch(ray);return w?{act:DO[w.do]}:null}
 const pl=new T.Plane(up,-(by+TOP+.024)),pt=V(0,0,0);
 function deck(e){if(!dj||!DK.length)return null;aim(e);if(!ray.ray.intersectPlane(pl,pt))return null;for(const k of DK){const x=pt.x-k.cx,z=pt.z-dz;if(Math.hypot(x,z)<.165)return{n:k.n,a:Math.atan2(z,x),r:Math.hypot(x,z)}}return null}
 const angOf=(n,e)=>{aim(e);if(!ray.ray.intersectPlane(pl,pt))return 0;return Math.atan2(pt.z-dz,pt.x-DK[n].cx)};
 function press(e){if(area==='dj'){const d=deck(e);if(d&&dj.D[d.n].wave){dj.grab(d.n);hold.set(e.pointerId,{n:d.n,a:d.a,t:performance.now(),m:0,x:e.clientX,y:e.clientY});return true}}if(area==='clothing'&&item>=0){drag={x:e.clientX,t:e.timeStamp};spun=true;return true}return false}
 function move(e){const h=hold.get(e.pointerId);if(h){const a=angOf(h.n,e),now=performance.now(),dT=Math.max(4,now-h.t)/1000;let d=a-h.a;d=Math.atan2(Math.sin(d),Math.cos(d));h.a=a;h.t=now;h.m+=Math.abs(d);dj.push(h.n,d/dT/3.49);stir();return true}
  if(drag&&area==='clothing'){const d=(e.clientX-drag.x)*.0105;spin+=d;const dT=Math.max(8,e.timeStamp-drag.t)/1000;sv=clamp(mix(sv,d/dT,.5),-9,9);drag.x=e.clientX;drag.t=e.timeStamp;return true}return false}
 function lift(e){const h=hold.get(e.pointerId);if(h){hold.delete(e.pointerId);dj.drop(h.n);if(h.m<.02&&Math.hypot(e.clientX-h.x,e.clientY-h.y)<6)dj.toggle(h.n);return true}if(drag){drag=null;return true}return false}
 function key(e){if(area!=='dj'||e.target.tagName==='SELECT')return false;const k=e.key.toLowerCase();if(k==='q')dj.toggle(0);else if(k==='p')dj.toggle(1);else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){dj.xf=clamp(dj.xf+(e.key==='ArrowLeft'?-.06:.06));ui.xf.value=dj.xf}else return false;stir();return true}
 sync();LG.desk.dial(NAMES,0);[...$('rst').children][0].setAttribute('aria-pressed',true);
 return{FILMS,LT,view,hud,go,alt,enter,step,hit,touch,DO,press,move,lift,key,shut,tune,stopFilm,phone,
  get still(){return watch||calling},get watch(){return watch},get dj(){return dj},deckTex(n){const d=dj.D[n];return d.v.readyState>1?DK[n].vt:covers[d.i]},get ballK(){return ballK},get birdK(){return birdK},get neonC(){return nT},get shirt(){return{spin,took}},setSpin(v){spin=v;spun=true;sv=0},set(o){if('size'in o)size=o.size;if('frame'in o)frame=o.frame;opts()},
  party:()=>t-LT.party<8||t-cheerT<3,busy:()=>hold.size||drag||dj?.playing||down>0&&down<1||took>0&&took<1||Math.abs(sv)>.02&&shown}}
