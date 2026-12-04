"""Apply the readable interaction overlay to the verified v30-r3 HTML."""
from pathlib import Path
from hashlib import sha256
import json
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
PUBLISHED_BASE = "https://eliguli712.github.io/moling-atlas-mobile/"
VISITORS = '<script defer src="https://live-orca.vercel.app/visitor-counts.js"></script>'
ATLAS_VISITORS_STYLE = '''<style>
body>.liveorca-counts {position:fixed; inset:auto auto 12px 12px; z-index:14;
width:min(23rem,calc(100vw - 24px)); margin:0; padding:.4rem .6rem; color:var(--ink);
background:var(--panel); border-color:var(--rule); box-shadow:0 2px 8px #19332822}
body>.liveorca-counts:not([open]) {width:min(13rem,calc(100vw - 24px))}
@media(max-width:900px){body>.liveorca-counts {bottom:calc(62px + env(safe-area-inset-bottom)); inset-inline-start:8px}}
</style>'''


PACKS = {
    "base": [("v28_extra.js", "__NQA20"), *((f"v28_a4_{i}.js", f"__NQA4_{i}") for i in range(5))],
    "final": [(f"v28_a5_{i}.js", f"__NQA5_{i}") for i in range(4)],
}
STARTUP_STYLE = """<meta charset="utf-8">
<link rel="preload" href="./data/v28_d.js" as="script" fetchpriority="high">
<link rel="preload" href="./data/v28_rasters.js" as="script">
<style>
#atlas-startup31 {display:none}
html.atlas-starting:not(.ready):not(.jsfail) #atlas-startup31 {
  position:fixed;inset:0;z-index:9999;display:grid;align-content:center;justify-items:center;
  gap:1rem;background:#edf1ea;color:#253c36;font:17px system-ui,sans-serif;
}
#atlas-startup31 a {color:#215946;min-height:44px;display:grid;align-items:center;text-underline-offset:.2em}
#cmsg > .city-load-retry31 {pointer-events:auto;min-height:44px;touch-action:manipulation}
</style><script>document.documentElement.classList.add('atlas-starting');</script>"""
STARTUP_PANEL = ('<section id="atlas-startup31" aria-label="打开秣陵地图">'
                 '<span role="status">正在打开秣陵地图…</span>'
                 '<a href="./static.html">先看静态地图</a></section>')


def asset_index(output):
    result = {}
    for group, packs in PACKS.items():
        files = result[group] = {}
        for filename, symbol in packs:
            relative = f"data/{filename}"
            text = (output / relative).read_text(encoding="utf-8").strip()
            prefix = f"globalThis.{symbol}="
            if not text.startswith(prefix):
                raise ValueError(f"Unexpected atlas data pack {relative}")
            decoded = json.loads(text[len(prefix):].removesuffix(";"))
            shards = output / "data/city-v31"
            shards.mkdir(exist_ok=True)
            for name, encoded in decoded.items():
                key = sha256(name.encode()).hexdigest()[:16]
                data = encoded.encode("ascii")
                checksum = sha256(data).hexdigest()
                shard = f"{group}-{key}-{checksum[:12]}.txt"
                (shards / shard).write_bytes(data)
                files[name] = [relative, symbol, f"data/city-v31/{shard}", checksum]
    return result


