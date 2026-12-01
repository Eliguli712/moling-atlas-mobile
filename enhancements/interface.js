/* Added inside the pinned Atlas renderer's closure by scripts/mirror_public.py. */
const OCEAN31 = {longitude: 154, standard: Math.cos(Math.PI / 6), radius: 6371.00718};
const wrap31 = radians => Math.atan2(Math.sin(radians), Math.cos(radians));

function oceanXY31(relative, latitude) {
  const sin = Math.sin(Math.max(-90, Math.min(90, latitude)) * RAD);
  const q = (1 - P.E2) * (sin / (1 - P.E2 * sin * sin) - Math.log((1 - E * sin) / (1 + E * sin)) / (2 * E));
  return [OCEAN31.radius * OCEAN31.standard * relative, OCEAN31.radius * q / (P.QP * OCEAN31.standard)];
}

function oceanProject31(lon, lat) {
  return oceanXY31(wrap31((lon - OCEAN31.longitude) * RAD), lat);
}

function oceanInverse31(x, y) {
  const lon = wrap31(x / (OCEAN31.radius * OCEAN31.standard) + OCEAN31.longitude * RAD) / RAD;
  const target = Math.max(-P.QP, Math.min(P.QP, y * P.QP * OCEAN31.standard / OCEAN31.radius));
  let sin = target / P.QP;
  for (let i = 0; i < 5; i++) {
    const denominator = 1 - P.E2 * sin * sin;
    const q = (1 - P.E2) * (sin / denominator - Math.log((1 - E * sin) / (1 + E * sin)) / (2 * E));
    sin = Math.max(-1, Math.min(1, sin - (q - target) * denominator ** 2 / (2 * (1 - P.E2))));
  }
  return [lon, Math.asin(sin) / RAD];
}

function showOcean31() {
  closeCity();
  VIEW = 'plane';
  PROJ = 'cea';
  const [x, y] = oceanXY31(Math.PI, 90);
  view = {cx: 0, cy: 0, s: .94 * Math.min(W / (2 * x), H / (2 * y))};
  syncUI();
  legend();
  draw();
}

function drawOceanRaster31(img, meta) {
  const [worldRight] = oceanXY31(Math.PI, 0);
  const period = 2 * worldRight;
  const x = oceanProject31(meta.lon0, 0)[0];
  const span = meta.W * meta.DL * RAD * OCEAN31.radius * OCEAN31.standard;
  const rows = Math.min(240, Math.max(50, Math.ceil(H / 4)));
  for (let i = 0; i < rows; i++) {
    const rowA = meta.H * i / rows, rowB = meta.H * (i + 1) / rows;
    const top = toScr(0, oceanXY31(0, meta.lat0 - rowA * meta.DL)[1])[1];
    const bottom = toScr(0, oceanXY31(0, meta.lat0 - rowB * meta.DL)[1])[1];
    if (bottom < 0 || top > H) continue;
    for (const shift of [-period, 0, period]) {
      const left = toScr(x + shift, 0)[0], width = span * view.s;
      if (left > W || left + width < 0) continue;
      ctx.drawImage(img, 0, img.height * i / rows, img.width, img.height / rows, left, top, width, bottom - top + .04);
    }
  }
}

let flight31 = 0;
function stopFlight31() {
  if (!flight31) return;
  cancelAnimationFrame(flight31);
  flight31 = 0;
  $('flight-jk31').setAttribute('aria-pressed', 'false');
}
function flyCapital31() {
  stopFlight31();
  closeCity();
  window.__atlasMobile?.close(false);
  if (VIEW !== 'globe') {
    VIEW = 'globe';
    GP = 'ortho';
    gv = {lon: 75, lat: 24, k: .98};
  }
  syncUI();
  const start = {...gv}, end = {lon: 119.011, lat: 31.925, k: 92};
  const smooth = x => x * x * (3 - 2 * x);
  const deltaLon = wrap31((end.lon - start.lon) * RAD) / RAD;
  const finish = () => {
    flight31 = 0;
    $('flight-jk31').setAttribute('aria-pressed', 'false');
    for (const key of ['city2', 'metro', 'lrt']) {
      LY[key] = 1;
      const toggle = document.querySelector('input[data-k="' + key + '"]');
      if (toggle) toggle.checked = true;
    }
    lz('l_city.json');
    gv = end;
    draw();
  };
  if (reduce()) return finish();
  $('flight-jk31').setAttribute('aria-pressed', 'true');
  const begin = performance.now();
  function frame(time) {
    const t = Math.max(0, Math.min(1, (time - begin) / 2200));
    if (t === 1) return finish();
    const move = smooth(Math.min(1, t / .72)), zoom = smooth(Math.max(0, (t - .16) / .84));
    gv = {lon: start.lon + deltaLon * move, lat: start.lat + (end.lat - start.lat) * move, k: start.k * (end.k / start.k) ** zoom};
    busy();
    draw();
    flight31 = requestAnimationFrame(frame);
  }
  flight31 = requestAnimationFrame(frame);
}

