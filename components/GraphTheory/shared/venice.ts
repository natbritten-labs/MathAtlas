import { BRIDGE_NAMES, JUNCTIONS, STREETS } from '@/lib/graph-theory/data/venice';
import { unpackEdges, type Edge } from '@/lib/graph-theory/graph';

export interface City {
  n: number;
  /** Metres east and south, so that north is up on the screen. */
  x: Float32Array;
  y: Float32Array;
  edges: Edge[];
  metres: number[];
  bridge: boolean[];
  name: Map<number, string>;
}

let city: City | null = null;
/** The streets of Venice that can be walked, unpacked once. */
export function venice(): City {
  if (city) return city;
  const { n, edges, values } = unpackEdges(STREETS);
  const at = JUNCTIONS.split(' ').map((p) => p.split('.').map((v) => parseInt(v, 36)));
  const named = new Map(BRIDGE_NAMES.split(';').map((s) => [s.slice(0, s.indexOf(':')), s.slice(s.indexOf(':') + 1)]));
  const name = new Map<number, string>();
  edges.forEach(([a, b], k) => {
    const s = named.get(`${a.toString(36)}-${b.toString(36)}`);
    if (s) name.set(k, s);
  });
  return (city = { n, edges, name, x: Float32Array.from(at, (p) => p[0]), y: Float32Array.from(at, (p) => -p[1]), metres: values.map(([v]) => v >> 1), bridge: values.map(([v]) => (v & 1) === 1) });
}

/** The junction nearest a longitude and latitude. */
export function near({ n, x, y }: City, lon: number, lat: number): number {
  const [east, south] = [(lon - 12.313) * 78100, -(lat - 45.4265) * 111130];
  let best = 0;
  for (let v = 1; v < n; v++) if (Math.hypot(x[v] - east, y[v] - south) < Math.hypot(x[best] - east, y[best] - south)) best = v;
  return best;
}