def enhance_index(page, base=None, *, packs):
    def patch(before, after):
        nonlocal page
        if page.count(before) != 1:
            raise ValueError(f"Atlas integration point changed: {before[:75]}")
        page = page.replace(before, after, 1)

    for filename, _ in PACKS["base"] + PACKS["final"]:
        patch(f'<script src="data/{filename}"></script>', '')
    startup = (ROOT / "enhancements/startup.js").read_text(encoding="utf-8")
    patch("const NQ_ASSETS=Object.assign({},globalThis.__NQA20,globalThis.__NQA4_0,globalThis.__NQA4_1,globalThis.__NQA4_2,globalThis.__NQA4_3,globalThis.__NQA4_4);",
          startup.replace("__ATLAS_INDEX31__", json.dumps(packs, separators=(",", ":"))))
    patch("async function nqDecodeAsset(encoded){\n const bin=atob(encoded),bytes=new Uint8Array(bin.length);\n for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);",
          """function nqBase64Bytes31(encoded){
 if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(encoded);
 const joined=atob(encoded),bytes=new Uint8Array(joined.length);
 for(let i=0;i<joined.length;i++)bytes[i]=joined.charCodeAt(i);
 return bytes;
}
async function nqDecodeAsset(encoded){
 const bytes=nqBase64Bytes31(encoded);""")
    patch("Uint8Array.from(atob(dataNode.textContent.trim()),c=>c.charCodeAt(0))",
          "nqBase64Bytes31(dataNode.textContent.trim())")
    patch("if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});",
          "document.addEventListener('atlas:first-frame',ready,{once:true});\nif(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});")
    patch(" const encoded=NQ_ASSETS[name];\n if(!encoded)", " if(!Object.hasOwn(NQ_PACK_INDEX31.base,name))")
    patch("JSON.parse(await nqDecodeAsset(encoded,name))", "JSON.parse(await nqAsset31('base',name))")
    patch("globalThis.NQ_FINAL_ASSETS=Object.assign({},globalThis.__NQA5_0,globalThis.__NQA5_1,globalThis.__NQA5_2,globalThis.__NQA5_3);", "")
    patch("const e=globalThis.NQ_FINAL_ASSETS?.[name];if(!e)return Promise.reject(Error('缺少资料 '+name));promises.set(name,nqDecodeAsset(e,name).then(JSON.parse))",
          "if(!Object.hasOwn(NQ_PACK_INDEX31.final,name))return Promise.reject(Error('缺少资料 '+name));"
          "promises.set(name,nqAsset31('final',name).then(JSON.parse).catch(error=>{promises.delete(name);throw error}))")
    patch("if(globalThis.NQ_FINAL_ASSETS?.[name])", "if(Object.hasOwn(NQ_PACK_INDEX31.final,name))")
    patch(" const metas=activeRasters24().filter(Boolean);const waits=metas.map(m=>{hsImg(m);return HSI[m.f]?.ready24||Promise.resolve()});\n Promise.allSettled(waits).then(()=>{READY20=true;BDIRTY=true;BV=null;drawNow();requestAnimationFrame(()=>{loading.hidden=true;document.documentElement.dataset.atlasReady='v28';const key=location.hash.slice(1);if(key)goto20(key)})});",
          """ READY20=true;BDIRTY=true;BV=null;draw();
 requestAnimationFrame(()=>{
  loading.hidden=true;
  document.documentElement.dataset.atlasReady='v28';
  document.dispatchEvent(new Event('atlas:first-frame'));
  const key=location.hash.slice(1);
  if(key)goto20(key);
 });""")
    patch("function pf(lon,lat){", "function pf(lon,lat){if(PROJ==='cea')return oceanProject31(lon,lat);")
    patch("function pinv(x,y){", "function pinv(x,y){if(PROJ==='cea')return oceanInverse31(x,y);")
    patch("const sfAt=lat=>", "const sfAt=lat=>PROJ==='cea'?OCEAN31.standard/Math.max(.05,Math.cos(lat*RAD)):")
    patch("if(PROJ==='eqe')return eePA(g);", "if(PROJ==='eqe'||PROJ==='cea')return eePA(g);")
    patch("if(PROJ==='alb'||PROJ==='eqe')return PA20(g);", "if(PROJ==='alb'||PROJ==='eqe'||PROJ==='cea')return PA20(g);")
    patch("setT();if(PROJ==='eqe'){ctx.fillStyle=COL.paper", "setT();if(PROJ==='eqe'||PROJ==='cea'){ctx.fillStyle=COL.paper")
    patch("function eeOutline(){", "function eeOutline(){if(PROJ==='cea'){const p=new Path2D(),[x,y]=oceanXY31(Math.PI,90);p.rect(-x,-y,x*2,y*2);return p}")
    start = page.index("function eePA(g)")
    end = page.index("g.pp.eqe=pa;g.bb.eqe=b;return pa}", start) + len("g.pp.eqe=pa;g.bb.eqe=b;return pa}")
    projection = page[start:end]
    updated = projection.replace(
        "function eePA(g){", "function eePA(g){const xy=PROJ==='cea'?oceanXY31:eeXY;"
    ).replace("eeXY(", "xy(").replace("g.pp.eqe=pa;g.bb.eqe=b", "g.pp[PROJ]=pa;g.bb[PROJ]=b")
    patch(projection, updated)
    patch("function drawEq(img,m){", "function drawEq(img,m){if(VIEW==='plane'&&PROJ==='cea')return drawOceanRaster31(img,m);")
    patch("function scrToLL(px,py){if(VIEW==='globe')return ginv(px,py);const k=toKm(px,py);return pinv(k[0],k[1])}",
          """function scrToLL(px,py){
            if(VIEW==='globe')return ginv(px,py);
            const k=toKm(px,py);
            if(PROJ==='cea'){const [x,y]=oceanXY31(Math.PI,90);if(Math.abs(k[0])>x||Math.abs(k[1])>y)return null}
            return pinv(k[0],k[1]);
          }""")
    patch("||PROJ==='eqc'?'eq':PROJ==='eqe'", "||PROJ==='eqc'||PROJ==='cea'?'eq':PROJ==='eqe'")
    patch("cmsg('城市数据未能加载（可重新打开页面或使用互动网址）：'+err)",
          """cmsg('城市数据暂未加载。');
const message=$('cmsg'),retry=document.createElement('button');
retry.type='button';retry.textContent='重新加载此城市';retry.className='btn city-load-retry31';
message.title=String(err);message.append(' ',retry);
retry.addEventListener('click',()=>openCity(k,tab,focusIndex),{once:true})""")
    patch("./sw.js?v=30-r3", "./sw.js?v=30-r6")

    code = "\n".join((ROOT / "enhancements" / name).read_text(encoding="utf-8")
                     for name in ["routing.js", "interface.js"])
    initializers = "initExtensions20();installUI27();installUI28();installUI29();installUI30();"
    patch(initializers, code + "\n" + initializers + "installAtlas31();")
    if (ROOT / "source-html/coastal-evidence.js").is_file():
        marker = '<script src="./hydro-v30.js" ></script>'
        match = re.search(r'(<script\s+src="\./hydro-v30\.js"\s*></script>)', page)
        if not match:
            raise ValueError(f"Atlas integration point changed: {marker}")
        patch(match.group(1), match.group(1) + '<script src="./coastal-evidence.js"></script>')
        patch("historical:'史载 · 北魏及以前',", "evidence:'地层与考古采样点',historical:'史载 · 北魏及以前',")
        patch("[['河流与古湖',['river','lake']],", "[['古岸实地证据',['coast']],['河流与古湖',['river','lake']],")
        patch("function clipWorldDry30(){ctx.clip(pBase27(G.world,true),'evenodd');",
              "function clipWorldDry30(){ctx.clip(pBase27(G.world,true),'evenodd');const coast=D.v27.coasts;if(coast?.water_r){coast._water27||=geom(coast.water_r);inverseClip30(ctx,pBase27(coast._water27,true))}")
    patch("<meta charset=utf8>", "")
    patch("<body>", "<body>" + STARTUP_PANEL)
    if base:
        patch("<head>", '<head><base href="' + base + '">' + STARTUP_STYLE)
    else:
        patch("<html><head>", '<html lang="zh-CN"><head>' + STARTUP_STYLE + VISITORS + ATLAS_VISITORS_STYLE)
    return page