function bindMapHold31() {
  let hold = null;
  let active = null;
  function cancel() {
    if (hold) clearTimeout(hold.timer);
    hold = null;
  }
  cv.addEventListener('pointerdown', event => {
    stopFlight31();
    if (hold || active !== null || PT.size || !event.isPrimary || event.button !== 0) return cancel();
    const {pointerId, clientX, clientY} = event;
    hold = {pointerId, clientX, clientY, timer: setTimeout(() => {
      if (!hold || PT.size !== 1 || PICK || drag?.ov >= 0) return cancel();
      const [px, py] = rel(clientX, clientY), point = scrToLL(px, py);
      cancel();
      if (!point) return;
      active = pointerId;
      releasePtr(pointerId);
      drag = null;
      moved = true;
      cv.classList.remove('drag');
      tip.hidden = true;
      if (VIEW === 'globe') {
        animG({lon: point[0], lat: point[1], k: Math.min(3000, gv.k * 2.5)}, true);
      } else {
        const [cx, cy] = pf(...point), target = {cx, cy, s: Math.min(400, view.s * 2.5)};
        if (reduce()) {view = target; draw();}
        else animate(target);
      }
    }, 550)};
  }, true);
  cv.addEventListener('pointermove', event => {
    if (hold?.pointerId === event.pointerId && Math.hypot(event.clientX - hold.clientX, event.clientY - hold.clientY) > 8) cancel();
    if (active === event.pointerId) event.stopImmediatePropagation();
  }, true);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    cv.addEventListener(type, event => {
      if (hold?.pointerId === event.pointerId) cancel();
      if (active !== event.pointerId) return;
      active = null;
      event.stopImmediatePropagation();
    }, true);
  }
  cv.addEventListener('contextmenu', event => {
    if (hold || active !== null) event.preventDefault();
  });
  cv.addEventListener('wheel', stopFlight31, {passive: true});
}

function showAdministration31() {
  const regions = [
    ['qi', '南齐'], ['Toba Wei', '北魏'], ['Eastern Roman Empire', '东罗马'],
  ];
  for (const pol of new Set(ADMIN29.units.map(unit => unit.pol))) {
    if (pol && !regions.some(row => row[0] === pol)) {
      const state = P5.find(s => s.en === pol);
      if (state) regions.push([pol, state.zh]);
    }
  }
  side.replaceChildren(el27('h2', {}, '行政分区'),
    el27('p', {class: 'note'}, '选择行政区查看原图区划、下级单位和已记录的治所。边界为历史背景下的重建。'));
  for (const [key, label] of regions) {
    const panel = adminPanel29(key, label + ' · 行政区和下级单位');
    if (panel) side.append(panel);
  }
  document.body.classList.add('side-open27');
  window.__atlasMobile?.open('info');
}

