/* Load the original, checksummed atlas packs only when a map feature needs them. */
const NQ_PACK_INDEX31 = __ATLAS_INDEX31__;
const NQ_PACKS31 = new Map();
const NQ_FIRST_FRAME31 = new Promise(resolve => {
 document.addEventListener('atlas:first-frame', resolve, {once:true});
});

function nqLoadPack31(source, symbol) {
 if (globalThis[symbol]) return Promise.resolve(globalThis[symbol]);
 if (!NQ_PACKS31.has(source)) {
  const request = new Promise((resolve, reject) => {
   const script = document.createElement('script');
   const finish = error => {
    clearTimeout(timeout);
    script.remove();
    const pack = globalThis[symbol];
    if (error || !pack) reject(Error('图谱资料加载失败：' + source));
    else resolve(pack);
   };
   const timeout = setTimeout(() => finish(true), 25000);
   script.onload = () => finish(false);
   script.onerror = () => finish(true);
   script.src = source;
   document.head.append(script);
  }).catch(error => {
   NQ_PACKS31.delete(source);
   throw error;
  });
  NQ_PACKS31.set(source, request);
 }
 return NQ_PACKS31.get(source);
}

const NQ_CITY_REQUESTS31=new Map();
const ATLAS_MOLING_HOSTS31={
 'moling-atlas-mobile.vercel.app':'https://eliguli712.github.io/moling-atlas-mobile/',
 'eliguli712.github.io':'https://moling-atlas-mobile.vercel.app/'
};
async function nqCityFile31(shard,checksum){
 const official=ATLAS_MOLING_HOSTS31[location.hostname];
 const sources=[new URL(shard,document.baseURI)];
 if(official)sources.push(new URL(shard,official));
 for(const source of sources){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),16000);
  try{
   const response=await fetch(source,{signal:controller.signal});
   if(!response.ok)continue;
   const encoded=await response.text();
   if(!crypto.subtle)continue;
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(encoded));
   const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
   if(hash===checksum)return encoded;
  }catch(error){
   // A missing or interrupted city download can be retried on its official mirror.
  }finally{clearTimeout(timer);}
 }
 throw Error('未能获取校验通过的城市资料');
}

function nqAsset31(group,name){
 const [source,symbol,shard,checksum]=NQ_PACK_INDEX31[group][name];
 return NQ_FIRST_FRAME31.then(async()=>{
  let encoded;
  if(shard&&location.protocol!=='file:'){
   if(!NQ_CITY_REQUESTS31.has(shard))NQ_CITY_REQUESTS31.set(shard,nqCityFile31(shard,checksum).finally(()=>NQ_CITY_REQUESTS31.delete(shard)));
   try{encoded=await NQ_CITY_REQUESTS31.get(shard);}catch(error){}
  }
  if(!encoded)encoded=(await nqLoadPack31(source,symbol))[name];
  if(!encoded)throw Error('缺少资料：'+name);
  return nqDecodeAsset(encoded,name);
 });
}
