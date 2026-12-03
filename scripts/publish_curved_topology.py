"""Reuse the pinned city's terrain-conditioned corridor geometry in topology."""
from base64 import b64decode
from gzip import decompress
import json
from math import hypot
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
NETWORKS = re.compile(r'<script id="networks" type="application/json">(.*?)</script>', re.S)
POINT_PATTERN = re.compile(r'[ML](-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)')
RAIL_PATTERN = re.compile(r'<path\b(?=[^>]*\bdata-stop-sequence=)[^>]*>')
CITY_PACKS = ['v28_extra.js', *(f'v28_a4_{block}.js' for block in range(5))]
CAPITAL_SVGS = ['capital-traffic-equivalent-v30.svg', 'capital-metro-topology-v30.svg',
                'capital-traffic-equivalent-preview-v30.svg']


def decode_track(data):
    points = []
    x = y = 0
    for dx, dy in zip(data[::2], data[1::2]):
        x += dx
        y += dy
        point = (round(x * .05, 6), round(y * .05, 6))
        if not points or points[-1] != point:
            points.append(point)
    return points


def nearest(point, points):
    best = (float('inf'), 0, 0, points[0])
    for index, (a, b) in enumerate(zip(points, points[1:])):
        dx, dy = b[0] - a[0], b[1] - a[1]
        t = max(0., min(1., ((point[0] - a[0])*dx + (point[1] - a[1])*dy)/(dx*dx + dy*dy)))
        foot = (a[0] + t*dx, a[1] + t*dy)
        distance = (point[0]-foot[0])**2 + (point[1]-foot[1])**2
        if distance < best[0]:
            best = distance, index, t, foot
    return best


def mix(a, b, fraction):
    return tuple(x + fraction * (y-x) for x, y in zip(a, b))


def align_track(points, stops, is_ring):
    if len(points) == 1:
        raise ValueError("Rail corridor has only one point")
    if is_ring and points[-1] != points[0]:
        points.append(points[0])

    # Original samples are kept. Nearby station pins are exact curve anchors.
    # Larger source offsets remain explicit access links; the rail corridor is
    # not moved across lakes, slopes or competing alignments to meet a pin.
    old_points = set(points)
    anchors = set(stops)
    inserts = {}
    links = []
    for p in sorted(anchors - old_points):
        d2, index, t, foot = nearest(p, points)
        if d2 <= .025**2:
            inserts.setdefault(index, []).append((t, p))
        else:
            links.append([*p, *foot])

    route = [points[0]]
    for index, point in enumerate(points[1:]):
        for _, station in sorted(inserts.get(index, [])):
            if station != route[-1]:
                route.append(station)
        if point != route[-1]:
            route.append(point)

    # Round small angular joins of the sampled route. A quadratic stays within
    # its control triangle. Each rounding is capped at 12 m and a fifth of the
    # adjacent segments. Keep station pins and route terminals fixed.
    commands = [route[0]]
    for a, p, b in zip(route, route[1:], route[2:]):
        dx, dy = p[0]-a[0], p[1]-a[1]
        ex, ey = b[0]-p[0], b[1]-p[1]
        da, db = hypot(dx, dy), hypot(ex, ey)
        if p in anchors or abs(dx*ey-dy*ex) < 1e-5 * da * db:
            commands.append(p)
            continue
        extent = min(.012, da*.2, db*.2)
        commands.append(mix(p, a, extent/da))
        commands.append((*p, *mix(p, b, extent/db)))
    commands.append(route[-1])
    return [commands, links]


def svg_path(commands, project):
    def xy(x, y):
        a, b = project(x, y)
        return f'{a:.3f},{b:.3f}'
    result = ['M' + xy(*commands[0])]
    for command in commands[1:]:
        if len(command) == 2:
            result.append('L' + xy(*command))
        else:
            result.append('Q' + xy(*command[:2]) + ' ' + xy(*command[2:]))
    return ' '.join(result)


