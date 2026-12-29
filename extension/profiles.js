const $=id=>document.getElementById(id),demo=location.protocol!=='chrome-extension:';
const clean=name=>name.trim().normalize('NFC').toLowerCase();
const entry=name=>({name,allow:[],done:[]});
let state,rows=[],index=0,status='';
const current=()=>state.nfSelected?state.nfProfiles[index]:state.nfAll;
function element(tag,text){
 const el=document.createElement(tag);el.textContent=text;return el
}
function button(text,fn){
 const el=element('button',text);el.onclick=fn;return el
}
async function save(){
 if(!demo)await chrome.storage.local.set(state);
 render();
}
function preview(){
 if(!demo)return;
 const name=$('viewer').value;
 const person=state.nfSelected?state.nfProfiles.find(row=>clean(row.name)===clean(name)):state.nfAll;
 const filter=!!(state.netflix&&person);
 const visible=rows.filter(t=>!filter||person.allow.includes(t.id));
 $('simResult').textContent=name+' · '+(filter?'Filter on':'Filter off')+' · '+(rows.length-visible.length)+' hidden out of '+rows.length+' listed series';
 $('examples').replaceChildren(...['Other programmes',...visible.map(t=>t.title)].map(t=>element('span',t)));
}
function render(){
 $('enabled').checked=state.netflix;
 $('selected').checked=state.nfSelected;
 $('all').checked=!state.nfSelected;
 $('names').hidden=!state.nfSelected;
 $('scope').textContent=!state.netflix?'Off':state.nfSelected?state.nfProfiles.length+' selected':'All profiles';
 $('people').replaceChildren();
 state.nfProfiles.forEach((profile,i)=>{
  const row=element('div','');row.className='row';
  const select=button(profile.name,()=>{index=i;render()});
  select.setAttribute('aria-pressed',i===index);
  row.append(select,button('Remove',()=>{
   if(!confirm('Remove this local profile and its checklist? Netflix settings stay as they are.'))return;
   state.nfProfiles.splice(i,1);index=0;save();
  }));
  $('people').append(row);
 });
 if(demo){
  const old=$('viewer').value;
  const viewers=[...new Set(['Alex','Sam','Guest',...state.nfProfiles.map(p=>p.name)])];
  $('viewer').replaceChildren(...viewers.map(v=>new Option(v,v)));
  if(viewers.includes(old))$('viewer').value=old;
 }
 $('updated').textContent=status;
 list();preview();
}
function list(){
 const person=current(),container=$('titles');
 container.replaceChildren();
 $('heading').textContent=person?'List for '+person.name:'Choose a profile';
 if(!person){$('summary').textContent='Add a name above to start filtering.';return}
 const pending=t=>!person.allow.includes(t.id)&&!person.done.includes(t.id);
 const included=rows.filter(t=>!person.allow.includes(t.id));
 $('summary').textContent=included.length+' of '+rows.length+' titles selected · '+rows.filter(pending).length+' pending on Netflix';
 for(const t of rows.filter(t=>(!$('todo').checked||pending(t))&&clean(t.title).includes(clean($('query').value)))){
  const row=element('div','');row.className='row';
  const label=element('span',t.title);label.append(element('small',t.year+' · Netflix ID '+t.id));
  const copy=button('Copy title',async()=>{
   try{await navigator.clipboard.writeText(t.title);copy.textContent='Copied'}catch{copy.textContent='Select the title to copy'}
  });
  row.append(label,copy);
  for(const [prop,title] of [['allow','Allow'],['done','Done']]){
   const box=element('input','');box.type='checkbox';box.checked=person[prop].includes(t.id);
   box.setAttribute('aria-label',title+' '+t.title);
   box.onchange=()=>{
    person[prop]=person[prop].filter(v=>v!==t.id);
    if(box.checked)person[prop].push(t.id);
    save();
   };
   const l=element('label','');l.append(box,title);row.append(l)
  }
  container.append(row);
 }
 if(!container.childElementCount)container.textContent='No matching titles.';
}
async function refresh(force=false){
 $('refresh').disabled=true;
 try{
  const data=await chrome.runtime.sendMessage(force?'refresh':'catalogue');
  if(!data?.rows)throw Error();
  rows=data.rows;
  status=(data.offline?'Update failed. ':'')+(data.refreshed?'Last successful check '+new Date(data.refreshed).toLocaleString('en-GB'):'Using the bundled UK list.');
 }catch{status='Could not load titles. Reopen the extension and try again.'}
 finally{$('refresh').disabled=false;render()}
}
async function init(){
 state=demo?{netflix:true,nfSelected:true,nfProfiles:[entry('Alex'),entry('Sam')],nfAll:entry('Everyone')}:
  await chrome.storage.local.get({netflix:false,nfSelected:false,nfProfiles:[],nfAll:entry('Everyone')});
 if(demo){
  $('sim').hidden=false;$('refresh').hidden=true;$('account').hidden=true;
  $('badge').textContent='Demo · sample profiles';
  $('intro').textContent='Try the controls without signing in. This simulation resets when you reload and never changes Netflix or your browser settings.';
  $('enabled').parentNode.lastChild.textContent=' Filter demo titles';
  rows=window.sampleShows.slice();
  status='Sample UK list. Try allowing one title for Alex, then switch the viewer to Sam or Guest.';
  $('simulate').onclick=()=>{rows.push({id:'demo',title:'Example new series',year:'Demo'});$('simulate').disabled=true;status='New listing added to every checklist · Example new series';render()};
  $('viewer').onchange=preview;render();
 }else{
  await refresh();
  chrome.storage.onChanged.addListener((changes,area)=>{
   if(area!=='local')return;
   for(const key of Object.keys(state))if(changes[key])state[key]=changes[key].newValue;
   if(changes.storedShows)rows=changes.storedShows.newValue;
   if(changes.refreshed)status='Last successful check '+new Date(changes.refreshed.newValue).toLocaleString('en-GB');
   if(changes.storedShows||changes.netflix||changes.nfProfiles||changes.nfAll||changes.nfSelected)render()
  });
 }
 $('enabled').onchange=async()=>{state.netflix=$('enabled').checked;await save();if(!demo&&state.netflix)refresh()};
 $('selected').onchange=$('all').onchange=()=>{state.nfSelected=$('selected').checked;index=0;save()};
 $('query').oninput=$('todo').onchange=list;
 $('refresh').onclick=()=>refresh(true);
 $('add').onsubmit=e=>{
  e.preventDefault();const name=$('name').value.trim();
  if(!name||state.nfProfiles.some(p=>clean(p.name)===clean(name))){$('warn').textContent='Enter a unique display name.';return}
  $('warn').textContent='';$('name').value='';
  index=state.nfProfiles.push(entry(name))-1;save();
 };
}
init();
