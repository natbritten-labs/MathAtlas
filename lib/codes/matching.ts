/**
 * Minimum-weight perfect matching on a complete graph of n points (n even), by Edmonds' blossom algorithm
 * with dual variables, in O(n³). Surface-code decoding uses it to pair up the alarms as cheaply as
 * possible. The tests compare it with brute force.
 *
 * `weight(i, j)` must be a non-negative integer; a small one, since the algorithm doubles it.
 */
export function minimumMatching(n: number, weight: (i: number, j: number) => number): number[] {
  if (n === 0) return [];
  if (n % 2) throw new Error('an odd number of points cannot be paired');
  // Solve the maximum-weight problem on (big − weight), which forces every point to be matched.
  let top = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) top = Math.max(top, weight(i, j));
  const big = (top + 1) * n;
  const size = 2 * n + 1;
  const eu = new Int32Array(size * size);
  const ev = new Int32Array(size * size);
  const ew = new Float64Array(size * size);
  const id = (a: number, b: number) => a * size + b;
  for (let u = 1; u < size; u++) for (let v = 1; v < size; v++) {
    eu[id(u, v)] = u;
    ev[id(u, v)] = v;
    if (u <= n && v <= n && u !== v) ew[id(u, v)] = 2 * (big - weight(u - 1, v - 1));
  }
  const label = new Float64Array(size);
  const match = new Int32Array(size);
  const slack = new Int32Array(size);
  const st = new Int32Array(size);
  const parent = new Int32Array(size);
  const from = new Int32Array(size * size);
  const S = new Int32Array(size);
  const seen = new Int32Array(size);
  const flower: number[][] = Array.from({ length: size }, () => []);
  let count = n;
  let queue: number[] = [];
  let stamp = 0;

  const gap = (e: number) => label[eu[e]] + label[ev[e]] - ew[id(eu[e], ev[e])];
  const updateSlack = (u: number, x: number) => {
    if (!slack[x] || gap(id(u, x)) < gap(id(slack[x], x))) slack[x] = u;
  };
  const setSlack = (x: number) => {
    slack[x] = 0;
    for (let u = 1; u <= n; u++) if (ew[id(u, x)] > 0 && st[u] !== x && S[st[u]] === 0) updateSlack(u, x);
  };
  const push = (x: number) => {
    if (x <= n) queue.push(x);
    else flower[x].forEach(push);
  };
  const setSt = (x: number, b: number) => {
    st[x] = b;
    if (x > n) flower[x].forEach((y) => setSt(y, b));
  };
  const positionIn = (b: number, xr: number) => {
    const pr = flower[b].indexOf(xr);
    if (pr % 2 === 0) return pr;
    flower[b] = [flower[b][0], ...flower[b].slice(1).reverse()];
    return flower[b].length - pr;
  };
  const setMatch = (u: number, v: number) => {
    const e = id(u, v);
    match[u] = ev[e];
    if (u <= n) return;
    const xr = from[id(u, eu[e])];
    const pr = positionIn(u, xr);
    for (let i = 0; i < pr; i++) setMatch(flower[u][i], flower[u][i ^ 1]);
    setMatch(xr, v);
    flower[u] = [...flower[u].slice(pr), ...flower[u].slice(0, pr)];
  };
  const augment = (a: number, b: number) => {
    let u = a;
    let v = b;
    for (;;) {
      const next = st[match[u]];
      setMatch(u, v);
      if (!next) return;
      setMatch(next, st[parent[next]]);
      u = st[parent[next]];
      v = next;
    }
  };
  const ancestor = (a: number, b: number) => {
    let u = a;
    let v = b;
    for (++stamp; u || v; [u, v] = [v, u]) {
      if (u === 0) continue;
      if (seen[u] === stamp) return u;
      seen[u] = stamp;
      u = st[match[u]];
      if (u) u = st[parent[u]];
    }
    return 0;
  };
  const addBlossom = (u: number, lca: number, v: number) => {
    let b = n + 1;
    while (b <= count && st[b]) b++;
    if (b > count) count++;
    label[b] = 0;
    S[b] = 0;
    match[b] = match[lca];
    flower[b] = [lca];
    for (let x = u; x !== lca; ) {
      const y = st[match[x]];
      flower[b].push(x, y);
      push(y);
      x = st[parent[y]];
    }
    flower[b] = [flower[b][0], ...flower[b].slice(1).reverse()];
    for (let x = v; x !== lca; ) {
      const y = st[match[x]];
      flower[b].push(x, y);
      push(y);
      x = st[parent[y]];
    }
    setSt(b, b);
    for (let x = 1; x <= count; x++) ew[id(b, x)] = ew[id(x, b)] = 0;
    for (let x = 1; x <= n; x++) from[id(b, x)] = 0;
    for (const xs of flower[b]) {
      for (let x = 1; x <= count; x++)
        if (ew[id(b, x)] === 0 || gap(id(xs, x)) < gap(id(b, x))) {
          for (const [p, q] of [[id(b, x), id(xs, x)], [id(x, b), id(x, xs)]]) {
            eu[p] = eu[q];
            ev[p] = ev[q];
            ew[p] = ew[q];
          }
        }
      for (let x = 1; x <= n; x++) if (from[id(xs, x)]) from[id(b, x)] = xs;
    }
    setSlack(b);
  };
  const expand = (b: number) => {
    flower[b].forEach((x) => setSt(x, x));
    const xr = from[id(b, eu[id(b, parent[b])])];
    const pr = positionIn(b, xr);
    for (let i = 0; i < pr; i += 2) {
      const xs = flower[b][i];
      const xns = flower[b][i + 1];
      parent[xs] = eu[id(xns, xs)];
      S[xs] = 1;
      S[xns] = 0;
      slack[xs] = 0;
      setSlack(xns);
      push(xns);
    }
    S[xr] = 1;
    parent[xr] = parent[b];
    for (let i = pr + 1; i < flower[b].length; i++) {
      S[flower[b][i]] = -1;
      setSlack(flower[b][i]);
    }
    st[b] = 0;
  };
  const found = (e: number) => {
    const u = st[eu[e]];
    const v = st[ev[e]];
    if (S[v] === -1) {
      parent[v] = eu[e];
      S[v] = 1;
      const nu = st[match[v]];
      slack[v] = slack[nu] = 0;
      S[nu] = 0;
      push(nu);
    } else if (S[v] === 0) {
      const lca = ancestor(u, v);
      if (!lca) {
        augment(u, v);
        augment(v, u);
        return true;
      }
      addBlossom(u, lca, v);
    }
    return false;
  };
  const phase = () => {
    S.fill(-1, 0, count + 1);
    slack.fill(0, 0, count + 1);
    queue = [];
    for (let x = 1; x <= count; x++) if (st[x] === x && !match[x]) {
      parent[x] = 0;
      S[x] = 0;
      push(x);
    }
    if (!queue.length) return false;
    for (;;) {
      while (queue.length) {
        const u = queue.shift()!;
        if (S[st[u]] === 1) continue;
        for (let v = 1; v <= n; v++)
          if (ew[id(u, v)] > 0 && st[u] !== st[v]) {
            if (gap(id(u, v)) === 0) {
              if (found(id(u, v))) return true;
            } else updateSlack(u, st[v]);
          }
      }
      let d = Infinity;
      for (let b = n + 1; b <= count; b++) if (st[b] === b && S[b] === 1) d = Math.min(d, label[b] / 2);
      for (let x = 1; x <= count; x++)
        if (st[x] === x && slack[x]) {
          const g = gap(id(slack[x], x));
          if (S[x] === -1) d = Math.min(d, g);
          else if (S[x] === 0) d = Math.min(d, g / 2);
        }
      for (let u = 1; u <= n; u++) {
        if (S[st[u]] === 0) {
          if (label[u] <= d) return false;
          label[u] -= d;
        } else if (S[st[u]] === 1) label[u] += d;
      }
      for (let b = n + 1; b <= count; b++) if (st[b] === b) {
        if (S[b] === 0) label[b] += 2 * d;
        else if (S[b] === 1) label[b] -= 2 * d;
      }
      queue = [];
      for (let x = 1; x <= count; x++)
        if (st[x] === x && slack[x] && st[slack[x]] !== x && gap(id(slack[x], x)) === 0) if (found(id(slack[x], x))) return true;
      for (let b = n + 1; b <= count; b++) if (st[b] === b && S[b] === 1 && label[b] === 0) expand(b);
    }
  };

  let most = 0;
  for (let u = 0; u <= n; u++) {
    st[u] = u;
    for (let v = 1; v <= n; v++) {
      from[id(u, v)] = u === v ? u : 0;
      if (u) most = Math.max(most, ew[id(u, v)]);
    }
  }
  for (let u = 1; u <= n; u++) label[u] = most / 2;
  while (phase());
  return Array.from({ length: n }, (_, i) => match[i + 1] - 1);
}
