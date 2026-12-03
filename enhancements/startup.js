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

function nqAsset31(group, name) {
 const [source, symbol] = NQ_PACK_INDEX31[group][name];
 return NQ_FIRST_FRAME31.then(() => nqLoadPack31(source, symbol)).then(pack => {
  const encoded = pack[name];
  if (!encoded) throw Error('缺少资料：' + name);
  return nqDecodeAsset(encoded, name);
 });
}
