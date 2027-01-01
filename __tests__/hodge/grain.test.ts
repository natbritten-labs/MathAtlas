import { describe, expect, it, vi } from 'vitest';
import { ABOUT, CHOSEN, LABEL, OPENING, SAID, STILL } from '@/components/Hodge/Room/words';
import { combine, perpendicularity } from '@/lib/hodge/complex-structure';
import { hodgeDecomposition, implicitHeatStep, inner1, integrate, randomOneForm, seededRandom } from '@/lib/hodge/dec';
import { arrows, bandAround, blockAround, calmEnergy, calmFlows, stillPoints, Storm, wholeFlow, type CalmFlows } from '@/lib/hodge/grain';
import { energy, symmetricEigen } from '@/lib/hodge/harmonic';
import { eulerCharacteristic, type Mesh } from '@/lib/hodge/mesh';
import { bodyMesh, distanceTo, fineSkin, outward, shaped, unshaped, type Body } from '@/lib/hodge/sculpture';
import { AS_OF, formatDate, MAP_NODES } from '@/lib/hodge/status';

vi.setConfig({ testTimeout: 30_000 });

const at = (mesh: Mesh, v: number): [number, number, number] => [mesh.positions[3 * v], mesh.positions[3 * v + 1], mesh.positions[3 * v + 2]];
const made = [0, 1, 2, 3].map((g): { g: number; body: Body; calm: CalmFlows } => {
  const body = bodyMesh(g, g ? 13 : 3);
  return { g, body, calm: calmFlows(body)! };
});
const choice = (g: number, seed: number) => { const r = seededRandom(seed); return Array.from({ length: 2 * g }, () => 2 * r() - 1); };
function stormOn({ body: { mesh }, calm }: { body: Body; calm: CalmFlows }, kinds: ('whorl' | 'spring' | 'drain')[], seed = 4): Storm {
  const storm = new Storm(mesh, calm.stars), r = seededRandom(seed);
  for (let i = 0; i < 12; i++) storm.add({ kind: kinds[i % kinds.length], place: at(mesh, Math.floor(r() * mesh.vertexCount)), width: 0.3 + 0.2 * r(), strength: 1 });
  return storm;
}

describe('the sculpture', () => {
  it('has as many holes as asked for, and every point on its skin', () => {
    for (const { g, body: { mesh } } of made) {
      expect(eulerCharacteristic(mesh)).toBe(2 - 2 * g);
      for (let v = 0; v < mesh.vertexCount; v += 7) expect(Math.abs(distanceTo(g, at(mesh, v)))).toBeLessThan(1e-4);
    }
  });
  it('can be bent into shape and back', () => {
    const r = seededRandom(2);
    for (let g = 0; g < 4; g++) for (let i = 0; i < 50; i++) {
      const p: [number, number, number] = [4 * r() - 2, 3 * r() - 1.5, r() - 0.5];
      unshaped(g, shaped(g, p)).forEach((x, c) => expect(x).toBeCloseTo(p[c], 9));
    }
  });
  it('is cut so that hardly any weight has to be raised', () => {
    for (const { calm: { stars: { star1 } } } of made) {
      const mean = star1.reduce((a, b) => a + b, 0) / star1.length;
      expect(star1.filter((w) => w < 2e-4 * mean).length).toBeLessThan(star1.length / 500);
    }
  });
  it('is drawn on the same skin, with the outside facing out', () => {
    const { g, body } = made[2], { places, outwards, faces } = fineSkin(g, body);
    expect(faces.length).toBe(12 * body.mesh.faceCount);
    for (let f = 0; f < faces.length; f += 33 * 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [...places.subarray(3 * faces[f + k], 3 * faces[f + k] + 3)]);
      const u = b.map((x, i) => x - a[i]), w = c.map((x, i) => x - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      expect(n.reduce((s, x, i) => s + x * outwards[3 * faces[f] + i], 0)).toBeGreaterThan(0);
    }
  });
});

