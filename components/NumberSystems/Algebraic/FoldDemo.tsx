'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { mirror, miss, type Pt } from '@/lib/number-systems/build';
import { BOLD, Callout, clamp, disc, fade, fillArea, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, PlayButtons, Row, Rows, sgn, SMALL, Stage, useSimLoop } from '../shared/kit';

/** The part of a sheet on one side of the crease y = mx + c. */
function side(sheet: Pt[], m: number, c: number, above: boolean): Pt[] {
  const f = ([x, y]: Pt) => (y - m * x - c) * (above ? 1 : -1);
  const out: Pt[] = [];
  sheet.forEach((p, i) => {
    const r = sheet[(i + 1) % sheet.length];
    const [a, b] = [f(p), f(r)];
    if (a >= 0) out.push(p);
    if (a * b < 0) { const t = a / (a - b); out.push([p[0] + t * (r[0] - p[0]), p[1] + t * (r[1] - p[1])]); }
  });
  return out;
}
const num = (v: number, d = 4) => sgn(String(Number(v.toFixed(d)) + 0));
export function FoldDemo() {
  const [k, setK] = useState(2);
  const [c, setC] = useState(1.1);
  const [t, setT] = useState(1);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLCanvasElement>(null);
  useSimLoop((dt) => { const n = Math.min(1, t + dt * 0.7); setT(n); if (n >= 1) setRunning(false); }, running, box);
  const root = Math.cbrt(k);
  const m = -1 / c;
  const off = miss(m, k);
  const hit = Math.abs(off) < 0.004 * k;
  // Room for both points where they land, once the crease is right.
  const [top, wide] = [Math.max(k + 0.9, 2 * root + 0.7), 2 * root * root + 0.6];
  const sheet: Pt[] = [[-wide, -top], [wide, -top], [wide, top], [-wide, top]];
  const lands = { p: mirror([-1, 0], m, c), q: mirror([0, -k], m, c) };
  const set = (v: number) => setC(clamp(v, 0.7, 2.1));
  const geo = (w: number, h: number) => { const u = Math.min((w - 16) / (2 * wide), (h - 16) / (2 * top)); return { u, X: (x: number) => w / 2 + x * u, Y: (y: number) => h / 2 - y * u }; };
  return (
    <DemoFrame>
      <Stage
        canvasRef={box}
        height={(w) => Math.min(470, w * 1.12)}
        label={`A sheet folded so that P lands on its line. Q lands ${Math.abs(off).toFixed(3)} from its line. The crease meets the middle line at height ${c.toFixed(3)}.`}
        draw={(ctx, w, h) => {
          const { X, Y } = geo(w, h);
          const px = (v: Pt[]): Pt[] => v.map(([x, y]) => [X(x), Y(y)]);
          const stay = side(sheet, m, c, true);
          const flap = side(sheet, m, c, false);
          fillArea(ctx, px(sheet), fade('#e2e8f0', 0.05), INK.axis, 1.2);
          fillArea(ctx, px(stay), fade('#e2e8f0', 0.16), INK.dim, 1.5);
          line(ctx, X(1), Y(-top), X(1), Y(top), INK.one, 2);
          line(ctx, X(-wide), Y(k), X(wide), Y(k), INK.two, 2);
          line(ctx, X(0), Y(-top), X(0), Y(top), INK.axis, 1.2);
          label(ctx, 'line for P', X(1) + 6, Y(-top) - 12, INK.one, 'left', SMALL);
          label(ctx, `line for Q, at height ${k}`, X(-wide) + 6, Y(k) - 10, INK.two, 'left', SMALL);
          // The flap comes over: every point moves straight across the crease.
          const s = t;
          const moved = flap.map((p): Pt => { const r = mirror(p, m, c); return [p[0] + s * (r[0] - p[0]), p[1] + s * (r[1] - p[1])]; });
          fillArea(ctx, px(moved), fade(INK.third, s > 0.5 ? 0.34 : 0.16), INK.third, 1.6);
          line(ctx, X(-wide), Y(-wide * m + c), X(wide), Y(wide * m + c), INK.exact, 2.5, [8, 5]);
          const at = (p: Pt, r: Pt): Pt => [p[0] + s * (r[0] - p[0]), p[1] + s * (r[1] - p[1])];
          for (const [p, r, col, name] of [[[-1, 0], lands.p, INK.one, 'P'], [[0, -k], lands.q, INK.two, 'Q']] as [Pt, Pt, string, string][]) {
            line(ctx, X(p[0]), Y(p[1]), X(r[0]), Y(r[1]), fade(col, 0.5), 1.4, [3, 4]);
            disc(ctx, X(p[0]), Y(p[1]), 4, fade(col, 0.6));
            const n = at(p, r);
            disc(ctx, X(n[0]), Y(n[1]), 7, col);
            label(ctx, name, X(n[0]) + (name === 'P' ? 14 : -14), Y(n[1]) + 14, col, 'center', BOLD);
          }
          line(ctx, X(0), Y(0), X(0), Y(c), INK.out, 5);
          label(ctx, `${num(c, 3)}`, X(0) + 9, Y(c * 0.45), INK.out, 'left', BOLD);
        }}
        overlay={(w, h) => { const { u, X, Y } = geo(w, h); return <Grip x={X(0)} y={Y(c)} colour={INK.exact} name="Where the crease meets the middle line" value={num(c, 3)} onMove={(_x, y) => { setRunning(false); setT(1); set((h / 2 - y) / u); }} onNudge={(x, y) => { setT(1); set(c + 0.01 * (y || x)); }} />; }}
      />
      <Legend>
        <Key colour={INK.exact}>the crease</Key>
        <Key colour={INK.third}>the part folded over</Key>
        <Key colour={INK.one}>P and its line</Key>
        <Key colour={INK.two}>Q and its line</Key>
        <Key colour={INK.out}>height of the crease</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Slide the crease" value={Math.round(c * 1000)} min={700} max={2100} displayValue={num(c, 3)} onValueChange={(v) => { setRunning(false); setT(1); set(v / 1000); }} />
        <LabeledSlider label="The number whose cube root you want" value={k} min={1} max={5} onValueChange={(v) => setK(v)} />
        <PlayButtons running={running} onToggle={() => { if (t >= 1) setT(0); setRunning(!running); }} onReset={() => { setRunning(false); setT(0); }} resetLabel="Unfold">
          <ActionButton onClick={() => { setC(root); setT(1); setRunning(false); }}>Bring Q onto its line</ActionButton>
        </PlayButtons>
        <Callout tone={hit ? 'emerald' : undefined}>
          {hit ? <><strong>Both points are on their lines, and the crease meets the middle line at height ∛{k} = {num(root, 5)}{k === 1 ? '' : '…'}.</strong> {k === 1 ? 'That one is no news, since ∛1 = 1.' : 'No construction with ruler and compasses can give you that length.'}</> : <>P is on its line for every position of the crease. Q {off > 0 ? 'has gone too far' : 'has not got there yet'}: it is {num(Math.abs(off), 3)} {off > 0 ? 'above' : 'below'} its line. Slide the crease until it fits.</>}
        </Callout>
        <Rows>
          <Row name="height of the crease">{num(c)}</Row>
          <Row name="its cube">{num(c ** 3)}</Row>
        </Rows>
        <DemoNote>On real paper you bring both points to their lines at once and press the crease flat. Your hands solve the equation. In the demo the crease is built so that P always fits.</DemoNote>
        <Keep name="fold" value={t} min={0} max={1} onRestore={setT} />
      </DemoControls>
    </DemoFrame>
  );
}
