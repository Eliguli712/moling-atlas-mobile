const topologyTrackCache = new WeakMap();
const topologyTrackLoads = new WeakMap();

function requestTopologyTracks(network) {
  const status = $('track-status');
  if (topologyTrackCache.has(network)) {
    status.textContent = '地形走廊曲线已就绪';
    status.dataset.alignment = 'terrain';
    return Promise.resolve();
  }
  status.textContent = '正在加载沿地形布设的轨道';
  status.dataset.alignment = 'loading';
  let pending = topologyTrackLoads.get(network);
  if (!pending) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    pending = fetch('./terrain-track-alignments/' + encodeURIComponent(network.city) + '.json',
                    {signal:controller.signal})
      .then(response => {
        if (!response.ok) throw new Error('Track alignment HTTP ' + response.status);
        return response.json();
      })
      .then(records => {
        if (records.length !== network.lines.length) throw new Error('Rail alignment count mismatch');
        topologyTrackCache.set(network, records.map(([commands, access]) =>
          ({commands, access, path:null, hit:null})));
      })
      .finally(() => {
        clearTimeout(timeout);
        topologyTrackLoads.delete(network);
      });
    topologyTrackLoads.set(network,pending);
  }
  return pending.then(() => {
    if (net !== network) return;
    status.textContent = '地形走廊曲线已就绪';
    status.dataset.alignment = 'terrain';
    draw();
    if (window.parent !== window) window.parent.postMessage({type:'moling-topology-ready',terrain:true},'*');
  }).catch(() => {
    if (net !== network) return;
    status.textContent = '曲线暂不可用 · 已显示站序，可重新选择该城市再试';
    status.dataset.alignment = 'station-only';
    if (window.parent !== window) window.parent.postMessage({type:'moling-topology-ready',terrain:false},'*');
  });
}

function trackPath(commands, transform) {
  const encode = point => transform(point).map(value => value.toFixed(4)).join(',');
  return commands.map((item,index) => {
    if (item.length === 2) return (index ? 'L' : 'M') + encode(item);
    return 'Q' + encode(item.slice(0,2)) + ' ' + encode(item.slice(2));
  }).join(' ');
}

function drawTopologyTrack(network, index, stops) {
  const track = topologyTrackCache.get(network)?.[index];
  if (!track) {
    trace([stops.map(i => network.nodes[i].slice(1,3))]);
    g.stroke();
    return;
  }
  if (!track.path) track.path = new Path2D(trackPath(track.commands, p => p));
  g.save();
  const width = g.lineWidth, dash = g.getLineDash();
  g.translate(W/2-cx*scale, H/2-cy*scale);
  g.scale(scale,scale);
  g.lineWidth = width/scale;
  g.setLineDash(dash.map(length => length/scale));
  g.stroke(track.path);
  if (track.access.length) {
    g.setLineDash([3/scale,2/scale]);
    g.lineWidth = .9/scale;
    g.strokeStyle = '#657872';
    g.beginPath();
    for (const [x,y,u,v] of track.access) {
      g.moveTo(x,y);
      g.lineTo(u,v);
    }
    g.stroke();
  }
  g.restore();
}

function sampleTrack(commands) {
  const points = [commands[0]];
  let start = commands[0];
  for (const item of commands.slice(1)) {
    if (item.length === 2) {
      points.push(item);
      start = item;
      continue;
    }
    const [x,y,u,v] = item;
    for (const t of [.25,.5,.75,1]) {
      const a = (1-t)**2, b = 2*t*(1-t), c = t*t;
      points.push([a*start[0]+b*x+c*u,a*start[1]+b*y+c*v]);
    }
    start = [u,v];
  }
  return points;
}

function hitTopologyTrack(network,x,y) {
  const target = [cx+(x-W/2)/scale,cy+(y-H/2)/scale], available = topologyTrackCache.get(network);
  let best = null, distance = 9/scale;
  for (let i = 0; i < network.lines.length; i++) {
    if (!visibleLine(i)) continue;
    const track = available?.[i], line = network.lines[i];
    let points;
    if (track) points = track.hit ??= sampleTrack(track.commands);
    else {
      points = line.st.map(id => network.nodes[id].slice(1,3));
      if (line.ring && points.length) points.push(points[0]);
    }
    for (let k = 1; k < points.length; k++) {
      const [a,b] = points[k-1], [c,d] = points[k], [p,q] = target;
      if (p < Math.min(a,c)-distance || p > Math.max(a,c)+distance ||
          q < Math.min(b,d)-distance || q > Math.max(b,d)+distance) continue;
      const dx = c-a, dy = d-b;
      const t = Math.max(0,Math.min(1,((p-a)*dx+(q-b)*dy)/(dx*dx+dy*dy||1)));
      const candidate = Math.hypot(a+t*dx-p,b+t*dy-q);
      if (candidate < distance) {
        distance = candidate;
        best = i;
      }
    }
  }
  return best;
}

function topologySVGTrack(network,index,ids,point) {
  const track = topologyTrackCache.get(network)?.[index];
  return trackPath(track?.commands || ids.map(id => network.nodes[id].slice(1,3)), point);
}

function topologySVGAccess(network,index,point) {
  const access = topologyTrackCache.get(network)?.[index]?.access;
  if (!access?.length) return '';
  const d = access.map(([x,y,u,v]) =>
    'M'+point([x,y]).map(v => v.toFixed(3)).join(',')+' L'+point([u,v]).map(v => v.toFixed(3)).join(',')).join(' ');
  return '<path d="'+d+'" fill="none" stroke="#657872" stroke-width="1" stroke-dasharray="4,3" class="platform-access"/>';
}

async function downloadTopologyPNG() {
  const button = $('export-png'), network = net;
  button.disabled = true;
  const source = URL.createObjectURL(new Blob([currentSVG()],{type:'image/svg+xml;charset=utf-8'}));
  try {
    const bitmap = new Image();
    bitmap.src = source;
    await bitmap.decode();
    const out = document.createElement('canvas');
    out.width = bitmap.naturalWidth;
    out.height = bitmap.naturalHeight;
    const context = out.getContext('2d');
    if (!context) throw new Error('PNG canvas unavailable');
    context.drawImage(bitmap,0,0);
    const blob = await new Promise(resolve => out.toBlob(resolve,'image/png'));
    if (!blob || blob.size < 1000) throw new Error('PNG canvas limit');
    saveFile(blob,'Moling_'+network.city+'_Terrain_Track_Topology.png','image/png');
    out.width = out.height = 1;
  } catch {
    $('export-note').textContent = '此设备无法生成全尺寸 PNG；SVG 和打印 PDF 仍可下载。';
  } finally {
    URL.revokeObjectURL(source);
    button.disabled = false;
  }
}
