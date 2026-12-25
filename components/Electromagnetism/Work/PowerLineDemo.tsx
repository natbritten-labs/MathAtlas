'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { lineOhms, powerLine, runTransformer } from '@/lib/electromagnetism/transformer';
import { DemoCallout, INK, Key, Legend, PlayButtons, above, clamp, disc, drawAxes, drawCurve, flow, fmt, label, line, panel, sci, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop, written } from '../shared/kit';

/** A power station, a transformer, a long line and a town. */

const STATION = 10000;
const N1 = 200;

export function PowerLineDemo() {
  const [logN, setLogN] = useState(3.3);
  const [km, setKm] = useState(100);
  const [megawatts, setMegawatts] = useState(20);
  const [area, setArea] = useState(200);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [, redraw] = useRedraw();
  const wt = useRef(0.7);
  const n2 = Math.round(10 ** logN);
  const R = lineOhms(km * 1000, area * 1e-6);
  const watts = megawatts * 1e6;

  const state = useMemo(() => {
    const ideal = (STATION * n2) / N1;
    const l = powerLine(watts, ideal, R);
    // The line and the town behind it, as the second coil sees them.
    const t = runTransformer({ n1: N1, n2, volts: STATION, hertz: 50, ohms: ideal ** 2 / (watts + l.lost), link: 1, perTurn: 5e-4 });
    return { V: t.v2, flux: t.flux, line: powerLine(watts, t.v2, R) };
  }, [n2, watts, R]);
  const { V, flux } = state;
  const { amps, lost, share } = state.line;
  const density = amps / area;

  useSimLoop(
    (dt) => {
      wt.current = (wt.current + 3.6 * dt) % (2 * Math.PI);
      redraw();
    },
    running,
    box,
  );

  const ph = h * 0.56;
  const chart = panel(w, h, { x: 0, y: ph, w, h: h - ph }, [2.6, 6.1], [0, 1.04], { left: 48, right: 16, top: 30, bottom: 42 });
  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      const night = ctx.createLinearGradient(0, 0, 0, ph);
      night.addColorStop(0, '#0a0a1a');
      night.addColorStop(1, '#151c38');
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, w, h);
      const ground = ph - 26;
      ctx.fillStyle = '#0c1220';
      ctx.fillRect(0, ground, w, ph - ground);
      const swing = Math.sin(wt.current);
      const tight = w < 520;
      // Station.
      const sx = tight ? 6 : 24;
      const sw = tight ? 46 : 70;
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx, ground - 44, sw, 44);
      for (const f of [0.2, 0.55]) ctx.fillRect(sx + sw * f, ground - 78, sw * 0.18, 40);
      // Transformers: a core with two windings whose heights stand for their turns.
      const core = (x: number, a: number, b: number) => {
        const [cw, ch] = [tight ? 42 : 58, tight ? 58 : 74];
        const y = ground - ch - 4;
        ctx.lineWidth = tight ? 8 : 11;
        ctx.strokeStyle = '#64748b';
        ctx.strokeRect(x - cw / 2, y, cw, ch);
        ctx.lineWidth = tight ? 3 : 4;
        ctx.strokeStyle = `rgba(45, 212, 191, ${0.25 + 0.75 * Math.abs(Math.cos(wt.current))})`;
        ctx.strokeRect(x - cw / 2, y, cw, ch);
        [[-1, a], [1, b]].forEach(([side, n]) => {
          const rows = clamp(Math.round(2.2 * Math.log2(n / 12)), 2, 22);
          const gap = Math.min(5, (ch - 14) / rows);
          ctx.strokeStyle = '#e0a262';
          ctx.lineWidth = Math.max(1, gap * 0.55);
          ctx.beginPath();
          for (let i = 0; i < rows; i++) {
            const yy = y + ch / 2 + (i - (rows - 1) / 2) * gap;
            ctx.moveTo(x + (side * cw) / 2 - 8, yy + 1);
            ctx.lineTo(x + (side * cw) / 2 + 8, yy - 1);
          }
          ctx.stroke();
        });
        return cw;
      };
      const t1 = tight ? 92 : 170;
      const t2 = w - (tight ? 88 : 168);
      core(t1, N1, n2);
      core(t2, n2, 40);
      // The line, hung from pylons, glowing with the heat it gives off.
      const pylons = clamp(Math.round(2 + km / 60), 3, tight ? 5 : 8);
      const from = t1 + (tight ? 34 : 50);
      const to = t2 - (tight ? 34 : 50);
      const hot = clamp(Math.log10(density / 0.3) / 1.6, 0, 1);
      const top = ground - ph * 0.52;
      const spots = Array.from({ length: pylons }, (_, i) => from + ((to - from) * i) / (pylons - 1));
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.6;
      for (const x of spots) {
        ctx.beginPath();
        ctx.moveTo(x - 9, ground);
        ctx.lineTo(x, top - 10);
        ctx.lineTo(x + 9, ground);
        ctx.moveTo(x - 13, top);
        ctx.lineTo(x + 13, top);
        ctx.moveTo(x - 6, ground - 28);
        ctx.lineTo(x + 6, ground - 28);
        ctx.stroke();
      }
      const wire: [number, number][] = [[t1 + (tight ? 25 : 35), ground - 30]];
      spots.forEach((x, i) => {
        if (i) for (let k = 1; k < 8; k++) wire.push([spots[i - 1] + ((x - spots[i - 1]) * k) / 8, top + 26 * 4 * (k / 8) * (1 - k / 8)]);
        wire.push([x, top]);
      });
      wire.push([t2 - (tight ? 25 : 35), ground - 30]);
      if (hot > 0.05) {
        ctx.save();
        ctx.shadowColor = '#fb7185';
        ctx.shadowBlur = 24 * hot;
        drawPath(ctx, wire, `rgba(251, 113, 133, ${hot})`, 5);
        ctx.restore();
      }
      drawPath(ctx, wire, '#cbd5e1', 1.4 + (1.4 * area) / 800);
      flow(ctx, wire, INK.current, 11 * swing * clamp(0.4 + Math.log10(Math.max(1, amps)) / 3, 0.4, 1.8), 3.2, [1, 13]);
      flow(ctx, [[sx + sw, ground - 30], [t1 - (tight ? 24 : 34), ground - 30]], INK.current, 12 * swing, 3.2, [1, 9]);
      // Town, with its lamps lit whatever the cost.
      for (let i = 0; i < 4; i++) {
        const bw = tight ? 12 : 24;
        const x = t2 + (tight ? 30 : 46) + i * (bw + 2);
        const bh = [34, 52, 40, 26][i];
        ctx.fillStyle = '#334155';
        ctx.fillRect(x, ground - bh, bw, bh);
        ctx.fillStyle = '#fde68a';
        for (let r = 0; r < Math.floor(bh / 11); r++) for (let c = 0; c < (tight ? 1 : 2); c++) ctx.fillRect(x + 4 + c * 9, ground - bh + 5 + r * 10, 4, 5);
      }
      const mid = (from + to) / 2;
      label(ctx, `${written(V / 1000, 2)} kV, ${written(amps, 2)} A`, mid, top - 34 < 14 ? 14 : top - 34, INK.text, 'center', 'bold 14px ui-sans-serif, system-ui');
      label(ctx, `${km} km`, mid, ph - 12, INK.dim, 'center');
      label(ctx, `${written((watts + lost) / 1e6, 2)} MW sent`, tight ? 8 : 24, ph - 12, INK.dim, 'left');
      label(ctx, `${megawatts} MW used`, w - (tight ? 8 : 24), ph - 12, INK.dim, 'right');

      drawAxes(ctx, chart, [3, 4, 5, 6], [0, 0.5, 1], { xLabel: 'voltage of the line', fmtX: (v) => ['1 kV', '10 kV', '100 kV', '1000 kV'][v - 3], fmtY: (v) => `${100 * v}%` });
      above(ctx, chart, 'part of the power lost on the way');
      drawCurve(ctx, chart, Array.from({ length: 141 }, (_, i) => { const x = 2.6 + (3.5 * i) / 140; return [x, powerLine(watts, 10 ** x, R).share] as [number, number]; }), INK.pos, 2.5);
      line(ctx, chart.x(4), chart.top, chart.x(4), chart.top + chart.height, INK.exact, 1.3, [5, 5]);
      disc(ctx, chart.x(clamp(Math.log10(V), 2.6, 6.1)), chart.y(share), 6, INK.measured);
    },
    [w, h, wt.current, state, km, megawatts, area],
  );
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[460px] w-full overflow-hidden sm:h-[540px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`Power sent ${km} kilometres at ${written(V / 1000)} kilovolts. ${fmt(100 * share, 1)} per cent is lost in the wire.`} />
      </div>
      <DemoControls>
        <LabeledSlider label="Turns on the second coil of the first transformer (the first coil has 200)" value={logN} displayValue={n2.toLocaleString('en')} min={1.3} max={4.3} step={0.05} onValueChange={setLogN} />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Distance" value={km} displayValue={`${km} km`} min={5} max={400} step={5} onValueChange={setKm} />
          <LabeledSlider label="Power the town uses" value={megawatts} displayValue={`${megawatts} MW`} min={1} max={200} step={1} onValueChange={setMegawatts} />
          <LabeledSlider label="Copper in each wire" value={area} displayValue={`${area} mm²`} min={10} max={800} step={10} onValueChange={setArea} />
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sci(amps, 2)} A`} label="current in the line" />
          <DemoStat value={`${fmt(100 * share, share < 0.1 ? 2 : 0)}%`} label="of the power lost as heat" alarming={share > 0.3} />
          <DemoStat value={`${fmt(2 * km * area * 8.96e-3, 0)} t`} label="of copper in the line" />
          <DemoStat value={`${fmt(flux * 1000, 0)} mWb`} label="peak flux in the first core, at 50 Hz" />
        </div>
        <DemoCallout>
          {density > 6 ? (
            <>More than {fmt(Math.floor(density), 0)} amperes for each square millimetre of copper. Long before this the wire would sag and melt. Raise the voltage and the same power needs less current.</>
          ) : share > 0.15 ? (
            <>The station has to send {sci((watts + lost) / 1e6, 2)} MW for the town to get {megawatts}. Twice the voltage would halve the current and cut the loss to a quarter.</>
          ) : V > 4.5e5 ? (
            <>Hardly anything is lost. Voltages this high need tall pylons and long insulators, so engineers stop at a few hundred kilovolts, and go higher only for the longest lines.</>
          ) : (
            <>At {sci(V / 1000, 1)} kV only {fmt(100 * share, 1)}% is lost. Heat in the wire goes as the square of the current, and the transformer trades current for voltage with almost no loss of its own.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.current} dot>current, slowed down and not to scale</Key>
          <Key colour={INK.B}>magnetic flux in the cores</Key>
          <Key colour={INK.pos}>loss, and the glow of hot wire</Key>
          <Key colour={INK.measured} dot>this line</Key>
          <Key colour={INK.exact} dashed>with no transformer: the station’s own 10 kV</Key>
        </Legend>
        <DemoNote>One loop of wire, there and back, stands for the three of a real line, and the transformers are taken as perfect. Turns are drawn in proportion to the logarithm of their number. Real lines are mostly aluminium on a steel core, which is lighter for the same resistance.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function drawPath(ctx: CanvasRenderingContext2D, pts: readonly [number, number][], colour: string, width: number) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}
