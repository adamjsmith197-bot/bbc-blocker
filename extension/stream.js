(()=>{
 const key=Object.keys(platforms).find(k=>platforms[k].hosts?.includes(location.hostname));
 if(!key)return;
 const cfg=platforms[key],storageKey='service_'+key;
 const norm=s=>(s||'').trim().toLowerCase().normalize('NFC');
 const cardSelector='[data-testid="title-card"],[data-testid="set-item"],[data-testid="card"],[data-testid="content-tile"],[data-testid="entity-card"],[data-automation-id="title"],[data-automation-id="title-card"],[data-testid="grid-item"],[data-testid="carousel-item"],[data-testid="poster"],[data-testid="packshot"],[data-testid="content-card"],.title-card,.show-card,.content-card,.tile';
 const hidden=new Map();
 let state,rows=[],active=new Map(),layer,blocked='',timer,prev='',lastProfile='',viewer='',generation=0,interval;
 function eligible(){
  const path=location.pathname;
  if(location.hostname==='www.amazon.co.uk'&&!/^\/(gp\/video|Amazon-Video|primevideo)\//i.test(path))return false;
  return !/\/(account|settings|login|signin|ap|checkout|subscribe|register|payment|help)(\/|$)/i.test(path);
 }
 function tokens(link){
  if(!link)return [];
  try{
   const u=new URL(link,location.href);
   if(!cfg.hosts.includes(u.hostname)||u.protocol!=='https:')return [];
   const path=u.pathname,parts=path.split('/').filter(Boolean);
   if(key==='prime'){
    if(!/\/(detail|dp|video|watch|storefront)(\/|$)/i.test(path))return [];
    return [...parts,u.searchParams.get('gti'),u.searchParams.get('asin'),u.searchParams.get('titleId')].filter(Boolean);
   }
   if(key==='disney')return parts.map(x=>x.replace(/^entity-/,''));
   if(key==='now')return parts.includes('watch')?parts:[];
   if(key==='acorn')return parts.slice(0,1);
   return [parts[parts.indexOf('shows')+1]].filter(x=>x&&parts.includes('shows'));
  }catch{return []}
 }
 const find=link=>tokens(link).map(x=>active.get(norm(x))).find(Boolean);
 function profile(){
  const node=document.querySelector('[data-testid="current-profile-name"],[data-testid="active-profile-name"],[data-automation-id="profile-name"],[data-testid="profile-dropdown"] [data-testid="profile-name"],[data-testid="profile-menu"] img[alt],.av-profile-name,.current-profile-name');
  const label=document.querySelector('[aria-label*="current profile" i],[aria-label*="active profile" i]')?.getAttribute('aria-label');
  return norm(node?.getAttribute('alt')||node?.textContent||label?.match(/(?:current|active) profile\s*[:：]\s*(.+)$/i)?.[1]);
 }
 function choose(e){
  if(!state?.netflix||!state.nfSelected||!eligible())return;
  const node=e.target.closest?.('[data-testid="profile-card"],[data-testid="profile-item"],[data-automation-id="profile-item"],.profile-picker .profile-link');
  if(node)lastProfile=norm(node.querySelector('[data-testid="profile-name"],.profile-name')?.textContent||node.innerText);
 }
 function guard(show){
  if(!show){layer?.remove();layer=null;blocked='';return}
  if(layer?.isConnected&&blocked===show.id)return;
  layer?.remove();blocked=show.id;
  layer=document.createElement('div');
  layer.setAttribute('data-bbc-blocker-notice','');
  layer.style.cssText='all:initial;position:fixed;inset:0;display:grid;place-items:center;background:#181916;color:#fffaf0;z-index:2147483647;font:18px/1.5 Arial;text-align:center';
  const box=document.createElement('div'),name=document.createElement('h2'),back=document.createElement('a');
  name.textContent=show.title;
  name.style.cssText='font:bold 32px/1.3 Arial;color:#ffda40;margin:16px';
  back.href=cfg.home;back.textContent='Return to '+cfg.name;
  back.style.cssText='display:block;padding:14px;margin:16px;font:bold 16px Arial;background:#ffda40;color:#181916;border-radius:7px';
  box.append('BBC BLOCKER',name,'Filtered in this browser',back);layer.append(box);
  document.documentElement.append(layer);
  document.querySelectorAll('video,audio').forEach(el=>el.pause());
 }
 function scan(){
  prev=location.href;
  const enabled=state?.netflix&&eligible();
  if(!enabled||!state.nfSelected)lastProfile='';
  const picked=enabled&&state.nfSelected?profile():'';
  if(picked)lastProfile=picked;
  viewer=lastProfile;
  const person=state?.nfSelected?state.nfProfiles.find(p=>norm(p.name)===viewer):state?.nfAll;
  active.clear();
  if(enabled&&person)for(const row of rows)if(!person.allow.includes(row.id))for(const token of row.keys)active.set(norm(token),row);
  const next=new Set();
  if(active.size)for(const n of document.querySelectorAll('a[href],[data-asin],[data-entity-id],[data-title-id],[data-gti]')){
   if(!find(n.href)&&!['data-asin','data-entity-id','data-title-id','data-gti'].some(attr=>active.has(norm(n.getAttribute(attr)).replace(/^entity-/,''))))continue;
   const card=n.closest(cardSelector)||n;
   next.add(card);
  }
  for(const [n,old] of hidden)if(!next.has(n)){
   n.style.setProperty('display',old.value,old.priority);n.removeAttribute('data-bbc-blocker-hidden');hidden.delete(n);
  }
  for(const n of next)if(!hidden.has(n)){
   hidden.set(n,{value:n.style.display,priority:n.style.getPropertyPriority('display')});
   n.setAttribute('data-bbc-blocker-hidden','');n.style.setProperty('display','none','important');
  }
  guard(find(location.href));
 }
 const observer=new MutationObserver(()=>{if(!timer)timer=setTimeout(()=>{timer=null;scan()},100)});
 async function load(){
  const run=++generation;
  const options=(await chrome.storage.local.get(storageKey))[storageKey];
  if(run!==generation)return;
  state=options;observer.disconnect();clearInterval(interval);
  scan();
  if(!state?.netflix)return;
  observer.observe(document.documentElement,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['href','alt','aria-label','data-asin','data-title-id','data-gti','data-entity-id']});
  const refresh=async()=>{
   const data=await chrome.runtime.sendMessage({stream:key});
   if(run!==generation||!data?.rows)return;
   rows=data.rows;scan();
  };
  let next=Date.now()+3600000;
  interval=setInterval(()=>{
   if(prev!==location.href)scan();
   if(Date.now()>=next){next=Date.now()+3600000;refresh()}
  },500);
  await refresh();
 }
 chrome.storage.onChanged.addListener((changes,area)=>{
  if(area!=='local')return;
  if(changes[storageKey])load();
  if(changes.streamCache&&state?.netflix){rows=changes.streamCache.newValue?.[key]||[];scan()}
 });
 chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(msg==='stream-status')reply({key,viewer,count:hidden.size,blocked:!!blocked,eligible:eligible()});
 });
 document.addEventListener('click',choose,true);
 document.addEventListener('play',event=>{
  if(blocked&&find(location.href)?.id===blocked&&event.target instanceof HTMLMediaElement)event.target.pause();
 },true);
 load();
})();