def annotate_capital_svg(source, net, records):
    # Recover the exact affine from coordinates already serialized in the
    # pinned SVG. This retains all original water, station and text placement.
    pairs = []
    for match in RAIL_PATTERN.finditer(source):
        line = match.group()
        indices = re.search(r'data-stop-sequence="([0-9,]*)"', line)[1].split(',')
        xy = POINT_PATTERN.findall(re.search(r'\bd="([^"]+)"', line)[1])
        if len(xy) == len(indices):
            pairs.extend((net['nodes'][int(i)][1:3], list(map(float, t))) for i, t in zip(indices, xy))
    assert len(pairs) > 200
    xa, ya = [], []
    for axis, out in ((0, xa), (1, ya)):
        a, q = min(pairs, key=lambda pair: pair[0][axis])
        b, r = max(pairs, key=lambda pair: pair[0][axis])
        scale = (r[axis]-q[axis])/(b[axis]-a[axis])
        out.extend((scale, q[axis] - scale*a[axis]))
    project = lambda x, y: (xa[0]*x+xa[1], ya[0]*y+ya[1])
    assert max(hypot(s[0]-x, s[1]-y) for p, s in pairs for x, y in [project(*p)]) < .004

    def replace(match):
        line = match.group()
        index = int(re.search(r'data-line="(\d+)"', line)[1])
        commands, links = records[index]
        new_line = re.sub(r'\bd="[^"]+"', lambda _: f'd="{svg_path(commands, project)}"', line, count=1)
        access = ' '.join(f'M{x:.3f},{y:.3f} L{u:.3f},{v:.3f}' for a,b,c,d in links
                          for (x,y),(u,v) in [(project(a,b),project(c,d))])
        if access:
            new_line += f'<path d="{access}" class="platform-access" fill="none" stroke="#657872" stroke-width="1" stroke-dasharray="4,3"/>'
        return new_line

    updated, count = RAIL_PATTERN.subn(replace, source)
    assert count == len(records)
    return updated.replace('</desc>', ' Curves follow archived route corridors. Gray dashed links mark station-pin offsets.</desc>', 1)


def integrate_page(page, code):
    def patch(old, new):
        nonlocal page
        if page.count(old) != 1:
            raise ValueError(f'Topology integration point changed: {old[:100]}')
        page = page.replace(old, new, 1)

    # Remove embedded copies of the unchanged historical PDF and the static
    # capital export. All export controls now use the same visible curves.
    page = re.sub(r'<script id="capital-(?:svg|pdf)"[^>]*>.*?</script>', '', page, count=2, flags=re.S)
    patch("const capitalSVG29=JSON.parse($('capital-svg').textContent),capitalPDF29=$('capital-pdf').textContent.trim();", '')
    patch("function currentSVG(){if(net.city==='q0000')return capitalSVG29;", "function currentSVG(){")
    patch('function lineStyle(l){', code + '\nfunction lineStyle(l){')
    patch("trace([ids.map(i=>net.nodes[i].slice(1,3))]);g.globalAlpha=", "g.globalAlpha=")
    patch("g.setLineDash(st.dash);g.stroke()}g.setLineDash([]);g.globalAlpha=1;", "g.setLineDash(st.dash);drawTopologyTrack(net,li,ids)}g.setLineDash([]);g.globalAlpha=1;")
    patch("history.replaceState(null,'','#'+net.city);renderList();fit()", "history.replaceState(null,'','#'+net.city);renderList();fit();requestTopologyTracks(net)")
    begin = page.index('let li=null;d=9;for(let j=0;')
    end = page.index('if(li!==null)lineInfo(li)}', begin)
    page = page[:begin] + "const li=hitTopologyTrack(net,x,y);" + page[end:]
    patch("for(const l of net.lines){const ids=[...l.st],st=lineStyle(l);", "for(const [li,l] of net.lines.entries()){const ids=[...l.st],st=lineStyle(l);")
    patch("path([ids.map(i=>net.nodes[i].slice(1,3))],false)", "topologySVGTrack(net,li,ids,point)")
    patch("st.dash.join(',')+'\"/>'}for(let i=0;i<net.nodes.length;i++)", "st.dash.join(',')+'\"/>'+topologySVGAccess(net,li,point)}for(let i=0;i<net.nodes.length;i++)")
    first = page.index("if(net.city==='q0000'){const b=atob(window.ATLAS_CAPITAL_PDF29")
    last = page.index('const s=currentSVG(),win=', first)
    page = page[:first] + page[last:]
    patch("net.city==='q0000'?'SVG 为完整矢量地图；PDF 含全网、中心放大与全部线路索引。':'SVG 为完整矢量地图；PDF 将打开打印窗口，选择保存为 PDF。'",
          "'SVG 保留定位与曲线；PNG 为 6800 × 5000；PDF 可在打印窗口保存。'")
    patch('<button id="export-pdf">下载 PDF</button>', '<button id="export-png">下载 PNG</button><button id="export-pdf">打印 / PDF</button>')
    patch("function openExport(){cancelHold();points.clear();drag=null;held=true;const svg=currentSVG();",
          "async function openExport(){cancelHold();points.clear();drag=null;held=true;const network=net;await requestTopologyTracks(network);if(net!==network)return;const svg=currentSVG();")
    patch("$('export-svg').onclick=downloadSVG;", "$('export-svg').onclick=downloadSVG;$('export-png').onclick=downloadTopologyPNG;")
    patch("'Moling_'+net.city+'_Transit_Topology_v30.svg'", "'Moling_'+net.city+'_Terrain_Track_Topology.svg'")
    patch('<div id="summary"></div>', '<div id="summary"></div><p class="note" id="track-status" role="status"></p>')
    patch('架空交通规划。连线表示线路中相邻站的邻接，距离经同一比例变换。',
          '架空交通规划。轨道曲线沿同项目地形走廊，保留既有站序。灰色虚线示意站台与现有线路的偏移连接。')
    patch('SVG 或 PDF</div>', 'SVG、PNG 或 PDF</div>')
    patch("load(location.hash.slice(1)||'q0000');",
          "load(location.hash.slice(1)||'q0000');if(new URLSearchParams(location.search).has('export'))void openExport();")
    return page


