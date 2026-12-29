// plays a decoded track at any speed, forwards or backwards, the way a hand moves a record
class Deck extends AudioWorkletProcessor{
 constructor(){super();this.c=null;this.p=0;this.r=0;this.t=0;this.s=.002;this.n=0;
  this.port.onmessage=e=>{const m=e.data;if(m.c){this.c=m.c;this.k=m.sr/sampleRate;this.p=0;this.r=0}if('t'in m)this.t=m.t;if('s'in m)this.s=m.s;if('p'in m&&this.c)this.p=m.p*this.k*sampleRate}}
 process(_,[o]){const c=this.c;if(!c)return true;const n=c[0].length,L=c[0],R=c[1]||L;
  for(let i=0;i<o[0].length;i++){this.r+=(this.t-this.r)*this.s;this.p+=this.r*this.k;if(this.p>=n)this.p-=n;if(this.p<0)this.p+=n;const a=this.p|0,f=this.p-a,b=a+1<n?a+1:0,g=Math.min(1,Math.abs(this.r)*3);o[0][i]=(L[a]+(L[b]-L[a])*f)*g;if(o[1])o[1][i]=(R[a]+(R[b]-R[a])*f)*g}
  if(++this.n%6===0)this.port.postMessage([this.p/(this.k*sampleRate),this.r]);return true}}
registerProcessor('deck',Deck);
