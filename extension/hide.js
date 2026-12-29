const domains=['bbc.co.uk','bbc.com','bbci.co.uk','bbc.net.uk','bbcmedia.co.uk','bbcimg.co.uk'];
let active=true;
function filter(){
 if(!active)return;
 for(const link of document.querySelectorAll('a[href]')){
  const direct=domains.some(d=>link.hostname===d||link.hostname.endsWith('.'+d));
  const video=link.closest('ytd-video-renderer,ytd-rich-item-renderer,ytd-compact-video-renderer,ytd-channel-renderer,yt-lockup-view-model');
  const channel=video && (/^\/@bbc(?:news|sport|sounds|radio\w*|earth|music|iplayer)?(?:\/|$)/i.test(link.pathname)||/^BBC(?: News| Sport| Earth| Sounds| Radio .+)?$/i.test(link.textContent.trim()));
  if(direct||channel){
    const item=video||link.closest('li.b_algo,div.MjjYud,article[data-testid="result"]')||link;
    if(!item.hasAttribute('data-hc-hidden')){
      item.setAttribute('data-hc-hidden',item.style.display);
      item.style.setProperty('display','none','important');
    }
  }
 }
}
let scheduled=false;
new MutationObserver(()=>{if(!scheduled){scheduled=true;setTimeout(()=>{scheduled=false;filter()},200)}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});

function setActive(value){
 active=value;
 if(active)filter();
 else document.querySelectorAll('[data-hc-hidden]').forEach(el=>{
   el.style.display=el.getAttribute('data-hc-hidden');el.removeAttribute('data-hc-hidden');
 });
}
if(globalThis.chrome?.storage?.local){
 chrome.storage.local.get({direct:true}).then(s=>setActive(s.direct));
 chrome.storage.onChanged.addListener(changes=>{if(changes.direct)setActive(changes.direct.newValue)});
}else filter();
