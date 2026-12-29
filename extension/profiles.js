const $=id=>document.getElementById(id),demo=location.protocol!=='chrome-extension:';
const initialService=new URLSearchParams(location.search).get('service');
let service=Object.hasOwn(platforms,initialService)?initialService:'netflix';
const storedDemo={},controls=$('controls').innerHTML;
const key=()=> 'service_'+service;
const isNetflix=()=>service==='netflix';
const isGuide=()=>service==='sky';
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
 if(!demo)await chrome.storage.local.set(isNetflix()?state:{[key()]:state});
 render();
}
function preview(){
 if(!demo||isGuide())return;
 const name=$('viewer').value;
 const person=state.nfSelected?state.nfProfiles.find(row=>clean(row.name)===clean(name)):state.nfAll;
 const filter=!!(state.netflix&&person);
 const visible=rows.filter(t=>!filter||(!isNetflix()&&!t.keys?.length)||person.allow.includes(t.id));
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
   if(!confirm('Remove this local profile and its checklist? Your streaming account stays unchanged.'))return;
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
 $('summary').textContent=included.length+' of '+rows.length+' titles selected · '+rows.filter(pending).length+' pending review';
 for(const t of rows.filter(t=>(!$('todo').checked||pending(t))&&clean(t.title).includes(clean($('query').value)))){
  const row=element('div','');row.className='row';
  const label=element('span',t.title);label.append(element('small',t.year+' · '+(isNetflix()?'Netflix ID '+t.id:t.keys?.length?platforms[service].name+' · '+t.keys.length+' known links':'Checklist only')));
  const copy=button('Copy title',async()=>{
   try{await navigator.clipboard.writeText(t.title);copy.textContent='Copied'}catch{copy.textContent='Select the title to copy'}
  });
  row.append(label,copy);
  for(const [prop,title] of [['allow','Allow'],['done','Done']]){
   if(prop==='allow'&&!isNetflix()&&!t.keys?.length)continue;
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
  const data=await chrome.runtime.sendMessage(isNetflix()?(force?'refresh':'catalogue'):{stream:service,force});
  if(!data?.rows)throw Error();
  rows=data.rows;
  status=(data.offline?'Update failed. ':'')+(data.refreshed?'Last successful check '+new Date(data.refreshed).toLocaleString('en-GB'):'Using the bundled UK list.');
 }catch{status='Could not load titles. Reopen the extension and try again.'}
 finally{$('refresh').disabled=false;render()}
}
async function enable(){
 const input=$('enabled'),on=input.checked;
 input.disabled=true;
 try{
  if(!isNetflix()&&!isGuide()){
   const id='bbc-'+service;
   if(on&&service!=='u'&&!await chrome.permissions.request({origins:origins(service)}))throw Error('Permission declined. Filtering stays off.');
   const existing=await chrome.scripting.getRegisteredContentScripts({ids:[id]});
   if(on&&!existing.length)await chrome.scripting.registerContentScripts([{id,matches:patterns(service),js:['platforms.js','stream.js'],runAt:'document_idle',persistAcrossSessions:true}]);
   if(!on){
    state.netflix=false;await save();
    if(existing.length)await chrome.scripting.unregisterContentScripts({ids:[id]});
    if(service!=='u')await chrome.permissions.remove({origins:origins(service)});
   }
   $('permission').textContent=on?'Access enabled. Reload existing '+platforms[service].name+' tabs.':'Filter off. Reload open tabs to finish removing access.';
  }
  state.netflix=on;await save();
  if(on)await refresh();
 }catch(err){input.checked=state.netflix;$('permission').textContent=err.message}
 finally{input.disabled=false}
}
async function setup(){
 const cfg=platforms[service];
 index=0;rows=[];status='';
 $('service').value=service;
 $('controls').innerHTML=controls;
 $('sim').hidden=!demo||isGuide();
 $('refresh').hidden=demo;
 $('scope').parentNode.hidden=isGuide();
 $('meaning').hidden=isGuide();
 $('who').textContent=isGuide()?'Whose checklist?':'Who gets filtered?';
 $('intro').textContent=isGuide()?'Keep a local checklist for Sky Go. This does not affect playback.':'Choose who gets the filter in this browser. New recognised titles are included automatically.';
 $('enabled').parentNode.lastChild.textContent=' Filter '+cfg.name+' in this browser';
 if(!isNetflix()){
  const box=$('controls');box.replaceChildren(element('h2',cfg.name+' guide'));
  box.append(element('p',cfg.note||'Use this list to review programmes on the service. The browser filter cannot alter a TV or mobile app.'));
  if(!isGuide())box.append(element('p','Filtering uses known title links. If the website does not show a recognisable profile name, selected mode may miss titles. Everyone mode works without profile detection.'));
  const link=element('a',cfg.help?'Parental controls ↗':'Service website ↗');
  link.href=cfg.help||cfg.home;link.target='_blank';link.rel='noreferrer';box.append(link);
 }
 $('permission').textContent=isGuide()?'Checklist only · no access to Sky Go':!demo&&!isNetflix()?'When enabling, allow site access and reload the streaming tab.':'';
 $('query').value='';$('todo').checked=false;$('warn').textContent='';
 const defaults={netflix:false,nfSelected:false,nfProfiles:[],nfAll:entry('Everyone')};
 state=demo?(storedDemo[service]??={netflix:!isGuide(),nfSelected:true,nfProfiles:[entry('Alex'),entry('Sam')],nfAll:entry('Everyone')}):
  isNetflix()?await chrome.storage.local.get(defaults):(await chrome.storage.local.get(key()))[key()]||defaults;
 if(!demo&&!isNetflix()&&!isGuide()&&state.netflix){
  const registered=await chrome.scripting.getRegisteredContentScripts({ids:['bbc-'+service]});
  if(!registered.length||!await chrome.permissions.contains({origins:origins(service)})){
   state.netflix=false;await save();$('permission').textContent='Site access missing. Re-enable this service to restore filtering.';
  }
 }
 if(demo){
  if($('account'))$('account').hidden=true;
  $('badge').textContent='Demo · sample profiles';
  $('intro').textContent='Try the controls without signing in. Each service has its own settings. Reloading resets this simulation.';
  $('enabled').parentNode.lastChild.textContent=' Filter demo titles';
  rows=window.sampleShows[service];$('simulate').disabled=rows.some(t=>t.id==='demo');
  status=isGuide()?'Reference only. The Sky Go app cannot be filtered.':'Try allowing one show for Alex, then switch the viewer to Sam or Guest.';
  $('simulate').onclick=()=>{rows.push({id:'demo',keys:['demo'],title:'Example new series',year:'Demo'});$('simulate').disabled=true;status='New listing added to every checklist · Example new series';render()};
  $('viewer').onchange=preview;render();
 }else{
  await refresh();
  chrome.storage.onChanged.addListener((changes,area)=>{
   if(area!=='local')return;
   if(!isNetflix()){
    if(changes[key()])state=changes[key()].newValue;
    if(changes.streamCache)rows=changes.streamCache.newValue[service];
    if(changes[key()]||changes.streamCache)render();
    return;
   }
   for(const k of Object.keys(state))if(changes[k])state[k]=changes[k].newValue;
   if(changes.storedShows)rows=changes.storedShows.newValue;
   if(changes.refreshed)status='Last successful check '+new Date(changes.refreshed.newValue).toLocaleString('en-GB');
   if(changes.storedShows||changes.netflix||changes.nfProfiles||changes.nfAll||changes.nfSelected)render()
  });
 }
 $('enabled').onchange=demo?()=>{state.netflix=$('enabled').checked;render()}:enable;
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
for(const [id,cfg] of Object.entries(platforms))$('service').add(new Option(cfg.name,id));
$('service').onchange=()=>{
 if(!demo){location.search='?service='+$('service').value;return}
 service=$('service').value;setup();
};
setup();
