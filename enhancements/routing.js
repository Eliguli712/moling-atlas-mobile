/* Shortest path over declared station adjacency and explicit pedestrian links. */
function planTransitRoute31(catalog, origin, destination) {
  if (!catalog.nodes[origin] || !catalog.nodes[destination] || origin === destination) return null;
  const adjacency = catalog.nodes.map(() => []);
  function connect(a, b, service, kilometres) {
    if (!catalog.nodes[a] || !catalog.nodes[b] || a === b) return;
    adjacency[a].push({to: b, service, kilometres});
    adjacency[b].push({to: a, service, kilometres});
  }
  catalog.lines.forEach((line, service) => {
    const stops = line.st;
    const join = (a, b) => {
      const pa = catalog.nodes[a], pb = catalog.nodes[b];
      if (pa && pb) connect(a, b, service, Math.max(.000001, Math.hypot(pa[1] - pb[1], pa[2] - pb[2])));
    };
    for (let i = 1; i < stops.length; i++) join(stops[i - 1], stops[i]);
    if (line.ring && stops.length > 2) join(stops.at(-1), stops[0]);
  });
  for (const [a, b, metres] of catalog.passages || []) {
    if (Number.isFinite(metres) && metres > 0) connect(a, b, -1, metres / 1000);
  }

  const distances = new Float64Array(adjacency.length).fill(Infinity);
  const settled = new Uint8Array(adjacency.length), previous = [];
  distances[origin] = 0;
  for (;;) {
    let current = -1, best = Infinity;
    for (let i = 0; i < distances.length; i++) {
      if (!settled[i] && distances[i] < best) {
        current = i;
        best = distances[i];
      }
    }
    if (current < 0) return null;
    if (current === destination) break;
    settled[current] = 1;
    for (const edge of adjacency[current]) {
      const distance = best + edge.kilometres;
      if (distance < distances[edge.to]) {
        distances[edge.to] = distance;
        previous[edge.to] = {...edge, from: current};
      }
    }
  }
  const edges = [];
  for (let node = destination; node !== origin;) {
    const edge = previous[node];
    edges.push(edge);
    node = edge.from;
  }
  return {edges: edges.reverse(), kilometres: distances[destination]};
}
