"""Apply the readable interaction overlay to the verified v30-r3 HTML."""
from pathlib import Path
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


def enhance_index(page, base=None):
    def patch(before, after):
        nonlocal page
        if page.count(before) != 1:
            raise ValueError(f"Atlas integration point changed: {before[:75]}")
        page = page.replace(before, after, 1)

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
    patch("./sw.js?v=30-r3", "./sw.js?v=30-r4")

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
    if base:
        patch("<head>", '<head><base href="' + base + '">')
    else:
        patch("<html><head>", '<html lang="zh-CN"><head>' + VISITORS + ATLAS_VISITORS_STYLE)
    return page


def apply_to_site(output):
    original = (output / "index.html").read_text(encoding="utf-8")
    (output / "index.html").write_text(enhance_index(original), encoding="utf-8")
    (output / "moling-atlas.html").write_text(enhance_index(original, PUBLISHED_BASE), encoding="utf-8")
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
    sw.write_text(sw.read_text(encoding="utf-8").replace("moling-mobile-v30-r3", "moling-mobile-v30-r4"), encoding="utf-8")
    for asset in ("coastal-evidence.js", "coastal-evidence.json", "coastal-evidence.md"):
        for directory in ("source-html", "docs"):
            source = ROOT / directory / asset
            if source.is_file():
                shutil.copyfile(source, output / asset)
                break