def apply_to_site(output):
    original = (output / "index.html").read_text(encoding="utf-8")
    packs = asset_index(output)
    (output / "index.html").write_text(enhance_index(original, packs=packs), encoding="utf-8")
    (output / "moling-atlas.html").write_text(enhance_index(original, PUBLISHED_BASE, packs=packs), encoding="utf-8")
    for name in ("topology-v30.html", "static.html"):
        page = output / name
        html = page.read_text(encoding="utf-8")
        header = re.search(r"<html\b[^>]*>(?:\s*<head[^>]*>)?", html, re.IGNORECASE)
        if not header:
            raise ValueError("Atlas HTML start tag missing: " + name)
        position = header.end()
        if name == "topology-v30.html":
            topology_style = '<style>body>.liveorca-counts{position:fixed;bottom:.6rem;right:.6rem;margin:0;padding:.4rem .6rem;z-index:16;min-width:13rem;background:#f8f5e8}</style>'
        else:
            topology_style = ""
        page.write_text(html[:position] + VISITORS + topology_style + html[position:], encoding="utf-8")
    sw = output / "sw.js"
    worker = sw.read_text(encoding="utf-8").replace("moling-mobile-v30-r3", "moling-mobile-v30-r6")
    original_fetch = "if(rel.startsWith('data/v28')||rel.startsWith('data/v28'))"
    worker = worker.replace(original_fetch, "if(rel.startsWith('data/v28')||alignment)")
    worker = worker.replace("if(!CORE.includes(rel))return;", "const alignment=/^terrain-track-alignments\/[\w-]+\.json$/.test(rel);if(!CORE.includes(rel)&&!alignment)return;")
    worker = worker.replace('"index.html", "topology.html"', '"index.html", "terrain-track-alignments/q0000.json", "topology.html"')
    original_nav = "if(e.request.mode==='navigate'){e.respondWith((async()=>{try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone())}return r}catch(err){const c=await caches.open(CACHE);return await c.match(e.request)||await c.match(new URL('index.html',self.registration.scope))||Promise.reject(err)}})());return}"
    nav = """if(e.request.mode==='navigate'){
 const network=fetch(e.request,{cache:'no-cache'});
 const cached=async()=>{const cache=await caches.open(CACHE);return await cache.match(e.request)||await cache.match(new URL('index.html',self.registration.scope));};
 e.waitUntil(network.then(response=>{if(!response.ok)return;const copy=response.clone();return caches.open(CACHE).then(cache=>cache.put(e.request,copy));}).catch(()=>{}));
 e.respondWith(network.catch(async error=>{const response=await cached();if(response)return response;throw error;}));
 return;
}"""
    if worker.count(original_nav) != 1:
        raise ValueError("Atlas navigation worker integration point changed")
    sw.write_text(worker.replace(original_nav, nav), encoding="utf-8")
    for asset in ("coastal-evidence.js", "coastal-evidence.json", "coastal-evidence.md"):
        for directory in ("source-html", "docs"):
            source = ROOT / directory / asset
            if source.is_file():
                shutil.copyfile(source, output / asset)
                break
