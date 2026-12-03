import type { Edge } from '@/lib/linear-algebra/markov';
import { seededRng } from '@/lib/crypto/random';

/**
 * A deterministic force-directed layout (Fruchterman–Reingold) for the atlas graph: linked nodes pull
 * together, all nodes push apart, and the temperature cools to zero over a fixed number of rounds.
 * It starts from seeded positions, so every load draws the same picture. Each coordinate is stretched to fill [0, 1].
 */
export function forceLayout(n: number, edges: readonly Edge[], rounds = 360, seed = 71): { x: number; y: number }[] {
  if (n === 0) return [];
  const rng = seededRng(seed);
  const pos = Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    return { x: 0.5 + 0.35 * Math.cos(a) + 0.05 * (rng() - 0.5), y: 0.5 + 0.35 * Math.sin(a) + 0.05 * (rng() - 0.5) };
  });
  const k = Math.sqrt(1 / n);
  const pairs = edges.map((e) => [e.from, e.to] as const);
  for (let r = 0; r < rounds; r++) {
    const temp = 0.08 * (1 - r / rounds);
    const disp = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let dx = pos[i].x - pos[j].x;
        let dy = pos[i].y - pos[j].y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1e-9) {
          dx = 1e-3 * (i - j);
          dy = 1e-3;
          d2 = dx * dx + dy * dy;
        }
        const force = (k * k) / d2;
        disp[i].x += dx * force;
        disp[i].y += dy * force;
        disp[j].x -= dx * force;
        disp[j].y -= dy * force;
      }
    }
    for (const [a, b] of pairs) {
      const dx = pos[a].x - pos[b].x;
      const dy = pos[a].y - pos[b].y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      const force = d / k;
      disp[a].x -= dx * force;
      disp[a].y -= dy * force;
      disp[b].x += dx * force;
      disp[b].y += dy * force;
    }
    for (let i = 0; i < n; i++) {
      // A weak pull to the centre keeps loosely linked nodes on the page.
      disp[i].x += (0.5 - pos[i].x) * 0.6;
      disp[i].y += (0.5 - pos[i].y) * 0.6;
      const len = Math.hypot(disp[i].x, disp[i].y) || 1;
      const move = Math.min(len, temp);
      pos[i].x += (disp[i].x / len) * move;
      pos[i].y += (disp[i].y / len) * move;
    }
  }
  // Stretch each axis to fill [0, 1]: the canvas maps them to its own width and height.
  const xs = pos.map((p) => p.x);
  const ys = pos.map((p) => p.y);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const w = Math.max(Math.max(...xs) - x0, 1e-9);
  const h = Math.max(Math.max(...ys) - y0, 1e-9);
  return pos.map((p) => ({ x: (p.x - x0) / w, y: (p.y - y0) / h }));
}
