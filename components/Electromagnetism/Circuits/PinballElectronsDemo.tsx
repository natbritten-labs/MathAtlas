'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeMetal, setTemperature, stepMetal, type Metal } from '@/lib/electromagnetism/drude';
import { mulberry } from '@/lib/electromagnetism/random';
import { DemoCallout, INK, Key, Legend, PlayButtons, above, calm, arrow, disc, drawAxes, drawCurve, fmt, line, panel, tick, useCanvas, useLatest, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** Electrons bouncing through a metal: why the current is proportional to the push. */

const NY = 9;
const ELECTRONS = 420;
/** Electrons whose tracks are drawn. */
const FOLLOWED = 3;
const TRACK = 160;
const DT = 0.02;
/** A reading averages this many units of time. */
const READING = 60;
interface Point {
  field: number;
  drift: number;
  heat: number;
  dirt: number;
}

export function PinballElectronsDemo() {
  const [field, setField] = useState(0.05);
  const [heat, setHeat] = useState(1);
  const [dirt, setDirt] = useState(0);
  const [points, setPoints] = useState<Point[]>([]);
  // The first set of readings takes itself, unless the reader prefers less movement.
  const [sweep, setSweep] = useState<number[]>(() => (calm() ? [] : [0.1, 0.15, 0.2, 0.25, 0.3]));
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [now, redraw] = useRedraw();
  const pic = { w, h: h * 0.52 };
  const nx = Math.max(8, Math.round((pic.w / Math.max(1, pic.h)) * NY));
  const metal = useRef<Metal | null>(null);
  const tracks = useRef<[number, number][][]>([]);
  const meter = useRef({ time: 0, carried: 0, settle: 12 });
  const live = useLatest({ field });

  useEffect(() => {
    if (!w) return;
    metal.current = makeMetal(nx, NY, ELECTRONS, heat, dirt, mulberry(7));
    tracks.current = Array.from({ length: FOLLOWED }, () => []);
    meter.current = { time: 0, carried: 0, settle: 12 };
    redraw();
    // The temperature is changed in place below, without starting again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nx, dirt, w > 0]);
  useEffect(() => {
    if (metal.current) setTemperature(metal.current, heat);
    meter.current = { time: 0, carried: 0, settle: 12 };
    redraw();
  }, [heat, field, redraw]);

  const keep = (p: Point) => setPoints((old) => [...old.filter((q) => Math.abs(q.field - p.field) > 1e-6 || q.heat !== p.heat || q.dirt !== p.dirt).slice(-30), p]);
  const advance = (time: number) => {
    const m = metal.current;
    if (!m) return;
    const t = meter.current;
    for (let n = Math.round(time / DT); n > 0; n--) {
      const before = m.carried;
      stepMetal(m, live.current.field, DT);
      if (t.settle > 0) t.settle -= DT;
      else {
        t.carried += m.carried - before;
        t.time += DT;
      }
    }
  };
  useSimLoop(
    (dt) => {
      const m = metal.current;
      if (!m) return;
      // Hurry through a sweep, stroll otherwise.
      const pieces = sweep.length ? 10 : 2;
      for (let p = 0; p < pieces; p++) {
        advance(Math.min(dt, 0.04) * (sweep.length ? 8 : 1.6));
        for (let i = 0; i < FOLLOWED; i++) {
          const track = tracks.current[i];
          track.push([m.e[4 * i], m.e[4 * i + 1]]);
          if (track.length > TRACK) track.shift();
        }
      }
      const t = meter.current;
      if (t.time >= READING) {
        keep({ field, drift: t.carried / t.time / ELECTRONS, heat, dirt });
        if (sweep.length) {
          setField(sweep[0]);
          setSweep(sweep.slice(1));
        } else meter.current = { time: 0, carried: 0, settle: 0 };
      }
      redraw();
    },
    running,
    box,
  );

  const s = pic.h / NY;
  const chart = panel(w, h, { x: 0, y: pic.h, w, h: h - pic.h }, [0, 0.32], [0, 1.8], { left: 46, right: 16, top: 30, bottom: 40 });
  const here = points.filter((p) => p.heat === heat && p.dirt === dirt && p.field > 0);
  const slope = here.length ? here.reduce((a, p) => a + p.field * p.drift, 0) / here.reduce((a, p) => a + p.field ** 2, 0) : null;
  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      const m = metal.current;
      ctx.fillStyle = '#10131f';
      ctx.fillRect(0, 0, w, pic.h);
      if (m && m.nx === nx) {
        const sx = w / nx;
        for (let k = 0; k < m.radius.length; k++) {
          const [x, y] = [((k % nx) + 0.5) * sx, (Math.floor(k / nx) + 0.5) * s];
          const r = m.radius[k] * s;
          disc(ctx, x, y, r + 4, m.foreign[k] ? 'rgba(192, 132, 252, 0.18)' : 'rgba(251, 146, 60, 0.12)');
          disc(ctx, x, y, r, m.foreign[k] ? INK.power : '#b45309');
        }
        for (let i = FOLLOWED; i < ELECTRONS; i++) disc(ctx, m.e[4 * i] * sx, m.e[4 * i + 1] * s, 1.7, 'rgba(56, 189, 248, 0.75)');
        tracks.current.forEach((track, i) => {
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          track.forEach(([x, y], k) => {
            const jump = k > 0 && (Math.abs(x - track[k - 1][0]) > nx / 2 || Math.abs(y - track[k - 1][1]) > NY / 2);
            if (k === 0 || jump) ctx.moveTo(x * sx, y * s);
            else ctx.lineTo(x * sx, y * s);
          });
          ctx.stroke();
          disc(ctx, m.e[4 * i] * sx, m.e[4 * i + 1] * s, 4, '#e0f2fe');
        });
        if (field > 0) arrow(ctx, 16, pic.h - 14, 16 + 260 * field + 14, pic.h - 14, INK.force, 3);
      }
      drawAxes(ctx, chart, [0, 0.1, 0.2, 0.3], [0, 0.5, 1, 1.5], { xLabel: 'push on each electron', fmtX: tick, fmtY: tick });
      above(ctx, chart, 'average drift, which is the current per electron');
      if (slope !== null) drawCurve(ctx, chart, [[0, 0], [0.32, 0.32 * slope]], INK.exact, 1.6, [6, 5]);
      for (const p of points) disc(ctx, chart.x(p.field), chart.y(p.drift), 4.5, p.heat === heat && p.dirt === dirt ? INK.measured : 'rgba(148, 163, 184, 0.45)');
      const t = meter.current;
      if (t.time > 4) {
        const v = t.carried / t.time / ELECTRONS;
        line(ctx, chart.x(field), chart.y(0), chart.x(field), chart.y(v), INK.current, 2);
        disc(ctx, chart.x(field), chart.y(v), 4, INK.current);
      }
    },
    [now, points, field, heat, dirt, w, h],
  );
  // How much less drift each unit of push buys at the strongest push than at the gentlest.
  const [weak, strong] = [Math.min(...here.map((p) => p.field)), Math.max(...here.map((p) => p.field))];
  const per = (f: number) => (here.find((p) => p.field === f)?.drift ?? 0) / f;
  const bend = here.length > 2 ? 1 - per(strong) / per(weak) : 0;
  const t = meter.current;
  const drift = t.time > 4 ? t.carried / t.time / ELECTRONS : null;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[480px] w-full overflow-hidden sm:h-[560px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label="Electrons bouncing between the ions of a metal, with their average drift plotted against the push" />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Push of the battery" value={field} displayValue={fmt(field, 2)} min={0} max={0.3} step={0.01} onValueChange={(v) => { setSweep([]); setField(v); }} />
          <LabeledSlider label="Temperature" value={heat} displayValue={`${fmt(heat, 1)} × room`} min={0.4} max={2} step={0.1} onValueChange={(v) => { setSweep([]); setHeat(v); }} />
          <LabeledSlider label="Foreign atoms" value={dirt} displayValue={`${fmt(100 * dirt, 0)}%`} min={0} max={0.3} step={0.05} onValueChange={(v) => { setSweep([]); setDirt(v); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton
            primary
            disabled={sweep.length > 0}
            onClick={() => {
              setField(0.05);
              setSweep([0.1, 0.15, 0.2, 0.25, 0.3]);
              meter.current = { time: 0, carried: 0, settle: 12 };
              setRunning(true);
            }}
          >
            {sweep.length ? 'Measuring…' : 'Measure at six pushes'}
          </ActionButton>
          <ActionButton onClick={() => setPoints([])} disabled={!points.length}>Clear the chart</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={drift === null ? 'settling' : fmt(drift, 2)} label="average drift; thermal speed is about 1" />
          <DemoStat value={slope ? fmt(1 / slope, 2) : '—'} label="resistance: push over drift" />
          <DemoStat value={String(here.length)} label="readings at these settings" />
        </div>
        <DemoCallout>
          {field === 0 ? (
            <>With no push the electrons still race about, in every direction equally. Their average goes nowhere, so there is no current.</>
          ) : here.length < 3 ? (
            <>Follow one of the pale tracks. Between bounces the push bends it a little to the side, and every bounce forgets it. Take readings at several pushes to see what survives on average.</>
          ) : bend > 0.15 ? (
            <>The strong pushes fall a little short of the line. They speed the electrons up between bounces, so that the next bounce comes sooner. Ohm’s law is a law for gentle pushes, and in a real wire the push is very gentle indeed.</>
          ) : (
            <>The readings lie close to a straight line through zero: twice the push, twice the current. That is Ohm’s law. {heat > 1.2 ? 'Hot ions shake more and are hit more often, so the line is flatter and the resistance higher.' : dirt > 0 ? 'Foreign atoms get in the way at any temperature.' : 'Now warm the metal up and measure again.'}</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.neg} dot>electrons (three have tracks)</Key>
          <Key colour="#b45309" dot>ions of the metal</Key>
          <Key colour={INK.power} dot>foreign atoms</Key>
          <Key colour={INK.current}>drift being measured now</Key>
          <Key colour={INK.exact} dashed>straight line through your readings</Key>
        </Legend>
        <DemoNote>
          Paul Drude’s model of 1900, in two dimensions and in units where ions are 1 apart and electrons fly at about 1 at room temperature. Each reading follows {ELECTRONS} electrons for {READING} units of time. The push is enormously exaggerated. In a copper wire with one ampere for each square millimetre the drift is under a tenth of a millimetre a second, while the electrons themselves move at over a thousand kilometres a second. They are also waves, which slip past a perfect row of ions; what really stops them is what the model shows, vibration and impurities.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
