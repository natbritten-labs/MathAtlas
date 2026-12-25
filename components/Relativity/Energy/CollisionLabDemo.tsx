'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { add4, boost4, mass, onShell, type FourMomentum } from '@/lib/relativity/particles';
import { arrow, BOLD, Callout, clamp, disc, drawPlane, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makePlane, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

type Outcome = 'bounce' | 'stick' | 'light';
const zero: FourMomentum = { e: 0, x: 0, y: 0, z: 0 };

/** What comes out, along the same line, with energy and momentum both kept. */
function products(a: FourMomentum, b: FourMomentum, how: Outcome): FourMomentum[] {
  const s = add4(a, b);
  const v = s.x / s.e;
  if (how === 'stick') return [s];
  if (how === 'light') {
    const M = mass(s);
    return [onShell(0, -M / 2), onShell(0, M / 2)].map((p) => boost4(p, -v));
  }
  return [a, b].map((p) => boost4(p, v)).map((p) => boost4({ ...p, x: -p.x }, -v));
}

/** Two lumps on a line: drag their energy–momentum arrows, then let them meet. */
export function CollisionLabDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [m1, setM1] = useState(1);
  const [m2, setM2] = useState(1);
  const [pa, setPa] = useState(1.4);
  const [pb, setPb] = useState(-1);
  const [how, setHow] = useState<Outcome>('stick');
  const [t, setT] = useState(-1.6);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setT((v) => (v > 2.4 ? -2.4 : v + 1.1 * dt)), running, box);
  const a = onShell(m1, pa);
  const b = onShell(m2, pb);
  const s = add4(a, b);
  const M = mass(s);
  const va = a.x / a.e;
  const vb = b.x / b.e;
  const meet = va - vb > 0.004;
  const out = products(a, b, how);
  const gain = M - m1 - m2;
  const newtonBefore = m1 * va + m2 * vb;
  const newtonAfter = how === 'bounce' ? m1 * (out[0].x / out[0].e) + m2 * (out[1].x / out[1].e) : how === 'stick' ? (m1 + m2) * (s.x / s.e) : 0;
  const top = Math.max(3.4, s.e * 1.12);
  const plane = (w: number, h: number) => makePlane(w, h, Math.min((h - 42) / top, w / Math.max(5.2, 2.3 * Math.max(Math.abs(s.x), Math.abs(pa), Math.abs(pb)))), w / 2, h - 26);
  const set = (which: 'a' | 'b', p: number) => (which === 'a' ? setPa : setPb)(clamp(Math.round(p * 100) / 100, -3, 3));

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Two lumps meeting on a line"
          height={() => 130}
          draw={(ctx, w) => {
            const y = 62;
            const u = Math.min(w / 5.2, 150);
            line(ctx, 0, y, w, y, INK.grid);
            const X = (x: number) => w / 2 + x * u;
            const lump = (x: number, m: number, colour: string) => {
              const r = 9 + 9 * Math.cbrt(m);
              disc(ctx, X(x), y, r, colour);
              ctx.save();
              ctx.font = BOLD;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = INK.background;
              ctx.fillText(fmt(m, 2), X(x), y + 1);
              ctx.restore();
            };
            if (t < 0 || !meet) {
              lump(va * t - (meet ? 0 : 1), m1, INK.home);
              lump(vb * t + (meet ? 0 : 1), m2, INK.mover);
            } else if (how === 'stick') lump((s.x / s.e) * t, M, INK.mass);
            else if (how === 'bounce') {
              lump((out[0].x / out[0].e) * t, m1, INK.home);
              lump((out[1].x / out[1].e) * t, m2, INK.mover);
            } else
              for (const p of out) {
                const c = X(Math.sign(p.x) * t);
                // Shorter waves for the photon with more energy.
                const k = clamp(p.e, 0.15, 9) * 0.28;
                polyline(ctx, Array.from({ length: 61 }, (_, i) => [c + i - 30, y + 11 * Math.sin((i - 30) * k) * Math.exp(-(((i - 30) / 16) ** 2))]), INK.light, 2.2);
              }
            if (meet && t > 0 && t < 0.25) disc(ctx, X(0), y, 60 * t + 12, 'rgba(248,250,252,0.35)');
            label(ctx, 'numbers on the lumps are their masses', w / 2, 118, INK.dim, 'center', SMALL);
          }}
        />
        <Pair>
          <Panel title="Going in. Drag either arrow tip along its curve.">
            <Stage
              label="Energy up, momentum across: the two arrows and their sum"
              height={() => 330}
              draw={(ctx, w, h) => {
                const p = plane(w, h);
                drawPlane(ctx, p, { labels: false });
                label(ctx, 'energy ↑', p.px(0) + 8, 12, INK.dim, 'left', SMALL);
                label(ctx, 'momentum →', w - 6, h - 11, INK.dim, 'right', SMALL);
                const shell = (m: number, colour: string, width = 1.3) => polyline(ctx, Array.from({ length: 81 }, (_, i) => -8 + i / 5).map((q) => [p.px(q), p.py(Math.hypot(m, q))]), colour, width, [3, 4]);
                for (const d of [-1, 1]) line(ctx, p.px(0), p.py(0), p.px(d * 9), p.py(9), INK.light, 1.2, [5, 4]);
                shell(m1, INK.home);
                if (m2 !== m1) shell(m2, INK.mover);
                shell(M, INK.mass, 1.8);
                const o: [number, number] = [p.px(0), p.py(0)];
                arrow(ctx, ...o, p.px(a.x), p.py(a.e), INK.home, 3, 11);
                arrow(ctx, ...o, p.px(b.x), p.py(b.e), INK.mover, 3, 11);
                line(ctx, p.px(a.x), p.py(a.e), p.px(s.x), p.py(s.e), 'rgba(232,121,249,0.6)', 1.5, [4, 4]);
                line(ctx, p.px(b.x), p.py(b.e), p.px(s.x), p.py(s.e), 'rgba(56,189,248,0.6)', 1.5, [4, 4]);
                arrow(ctx, ...o, p.px(s.x), p.py(s.e), INK.mass, 3.5, 12);
              }}
              overlay={(w, h) => {
                const p = plane(w, h);
                return (
                  <>
                    <Grip x={p.px(a.x)} y={p.py(a.e)} colour={INK.home} name="Momentum of the blue lump" value={fmt(pa, 2)} onMove={(x) => set('a', p.at(x, 0).x)} onNudge={(d) => set('a', pa + 0.05 * d)} />
                    <Grip x={p.px(b.x)} y={p.py(b.e)} colour={INK.mover} name="Momentum of the pink lump" value={fmt(pb, 2)} onMove={(x) => set('b', p.at(x, 0).x)} onNudge={(d) => set('b', pb + 0.05 * d)} />
                  </>
                );
              }}
            />
          </Panel>
          <Panel title="Coming out: the same total" tone={INK.mass}>
            <Stage
              label="The arrows after the collision add up to the same total"
              height={() => 330}
              draw={(ctx, w, h) => {
                const p = plane(w, h);
                drawPlane(ctx, p, { labels: false });
                for (const d of [-1, 1]) line(ctx, p.px(0), p.py(0), p.px(d * 9), p.py(9), INK.light, 1.2, [5, 4]);
                let at = zero;
                const colours = how === 'bounce' ? [INK.home, INK.mover] : how === 'light' ? [INK.light, INK.light] : [INK.mass];
                if (!meet) return label(ctx, 'they never meet', w / 2, h / 2, INK.dim, 'center', BOLD);
                arrow(ctx, p.px(0), p.py(0), p.px(s.x), p.py(s.e), INK.mass, 3.5, 12);
                if (how !== 'stick')
                  out.forEach((q, i) => {
                    const to = add4(at, q);
                    arrow(ctx, p.px(at.x), p.py(at.e), p.px(to.x), p.py(to.e), colours[i], 3, 11);
                    at = to;
                  });
                label(ctx, `mass of the whole: ${fmt(M, 2)}`, w / 2, 13, INK.mass, 'center', BOLD);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.home}>one lump</Key>
          <Key colour={INK.mover}>the other</Key>
          <Key colour={INK.mass}>the two together</Key>
          <Key colour={INK.light} dashed>where massless things lie</Key>
        </Legend>
        <OptionGroup aria-label="What happens when they meet" value={how} onValueChange={setHow} options={[{ value: 'stick', label: 'They stick' }, { value: 'bounce', label: 'They bounce' }, { value: 'light', label: 'They turn into light' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Mass of the blue lump" value={m1} min={0.2} max={2} step={0.05} displayValue={fmt(m1, 2)} onValueChange={setM1} />
          <LabeledSlider label="Mass of the pink lump" value={m2} min={0.2} max={2} step={0.05} displayValue={fmt(m2, 2)} onValueChange={setM2} />
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setT(-2.4)} resetLabel="Again" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(s.e, 2)}, ${fmt(s.x, 2)}`} label="total energy and momentum, in and out" />
          <DemoStat value={fmt(m1 + m2, 2)} label="the two masses added" />
          <DemoStat value={fmt(M, 2)} label="mass of the whole, √(E² − p²)" />
          <DemoStat value={how === 'light' ? '–' : `${fmt(newtonBefore, 2)} → ${fmt(newtonAfter, 2)}`} label="Newton’s momentum mv, in and out" />
        </div>
        <Callout>
          {!meet ? (
            <>The pink lump runs away from the blue one, so they never meet. Drag its arrow to the other side.</>
          ) : how === 'stick' ? (
            <>
              Lumps of mass {fmt(m1, 2)} and {fmt(m2, 2)} stick together into one of mass {fmt(M, 2)}. The extra {fmt(gain, 2)} is their energy of motion, now inside, as heat. A hot thing weighs more than the same thing cold.
            </>
          ) : how === 'light' ? (
            <>
              Nothing with mass comes out, and yet the pair of flashes has the mass {fmt(M, 2)}, all of it, because they fly apart. Mass belongs to the whole, and is not the sum of the parts’ masses. This is what a positron and an electron do.
            </>
          ) : (
            <>
              Each lump keeps its mass and the total arrow is the same before and after. Newton’s sum of mass times velocity {Math.abs(newtonBefore - newtonAfter) < 0.006 ? 'happens to agree here, because of the symmetry or the low speed' : `goes from ${fmt(newtonBefore, 2)} to ${fmt(newtonAfter, 2)}, so it is not a conserved thing after all`}.
            </>
          )}
        </Callout>
      </DemoControls>
      <Keep name="blue" value={pa} min={-3} max={3} onRestore={setPa} />
      <Keep name="pink" value={pb} min={-3} max={3} onRestore={setPb} />
    </DemoFrame>
  );
}