describe('calm flows', () => {
  it('number twice the holes: the rank of many random ones, against Euler’s count', () => {
    for (const { g, body: { mesh }, calm: { stars, each } } of made) {
      const r = seededRandom(9), many = Array.from({ length: 2 * g + 2 }, () => randomOneForm(mesh, r)), left = many.map((w) => hodgeDecomposition(mesh, stars, w).harmonic);
      const { values } = symmetricEigen(left.map((a) => left.map((b) => inner1(stars, a, b)))), whole = energy(stars, many[0]);
      const rank = values.filter((x) => x > 1e-8 * whole).length;
      expect(rank).toBe(2 - eulerCharacteristic(mesh));
      expect(rank).toBe(2 * g);
      expect(each.length).toBe(rank);
    }
  });
  it('have the amounts they are named by, and the energy of the table', () => {
    for (const { g, body: { mesh, loops }, calm } of made.slice(1)) {
      const c = choice(g, 3), w = combine(calm.each, c, mesh.edgeCount);
      loops.forEach((loop, i) => expect(integrate(w, loop)).toBeCloseTo(c[i], 8));
      expect(calmEnergy(calm.energy, c)).toBeCloseTo(energy(calm.stars, w), 8);
    }
  });
  it('stay calm when every stroke is turned by a right angle, and run backwards after two turns', () => {
    for (const { g, body: { mesh }, calm } of made.slice(1)) {
      const turn = (c: number[]) => calm.turn.map((row) => row.reduce((s, x, j) => s + x * c[j], 0));
      const c = choice(g, 5), once = turn(c), twice = turn(once);
      twice.forEach((x, i) => expect(Math.abs(x + c[i])).toBeLessThan(0.02));
      const p = perpendicularity(mesh, combine(calm.each, c, mesh.edgeCount), combine(calm.each, once, mesh.edgeCount))!;
      expect(p.meanAbsCos).toBeLessThan(0.08);
      expect(Math.abs(p.lengthRatio - 1)).toBeLessThan(0.02);
      expect(p.turn).toBeGreaterThan(0.98);
      expect(Math.abs(calmEnergy(calm.energy, once) / calmEnergy(calm.energy, c) - 1)).toBeLessThan(0.03);
    }
  });
  it('stand still at points that add up to 2 − 2g, none of them a spring, drain or whorl', () => {
    for (const { g, body: { mesh }, calm } of made.slice(1)) for (let seed = 1; seed < 7; seed++) {
      const points = stillPoints(mesh, combine(calm.each, choice(g, seed), mesh.edgeCount));
      expect(points.reduce((s, p) => s + p.turns, 0)).toBe(2 - 2 * g);
      expect(points.every((p) => p.at === 'vertex' && p.turns < 0)).toBe(true);
    }
  });
  it('are slow there', () => {
    const { g, body: { mesh }, calm } = made[2], outwards = new Float32Array(3 * mesh.vertexCount);
    for (let v = 0; v < mesh.vertexCount; v++) outwards.set(outward(g, at(mesh, v)), 3 * v);
    const w = combine(calm.each, [0.6, 0.55, -0.5, -0.55], mesh.edgeCount), a = arrows(mesh, w, outwards);
    const speed = Array.from({ length: mesh.vertexCount }, (_, v) => Math.hypot(a[3 * v], a[3 * v + 1], a[3 * v + 2])), usual = [...speed].sort((x, y) => x - y)[speed.length >> 1];
    for (const { id } of stillPoints(mesh, w)) expect(speed[id]).toBeLessThan(0.35 * usual);
  });
});

