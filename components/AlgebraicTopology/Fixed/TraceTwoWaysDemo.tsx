'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { complexOf, SMALL } from '@/lib/algebraic-topology/simplicial';
import { imageOf, symmetries, traces } from '@/lib/algebraic-topology/traces';
import { arrow, Callout, disc, INK, Key, label, Legend, line, plural, signed, Stage } from '../shared/kit';

const SPACES = [
  { id: 'torus', name: 'Torus, 7 corners', facets: SMALL.torus },
  { id: 'projective', name: 'Projective plane, 6 corners', facets: SMALL.projective },
  { id: 'sphere', name: 'Ball, 4 corners', facets: SMALL.sphere },
] as const;
const isMap = (c: ReturnType<typeof complexOf>, f: readonly number[]) => c.simplices.every((list) => list.every((s) => {
  const to = [...new Set(s.map((v) => f[v]))].sort((a, b) => a - b);
  return c.index[to.length - 1].has(to.join());
}));
/** A map of a small complex to itself: its traces on cells and on homology give the same alternating sum. */
export function TraceTwoWaysDemo() {
  const [id, setId] = useState<(typeof SPACES)[number]['id']>('torus');
  const space = SPACES.find((s) => s.id === id)!;
  const c = useMemo(() => complexOf(space.facets), [space]);
  const all = useMemo(() => symmetries(space.facets), [space]);
  const [own, setOwn] = useState<{ of: string; f: number[] } | null>(null);
  const [pick, setPick] = useState(4);
  const n = c.sizes[0];
  const f = own?.of === id ? own.f : all[pick % all.length];
  const [held, setHeld] = useState<number | null>(null);
  const good = isMap(c, f);
  const t = useMemo(() => (good ? traces(c, f) : null), [c, f, good]);
  const stays = c.simplices.map((list, k) => list.map((_, i) => { const [to, s] = imageOf(c, f, k, i); return to === i ? s : 0; }));
  const spots = (w: number, h: number) => Array.from({ length: n }, (_, v): [number, number] => {
    const a = (2 * Math.PI * v) / n - Math.PI / 2;
    const r = Math.min(w, h) / 2 - 44;
    return [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)];
  });
  const tap = (v: number) => {
    if (held === null) return setHeld(v);
    setOwn({ of: id, f: f.map((x, i) => (i === held ? v : x)) });
    setHeld(null);
  };
  const load = (k: number) => {
    setOwn(null);
    setHeld(null);
    setPick(k);
  };
  const row = (v: number[] | undefined) => v?.map((x) => signed(x)).join(' ') ?? '';
  return (
    <DemoFrame>
      <Stage
        label={`Corners ${f.map((x, v) => `${v + 1} to ${x + 1}`).join(', ')}. Number keys choose a corner and then its image.`}
        height={(w) => Math.min(470, Math.max(320, w * 0.62))}
        draw={(ctx, w, h) => {
          const p = spots(w, h);
          c.simplices[2].forEach((s, i) => {
            if (!stays[2][i]) return;
            ctx.fillStyle = stays[2][i] > 0 ? 'rgba(45, 212, 191, 0.4)' : 'rgba(251, 146, 60, 0.4)';
            ctx.beginPath();
            s.forEach((v, k) => (k ? ctx.lineTo(...p[v]) : ctx.moveTo(...p[v])));
            ctx.fill();
          });
          c.simplices[1].forEach(([a, b], i) => line(ctx, ...p[a], ...p[b], stays[1][i] > 0 ? INK.fill : stays[1][i] < 0 ? INK.wrong : 'rgba(148, 163, 184, 0.28)', stays[1][i] ? 5 : 1.5));
          f.forEach((to, v) => {
            if (to === v) return;
            const [a, b] = [p[v], p[to]];
            const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
            const [nx, ny] = [(-(b[1] - a[1]) / d) * 9, ((b[0] - a[0]) / d) * 9];
            arrow(ctx, a[0] + ((b[0] - a[0]) * 20) / d + nx, a[1] + ((b[1] - a[1]) * 20) / d + ny, b[0] - ((b[0] - a[0]) * 20) / d + nx, b[1] - ((b[1] - a[1]) * 20) / d + ny, INK.loop, 2, 10);
          });
          p.forEach(([x, y], v) => {
            disc(ctx, x, y, held === v ? 18 : 14, f[v] === v ? INK.fill : INK.space);
            ctx.fillStyle = '#0a0a1a';
            ctx.font = '700 14px ui-sans-serif, system-ui';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(v + 1), x, y + 1);
          });
          if (held !== null) label(ctx, `Now tap where ${held + 1} should go`, w / 2, 16, INK.loop, 'center');
        }}
        pointer={{
          start: (x, y, w, h) => {
            const d = spots(w, h).map(([a, b]) => Math.hypot(a - x, b - y));
            const v = d.indexOf(Math.min(...d));
            if (d[v] < 32) tap(v);
            return null;
          },
          move: () => {},
        }}
        onKeyDown={(e) => {
          const v = Number(e.key) - 1;
          if (v >= 0 && v < n) tap(v);
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Space" value={id} onValueChange={(v) => { setId(v); load(4); }} options={SPACES.map((s) => ({ value: s.id, label: s.name }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => load((pick + 1) % all.length)}>Next symmetry</ActionButton>
          <ActionButton onClick={() => setOwn({ of: id, f: f.map((_, v) => v) })}>Leave everything alone</ActionButton>
          <ActionButton onClick={() => setOwn({ of: id, f: f.map(() => 0) })}>Send all to corner 1</ActionButton>
        </div>
        <Legend><Key colour={INK.loop}>where each corner goes</Key><Key colour={INK.fill}>stays, +</Key><Key colour={INK.wrong}>stays but is turned over, −</Key></Legend>
        {t ? (
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={row(t.onCells)} label={`corners, edges, triangles that stay: alternating sum ${signed(t.lefschetz)}`} tone="amber" />
            <DemoStat value={row(t.onHomology)} label={`traces on H₀, H₁, H₂: alternating sum ${signed(t.onHomology.reduce((s, v, k) => s + (k % 2 ? -v : v), 0))}`} />
          </div>
        ) : <p role="status" className="text-sm text-orange-400">These corners do not carry triangles to triangles, edges or corners, so this is no map of the space. Change some more, or take the next symmetry.</p>}
        <Callout>
          {!t ? 'Every edge and triangle has to land on an edge, a triangle or a corner.'
            : t.lefschetz !== 0 ? `The sum is ${signed(t.lefschetz)}, not zero, so something must stay. That was already certain from the second row, which knows nothing of corners and edges.`
              : t.onCells.some((v) => v !== 0) || stays.flat().some(Boolean) ? 'The sum is 0. Something may stay, as here, but nothing has to.' : 'The sum is 0 and nothing stays: the whole space moves without a fixed point.'}
          {id === 'projective' && t ? ' On the projective plane the sum is 1 for every map, since its groups H₁ and H₂ have no free part.' : ''}
        </Callout>
        <DemoNote>This space has {plural(all.length, 'symmetry', 'symmetries')}. Tap a corner and then another to change the map by hand. The traces are taken with fractions as coefficients. That both rows give the same sum was shown by Heinz Hopf, and the theorem about fixed points is due to Solomon Lefschetz.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
