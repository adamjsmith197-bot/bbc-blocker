(()=>{
 const selector='.title-card,.title-card-container,.slider-item,[data-uia="title-card"],[data-uia="title-card-container"],[data-uia="search-gallery-item"]';
 const attr='data-bbc-blocker-hidden',hidden=new Map();
 const norm=s=>(s||'').trim().normalize('NFC').toLowerCase();
 let choosing=false,settings={},shows=[],viewer='',hint='',timer,interval,started=false,layer,blocked='',previous='',lastHint='',serial=0;
 const matchesPage=()=>/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:browse|watch|title|search|latest|my-list|kids|genre|profiles|switchprofile)(?:\/|$)/i.test(location.pathname);
 function idFrom(link){
  try{
   const url=new URL(link,location.href);
   if(url.origin!==location.origin)return '';
   return url.searchParams.get('jbv')||url.pathname.match(/\/(?:watch|title)\/(\d+)(?:\/|$)/)?.[1]||'';
  }catch{return ''}
 }
 function accountName(){
  const avatar=document.querySelector('.account-dropdown-button .profile-icon[alt],.account-menu-item .profile-icon[alt],[data-uia="current-profile"] img[alt]');
  const label=document.querySelector('.account-dropdown-button[aria-label],.account-menu-item [aria-label*="profile" i]')?.getAttribute('aria-label')||'';
  const raw=avatar?.alt?.trim();
  if(raw&&!/^(profile|profile icon|avatar|account|user|profile image)$/i.test(raw))return norm(raw);
  return norm(document.querySelector('[data-uia="current-profile-name"]')?.textContent||label.match(/(?:current profile|profile)\s*[:：]\s*(.+)$/i)?.[1]);
 }
 function remember(name){
  if(name===lastHint)return;
  hint=lastHint=name;
  chrome.runtime.sendMessage({viewer:name}).catch(()=>{});
 }
 function choose(event){
  if(!settings.netflix||!settings.nfSelected)return;
  const node=event.target.closest?.('.profile-link,.profile,[data-uia="profile-link"],.sub-menu-item a[href*="SwitchProfile" i]');
  if(node){
   const name=norm(node.querySelector('.profile-name,[data-uia="profile-name"]')?.textContent||node.querySelector('img[alt]')?.alt||node.innerText);
   remember(name);
  }
 }
 function removeLayer(){
  layer?.remove();layer=null;blocked='';
 }
 function guard(id){
  if(!id){removeLayer();return}
  if(blocked===id&&layer?.isConnected)return;
  removeLayer();blocked=id;
  layer=document.createElement('div');
  layer.setAttribute('data-bbc-blocker-notice','');
  layer.style.cssText='all:initial;position:fixed;inset:0;display:grid;place-items:center;background:#181916;color:#fffaf0;z-index:2147483647;font:18px/1.5 Arial;text-align:center';
  const box=document.createElement('div'),title=document.createElement('h2'),back=document.createElement('a');
  title.style.cssText='font:700 32px/1.2 Arial;color:#ffda40;margin:16px';
  title.textContent=shows.find(t=>t.id===id)?.title||'Listed title';
  back.href='/browse';back.textContent='Back to Netflix';back.style.cssText='display:inline-block;background:#ffda40;color:black;padding:12px;margin:16px;border-radius:6px;font-weight:bold';
  box.append('BBC BLOCKER',title,'Filtered in this browser.',document.createElement('br'),back);
  layer.append(box);document.documentElement.append(layer);
  document.querySelectorAll('video,audio').forEach(el=>el.pause());
 }
 function stop(event){if(blocked&&idFrom(location.href)===blocked&&event.target instanceof HTMLMediaElement)event.target.pause()}
 function scan(){
  const eligible=settings.netflix&&matchesPage();
  const chooser=!!document.querySelector('.profiles-gate-container,[data-uia="profiles-gate"]');
  const current=eligible&&!chooser&&settings.nfSelected?accountName():'';
  if(current)remember(current);
  if(!eligible||!settings.nfSelected||(chooser&&!choosing))remember('');
  choosing=chooser;
  viewer=eligible&&!chooser&&settings.nfSelected?(current||hint):'';
  const profile=settings.nfSelected?settings.nfProfiles?.find(x=>norm(x.name)===viewer):null;
  const enabled=eligible&&!chooser&&(!settings.nfSelected||!!profile);
  const allowed=new Set((profile||settings.nfAll)?.allow||[]);
  const ids=new Set(enabled?shows.filter(t=>!allowed.has(t.id)).map(t=>t.id):[]);
  const next=new Set();
  if(ids.size)for(const node of document.querySelectorAll('a[href],[data-videoid],[data-video-id]')){
   if(!ids.has(node.getAttribute('data-videoid'))&&!ids.has(node.getAttribute('data-video-id'))&&!ids.has(idFrom(node.href)))continue;
   const card=node.closest(selector);
   if(card)next.add(card);
  }
  for(const [card,old] of hidden)if(!next.has(card)){
   card.style.setProperty('display',old.value,old.priority);
   card.removeAttribute(attr);hidden.delete(card);
  }
  for(const card of next)if(!hidden.has(card)){
   hidden.set(card,{value:card.style.display,priority:card.style.getPropertyPriority('display')});
   card.setAttribute(attr,'');card.style.setProperty('display','none','important');
  }
  const id=idFrom(location.href);
  guard(ids.has(id)?id:'');
  previous=location.href;
 }
 const observer=new MutationObserver(()=>{if(!timer)timer=setTimeout(()=>{timer=null;scan()},80)});
 async function load(){
  const turn=++serial;
  const config=await chrome.storage.local.get(['netflix','nfSelected','nfProfiles','nfAll']);
  if(turn!==serial)return;
  settings=config;
  clearInterval(interval);observer.disconnect();
  if(!config.netflix){remember('');scan();started=false;return}
  if(!started&&config.nfSelected){
   const saved=await chrome.runtime.sendMessage('viewer');
   if(turn!==serial)return;
   hint=lastHint=saved||'';
  }
  if(turn!==serial)return;
  started=true;
  observer.observe(document.documentElement,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['href','data-videoid','data-video-id','alt','aria-label']});
  const refresh=async()=>{
   const data=await chrome.runtime.sendMessage('catalogue');
   if(turn!==serial)return;
   if(data?.rows)shows=data.rows;
   scan();
  };
  scan();
  let nextCheck=Date.now()+3600000;
  interval=setInterval(()=>{
   if(location.href!==previous)scan();
   if(Date.now()>=nextCheck){nextCheck=Date.now()+3600000;refresh()}
  },500);
  await refresh();
 }
 chrome.storage.onChanged.addListener((changes,area)=>{
  if(area!=='local')return;
  if(['netflix','nfProfiles','nfSelected','nfAll'].some(k=>changes[k]))load();
  if(changes.storedShows&&settings.netflix){shows=changes.storedShows.newValue||[];scan()}
 });
 chrome.runtime.onMessage.addListener((msg,sender,send)=>{
  if(msg==='netflix-status')send({viewer,hidden:hidden.size,blocked:!!blocked,eligible:matchesPage()});
 });
 document.addEventListener('click',choose,true);
 document.addEventListener('play',stop,true);
 load();
})();
