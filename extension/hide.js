const domains=['bbc.co.uk','bbc.com','bbci.co.uk','bbc.net.uk','bbcmedia.co.uk','bbcimg.co.uk','bbcsounds.com'];
let active=true,sounds=false;
const soundsUrl=/^https?:\/\/((www\.)?bbc\.(co\.uk|com)\/sounds([/?#]|$)|([a-z0-9-]+\.)*(bbcsounds\.com|sounds\.bbc\.(co\.uk|com))\/)/i;
function filter(){
 if(!active)return;
 for(const link of document.querySelectorAll('a[href]')){
  if(sounds && soundsUrl.test(link.href))continue;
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

function refresh(settings){
 active=settings.direct;
 sounds=settings.sounds;
 document.querySelectorAll('[data-hc-hidden]').forEach(el=>{
   el.style.display=el.getAttribute('data-hc-hidden');el.removeAttribute('data-hc-hidden');
 });
 filter();
}
if(globalThis.chrome?.storage?.local){
 const read=()=>chrome.storage.local.get({direct:true,sounds:false}).then(refresh);
 chrome.storage.onChanged.addListener(read);
 read();
}else filter();
