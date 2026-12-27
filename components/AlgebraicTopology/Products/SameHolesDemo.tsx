'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { signedCrossings } from '@/lib/algebraic-topology/cup';
import { arrow, Callout, disc, INK, Key, label, Legend, Pair, Panel, plural, polyline, Scene3, signed, Stage, type Shape3 } from '../shared/kit';
import { rounded, tube, type Face3 } from '../shared/draw';

type P2 = [number, number];
const [R, r] = [0.95, 0.42];
const torus = (u: number, v: number, lift = 0): number[] => {
  const [a, b] = [2 * Math.PI * u, 2 * Math.PI * v];
  const c = R + (r + lift) * Math.cos(b);
  return [c * Math.cos(a), (r + lift) * Math.sin(b), -c * Math.sin(a)];
};
const SKIN: Face3[] = Array.from({ length: 48 * 24 }, (_, k) => {
  const [i, j] = [Math.floor(k / 24), k % 24];
  const at = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
  const p = at.map(([a, b]) => torus(a / 48, b / 24));
  const n = at.map(([a, b]) => torus(a / 48, b / 24, 1).map((v, c) => v - torus(a / 48, b / 24)[c]));
  return { loop: p, normals: n, colour: INK.space, alpha: 0.5 };
});
const line2 = (p: number, q: number, at: P2, wave = 0): P2[] => Array.from({ length: 61 }, (_, i) => {
  const t = i / 60;
  const w = wave * Math.sin(2 * Math.PI * t) * Math.sin(4 * Math.PI * t + 1);
  const l = Math.hypot(p, q) || 1;
  return [at[0] + p * t - (q / l) * w, at[1] + q * t + (p / l) * w];
});
const PRESETS: { id: string; name: string; a: P2[]; b: P2[] }[] = [
  { id: 'basic', name: 'Long way and short way', a: line2(1, 0, [0.02, 0.41], 0.16), b: line2(0, 1, [0.37, 0.03], 0.14) },
  { id: 'steep', name: 'Two winding curves', a: line2(2, 1, [0.04, 0.12], 0.05), b: line2(1, 3, [0.21, 0.05], 0.03) },
  { id: 'same', name: 'Two of a kind', a: line2(1, 1, [0.03, 0.13], 0.12), b: line2(1, 1, [0.11, 0.42], 0.17) },
];
/** The curve with its ends joined through the shortest way round, so that it closes on the torus. */
const close = (p: readonly P2[]): P2[] => {
  const [a, b] = [p[0], p[p.length - 1]];
  return [...p, [a[0] + Math.round(b[0] - a[0]), a[1] + Math.round(b[1] - a[1])]];
};
const winding = (p: readonly P2[]): P2 => [Math.round(p[p.length - 1][0] - p[0][0]) + 0, Math.round(p[p.length - 1][1] - p[0][1]) + 0];
/** Two spaces with equal homology, told apart by the crossings of curves. */
export function SameHolesDemo() {
  const [space, setSpace] = useState<'torus' | 'bouquet'>('torus');
  const [curves, setCurves] = useState<{ a: P2[]; b: P2[] }>(PRESETS[0]);
  const [pen, setPen] = useState<'a' | 'b'>('a');
  const [preset, setPreset] = useState('basic');
  const crossings = useMemo(() => signedCrossings(curves.a, curves.b), [curves]);
  const sum = crossings.reduce((s, c) => s + c.sign, 0) + 0;
  const [wa, wb] = [winding(curves.a), winding(curves.b)];
  const solid = useMemo((): Shape3 => {
    if (space === 'bouquet') {
      const n = 26;
      const p = (i: number, j: number) => [0.72 * Math.sin((Math.PI * i) / n) * Math.cos((2 * Math.PI * j) / (2 * n)), 0.72 * Math.cos((Math.PI * i) / n), -0.72 * Math.sin((Math.PI * i) / n) * Math.sin((2 * Math.PI * j) / (2 * n))];
      const ring = (k: number) => Array.from({ length: 64 }, (_, i) => {
        const t = (2 * Math.PI * i) / 64;
        return [k * (0.72 + 0.42 * (1 - Math.cos(t))), 0.42 * Math.sin(t), 0];
      });
      return {
        faces: Array.from({ length: n * 2 * n }, (_, k) => {
          const [i, j] = [Math.floor(k / (2 * n)), k % (2 * n)];
          const loop = i === 0 ? [p(1, j), p(1, j + 1), p(0, 0)] : [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)];
          return { loop, normals: loop, colour: INK.space, alpha: 0.6 };
        }),
        rods: [...tube(ring(1), INK.loop, 0.035, true), ...tube(ring(-1), INK.fill, 0.035, true)],
        balls: [{ at: [0.72, 0, 0], colour: INK.law, r: 0.05 }, { at: [-0.72, 0, 0], colour: INK.law, r: 0.05 }],
      };
    }
    return {
      faces: SKIN,
      rods: [...tube(curves.a.map(([u, v]) => torus(u, v, 0.012)), INK.loop, 0.024), ...tube(curves.b.map(([u, v]) => torus(u, v, 0.012)), INK.fill, 0.024)],
      balls: crossings.map((c) => ({ at: torus(c.at[0], c.at[1], 0.03), colour: c.sign > 0 ? INK.law : INK.wrong, r: 0.055 })),
    };
  }, [space, curves, crossings]);
  const put = (which: 'a' | 'b', path: P2[]) => {
    setCurves((c) => ({ ...c, [which]: path }));
    setPreset('');
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title={space === 'torus' ? 'A torus' : 'A sphere with a circle attached at each side'}>
          <Scene3 key={space} shape={solid} reach={space === 'torus' ? 1.45 : 1.65} label={space === 'torus' ? 'A torus with two curves' : 'A sphere with two circles attached'} height={(w) => Math.min(430, Math.max(290, w * 0.94))} />
        </Panel>
        <Panel title={space === 'torus' ? `The same torus cut open: draw the ${pen === 'a' ? 'yellow' : 'teal'} curve, and walk off any side` : 'Where the two curves have to live'}>
          <Stage<{ path: P2[]; last: P2 }>
            label="The torus as a square whose opposite sides are glued"
            height={(w) => Math.min(430, Math.max(290, w * 0.94))}
            draw={(ctx, w, h) => {
              if (space === 'bouquet') {
                const [y, d] = [h * 0.46, Math.min(w * 0.17, 74)];
                for (const [x, colour, name] of [[w * 0.27, INK.loop, 'loop a'], [w * 0.73, INK.fill, 'loop b']] as const) {
                  ctx.strokeStyle = colour;
                  ctx.lineWidth = 4;
                  ctx.beginPath();
                  ctx.arc(x, y, d, 0, 2 * Math.PI);
                  ctx.stroke();
                  label(ctx, name, x, y, colour, 'center');
                }
                label(ctx, 'They never cross,', w / 2, h - 58, INK.text, 'center');
                label(ctx, 'whatever is done to them inside this space.', w / 2, h - 38, INK.text, 'center');
                return;
              }
              const m = 20;
              const k = Math.min(w, h) - 2 * m;
              const [x0, y0] = [(w - k) / 2, (h - k) / 2];
              ctx.fillStyle = 'rgba(159, 18, 57, 0.35)';
              ctx.fillRect(x0, y0, k, k);
              const at = (u: number, v: number): P2 => [x0 + u * k, y0 + k - v * k];
              for (const s of [0, 1]) {
                arrow(ctx, ...at(0, s), ...at(0.54, s), INK.mute, 2, 11);
                arrow(ctx, ...at(0.5, s), ...at(1, s), INK.mute, 2, 0.1);
                arrow(ctx, ...at(s, 0), ...at(s, 0.54), INK.hollow, 2, 11);
                arrow(ctx, ...at(s, 0.5), ...at(s, 1), INK.hollow, 2, 0.1);
              }
              ctx.save();
              ctx.beginPath();
              ctx.rect(x0, y0, k, k);
              ctx.clip();
              for (const [path, colour] of [[curves.a, INK.loop], [curves.b, INK.fill]] as const) {
                const xs = path.map((p) => Math.floor(p[0]));
                const ys = path.map((p) => Math.floor(p[1]));
                for (let i = Math.min(...xs); i <= Math.max(...xs); i++) for (let j = Math.min(...ys); j <= Math.max(...ys); j++) polyline(ctx, path.map(([u, v]) => at(u - i, v - j)), colour, 3);
              }
              ctx.restore();
              for (const c of crossings) {
                const [x, y] = at(...c.at);
                disc(ctx, x, y, 9, c.sign > 0 ? INK.law : INK.wrong);
                label(ctx, c.sign > 0 ? '+' : '−', x, y, '#0a0a1a', 'center');
              }
            }}
            pointer={space === 'torus' ? {
              start: (x, y, w, h) => {
                const k = Math.min(w, h) - 40;
                const p: P2 = [(x - (w - k) / 2) / k, 1 - (y - (h - k) / 2) / k];
                if (p.some((v) => v < 0 || v > 1)) return null;
                return { path: [p], last: p };
              },
              move: (x, y, s, w, h) => {
                const k = Math.min(w, h) - 40;
                const p: P2 = [(x - (w - k) / 2) / k, 1 - (y - (h - k) / 2) / k];
                const last = s.path[s.path.length - 1];
                if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.02 || s.path.length > 400) return;
                s.path = [...s.path, p];
                put(pen, close(s.path));
              },
              end: (s) => {
                if (s.path.length < 4) return;
                const smooth = rounded(s.path, 1) as P2[];
                put(pen, close(smooth));
              },
            } : undefined}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Space" value={space} onValueChange={setSpace} options={[{ value: 'torus', label: 'Torus' }, { value: 'bouquet', label: 'Sphere with two circles' }]} />
        {space === 'torus' && <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Curve to draw" value={pen} onValueChange={setPen} options={[{ value: 'a', label: 'Draw yellow' }, { value: 'b', label: 'Draw teal' }]} />
          <OptionGroup aria-label="Curves to start from" value={preset} onValueChange={(id) => { setPreset(id); setCurves(PRESETS.find((x) => x.id === id)!); }} options={PRESETS.map((x) => ({ value: x.id, label: x.name }))} />
          <ActionButton onClick={() => setCurves((c) => ({ a: c.a.map(([u, v], i) => [u, v + 0.09 * Math.sin((8 * Math.PI * i) / (c.a.length - 1))] as P2), b: c.b }))}>Wobble yellow</ActionButton>
        </div>}
        <Legend>
          <Key colour={INK.loop}>a</Key>
          <Key colour={INK.fill}>b</Key>
          {space === 'torus' && <Key colour={INK.law} dot>b passes from the right of a to its left: +1</Key>}
          {space === 'torus' && <Key colour={INK.wrong} dot>the other way: −1</Key>}
        </Legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value="ℤ, ℤ², ℤ" label="homology in dimensions 0, 1, 2, the same for both spaces" />
          <DemoStat value={space === 'torus' ? `${wa.map((v) => signed(v)).join(',')} · ${wb.map((v) => signed(v)).join(',')}` : 'a · b'} label={space === 'torus' ? 'how often each curve goes round, long way and short way' : 'the two loops'} />
          <DemoStat value={space === 'torus' ? signed(sum) : 0} label={space === 'torus' ? `signed sum of ${plural(crossings.length, 'crossing')}` : 'crossings, always'} tone="amber" />
        </div>
        <Callout>
          {space === 'bouquet' ? 'Counted by holes alone, this space cannot be told from the torus: one piece, two loops, one hollow. But here the loops have nothing to do with the sphere and nothing to do with each other. Their product is 0. On the torus there are loops whose product is 1, so no bending or stretching turns one space into the other.'
            : `Wobble the curves, or draw them afresh. Crossings come and go in pairs, one + and one −, so the sum depends only on how often each curve goes round: ${signed(wa[0])} × ${signed(wb[1])} − ${signed(wa[1])} × ${signed(wb[0])} = ${signed(wa[0] * wb[1] - wa[1] * wb[0])}.`}
        </Callout>
        <DemoNote>{space === 'torus' ? 'A curve that you draw is joined up along a straight line when you let go. To cross a side of the square, walk over it with the pointer: the curve comes in opposite. From the keyboard, use the ready-made curves and “Wobble yellow”.' : 'Drag to turn it.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
