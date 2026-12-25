'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { loopField, mutualInductance, selfInductance } from '@/lib/electromagnetism/biot';
import { linkEfficiency, pairEnergy, stepPair, type Pair, type PairState } from '@/lib/electromagnetism/resonance';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, above, clamp, disc, drawAxes, drawCurve, drawFieldLine, fmt, label, line, panel, percent, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** Two coils, each tuned with a capacitor, passing energy across empty space. */

/** Radius of the coils and half-thickness of their winding, m. */
const RADIUS = 0.3;
const THICK = 0.1;
const NEAR = 0.24;
const FAR = 2.4;
const L0 = selfInductance(RADIUS, THICK);
const link = (d: number) => mutualInductance(RADIUS, RADIUS, d) / L0;
/** Steps in one cycle of the first coil. */
const FINE = 24;
type Load = 'none' | 'lamp';

export function LCCircuitDemo() {
  const [gap, setGap] = useState(0.7);
  const [Q, setQ] = useState(900);
  const [tune, setTune] = useState(0);
  const [load, setLoad] = useState<Load>('none');
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [frame, redraw] = useRedraw();
  const k = link(gap);
  const g = 1 / Q;
  /** The best load for this gap draws neither too little nor so much that it chokes the ring. */
  const best = (kk: number) => g * Math.sqrt(1 + (kk * Q) ** 2);
  const pair = (kk: number, loaded: boolean): Pair => ({ w1: 1, w2: 1 + tune / 100, g1: g, g2: g + (loaded ? best(kk) : 0), k: kk });
  const p = pair(k, load === 'lamp');
  const sim = useRef<{ s: PairState; cycles: number; log: [number, number, number][]; drawn: number }>({ s: [1, 0, 0, 0], cycles: 0, log: [[0, 1, 0]], drawn: 0 });
  /** Cycles across the time plot: enough for the energy to cross and come back. */
  const span = clamp(Math.round(2.6 / k / 10) * 10, 20, 700);
  const restart = () => (sim.current = { ...sim.current, s: [1, 0, 0, 0], cycles: 0, log: [[0, 1, 0]] });
  const advance = (cycles: number) => {
    const o = sim.current;
    const n = Math.round(cycles * FINE);
    const dt = (2 * Math.PI) / FINE;
    for (let i = 0; i < n; i++) {
      o.s = stepPair(p, o.s, dt, () => 0, 0);
      o.cycles += 1 / FINE;
      if (i % 6 === 0) {
        const [a, b] = pairEnergy(p, o.s);
        o.log.push([o.cycles, 2 * a, 2 * b]);
      }
    }
  };
  const key = `${gap}|${Q}|${tune}|${load}`;
  const last = useRef(key);
  if (last.current !== key) {
    last.current = key;
    restart();
  }
  if (sim.current.log.length < 2) advance(0.45 / k > span ? span / 2 : 0.42 / k);
  useSimLoop(
    (dt) => {
      sim.current.drawn += dt;
      advance(Math.min(30, (span / 9) * dt));
      if (sim.current.cycles > span) restart();
      redraw();
    },
    running,
    box,
  );
  const curve = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => {
        const d = NEAR + ((FAR - NEAR) * i) / 89;
        const q = pair(link(d), true);
        return [d, linkEfficiency(q, 1, best(link(d)) / q.g2)] as [number, number];
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [Q, tune],
  );
  const loaded = pair(k, true);
  const share = linkEfficiency(loaded, 1, best(k) / loaded.g2);

  const beside = w >= 640;
  const top = Math.round(h * (beside ? 0.56 : 0.42));
  const scale = Math.min(w / 3.5, top / 1.5);
  const x1 = w / 2 - 1.2 * scale;
  const X = (d: number) => x1 + d * scale;
  const Y = (y: number) => top / 2 - y * scale;
  const chartT = panel(w, h, beside ? { x: 0, y: top, w: w * 0.56, h: h - top } : { x: 0, y: top, w, h: (h - top) / 2 }, [0, span], [0, 1.02]);
  const chartE = panel(w, h, beside ? { x: w * 0.56, y: top, w: w * 0.44, h: h - top } : { x: 0, y: top + (h - top) / 2, w, h: (h - top) / 2 }, [0, FAR], [0, 1.02]);

  const canvas = useCanvas(
    (ctx) => {
      if (!w || h < 200) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      const { s } = sim.current;
      // Slow view of the fast ring: the size and phase of each current, drawn turning at a rate one can follow.
      const [r1, q1] = [Math.hypot(s[1], p.w1 * s[0]), Math.atan2(p.w1 * s[0], s[1])];
      const [r2, q2] = [Math.hypot(s[3], p.w2 * s[2]), Math.atan2(p.w2 * s[2], s[3])];
      const slow = 1.7 * sim.current.drawn + 0.5;
      const lead = r1 >= r2 ? q1 : q2;
      const i1 = r1 * Math.cos(slow + q1 - lead);
      const i2 = r2 * Math.cos(slow + q2 - lead);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, top);
      ctx.clip();
      // Field in a plane through the axis: z along the picture, ρ up it.
      const field = (z: number, y: number): [number, number] => {
        const a = loopField(RADIUS, i1, Math.abs(y), z);
        const b = loopField(RADIUS, i2, Math.abs(y), z - gap);
        return [a[1] + b[1], Math.sign(y) * (a[0] + b[0])];
      };
      const strong = Math.hypot(...loopField(RADIUS, 1, 0, 0));
      ctx.lineCap = 'round';
      for (const [z0, i] of [[0, i1], [gap, i2]] as const) {
        const n = 9;
        for (let q = 0; q < n; q++) {
          const y0 = -0.92 * RADIUS + (1.84 * RADIUS * q) / (n - 1);
          const pts: [number, number][] = [];
          for (const dir of [-1, 1]) {
            let [z, y] = [z0, y0];
            for (let t = 0; t < 130; t++) {
              const [bz, br] = field(z, y);
              const b = Math.hypot(bz, br);
              if (!(b > 0)) break;
              const st = 0.022 * (1 + 1.4 * Math.hypot(z - z0, y));
              const [mz, mr] = field(z + (dir * st * bz) / b / 2, y + (dir * st * br) / b / 2);
              const m = Math.hypot(mz, mr);
              if (!(m > 0)) break;
              z += (dir * st * mz) / m;
              y += (dir * st * mr) / m;
              if (dir < 0) pts.unshift([X(z), Y(y)]);
              else pts.push([X(z), Y(y)]);
              if (Math.abs(z - z0) > 2.6 || Math.abs(y) > 1.5) break;
              if (t > 12 && Math.abs(z - z0) < st * 0.6 && Math.abs(y) < RADIUS) break;
            }
          }
          ctx.globalAlpha = clamp((0.95 * Math.abs(i) * strong) / strong, 0.04, 0.85);
          if (pts.length > 3) drawFieldLine(ctx, pts, INK.B, 1.5, 1);
        }
      }
      ctx.globalAlpha = 1;
      const energy = pairEnergy(p, s).map((e) => 2 * e);
      [[0, r1, energy[0], INK.power], [gap, r2, energy[1], INK.measured]].forEach(([d, , e, colour], i) => {
        const cx = X(d as number);
        const ry = RADIUS * scale;
        // The coil edge on, with a glow for the energy it holds.
        ctx.shadowColor = colour as string;
        ctx.shadowBlur = 34 * Math.sqrt(e as number);
        ctx.fillStyle = colour as string;
        ctx.beginPath();
        ctx.roundRect(cx - 7, Y(RADIUS) - 5, 14, 2 * ry + 10, 7);
        ctx.fill();
        ctx.shadowBlur = 0;
        for (const e2 of [1, -1]) {
          const now = (i ? i2 : i1) * e2;
          disc(ctx, cx, Y(RADIUS * e2), 8, INK.current);
          disc(ctx, cx, Y(RADIUS * e2), 6.4, '#0a0a1a');
          if (now > 0.03) disc(ctx, cx, Y(RADIUS * e2), 1 + 3 * Math.min(1, now), INK.current);
          else if (now < -0.03) {
            const q = 1 + 3.6 * Math.min(1, -now);
            line(ctx, cx - q, Y(RADIUS * e2) - q, cx + q, Y(RADIUS * e2) + q, INK.current, 2);
            line(ctx, cx + q, Y(RADIUS * e2) - q, cx - q, Y(RADIUS * e2) + q, INK.current, 2);
          }
        }
        label(ctx, percent(e as number, 0), cx, Y(RADIUS) - 20, colour as string, 'center', 'bold 14px ui-sans-serif, system-ui');
      });
      line(ctx, X(0), top - 18, X(gap), top - 18, INK.dim, 1.2);
      label(ctx, `${fmt(gap, 2)} m`, (X(0) + X(gap)) / 2, top - 28, INK.text, 'center');
      ctx.restore();

      const every = span / 4;
      drawAxes(ctx, chartT, [0, 1, 2, 3, 4].map((i) => Math.round(i * every)), [0, 0.5, 1], { xLabel: 'cycles since the first coil was set ringing', fmtX: String, fmtY: (v) => percent(v, 0) });
      above(ctx, chartT, 'energy in each coil');
      drawCurve(ctx, chartT, sim.current.log.map((q) => [q[0], q[1]]), INK.power, 2);
      drawCurve(ctx, chartT, sim.current.log.map((q) => [q[0], q[2]]), INK.measured, 2);
      drawAxes(ctx, chartE, [0, 0.6, 1.2, 1.8, 2.4], [0, 0.5, 1], { xLabel: 'distance (m)', fmtX: (v) => fmt(v, 1), fmtY: (v) => percent(v, 0) });
      above(ctx, chartE, 'power that reaches a lamp');
      drawCurve(ctx, chartE, curve, INK.exact, 2);
      disc(ctx, chartE.x(gap), chartE.y(share), 6, INK.measured);
    },
    [w, h, frame, gap, Q, tune, load, curve],
  );
  const U = k * Q;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[620px] w-full overflow-hidden sm:h-[540px]" style={{ background: INK.background }}>
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label={`Two coils ${fmt(gap, 2)} metres apart passing energy to each other. ${percent(share, 0)} of the power can reach a lamp.`} />
        {w > 0 && <Grips grips={[{ x: X(gap), y: Y(0), name: 'Second coil', value: `${fmt(gap, 2)} metres away`, colour: INK.force }]} step={0.05 * scale} onMove={(_, x) => setGap(clamp(Math.round(((x - x1) / scale) * 100) / 100, NEAR, FAR))} />}
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Distance between the coils" value={gap} displayValue={`${fmt(gap, 2)} m`} min={NEAR} max={FAR} step={0.01} onValueChange={setGap} />
          <LabeledSlider label="Quality of the coils, Q" value={Math.log10(Q)} displayValue={fmt(Q, 0)} min={1.3} max={3.3} step={0.01} onValueChange={(v) => setQ(Math.round(10 ** v))} />
          <LabeledSlider label="Second coil out of tune by" value={tune} displayValue={`${fmt(tune, 1)}%`} min={-10} max={10} step={0.1} onValueChange={setTune} />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <OptionGroup aria-label="On the second coil" options={[{ value: 'none', label: 'No lamp' }, { value: 'lamp', label: 'Lamp on the second coil' }]} value={load} onValueChange={setLoad} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => { restart(); redraw(); }}>Ring it again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(k, k < 0.01 ? 2 : 1)} label="of one coil’s flux goes through the other" />
          <DemoStat value={fmt(1 / k, 0)} label="cycles for energy to cross and come back, in tune" />
          <DemoStat value={percent(share, 0)} label="of steady power reaches a lamp" />
        </div>
        <DemoCallout>
          {Math.abs(tune) > 60 * k + 100 / Q ? (
            <>The second coil rings at the wrong rate. Each push from the first arrives a little further out of step, and very little energy crosses. Bring them back in tune.</>
          ) : U < 1 ? (
            <>The energy is lost as heat in the first coil before it has time to cross. Bring the coils closer, or improve them.</>
          ) : load === 'lamp' ? (
            <>The lamp takes the energy as it arrives, and it does not come back. Only {percent(k, 1)} of the flux links the coils, yet {percent(share, 0)} of the power can get through, because each of {Q > 1000 ? 'more than a thousand' : 'the many'} cycles hands a little more across.</>
          ) : (
            <>The first coil’s energy crosses the gap to the second, then comes back, a little weaker each time. Two pendulums hung from one string do the same. In between, both coils and the space round them share it.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.power}>first coil and its energy</Key>
          <Key colour={INK.measured}>second coil and its energy</Key>
          <Key colour={INK.B}>magnetic field, in a slice through the coils</Key>
          <Key colour={INK.current} dot>current: dot towards you, cross away</Key>
          <Key colour={INK.exact}>best share with a lamp suited to the distance</Key>
        </Legend>
        <DemoNote>Coils 60 cm across, seen from the side. A capacitor on each makes it ring, as a weight on a spring does, millions of times a second; the field is drawn far slower than that. Q is about how many cycles, times 2π, it takes to lose the energy. A team at MIT lit a 60 W bulb across 2 m in this way in 2007, with coils this size, a Q near 1,000, and about 40% of the power getting through. This model of thin round coils is kinder than their laboratory.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