def update_atlas_entry(page):
    start = page.index('function exportFile29(type){')
    end = page.index('function topologyPreview29(){', start)
    controls = """function openTopology29(exportPreview=false){
 const href=new URL('./topology-v30.html',document.baseURI);
 href.hash='q0000';
 if(exportPreview===true)href.searchParams.set('export','1');
 window.open(href,'_blank','noopener');
}
function exportFile29(type){
 if(type==='pdf'){openTopology29(true);return}
 const a=el27('a',{href:'./capital-metro-topology-v30.svg',download:'Moling_Jiankang_Terrain_Track_Topology.svg'});
 document.body.append(a);a.click();a.remove();
}
"""
    page = page[:start] + controls + page[end:]
    start = page.index('if(window.ATLAS_TOPOLOGY_SVG29){', page.index('function topologyPreview29(){'))
    end = page.index(';d.append(controls', start)
    page = page[:start] + "img.src='./capital-metro-topology-v30.svg'" + page[end:]
    return page.replace("pdf=el27('button',{},'下载矢量 PDF')", "pdf=el27('button',{},'打印 / PDF')", 1)


def publish_curved_topology(site):
    page_file = site / 'topology-v30.html'
    page = page_file.read_text()
    network_index = {entry['city']: entry for entry in json.loads(NETWORKS.search(page)[1])}
    graph_dir = site / 'terrain-track-alignments'
    graph_dir.mkdir(exist_ok=True)
    data = {}
    for name in CITY_PACKS:
        raw = (site / 'data' / name).read_text()
        by_city = json.loads(raw.split('=', 1)[1].rstrip().removesuffix(';'))
        for city_path, value in by_city.items():
            if city_path.startswith('c/') and city_path[2:-5] in network_index:
                data[city_path[2:-5]] = value
    if set(data) != set(network_index):
        raise ValueError('Missing terrain corridor source: ' + ', '.join(sorted(set(network_index)-set(data))))

    counts = {'networks': len(data), 'services': 0, 'quadratic_joins': 0, 'offset_links': 0}
    for city, net in network_index.items():
        native = json.loads(decompress(b64decode(data[city])))
        records = []
        for line in net['lines']:
            kind, index = line['raw']
            source = native[kind][index]
            assert source['n'] == line['n'], (city, line['n'], source['n'])
            stops = [tuple(net['nodes'][i][1:3]) for i in line['st']]
            commands, links = align_track(decode_track(source['q']), stops, line['ring'])
            records.append([[[round(v, 5) for v in c] for c in commands],
                            [[round(v, 5) for v in item] for item in links]])
            counts['quadratic_joins'] += sum(len(item) == 4 for item in commands)
            counts['offset_links'] += len(links)
        counts['services'] += len(records)
        (graph_dir / f'{city}.json').write_text(json.dumps(records, separators=(',', ':')))
        if city == 'q0000':
            for name in CAPITAL_SVGS:
                asset = site / name
                asset.write_text(annotate_capital_svg(asset.read_text(), net, records))

    code = (ROOT / 'enhancements' / 'topology-curves.js').read_text()
    page_file.write_text(integrate_page(page, code))
    for name in ('index.html', 'moling-atlas.html'):
        source = site / name
        source.write_text(update_atlas_entry(source.read_text()))
    print('Verified source corridors and generated shared curved topology', counts, flush=True)
