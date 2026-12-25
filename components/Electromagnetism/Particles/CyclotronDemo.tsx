'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { SPECIES, cyclotronHertz, runCyclotron } from '@/lib/electromagnetism/particles';
import { C } from '@/lib/electromagnetism/constants';
import { DemoCallout, INK, Key, Legend, PlayButtons, above, calm, disc, drawAxes, drawCurve, fmt, label, line, panel, tick, ticks, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** A cyclotron: a proton kicked twice a turn, which only works while the kicks keep time with it. */

type Machine = 'small' | 'large';
const MACHINES: Record<Machine, { radius: number; gap: number; B: number; volts: number; least: number; most: number; steps: number; spread: number }> = {
  small: { radius: 0.14, gap: 0.006, B: 1.24, volts: 30, least: 4, most: 60, steps: 48000, spread: 0.06 },
  large: { radius: 1, gap: 0.03, B: 1.5, volts: 250, least: 50, most: 400, steps: 48000, spread: 0.04 },
};
const POINTS = 81;
/** Points of the path in one turn at rest: the push takes 240 steps and keeps one in four. */
const PER_TURN = 60;

export function CyclotronDemo() {
  const [machine, setMachine] = useState<Machine>('small');
  const m = MACHINES[machine];
  const [B, setB] = useState(m.B);
  const [volts, setVolts] = useState(m.volts);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [, redraw] = useRedraw();
  /** The oscillator is fixed at the rhythm of a slow proton in the design field. */
  const hertz = cyclotronHertz(m.B);
  const cyc = useMemo(() => ({ B, volts: volts * 1000, hertz, gap: m.gap, radius: m.radius }), [B, volts, hertz, m]);
  const run = useMemo(() => runCyclotron(cyc, 0, m.steps), [cyc, m]);
  const best = useMemo(() => run.MeV.reduce((a, b) => Math.max(a, b), 0), [run]);
  const [curve, setCurve] = useState<[number, number][]>([]);
  const head = useRef(0);

  useEffect(() => {
    head.current = calm() ? run.path.length - 1 : 0;
    redraw();
  }, [run, redraw]);

  // The tuning curve: the same machine at many settings of the magnet, a few at a time.
  useEffect(() => {
    const done: [number, number][] = [];
    let id = 0;
    const some = () => {
      for (let q = 0; q < 6 && done.length < POINTS; q++) {
        const b = m.B * (1 + m.spread * ((2 * done.length) / (POINTS - 1) - 1));
        done.push([b, runCyclotron({ B: b, volts: volts * 1000, hertz, gap: m.gap, radius: m.radius }, 0, m.steps).MeV.reduce((a, c) => Math.max(a, c), 0)]);
      }
      setCurve([...done]);
      if (done.length < POINTS) id = window.setTimeout(some, 16);
    };
    id = window.setTimeout(some, 120);
    return () => clearTimeout(id);
  }, [m, volts, hertz]);

  /** Points of the path shown each second. */
  const rate = Math.max(100, (run.path.length - 1) / 14);
  useSimLoop(
    (dt) => {
      const end = run.path.length - 1;
      if (head.current >= end) return;
      head.current = Math.min(end, head.current + Math.min(dt, 0.05) * rate);
      redraw();
    },
    running,
    box,
  );

  const u = ((SPECIES.proton.q / SPECIES.proton.m) * B * m.radius) / C;
  const limit = (Math.sqrt(1 + u * u) - 1) * 938.272;
  const beside = w >= 640;
  const pic = beside ? { x: 0, y: 0, w: w * 0.54, h } : { x: 0, y: 0, w, h: Math.min(w, h * 0.5) };
  const charts = beside ? { x: pic.w, y: 0, w: w - pic.w, h } : { x: 0, y: pic.h, w, h: h - pic.h };
  const half = { a: { ...charts, h: charts.h / 2 }, b: { ...charts, y: charts.y + charts.h / 2, h: charts.h / 2 } };
  const turns = Math.max(4, run.path.length / PER_TURN);
  const top = Math.max(limit, best) * 1.12;
  const range: [number, number] = [m.B * (1 - m.spread), m.B * (1 + m.spread)];
  const pad = { left: 46, right: 14, top: 30, bottom: 40 };
  const c1 = panel(w, h, half.a, [0, turns], [0, top], pad);
  const c2 = panel(w, h, half.b, range, [0, top], pad);
  const i = Math.floor(head.current);

  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      const R = Math.min(pic.w, pic.h) / 2 - 14;
      const [cx, cy] = [pic.x + pic.w / 2, pic.y + pic.h / 2];
      const s = R / (m.radius * 1.06);
      // The voltage on the dees at this moment.
      const E = Math.cos(2 * Math.PI * hertz * ((4 * i) / (240 * cyclotronHertz(B))));
      for (const side of [-1, 1]) {
        const g = Math.max(3, (m.gap / 2) * s);
        ctx.beginPath();
        ctx.arc(cx + side * g, cy, R, side > 0 ? -Math.PI / 2 : Math.PI / 2, side > 0 ? Math.PI / 2 : (3 * Math.PI) / 2);
        ctx.closePath();
        const v = -side * E;
        ctx.fillStyle = v > 0 ? `rgba(251, 113, 133, ${0.06 + 0.22 * v})` : `rgba(56, 189, 248, ${0.06 - 0.22 * v})`;
        ctx.fill();
        ctx.strokeStyle = INK.metal;
        ctx.lineWidth = 2;
        ctx.stroke();
        if (Math.abs(v) > 0.15) label(ctx, v > 0 ? '+' : '−', cx + side * R * 0.9, cy - R * 0.62, v > 0 ? INK.pos : INK.neg, 'center', 'bold 20px ui-sans-serif, system-ui');
      }
      ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      // The path, brightest where it was last; long runs show the most recent turns clearly.
      const pieces = 40;
      for (let q = 0; q < pieces; q++) {
        const a = Math.floor((i * q) / pieces);
        const b = Math.floor((i * (q + 1)) / pieces);
        if (b <= a) continue;
        ctx.strokeStyle = `rgba(192, 132, 252, ${0.22 + 0.6 * (q / pieces) ** 2})`;
        ctx.beginPath();
        for (let k = a; k <= b; k++) {
          const [x, y] = run.path[k];
          if (k === a) ctx.moveTo(cx + x * s, cy - y * s);
          else ctx.lineTo(cx + x * s, cy - y * s);
        }
        ctx.stroke();
      }
      const [px, py] = run.path[Math.min(i, run.path.length - 1)];
      disc(ctx, cx + px * s, cy - py * s, 6, '#ffffff');
      disc(ctx, cx + px * s, cy - py * s, 4, INK.pos);

      drawAxes(ctx, c1, ticks(0, turns, 5), ticks(0, top, 4), { xLabel: 'turns made', fmtX: tick, fmtY: tick });
      above(ctx, c1, 'energy (MeV)');
      line(ctx, c1.left, c1.y(limit), c1.left + c1.width, c1.y(limit), INK.exact, 1.5, [6, 5]);
      const every = Math.max(1, Math.floor(i / 500));
      const pts: [number, number][] = [];
      for (let k = 0; k <= i; k += every) pts.push([k / PER_TURN, run.MeV[k]]);
      drawCurve(ctx, c1, pts, INK.power, 2.4);

      drawAxes(ctx, c2, ticks(...range, 4), ticks(0, top, 4), { xLabel: 'magnetic field (T)', fmtX: tick, fmtY: tick });
      above(ctx, c2, 'most energy reached (MeV)');
      drawCurve(ctx, c2, curve, INK.B, 2.4);
      const mx = c2.x(Math.min(range[1], Math.max(range[0], B)));
      line(ctx, mx, c2.top, mx, c2.top + c2.height, INK.measured, 1.5, [3, 4]);
      disc(ctx, mx, c2.y(best), 5, INK.measured);
    },
    [w, h, run, i, curve, B, best, machine],
  );
  const inTune = Math.abs(B / m.B - 1) < 0.002;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[760px] w-full overflow-hidden sm:h-[480px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`A proton spiralling in a cyclotron. It ${run.out ? 'reaches the rim' : 'never reaches the rim'}, with at most ${fmt(best, 2)} million electronvolts.`} />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Size of the machine"
          options={[{ value: 'small', label: '28 cm across, as in 1932' }, { value: 'large', label: '2 m across' }]}
          value={machine}
          onValueChange={(v) => {
            setMachine(v);
            setB(MACHINES[v].B);
            setVolts(MACHINES[v].volts);
          }}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Magnetic field" value={B} displayValue={`${fmt(B, 3)} T`} min={range[0]} max={range[1]} step={m.B / 1000} onValueChange={setB} />
          <LabeledSlider label="Voltage between the two halves" value={volts} displayValue={`${volts},000 V`} min={m.least} max={m.most} step={machine === 'small' ? 1 : 10} onValueChange={setVolts} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => { head.current = 0; setRunning(true); redraw(); }}>From the start</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(hertz / 1e6, 1)} MHz`} label="rhythm of the voltage, fixed" />
          <DemoStat value={`${fmt(cyclotronHertz(B) / 1e6, 1)} MHz`} label="rhythm of a slow proton in this field" />
          <DemoStat value={`${fmt(run.MeV[Math.min(i, run.MeV.length - 1)], 2)} MeV`} label="energy now" />
          <DemoStat value={run.out ? `${fmt(run.crossings / 2, 0)} turns` : 'never'} label="to reach the rim" />
        </div>
        <DemoCallout>
          {run.out && best > 0.7 * limit ? (
            <>
              A fast proton makes a larger circle than a slow one in the same time, so one steady rhythm serves them all. {volts},000 volts, met twice a turn, become {fmt(best, best < 10 ? 1 : 0)} million electronvolts.
            </>
          ) : machine === 'large' && Math.abs(B / m.B - 1) < 0.004 ? (
            <>
              It falls out of step at {fmt(best, 0)} MeV and begins to lose what it has gained. As the proton nears the speed of light its momentum grows faster than its speed, each turn takes longer, and the kicks come early. A touch more field, or more volts, puts this off but cannot cure it.
            </>
          ) : (
            <>
              Out of tune. The proton slips behind or ahead of the voltage until the kicks slow it down again. It never gets past {fmt(best, 2)} MeV{inTune ? '' : `, where ${fmt(m.B, 2)} T would keep it in step`}.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.power}>path and energy of the proton</Key>
          <Key colour={INK.pos}>half of the machine at positive voltage</Key>
          <Key colour={INK.neg}>half at negative</Key>
          <Key colour={INK.exact} dashed>energy that a circle the size of the rim stands for</Key>
          <Key colour={INK.B}>tuning curve</Key>
          <Key colour={INK.measured} dashed>where the magnet is set</Key>
        </Legend>
        <DemoNote>
          Seen from above, with the magnetic field pointing into the page. The film is slowed about {fmt(Math.max(1, Number(((cyclotronHertz(B) * PER_TURN) / rate / 1e6).toPrecision(1))), 0)} million times. The tuning curve is ragged because a proton out of step wanders off centre and may meet the rim early. In January 1932 Ernest Lawrence and Stanley Livingston brought protons to 1.22 MeV in a machine 11 inches across. Try 4,000 volts to see how many turns so gentle a push needs.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
