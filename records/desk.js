// The phone at the front desk opens this short form. It writes an email in the visitor's own mail app,
// to the same address the About page already links to, so nothing is sent or stored by the page itself.
const TO='samberde@gmail.com',$=i=>document.getElementById(i);
let done=null;
export function openForm(onClose){done=onClose;const d=$('call');if(!d.open)d.showModal();$('cf').querySelector('input').focus({preventScroll:true})}
function text(){const f=new FormData($('cf')),g=k=>(f.get(k)||'').trim(),L=[];
 for(const[k,n]of[['name','Name'],['company','Company or team'],['kind','Kind of project'],['when','When'],['budget','Budget'],['link','Link']])if(g(k))L.push(`${n}: ${g(k)}`);
 if(g('about'))L.push('','About the project:',g('about'));
 return{s:`Project inquiry${g('kind')?': '+g('kind'):''}${g('name')?', '+g('name'):''}`,b:L.join('\n')}}
$('cf').addEventListener('submit',e=>{e.preventDefault();const{s,b}=text();$('cmsg').textContent='Your email app should be open with the message ready. Press send there. If nothing opened, copy the message instead.';
 location.href=`mailto:${TO}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`});
$('ccopy').addEventListener('click',async()=>{const f=$('cf');if(!f.reportValidity())return;const{s,b}=text(),all=`To: ${TO}\nSubject: ${s}\n\n${b}`;
 try{await navigator.clipboard.writeText(all);$('cmsg').textContent=`Copied. Paste it into an email to ${TO}.`}catch{$('cmsg').textContent=`Please write to ${TO}.`}});
$('cx').addEventListener('click',()=>$('call').close());
$('call').addEventListener('click',e=>{if(e.target===$('call'))$('call').close()});
$('call').addEventListener('close',()=>{done?.();done=null});