describe('the storm', () => {
  it('splits as the lesson splits it, and the energies add up', () => {
    for (const m of made) {
      const { g, body: { mesh }, calm } = m, c = choice(g, 6), storm = stormOn(m, ['whorl', 'spring', 'drain']), w = wholeFlow(calm, c, storm);
      const parts = hodgeDecomposition(mesh, calm.stars, w), ours = [storm.gradient(), storm.rotation(), combine(calm.each, c, mesh.edgeCount)], size = energy(calm.stars, w);
      [parts.exact, parts.coexact, parts.harmonic].forEach((part, i) => expect(energy(calm.stars, part.map((x, e) => x - ours[i][e]))).toBeLessThan(1e-10 * size));
      expect(ours.reduce((s, part) => s + energy(calm.stars, part), 0) / size).toBeCloseTo(1, 9);
    }
  });
  it('of springs and drains moves no amount and only adds energy, so the calm flow has the least', () => {
    for (const m of made.slice(1)) {
      const { g, body: { loops }, calm } = m, c = choice(g, 7), w = wholeFlow(calm, c, stormOn(m, ['spring', 'drain']));
      loops.forEach((loop, i) => expect(integrate(w, loop)).toBeCloseTo(c[i], 8));
      expect(energy(calm.stars, w)).toBeGreaterThan(calmEnergy(calm.energy, c));
    }
  });
  it('of whorls does disturb the amounts, until it has melted', () => {
    const m = made[2], { body: { loops }, calm } = m, c = choice(2, 8), storm = stormOn(m, ['whorl']);
    const off = () => Math.max(...loops.map((loop, i) => Math.abs(integrate(wholeFlow(calm, c, storm), loop) - c[i])));
    expect(off()).toBeGreaterThan(0.05);
    for (let i = 0; i < 30; i++) storm.smooth(2);
    expect(off()).toBeLessThan(1e-3);
  });
  it('melts by the heat equation of the lesson, and its energy only falls', () => {
    const m = made[2], { body: { mesh }, calm } = m, c = choice(2, 9), storm = stormOn(m, ['whorl', 'spring']), before = wholeFlow(calm, c, storm);
    storm.smooth(0.03, 1e-10);
    const after = wholeFlow(calm, c, storm), lesson = implicitHeatStep(mesh, calm.stars, before, 0.03);
    expect(energy(calm.stars, after.map((x, e) => x - lesson[e]))).toBeLessThan(1e-9 * energy(calm.stars, before));
    expect(energy(calm.stars, after)).toBeLessThan(energy(calm.stars, before));
  });
  it('leaves nothing on a ball', () => {
    const storm = stormOn(made[0], ['whorl', 'spring', 'drain']), { stars } = made[0].calm, size = energy(stars, wholeFlow(made[0].calm, [], storm));
    for (let i = 0; i < 20; i++) storm.smooth(2);
    expect(energy(stars, wholeFlow(made[0].calm, [], storm))).toBeLessThan(1e-6 * size);
  });
});

describe('the cells round the skin', () => {
  it('each take the nearest point of it', () => {
    const { g, body: { mesh } } = made[1], block = blockAround(mesh, 0.12, 0.2), { cells, corners, shares } = bandAround(mesh, block, 0.15);
    expect(cells.length).toBeGreaterThan(500);
    for (let n = 0; n < cells.length; n += 11) {
      const id = cells[n], q = [id % block.size[0], Math.floor(id / block.size[0]) % block.size[1], Math.floor(id / (block.size[0] * block.size[1]))].map((i, c) => block.from[c] + i * block.cell) as [number, number, number];
      const s = [0, 1, 2].map((k) => shares[3 * n + k]);
      expect(s[0] + s[1] + s[2]).toBeCloseTo(1, 5);
      expect(Math.min(...s)).toBeGreaterThan(-1e-6);
      const p = [0, 1, 2].map((c) => [0, 1, 2].reduce((sum, k) => sum + s[k] * mesh.positions[3 * corners[3 * n + k] + c], 0));
      expect(Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - Math.abs(distanceTo(g, q)))).toBeLessThan(0.05);
    }
  });
});

describe('the words', () => {
  const all = [LABEL, STILL, ...CHOSEN, ...Object.values(SAID), ...OPENING.map(([, line]) => line), ...ABOUT.flat()];
  it('give the state of the conjecture as the status page does', () => {
    expect(MAP_NODES.find((n) => n.id === 'hodge')?.status).toBe('open');
    const dated = all.filter((line) => line.includes('still open'));
    expect(dated.length).toBe(2);
    for (const line of dated) expect(line).toContain(formatDate(AS_OF, 'month'));
  });
  it('have no long dashes', () => { for (const line of all) expect(line).not.toMatch(/—/); });
  it('leave time to read each line', () => OPENING.slice(0, -1).forEach(([start, line], i) => expect(OPENING[i + 1][0] - start).toBeGreaterThan(line.split(' ').length / 4.6)));
});
