const DB='constitution-mastery-v2';
const KEY='constitution-mastery:v2:state';
let db=null, backend='memory', chain=Promise.resolve();
async function openDB(){
  if(!('indexedDB' in globalThis))throw Error('IndexedDB unavailable');
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB,1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('state'))req.result.createObjectStore('state')};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('IndexedDB blocked'));
  });
}
function access(mode,value){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('state',mode), store=tx.objectStore('state');
    const req=mode==='readonly'?store.get('progress'):store.put(value,'progress');
    tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Storage aborted'));
  });
}
export async function loadState(){
  try{db=await openDB();const v=await access('readonly');backend='indexeddb';if(v!==undefined)return v;
    try{const fallback=JSON.parse(localStorage.getItem(KEY)||'null');if(fallback){await access('readwrite',fallback);return fallback}}catch{}
    return null;
  }catch{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');backend='localstorage';return v}catch{backend='memory';return null}}
}
export function storageMode(){return backend}
export function saveState(state){
  const snapshot=JSON.parse(JSON.stringify(state));
  chain=chain.catch(()=>{}).then(async()=>{
    if(backend==='indexeddb')try{await access('readwrite',snapshot);return true}catch{backend='localstorage'}
    try{localStorage.setItem(KEY,JSON.stringify(snapshot));backend='localstorage';return true}catch{backend='memory';return false}
  });
  return chain;
}
