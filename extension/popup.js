const dnr=chrome.declarativeNetRequest;
async function init(){
 const enabled=await dnr.getEnabledRulesets();
 for(const el of document.querySelectorAll('input')){
  el.checked=el.id==='netflix'?(await chrome.storage.local.get({netflix:false})).netflix:enabled.includes(el.id);
  el.disabled=false;
  el.onchange=async()=>{
   el.disabled=true;
   try{
    if(el.id!=='netflix')await dnr.updateEnabledRulesets(el.checked?{enableRulesetIds:[el.id]}:{disableRulesetIds:[el.id]});
    await chrome.storage.local.set({[el.id]:el.checked});
   }catch(e){document.querySelector('output').textContent=e.message}
   finally{el.disabled=false;if(el.id==='netflix')setTimeout(report,250)}
  };
 }
}
init();

async function report(){
 const {netflix,nfSelected,nfProfiles=[]}=await chrome.storage.local.get(['netflix','nfSelected','nfProfiles']);
 let text=netflix?(nfSelected?nfProfiles.length+' profiles selected':'All profiles in this browser'):'Netflix filter off';
 if(netflix)try{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const info=await chrome.tabs.sendMessage(tab.id,'netflix-status');
  if(info.eligible){
   const matched=nfProfiles.find(p=>p.name.trim().normalize('NFC').toLowerCase()===info.viewer);
   if(nfSelected)text=matched?'Filtering '+matched.name:info.viewer?'Profile not selected':'No profile recognised · unfiltered';
   text+=' · '+info.hidden+' cards hidden';
  }
 }catch{}
 document.getElementById('nfStatus').textContent=text;
}
report();
(async()=>{
 try{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const info=await chrome.tabs.sendMessage(tab.id,'stream-status');
  if(info?.key){
   const key='service_'+info.key;
   const s=(await chrome.storage.local.get(key))[key];
   const match=s?.nfProfiles?.find(p=>p.name.trim().normalize('NFC').toLowerCase()===info.viewer);
   const text=!s?.netflix||!info.eligible?'Inactive on this page':s.nfSelected?(match?'Filtering '+match.name:'No matching profile'):'Filtering everyone';
   document.getElementById('streamStatus').textContent=text+' · '+info.count+' hidden';
  }
 }catch{}
})();
