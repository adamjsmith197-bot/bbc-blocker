const dnr=chrome.declarativeNetRequest;
async function init(){
 const enabled=await dnr.getEnabledRulesets();
 for(const el of document.querySelectorAll('input')){
  el.checked=enabled.includes(el.id);
  el.disabled=false;
  el.onchange=async()=>{
   el.disabled=true;
   try{
    await dnr.updateEnabledRulesets(el.checked?{enableRulesetIds:[el.id]}:{disableRulesetIds:[el.id]});
    await chrome.storage.local.set({[el.id]:el.checked});
   }catch(e){document.querySelector('output').textContent=e.message}
   finally{el.disabled=false}
  };
 }
}
init();
