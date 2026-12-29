// The booth a visitor can play: two decks with real album dives, a crossfader and effects.
import {tempo} from './lounge.js';
export function decks({ctx,albums,tracks,change,cheer}){
 const mk=()=>({i:-1,buf:null,node:null,on:false,rate:1,pos:0,spd:0,hold:false,load:false,wave:null,dur:1,v:Object.assign(document.createElement('video'),{muted:true,loop:true,playsInline:true,preload:'auto'})});
 const D=[mk(),mk()];let C=null,xf=.5,lvl=.8,G=null,tok=0,ready=null;for(const d of D)d.v.setAttribute('playsinline','');
 const open=()=>ready??=(async()=>{C=ctx();if(!C)throw Error('no audio');await C.audioWorklet.addModule('deck-audio.js');
  G={out:C.createGain(),comp:C.createDynamicsCompressor(),echo:C.createDelay(1),fb:C.createGain(),send:C.createGain()};G.out.gain.value=lvl;G.fb.gain.value=.55;G.send.gain.value=0;G.echo.delayTime.value=.3;G.send.connect(G.echo);G.echo.connect(G.fb).connect(G.echo);G.echo.connect(G.comp);G.comp.connect(G.out).connect(C.destination);
  for(const d of D){d.node=new AudioWorkletNode(C,'deck',{numberOfInputs:0,outputChannelCount:[2]});d.fil=C.createBiquadFilter();d.fil.type='lowpass';d.fil.frequency.value=20000;d.g=C.createGain();d.node.connect(d.fil).connect(d.g);d.g.connect(G.comp);d.g.connect(G.send);d.node.port.onmessage=e=>{[d.pos,d.spd]=e.data}}fade()})();
 const fade=()=>{if(!G)return;D[0].g.gain.setTargetAtTime(Math.cos(xf*Math.PI/2),C.currentTime,.01);D[1].g.gain.setTargetAtTime(Math.sin(xf*Math.PI/2),C.currentTime,.01)};
 const speed=(d,s=.002)=>d.node?.port.postMessage({t:d.on?d.rate:0,s});
 async function load(n,i,go){const d=D[n],my=d.my=++tok;d.i=i;d.on=false;d.load=true;speed(d,.004);const k=albums[i].k;d.tp=tracks[k].tp??=tempo(tracks[k].e)||{per:.6,off:0};d.rate=1;d.v.src=k+'.mp4';change();
  try{await open();const b=await C.decodeAudioData(await (await fetch(k+'.mp4')).arrayBuffer());if(d.my!==my)return;d.dur=b.duration;const c=[...Array(Math.min(2,b.numberOfChannels))].map((_,j)=>b.getChannelData(j).slice());
   const w=new Float32Array(220),s=Math.floor(c[0].length/220);let top=0;for(let a=0;a<220;a++){let m=0;for(let q=0;q<s;q+=16)m=Math.max(m,Math.abs(c[0][a*s+q]));w[a]=m;top=Math.max(top,m)}d.wave=w.map(x=>x/(top||1));
   d.node.port.postMessage({c,sr:b.sampleRate},c.map(x=>x.buffer));d.pos=0;d.load=false;d.v.play().catch(()=>{});if(go){d.on=true;speed(d)}}catch(e){if(d.my===my){d.load=false;d.bad=true;console.warn(e)}}change()}
 return{D,load,get xf(){return xf},set xf(x){xf=x;fade()},
  toggle(n){const d=D[n];if(d.load||!d.wave)return;d.on=!d.on;C.resume();speed(d,d.on?.0006:.00025);change()},
  // a hand on the record: speed follows the hand, letting go brings the motor back
  grab(n){D[n].hold=true;D[n].node?.port.postMessage({t:0,s:.02})},push(n,r){D[n].node?.port.postMessage({t:Math.max(-9,Math.min(9,r)),s:.02})},drop(n){D[n].hold=false;speed(D[n],.002)},
  seek(n,p){D[n].node?.port.postMessage({p:p*D[n].dur})},
  // match the other deck's speed and land on its beat
  sync(n){const d=D[n],o=D[1-n];if(!d.wave||!o.wave)return;let r=d.tp.per/(o.tp.per/o.rate);while(r>1.42)r/=2;while(r<.71)r*=2;d.rate=r;const bo=((o.pos-o.tp.off)/o.tp.per)%1,bd=((d.pos-d.tp.off)/d.tp.per)%1;let s=(bo-bd)*d.tp.per;d.node.port.postMessage({p:((d.pos+s)%d.dur+d.dur)%d.dur});if(!d.on)d.on=true;speed(d);change()},
  echo(on){if(!G)return;const a=D[xf>.5?1:0];G.echo.delayTime.value=Math.min(.9,(a.tp?.per||.5)*.75/(a.rate||1));G.send.gain.setTargetAtTime(on?.6:0,C.currentTime,.02)},
  filter(on){if(G)for(const d of D){d.fil.frequency.cancelScheduledValues(C.currentTime);d.fil.Q.value=on?6:.7;d.fil.frequency.setTargetAtTime(on?320:20000,C.currentTime,on?.18:.08)}},
  brake(on){for(const d of D)if(d.on&&d.node)d.node.port.postMessage({t:on?0:d.rate,s:on?.00007:.0012})},
  cheer,level(v){lvl=v;if(G)G.out.gain.setTargetAtTime(v,C.currentTime,.03)},
  stop(){for(const d of D){if(d.on){d.on=false;speed(d,.0004)}d.v.pause()}change()},
  get playing(){return D.some(d=>d.on)},lead(){const a=D[0].on?Math.cos(xf*Math.PI/2):0,b=D[1].on?Math.sin(xf*Math.PI/2):0;return D[b>a?1:0]},
  // keep each picture on the spot its sound has reached
  tick(){for(const d of D){const v=d.v;if(!d.wave||v.readyState<2)continue;const r=Math.abs(d.spd),e=Math.abs(v.currentTime-d.pos);if(d.hold||r<.2||d.spd<0){if(!v.paused)v.pause();if(e>.04&&!v.seeking)v.currentTime=Math.min(d.pos,d.dur-.05)}else{if(v.paused)v.play().catch(()=>{});v.playbackRate=Math.min(4,Math.max(.25,r));if(e>.18&&e<d.dur-.4&&!v.seeking)v.currentTime=d.pos}}}}}
