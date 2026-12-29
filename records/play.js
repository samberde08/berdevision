// What a visitor can do beside the record counter: flip along the rail and turn a shirt,
// flip through the print bin and hang one on the wall, change the lights and the radio.
import * as T from 'three';
import {RADIO,PRINTS,TEES} from './lounge.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=t=>{t=clamp(t);return t*t*(3-2*t)};
const bez=(a,b,c,t)=>a.clone().multiplyScalar((1-t)**2).addScaledVector(b,2*t*(1-t)).addScaledVector(c,t*t);
const $=i=>document.getElementById(i),mk=(t,o={},...c)=>{const e=Object.assign(document.createElement(t),o);e.append(...c);return e};
export const SIZES=[['24 x 13.5 in',24],['36 x 20 in',36],['48 x 27 in',48]],FRAMES=[['Black frame','black'],['Oak frame','oak'],['No frame','none']];
export function play(X){
 const{cam,LG,U,snd,calm,port,stir,label,go3}=X,W=LG.W,AZ=W.az,ray=new T.Raycaster(),m2=new T.Vector2(),up=V(0,1,0);
 let area='records',item=0,t=0,tA=0,drag=null;

 /* ---------- the rail: the shirt you stop at turns to face you ---------- */
 const[RX,RY]=W.rail,NT=TEES.length;let rp=0,held=-1,spin=0,sv=0,close=false,spun=false,tT=0;
 const inHand=()=>V(RX-.72,1.72,AZ),HY=RY-.098;
 function hold(i){held=i;close=false;tT=t;spin=sv=0;spun=calm;label();stir()}

 /* ---------- the bin of prints and the wall above it ---------- */
 const[BX,BY,,,BD]=W.bin,NP=PRINTS.length,MINI=24*.0254/W.pw,WALL=()=>port()?1.5:1.62;let pp=0,hung=-1,size=1,frame=0,shown=false;
 const F0=BX+BD/2-.09,PHB=W.ph*MINI;
 function inBin(i){const d=i-pp,f=ss(clamp(-d)),a=mix(-.2,.3,f),y=BY+.12+Math.max(0,d)*.012-f*.37,x=F0-Math.max(0,d)*.062;return{p:V(x+Math.sin(a)*PHB/2,y+Math.cos(a)*PHB/2,AZ+Math.sin(i*9.1)*.008),a}}
 function hang(i){hung=i;label();opts();stir()}

 /* ---------- lights ---------- */
 const LT={on:1,dim:1,c:0,ball:0,bird:1,h:1,tint:new T.Color(1,1,1),n:new T.Color(1,1,1)};
 const COL=[['Warm','#ffd9b0',[.88,.98,1.16]],['Daylight','#eaf1ff',[.82,1.02,1.45]],['Red','#ff3b30',[1.25,.16,.12]],['Violet','#a65bff',[.72,.24,1.7]],['Blue','#2f7bff',[.2,.5,1.9]],['Green','#2fd27a',[.24,1.1,.42]]].map(([n,h,c])=>({n,h,c:new T.Color(...c)}));
 function setLight(o){Object.assign(LT,o);stir();sync()}
 function sync(){$('lsw').setAttribute('aria-checked',!!LT.on);$('ldm').value=LT.dim;[...$('lco').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===LT.c));$('lba').setAttribute('aria-pressed',!!LT.ball);$('lbi').setAttribute('aria-pressed',!!LT.bird)}
 COL.forEach((c,i)=>{const b=mk('button',{ariaLabel:c.n+' light',title:c.n});b.style.setProperty('--c',c.h);b.onclick=()=>setLight({c:i,on:1});$('lco').append(b)});
 $('lsw').onclick=()=>setLight({on:LT.on?0:1});$('ldm').oninput=()=>setLight({dim:+$('ldm').value,on:1});$('lba').onclick=()=>setLight({ball:LT.ball?0:1});$('lbi').onclick=()=>setLight({bird:LT.bird?0:1});

 /* ---------- radio ---------- */
 const NAMES=RADIO.map(r=>r[0]);function tune(i){snd.start();snd.tune(i);[...$('rst').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===(i<0?NAMES.length:i)));$('rnow').textContent=i<0?'Radio off':NAMES[i];stir()}
 [...NAMES,'Off'].forEach((n,i)=>{const b=mk('button',{textContent:n});b.onclick=()=>tune(i<NAMES.length?i:-1);$('rst').append(b)});
 // the buttons on the edge of the screen open one small panel at a time
 const tools=['radio','light'];const shut=(k)=>tools.forEach(q=>{const o=q===k&&$('p-'+q).hidden;$('p-'+q).hidden=!o;$('b-'+q).setAttribute('aria-expanded',o)});tools.forEach(k=>$('b-'+k).onclick=()=>shut(k));

 /* ---------- things that answer to a touch ---------- */
 const box=(k,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d));m.position.set(x,y,z);m.updateMatrixWorld();m.userData={do:k};return m};
 const props=[box('bird',0,2.5,W.ZB+.1,2.1,1.1,.2),...W.bulbs.map(b=>box('lamp',b[0],b[1]+.04,b[2],.5,.36,.5))];
 const DO={bird(){setLight({bird:1,nc:((LT.nc||0)+1)%NC.length})},lamp(){setLight({on:LT.on?0:1})}};
 const NC=[[1,1,1],[1.25,.25,.15],[.25,.6,1.5],[.95,.35,1.35],[.3,1.15,.5]];

 /* ---------- signs at the edge of the picture ---------- */
 const pins=[['prints','Prints'],['records','Records'],['clothing','Clothing']].map(([k,n])=>{const b=mk('button',{},mk('i'),mk('span',{textContent:n}));b.onclick=()=>go3(k);$('pins').append(b);return{k,b}});
 // from the counter: prints to the left, clothing to the right. From either wall, one way back. Phones have the menu.
 function marks(on){const w=innerWidth;$('pins').classList.toggle('off',!on||w<769);if(!on||w<769)return;for(const o of pins){const e=area==='records'?(o.k==='prints'?-1:o.k==='clothing'?1:0):o.k==='records'?(area==='prints'?1:-1):0;o.b.hidden=!e;if(!e||o.e===e&&o.h===innerHeight&&o.x===w)continue;o.e=e;o.h=innerHeight;o.x=w;o.b.dataset.e=e;o.b.style.transform=`translate(${e<0?16:w-16}px,${(innerHeight*.44).toFixed(0)}px) translate(${e<0?0:-100}%,-50%)`}}

 /* ---------- where to stand ---------- */
 function view(){const P=port(),a=innerWidth/innerHeight,wide=(w,d,lo)=>Math.max(lo,2*Math.atan(w/2/d/a)*180/Math.PI);
  if(area==='clothing'){if(held>=0){const s=inHand(),d=close?(P?.95:.72):P?1.95:1.6;return[V(s.x-d,close?1.40:1.36,AZ),V(s.x,close?1.38:P?1.36:1.31,AZ),P?wide(.8,d,50):close?46:50]}return P?[V(RX-2.35,1.5,AZ),V(RX,1.36,AZ),wide(1.25,2.35,52)]:[V(RX-2.15,1.5,AZ),V(RX,1.27,AZ),44]}
  return P?[V(-W.XW+2.75,1.5,AZ),V(-W.XW,1.30,AZ),wide(1.5,2.75,52)]:[V(-W.XW+2.75,1.5,AZ),V(-W.XW,1.2,AZ),46]}

 /* ---------- words and buttons ---------- */
 function hud(){
  if(area==='clothing'){const q=TEES[item],n=`Clothing, ${item+1} of ${NT}`;return held<0?{kick:n,t:q.t,s:q.s+'. Not on sale yet.',nav:1,go:'Take it off the rail'}:{kick:n,t:q.t,s:'Drag to turn it. Size L is 25 x 26 in, cropped and boxy. Not on sale yet.',nav:1,go:'Hang it back',alt:close?'Step back':'Closer'}}
  const p=PRINTS[item],on=hung===item;return{kick:`Prints, ${item+1} of ${NP}`,t:p.t,s:p.s+(on?'. Shown at real size. Not on sale yet.':'. Not on sale yet.'),nav:1,go:on?'Take it down':'Hang it up',opt:on}}
 {const g=(L,set)=>mk('div',{className:'ch',role:'group'},...L.map(([n],i)=>{const b=mk('button',{textContent:n});b.onclick=()=>{set(i);opts();stir()};return b}));const a=g(SIZES,i=>size=i),b=g(FRAMES,i=>frame=i);a.setAttribute('aria-label','Print size');b.setAttribute('aria-label','Frame');$('opts').append(a,b)}
 function opts(){[...$('opts').children].forEach((g,j)=>[...g.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===(j?frame:size))))}opts();
 const go=()=>{if(area==='clothing'){hold(held===item?-1:item);X.retrip(1.1)}else if(area==='prints')hang(hung===item?-1:item)};
 const alt=()=>{close=!close;X.retrip(.9);label()};
 function enter(a,i){const far=a!==area;area=a;item=i;shut();if(far){tA=t;if(held>=0)held=-1;close=false}else if(a==='clothing'&&held>=0)hold(i)}

 /* ---------- every frame ---------- */
 const q0=new T.Quaternion(),q1=new T.Quaternion(),qx=new T.Quaternion(),ax=V(1,0,0),tmpC=new T.Color();let ballK=0,birdK=1,nT=new T.Color(1,1,1);
 function step(dt){t+=dt;const ease=(a,b,k)=>calm?b:a+(b-a)*(1-Math.exp(-dt*k));
  // lights
  LT.h+=((LT.on?LT.dim:.1)-LT.h)*Math.min(1,dt*3.2);LT.tint.lerp(COL[LT.c].c,Math.min(1,dt*3.5));U.uTint.value.copy(LT.tint);ballK+=((LT.ball?1:0)-ballK)*Math.min(1,dt*3);LG.ball.visible=ballK>.03;birdK+=((LT.bird?1:0)-birdK)*Math.min(1,dt*6);nT.lerp(tmpC.setRGB(...NC[LT.nc||0]),Math.min(1,dt*5));
  // shirts
  const tgt=area==='clothing'?item-(drag?.rail||0):Math.min(item,NT-1);if(area==='clothing')rp=ease(rp,clamp(tgt,-.3,NT-.7),drag?20:6.5);
  if(held>=0&&!drag){if(!spun){const u=ss((t-tT-.7)/3.2);spin=u*Math.PI*2;if(u>=1){spun=true;spin=0}}else{sv*=Math.exp(-dt*1.6);spin+=sv*dt}}
  LG.tees.forEach((g,i)=>{const d=i-rp,s=Math.sign(d),f=ss(Math.abs(d)),q=g.userData;q.k=clamp(q.k+dt*(held===i?1.2:-1.5)*(calm?99:1));const e=ss(q.k),z=AZ+s*(f*.46+Math.max(0,Math.abs(d)-1)*.2);
   g.position.set(RX,HY,z).lerp(inHand(),e);g.position.y+=Math.sin(e*Math.PI)*.05;if(held===i)q.s=spin;q0.setFromAxisAngle(up,Math.PI/2+s*f*1.22);q1.setFromAxisAngle(up,Math.PI/2+(q.s||0));g.quaternion.slerpQuaternions(q0,q1,e);if(held!==i&&q.k===0)q.s=0});
  // prints: the first one goes up by itself so a visitor sees what the wall is for
  if(area==='prints'){if(!shown&&t-tA>2){shown=true;if(hung<0&&item===0)hang(0)}pp=ease(pp,clamp(item-(drag?.rail||0),-.3,NP-.7),drag?20:6.5)}
  LG.prints.forEach((g,i)=>{const q=g.userData;q.k=clamp(q.k+dt*(hung===i?.75:-1)*(calm?99:1));const e=ss(q.k),b=inBin(i),w=V(-W.XW,WALL(),AZ),S=SIZES[size][1]*.0254/W.pw;q.S=ease(q.S,S,7);
   g.position.copy(q.k>0?bez(b.p,V(b.p.x+.42,1.5,AZ),w,e):b.p);g.scale.setScalar(mix(MINI,q.S,e));q0.setFromAxisAngle(up,Math.PI/2);q1.copy(q0).multiply(qx.setFromAxisAngle(ax,b.a));g.quaternion.slerpQuaternions(q1,q0,e);
   g.visible=q.k>0||pp-i<.97;q.sd.visible=e>.97;const fr=hung===i&&e>.6?FRAMES[frame][1]:'none';if(q.fr!==fr){q.fr=fr;q.f.visible=fr!=='none';if(fr!=='none')q.f.children.forEach(m=>m.material=LG.FR[fr])}});
  marks(t>4.2&&!X.tripping()&&!X.quiet()&&held<0||calm)}

 /* ---------- touch ---------- */
 const aim=e=>{m2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(m2,cam);return ray};
 function touch(r){const o=r.intersectObjects(props)[0];return o?{do:o.object.userData.do,d:o.distance}:null}
 function hit(e){aim(e);
  if(area==='clothing'){const o=ray.intersectObjects(LG.tees,true)[0];if(o){const i=o.object.userData.tee;return held===i?{shirt:1}:{act:()=>i===item?go():go3('clothing',i)}}return held>=0?{shirt:1}:null}
  if(area==='prints'){const o=ray.intersectObjects(LG.prints,true).find(o=>o.object.userData.print!==undefined);if(o){const i=o.object.userData.print;return{act:()=>{if(i!==item)go3('prints',i);if(i!==hung)hang(i)}}}}
  const w=touch(ray);return w?{act:DO[w.do]}:null}
 function press(e){if(area==='records')return false;drag={x:e.clientX,x0:e.clientX,t:e.timeStamp,rail:0,m:0};if(held>=0&&!spun){spun=true}return true}
 function move(e){if(!drag)return false;const dx=e.clientX-drag.x;drag.m=Math.max(drag.m,Math.abs(e.clientX-drag.x0));stir();
  if(area==='clothing'&&held>=0){spin+=dx*.0105;const dT=Math.max(8,e.timeStamp-drag.t)/1000;sv=clamp(mix(sv,dx*.0105/dT,.5),-9,9)}else drag.rail=(e.clientX-drag.x0)/Math.min(260,innerWidth*.4);drag.x=e.clientX;drag.t=e.timeStamp;return true}
 function lift(e){if(!drag)return false;const d=drag;drag=null;stir();if(d.m<7){hit(e)?.act?.();return true}if(held<0||area==='prints'){const n=area==='clothing'?NT:NP,to=clamp(item-(Math.abs(d.rail)<.18?0:Math.sign(d.rail)*Math.max(1,Math.round(Math.abs(d.rail)))),0,n-1);if(to!==item)go3(area,to)}return true}
 function esc(){if(area==='clothing'&&held>=0){hold(-1);X.retrip(1);return true}return false}
 sync();[...$('rst').children][0].setAttribute('aria-pressed',true);
 return{LT,view,hud,go,alt,enter,step,hit,touch,DO,press,move,lift,shut,tune,esc,hang,hold,get held(){return held},get hung(){return hung},get ballK(){return ballK},get birdK(){return birdK},get neonC(){return nT},setSpin(v){spin=v;spun=true;sv=0},set(o){if('size'in o)size=o.size;if('frame'in o)frame=o.frame;opts()},
  busy:()=>!!drag||held>=0&&!spun||Math.abs(sv)>.02||LG.tees.some(g=>g.userData.k>0&&g.userData.k<1)||LG.prints.some(g=>g.userData.k>0&&g.userData.k<1)}}
