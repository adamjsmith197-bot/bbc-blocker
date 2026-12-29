const feed='https://adamjsmith197-bot.github.io/bbc-blocker/netflix-ids.json';
const valid=ids=>Array.isArray(ids)&&ids.length<=5000&&ids.every(id=>typeof id==='string'&&/^\d{7,9}$/.test(id));
let pending;
async function catalogue(){
 const {netflix,checkedAt=0,cachedIds}=await chrome.storage.local.get(['netflix','checkedAt','cachedIds']);
 if(!netflix)return [];
 if(Date.now()-checkedAt>=86400000){
  await chrome.storage.local.set({checkedAt:Date.now()});
  try{
   const r=await fetch(feed,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache',redirect:'error',signal:AbortSignal.timeout(6000)});
   if(r.ok){
    const ids=await r.json();
    if(valid(ids)){await chrome.storage.local.set({cachedIds:ids});return ids}
   }
  }catch{}
 }
 if(valid(cachedIds))return cachedIds;
 return (await fetch(chrome.runtime.getURL('netflix-ids.json'))).json();
}
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
 if(msg!=='netflix-list'||sender.id!==chrome.runtime.id)return;
 if(!pending)pending=catalogue().finally(()=>pending=null);
 pending.then(respond,()=>respond([]));
 return true;
});
