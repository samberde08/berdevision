// Runs before the 3D is ready: the covers and artists are there and can be pressed straight away, over a picture of the room.
import {SHELVES,firstShelf} from './albums.js';
const $=i=>document.getElementById(i),A=SHELVES.flatMap(s=>s.a.map((a,q)=>({...a,sh:s,first:!q})));
export const early={pick:-1,gone:false};
export function turnTo(c){const h=innerWidth<=768||innerHeight<=500?34:38;[...$('arts').children].forEach((b,j)=>{const d=j-c,q=Math.abs(d);b.style.transform=`translateY(${Math.sign(d)*(q>1?h+(q-1)*h*.86:q*h)}px) scale(${[1,.7,.58][Math.min(q,2)]})`;b.style.opacity=[1,.62,.4,0][Math.min(q,3)];b.style.pointerEvents=q>2?'none':'';b.tabIndex=q>2?-1:0;b.setAttribute('aria-current',!d)})}
SHELVES.forEach(s=>{const b=document.createElement('button');b.textContent=s.name;$('arts').append(b)});
const h=location.hash.slice(1),i0=A.findIndex(a=>a.k===h),cur=i0<0?A.findIndex(a=>a.sh===firstShelf()):i0;
A.forEach((a,i)=>{const b=document.createElement('button'),m=new Image,t=document.createElement('span');m.src='s-'+a.k+'.jpg';m.alt='';m.width=m.height=104;m.draggable=false;t.textContent=a.t;b.append(m,t);b.setAttribute('aria-label',`Play ${a.t} by ${a.by||a.sh.name}`);if(i&&a.first)b.className='first';b.setAttribute('aria-current',i===cur);
 b.onclick=()=>{early.pick=i;[...$('covers').children].forEach((c,j)=>c.setAttribute('aria-current',i===j))};$('covers').append(b)});
turnTo(SHELVES.indexOf(A[cur].sh));{const c=$('covers'),b=c.children[cur];if(cur)c.scrollLeft=b.offsetLeft-c.offsetLeft-parseFloat(getComputedStyle(c).paddingLeft)}
// the picture was taken a quarter taller than the screen, from the same spot as the 3D camera, so the two line up
const st=$('still');function place(){if(early.gone)return removeEventListener('resize',place);const w=innerWidth,H=innerHeight,a=w/H,p=a<.85,k=!p&&a<1.5?a/1.5:1;st.style.height=H*1.25*k+'px';const c=H/2-$('hud').offsetHeight*(p?.25:.17),sh=H*1.25*k;st.style.top=c+'px';$('top')?.style.setProperty('top',Math.round(c-sh/2+sh*(p?.332:.385))+'px','important')}
place();addEventListener('resize',place);document.fonts?.ready.then(place);