let routes31 = null;
function showRoute31(t, start = null, finish = null) {
  const city = CM.J;
  if (!t?.nodes.length) return;
  const dialog = dialog27('规划两站之间的交通路径');
  dialog.classList.add('route-dialog31');
  dialog.append(el27('p', {}, '在本城架空轨道网内选择两站。按相邻站直线距离和明确登记的步行接驳长度估算，未加候车或换乘时间。'));
  const list = el27('div', {class: 'route-fields31'});
  const sorted = t.nodes.map((node, id) => ({node, id}))
    .sort((a, b) => a.node[0].localeCompare(b.node[0], 'zh-CN') || a.id - b.id);
  const fields = ['起点站', '终点站'].map((label, i) => {
    const select = el27('select', {'aria-label': label});
    select.append(el27('option', {value: ''}, '选择' + label));
    for (const {node, id} of sorted) select.append(el27('option', {value: String(id)}, node[0] + ' · #' + id));
    const id = i ? finish : start;
    if (id !== null) select.value = String(id);
    const wrapper = el27('label', {}, label);
    wrapper.append(select);
    list.append(wrapper);
    return select;
  });
  const result = el27('div', {role: 'status', 'aria-live': 'polite'});
  const plan = el27('button', {class: 'btn', type: 'button'}, '规划路径');
  plan.onclick = () => {
    if (fields.some(field => field.value === '') || fields[0].value === fields[1].value) {
      result.textContent = '请选择两个不同的车站。';
      return;
    }
    const ids = fields.map(field => Number(field.value));
    const route = planTransitRoute31(t, ...ids);
    if (!route) {
      result.textContent = '既有模型中没有连接所选两站的路径。';
      return;
    }
    routes31 = {city, route, start: ids[0], finish: ids[1]};
    const segments = [];
    for (const edge of route.edges) {
      const last = segments.at(-1);
      if (last?.service === edge.service) last.to = edge.to;
      else segments.push({...edge});
    }
    const steps = el27('ol', {});
    for (const {service, from, to} of segments) {
      const name = service < 0 ? '步行接驳' : t.lines[service].n;
      steps.append(el27('li', {}, name + ' · ' + t.nodes[from][0] + ' → ' + t.nodes[to][0]));
    }
    const locate = el27('button', {type: 'button', class: 'btn'}, '在城市地图中显示');
    locate.onclick = () => {
      dialog.close();
      const points = route.edges.flatMap(edge => [t.nodes[edge.from].slice(1, 3), t.nodes[edge.to].slice(1, 3)]);
      const xs = points.map(point => point[0]), ys = points.map(point => point[1]), margin = .1;
      CM.tab = 'network';
      CM.tracks.metro = CM.tracks.lrt = CM.tracks.airport = true;
      cTabs();
      cLegend();
      finalFit([Math.min(...xs) - margin, Math.min(...ys) - margin, Math.max(...xs) + margin, Math.max(...ys) + margin]);
      creq();
    };
    result.replaceChildren(el27('p', {}, route.kilometres.toFixed(2) + ' km · ' + route.edges.length + ' 段'), steps, locate);
    creq();
  };
  dialog.append(list, plan, result);
}

function renderRoute31(g, city, tab) {
  if (!routes31 || routes31.city !== city || tab === 'schem') return;
  const t = t27Catalog(city), {edges} = routes31.route;
  const points = [t.nodes[edges[0].from], ...edges.map(edge => t.nodes[edge.to])];
  const px = n => (n[1] - CM.v.cx) * CM.v.s + CM.W / 2;
  const py = n => (n[2] - CM.v.cy) * CM.v.s + CM.H / 2;
  g.save();
  g.setTransform(CM.dpr, 0, 0, CM.dpr, 0, 0);
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  points.forEach((n, i) => i ? g.lineTo(px(n), py(n)) : g.moveTo(px(n), py(n)));
  g.strokeStyle = '#fff7de'; g.lineWidth = 7; g.stroke();
  g.strokeStyle = '#a33f18'; g.lineWidth = 3; g.stroke();
  for (const [i, endpoint] of [[0, 'A'], [points.length - 1, 'B']]) {
    const n = points[i], x = px(n), y = py(n);
    g.beginPath();
    g.arc(x, y, 8, 0, Math.PI * 2);
    g.fillStyle = '#a33f18'; g.fill();
    g.fillStyle = '#ffffff'; g.font = 'bold 10px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(endpoint, x, y);
  }
  g.restore();
}

