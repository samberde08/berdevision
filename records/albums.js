// Every album dive, newest set first. A shelf shows up as soon as one of its records has a video (v:1).
// BAD_BUNNY is the switch for the Bad Bunny shelf: false keeps it out of the store.
export const BAD_BUNNY=false;
const all=[
 {id:'bad-bunny',name:'Bad Bunny',on:BAD_BUNNY,a:[
  {k:'dtmf',t:'DeBÍ TiRAR MáS FOToS',s:'DtMF',v:1},
  {k:'yhl',t:'YHLQMDLG',s:'La Santa',v:1},
  {k:'ult',t:'El Último Tour Del Mundo',s:'DÁKITI',v:1,n:'Early version of this dive, no sound yet'},
  {k:'ver',t:'Un Verano Sin Ti',s:'Tití Me Preguntó'},
  {k:'x100',t:'X 100PRE',s:'MIA',v:1},
  {k:'nadie',t:'Nadie Sabe Lo Que Va a Pasar Mañana',s:'PERRO NEGRO',v:1}]},
 {id:'yeat',name:'Yeat',a:[
  {k:'up2me',t:'Up 2 Më',v:1},
  {k:'alive',t:'2 Alivë',s:'Poppin',v:1},
  {k:'after',t:'AftërLyfe',v:1},
  {k:'y2093',t:'2093',v:1},
  {k:'lyfe',t:'LYFESTYLE',s:'SO WHAT',v:1},
  {k:'danger',t:'Dangerous Summer',s:'COMË N GO',v:1},
  {k:'adl',t:'ADL',v:1},
  {k:'cocoon',t:'COCOON',v:1}]},
 {id:'don-toliver',name:'Don Toliver',a:[
  {k:'hoh',t:'Heaven Or Hell',s:'No Idea',v:1},
  {k:'load',t:'Life of a DON',s:'Get Throwed',v:1},
  {k:'lovesick',t:'Love Sick',s:'No Pole',v:1},
  {k:'hpsy',t:'HARDSTONE PSYCHO',s:'BANDIT',v:1},
  {k:'octane',t:'OCTANE',s:'E85',v:1},
  {k:'jackb',t:'JACKBOYS',s:'Highest in the Room',by:'JACKBOYS & Travis Scott',v:1}]},
 {id:'drake',name:'Drake',a:[
  {k:'iceman',t:'ICEMAN',v:1},
  {k:'takecare',t:'Take Care',v:1},
  {k:'iyr',t:'If You’re Reading This It’s Too Late',v:1},
  {k:'fatd',t:'For All The Dogs',v:1},
  {k:'clb',t:'Certified Lover Boy',v:1},
  {k:'herloss',t:'Her Loss',by:'Drake & 21 Savage',v:1},
  {k:'views',t:'Views',v:1},
  {k:'sfg',t:'So Far Gone',v:1},
  {k:'wattba',t:'What a Time To Be Alive',by:'Drake & Future',v:1},
  {k:'hnm',t:'Honestly, Nevermind',v:1},
  {k:'morelife',t:'More Life',v:1},
  {k:'carep',t:'Care Package',v:1},
  {k:'nwts',t:'Nothing Was the Same',v:1}]},
 {id:'j-cole',name:'J. Cole',a:[
  {k:'falloff',t:'The Fall-Off',v:1},
  {k:'fhd',t:'2014 Forest Hills Drive',v:1},
  {k:'mdl',t:'Might Delete Later',v:1},
  {k:'offs',t:'The Off-Season',v:1},
  {k:'rotd3',t:'Revenge of the Dreamers III',by:'Dreamville & J. Cole',v:1},
  {k:'sinner',t:'Born Sinner',v:1},
  {k:'kod',t:'KOD',v:1},
  {k:'eyez',t:'4 Your Eyez Only',v:1}]},
 {id:'asap-rocky',name:'A$AP Rocky',a:[{k:'dbd',t:'Don’t Be Dumb',v:1}]},
 {id:'the-marias',name:'The Marías',a:[
  {k:'submar',t:'Submarine',v:1},
  {k:'cinema',t:'CINEMA',v:1}]},
 {id:'gorillaz',name:'Gorillaz',a:[{k:'humanz',t:'Humanz',v:1}]},
 {id:'thundercat',name:'Thundercat',a:[{k:'drunk',t:'Drunk',v:1}]},
 {id:'fruit-bats',name:'Fruit Bats',a:[{k:'gpl',t:'Gold Past Life',v:1}]},
 {id:'pink-floyd',name:'Pink Floyd',a:[{k:'dsotm',t:'The Dark Side of the Moon',v:1}]},
 {id:'kanye-west',name:'Kanye West',a:[
  {k:'ye',t:'ye',v:1},
  {k:'grad',t:'Graduation',v:1},
  {k:'cdrop',t:'The College Dropout',v:1},
  {k:'yeezus',t:'Yeezus',v:1},
  {k:'tlop',t:'The Life of Pablo',v:1},
  {k:'ksg',t:'KIDS SEE GHOSTS',by:'Kanye West & Kid Cudi',v:1}]}];
export const SHELVES=all.filter(s=>s.on!==false).map(s=>({...s,a:s.a.filter(a=>a.v)})).filter(s=>s.a.length);
export const firstShelf=()=>SHELVES.find(s=>{const h=location.hash.slice(1);return s.id===h||s.a.some(a=>a.k===h)})||SHELVES[0];
// the line under the album title
export const line=(a,open)=>[a.by,a.s&&'Song: '+a.s,a.n,!open&&'Scroll to flip through'].filter(Boolean).join('. ')+(a.by||a.s||a.n||!open?'.':'');
