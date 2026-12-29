(()=>{
 const selector='.title-card,.title-card-container,.slider-item,[data-uia="title-card"],[data-uia="title-card-container"],[data-uia="search-gallery-item"]';
 const attr='data-bbc-blocker-hidden';
 const hidden=new Map();
 let ids=new Set(),timer,interval,generation=0;
 function matches(node){
  if(ids.has(node.getAttribute('data-videoid'))||ids.has(node.getAttribute('data-video-id')))return true;
  if(!node.matches('a[href]'))return false;
  try{
   const url=new URL(node.href,location.href);
   if(url.origin!==location.origin)return false;
   const path=url.pathname.match(/\/(?:watch|title)\/(\d+)(?:\/|$)/);
   return ids.has(url.searchParams.get('jbv'))||ids.has(path?.[1]);
  }catch{return false}
 }
 function scan(){
  const next=new Set();
  if(ids.size)for(const node of document.querySelectorAll('a[href],[data-videoid],[data-video-id]')){
   if(!matches(node))continue;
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
 }
 const observer=new MutationObserver(()=>{if(!timer)timer=setTimeout(()=>{timer=null;scan()},100)});
 async function apply(on){
  const version=++generation;
  clearInterval(interval);observer.disconnect();
  if(!on){ids.clear();scan();return}
  async function refresh(){
   const list=await chrome.runtime.sendMessage('netflix-list');
   if(version!==generation)return;
   ids=new Set(list);scan();
  }
  observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['href','data-videoid','data-video-id']});
  interval=setInterval(refresh,86400000);
  await refresh();
 }
 chrome.storage.onChanged.addListener(changes=>{if(changes.netflix)apply(changes.netflix.newValue)});
 chrome.storage.local.get({netflix:false}).then(s=>apply(s.netflix));
})();