const trafficFile31 = 'https://liveorca.com/downloads/moling-atlas/capital-traffic-equivalent-v30.';
const formats31 = [['pdf', '矢量 PDF'], ['svg', '原始 SVG'], ['png', '原尺寸 PNG'], ['jpg', '原尺寸 JPEG']];
function trafficDownloads31() {
  const nav = el27('nav', {class: 'traffic-downloads31', 'aria-label': '建康交通图下载格式'});
  for (const [extension, label] of formats31) {
    const a = el27('a', {href: trafficFile31 + extension, download: '', target: '_blank', rel: 'noopener'}, label);
    a.addEventListener('click', async event => {
      if (location.protocol === 'file:') return;
      event.preventDefault();
      try {
        const response = await fetch(a.href);
        if (!response.ok) throw new Error('File unavailable');
        const data = new Uint8Array(await response.arrayBuffer());
        download27(data, 'capital-traffic-equivalent-v30.' + extension, response.headers.get('Content-Type') || 'application/octet-stream');
      } catch {
        window.open(a.href, '_blank', 'noopener');
      }
    });
    nav.append(a);
  }
  return nav;
}

function installAtlas31() {
  PROJ = 'cea';
  const select = $('proj'), option = el27('option', {value: 'cea'}, '海洋居中 · 矩形等积');
  select.prepend(option);
  const previousProjection = setProj;
  setProj = function(projection) {
    stopFlight31();
    return previousProjection(projection);
  };
  const globeButton = el27('button', {type: 'button', class: 'v18', id: 'flight-jk31', 'aria-pressed': 'false'}, '飞往建康');
  globeButton.onclick = flyCapital31;
  const oceanButton = el27('button', {type: 'button', class: 'v18', id: 'ocean-map31'}, '海洋等积图');
  oceanButton.onclick = () => {stopFlight31(); showOcean31();};
  const adminButton = el27('button', {type: 'button', class: 'v18', id: 'admin-open31'}, '行政分区');
  adminButton.onclick = showAdministration31;
  $('sphere20').after(globeButton, oceanButton, adminButton);
  $('vplane').onclick = oceanButton.onclick;
  select.onchange = e => e.target.value === 'cea' ? oceanButton.onclick() : setProj(e.target.value);
  bindMapHold31();

  const legend = cLegend;
  cLegend = function() {
    legend();
    const t = t27Catalog(CM.J);
    if (!t) return;
    const b = el27('button', {type: 'button', class: 'btn', id: 'open-route31'}, '两站路径规划');
    b.onclick = () => showRoute31(t);
    $('cleg').prepend(b);
  };
  const drawCity = drawGeo;
  drawGeo = function(g, J, tab) {
    drawCity(g, J, tab);
    renderRoute31(g, J, tab);
  };
  const showStation = t27ShowStation;
  t27ShowStation = function(id, focus) {
    const shown = showStation(id, focus);
    if (!shown) return shown;
    const t = t27Catalog(CM.J), panel = $('transit-station27');
    const route = el27('button', {type: 'button', class: 'btn'}, '从本站规划');
    route.onclick = () => showRoute31(t, id);
    const end = el27('button', {type: 'button', class: 'btn'}, '将本站设为终点');
    end.onclick = () => showRoute31(t, null, id);
    const controls = el27('div', {class: 'route-fields31'});
    controls.append(route, end);
    panel.querySelector('.t27-head').after(controls);
    return shown;
  };

  const topology = document.querySelector('.topology-content30');
  topology?.append(trafficDownloads31());
  const preview = topologyPreview29;
  topologyPreview29 = function() {
    preview();
    const options = [...document.querySelectorAll('dialog[open] .export-controls29')].at(-1);
    options?.append(trafficDownloads31());
  };
  const dock = document.querySelector('.topology27');
  const dl = dock?.querySelector('[data-final-html]');
  if (dl && location.protocol !== 'file:') {
    const current = el27('a', {href: './moling-atlas.html', download: ''}, '下载当前交互 HTML');
    dl.before(current);
    dl.textContent = '下载 v30 基础离线包';
  }
  const style = el27('style');
  style.textContent = '.traffic-downloads31,.route-fields31{display:flex;gap:6px 10px;flex-wrap:wrap;padding:6px 0}.traffic-downloads31 a{font-size:12px}.route-fields31 label{display:grid;gap:4px;flex:1;min-width:min(180px,100%)}.route-fields31 select{max-width:100%;padding:6px}.route-dialog31 [role=status]{line-height:1.5}.route-dialog31 button{margin:4px 0}#views18 #flight-jk31{font-weight:700}';
  document.head.append(style);
  document.body.dataset.atlasRelease = 'v30-r4';
  draw();
}
