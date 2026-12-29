const byId=id=>document.getElementById(id);
const controls=['health','schools','housing'].map(byId),locks=[...document.querySelectorAll('.lock')];
const pot=byId('pot'),custom=byId('custom');
const context={
 98400000:'The BBC abandoned its Digital Media Initiative in 2013. Spending of £125.9m, less £27.5m in offsets, left a one-off net cost of £98.4m.',
 3879000000:'The BBC received £3.879 billion in licence fee income in 2025/26. This compares one year of income with one year of spending.',
 180:'One standard colour licence costs £180 for 2026/27. Try putting the whole amount towards school meals.',
 custom:'Try the cost of several licences or a budget of your own.'
};
let shares=[40,30,30],locked=-1,baseline=null;
const costs=[3207300,266,137700];
const names=['year of starting pay','school meal','month of rent'];
const plurals=['years of starting pay','school meals','months of rent'];
function cash(pence){return '£'+(pence/100).toLocaleString('en-GB',{minimumFractionDigits:pence%100?2:0,maximumFractionDigits:2})}
function render(){
 const own=pot.value==='custom';
 byId('customBox').hidden=!own;
 const valid=!own||custom.validity.valid;
 const budget=own?custom.valueAsNumber:Number(pot.value);
 byId('error').textContent=valid?'':'Enter a whole number from £1 to £10 billion.';
 byId('context').textContent=context[pot.value];
 byId('total').textContent=valid?cash(budget*100):'—';
 byId('percent').textContent=shares.reduce((a,b)=>a+b,0)+'% allocated';
 const bars=document.querySelectorAll('.bar i');
 controls.forEach((input,i)=>{
  const part=shares[i],allocation=budget*part,units=Math.floor(allocation/costs[i]);
  input.disabled=locked===i;
  input.max=locked<0||locked===i?100:100-shares[locked];
  input.value=part;
  input.setAttribute('aria-valuetext',part+' per cent');
  const fixed=locked===i;
  locks[i].setAttribute('aria-pressed',String(fixed));
  locks[i].textContent=fixed?'Unlock':'Lock';
  locks[i].setAttribute('aria-label',locks[i].textContent+' '+input.labels[0].textContent);
  bars[i].style.width=part+'%';
  byId('pct'+i).textContent=part+'%';
  byId('v'+i).textContent=valid?cash(allocation):'—';
  byId('impact'+i).textContent=!valid?'':part===0?'No allocation':units<1?'Part of one '+names[i]:units.toLocaleString('en-GB')+' '+(units===1?names[i]:plurals[i]);
 });
}
controls.forEach((input,i)=>{
 input.onpointerdown=()=>baseline=shares.slice();
 input.onpointerup=input.onpointercancel=input.onblur=()=>baseline=null;
 input.oninput=()=>{
  const [a,b]=[0,1,2].filter(n=>n!==i);
  const before=baseline||shares.slice();
  const free=100-input.valueAsNumber;
  shares[i]=100-free;
  const sum=before[a]+before[b];
  shares[a]=locked===a?before[a]:locked===b?free-before[b]:Math.round(free*(sum?before[a]/sum:0.5));
  shares[b]=free-shares[a];
  render();
 };
 locks[i].onclick=()=>{locked=locked===i?-1:i;baseline=null;render()};
});
pot.onchange=custom.oninput=render;
byId('reset').onclick=()=>{shares=[40,30,30];locked=-1;baseline=null;render()};
render();
const cards=[...document.querySelectorAll('#catalogue article')];
const search=byId('search'),service=byId('service'),role=byId('role');
const providers=card=>Array.from(card.querySelectorAll('.providers span'),el=>el.textContent);
function choices(el,items){
 for(const value of [...new Set(items)].sort())el.add(new Option(value,value));
}
choices(service,cards.flatMap(providers));
choices(role,cards.map(row=>row.dataset.role));
for(const card of cards){
 const stamp=card.querySelector('time');
 if(Date.now()-Date.parse(stamp.dateTime)>15*86400000){
   stamp.textContent='Recheck · '+stamp.textContent.slice(8);stamp.className='stale';
 }
}
function normal(text){return text.toLowerCase().replace(/['’]/g,'').trim()}
function filterShows(){
 let count=0;
 for(const card of cards){
  card.hidden=!(normal(card.querySelector('h3').textContent).includes(normal(search.value))&&
   (!service.value||providers(card).includes(service.value))&&(!role.value||role.value===card.dataset.role));
  if(!card.hidden)count++;
 }
 byId('results').textContent=count?count+' of '+cards.length+' titles':'No matches in this shortlist. Try fewer filters.';
}
search.oninput=service.onchange=role.onchange=filterShows;
function resetFilters(platform){search.value='';role.value='';service.value=platform;filterShows()}
byId('clear').onclick=()=>resetFilters('');
byId('netflixOnly').onclick=()=>resetFilters('Netflix');
filterShows();
