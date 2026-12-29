const feed='https://adamjsmith197-bot.github.io/bbc-blocker/netflix-titles.json';
const day=86400000;
function validate(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>5000)throw Error('Invalid feed');
 const unique=new Set();
 return rows.map(({id,title,year})=>{
  if(typeof id!=='string'||!/^\d{7,9}$/.test(id)||unique.has(id)||typeof title!=='string'||!title.trim()||title.length>180||!/^\d{4}$/.test(year))throw Error('Invalid entry');
  unique.add(id);
  return {id,title,year:String(year)};
 });
}
let pending;
async function getList(force){
 const {netflix,refreshed=0,attempt=0,storedShows}=await chrome.storage.local.get(['netflix','refreshed','attempt','storedShows']);
 const seed=validate(await (await fetch(chrome.runtime.getURL('netflix-titles.json'))).json());
 let rows=seed;
 try{rows=validate(storedShows)}catch{}
 const now=Date.now();
 if(force||(netflix&&now-refreshed>=day&&now-attempt>=3600000)){
  await chrome.storage.local.set({attempt:now});
  try{
   const result=await fetch(feed,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(7000)});
   if(!result.ok)throw Error();
   const titles=validate(await result.json());
   await chrome.storage.local.set({storedShows:titles,refreshed:now});
   return {rows:titles,refreshed:now};
  }catch{return {rows,refreshed,offline:true}}
 }
 return {rows,refreshed,offline:attempt>refreshed};
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(sender.id!==chrome.runtime.id)return;
 if(msg==='catalogue'||(msg==='refresh'&&!sender.url?.startsWith('https:'))){
  if(!pending)pending=getList(msg==='refresh').finally(()=>pending=null);
  pending.then(reply,()=>reply({error:true}));
  return true;
 }
 const tab=sender.tab?.id;
 if(tab==null||!sender.url?.startsWith('https://www.netflix.com/'))return;
 const key='viewer-'+tab;
 if(msg==='viewer'){
  chrome.storage.session.get(key).then(data=>reply(data[key]||''));
  return true;
 }
 if(typeof msg?.viewer==='string'&&msg.viewer.length<=80){
  chrome.storage.session.set({[key]:msg.viewer}).then(()=>reply(true));
  return true;
 }
});
chrome.tabs.onRemoved.addListener(tab=>chrome.storage.session.remove('viewer-'+tab));
