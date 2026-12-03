'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { ATM, R_GAS } from '@/lib/thermo/constants';
import {
  buildCycle,
  drawnLoop,
  entropyAbove,
  heatCapacityV,
  legStates,
  pressureOf,
  stateAt,
  totals,
  type CycleName,
  type State,
  type TSPoint,
} from '@/lib/thermo/cycles';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { fillPath, line, useFrames, useRedraw } from './shared';

/**
 * The same loop in two planes: pressure against volume, where the area inside
 * is the work, and temperature against entropy, where the area under the top
 * is the heat taken in and the area under the bottom the heat given out.
 */

type Pick = CycleName | 'drawn';

const PICKS: { value: Pick; label: string }[] = [
  { value: 'carnot', label: 'Carnot' },
  { value: 'stirling', label: 'Stirling' },
  { value: 'regenerated', label: 'Stirling + regenerator' },
  { value: 'otto', label: 'Otto (petrol)' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'brayton', label: 'Brayton (jet)' },
  { value: 'drawn', label: 'Draw your own' },
];

const S_MAX = 20; // J/K, entropy range of the drawing plane
const T_MIN = 250;
const T_MAX = 1000;

interface Sample {
  state: State;
  S: number;
  heatSign: number;
  regenerated: boolean;
}

const round = (cx: number, cy: number, rx: number, ry: number): TSPoint[] =>
  Array.from({ length: 48 }, (_, i) => {
    const a = (-2 * Math.PI * i) / 48;
    return { S: cx + rx * Math.cos(a), T: cy + ry * Math.sin(a) };
  });

const PRESETS: { name: string; points: TSPoint[] }[] = [
  { name: 'Oval', points: round(10, 600, 6.5, 220) },
  { name: 'Triangle', points: [{ S: 3.5, T: 340 }, { S: 10, T: 860 }, { S: 16.5, T: 340 }] },
  { name: 'Box', points: [{ S: 3.5, T: 340 }, { S: 3.5, T: 860 }, { S: 16.5, T: 860 }, { S: 16.5, T: 340 }] },
  { name: 'Backwards oval', points: round(10, 600, 6.5, 220).reverse() },
];

/** Split long straight edges so that they curve correctly in the pressure–volume plane. */
function refine(points: readonly TSPoint[]): TSPoint[] {
  const out: TSPoint[] = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    const k = Math.max(1, Math.ceil(Math.max(Math.abs(b.S - a.S) / 0.75, Math.abs(b.T - a.T) / 25)));
    for (let j = 0; j < k; j++) out.push({ S: a.S + ((b.S - a.S) * j) / k, T: a.T + ((b.T - a.T) * j) / k });
  });
  return out;
}

const MARGIN = { left: 60, right: 12, top: 16, bottom: 38 };

export function PlanesPanel() {
  const [pick, setPick] = useState<Pick>('carnot');
  const [hot, setHot] = useState(800);
  const [cold, setCold] = useState(300);
  const [ratio, setRatio] = useState(3);
  const [gamma, setGamma] = useState(5 / 3);
  const [logs, setLogs] = useState(false);
  const [running, setRunning] = useState(true);
  const [drawn, setDrawn] = useState<TSPoint[]>(PRESETS[0].points);
  const [sketch, setSketch] = useState<TSPoint[] | null>(null);
  const [tick, redraw] = useRedraw();
  const phase = useRef(0);

  const zero: State = useMemo(() => ({ T: 300, V: (R_GAS * 300) / ATM / 8 }), []);
  const isDrawn = pick === 'drawn';
  const { samples, sums, used, limited } = useMemo(() => {
    const out: Sample[] = [];
    if (pick === 'drawn') {
      const points = refine(drawn);
      points.forEach((p, i) => {
        const next = points[(i + 1) % points.length];
        out.push({ state: stateAt(p.S, p.T, zero, gamma), S: p.S, heatSign: Math.sign(next.S - p.S), regenerated: false });
      });
      return { samples: out, sums: drawnLoop(drawn), used: ratio, limited: false };
    }
    const cycle = buildCycle(pick, { hot, cold, ratio, gamma });
    // Entropy counted from the corner of least entropy, so every loop starts at the left of its plane.
    const raw = cycle.legs.map((leg) => entropyAbove(leg.from, zero, gamma));
    const least = Math.min(...raw);
    for (const leg of cycle.legs) {
      const states = legStates(leg, gamma, 48);
      states.pop();
      for (const state of states) {
        out.push({ state, S: entropyAbove(state, zero, gamma) - least, heatSign: Math.sign(leg.heat), regenerated: leg.regenerated });
      }
    }
    return { samples: out, sums: totals(cycle.legs), used: cycle.ratio, limited: Math.abs(cycle.ratio - ratio) > 1e-9 };
  }, [pick, drawn, hot, cold, ratio, gamma, zero]);

  useFrames((dt) => {
    phase.current = (phase.current + dt / 7) % 1;
    redraw();
  }, running && !sketch);

  const at = samples[Math.floor(phase.current * samples.length) % Math.max(1, samples.length)];
  const sMax = isDrawn ? S_MAX : Math.max(1e-6, ...samples.map((s) => s.S));
  const tTop = isDrawn ? T_MAX : sums.hottest * 1.12;
  const engine = sums.work > 0;

  const coloured = (s: Sample) => (s.regenerated ? INK.other : s.heatSign > 0 ? INK.hot : s.heatSign < 0 ? INK.cold : INK.text);

  const tsPlot = (width: number, height: number) =>
    isDrawn
      ? makePlot(width, height, [0, S_MAX], [0, T_MAX * 1.02], MARGIN)
      : makePlot(width, height, [-0.12 * sMax, 1.12 * sMax], [0, tTop], MARGIN);

  const tsRef = useCanvas(
    (ctx, width, height) => {
      const plot = tsPlot(width, height);
      const [s0, s1] = isDrawn ? [0, S_MAX] : [-0.12 * sMax, 1.12 * sMax];
      drawAxes(ctx, plot, niceTicks(Math.max(0, s0), s1, 4), niceTicks(0, isDrawn ? T_MAX : tTop, 4), {
        xLabel: 'entropy of the gas (J/K per mole)',
        yLabel: 'temperature (K)',
      });
      const path: [number, number][] = samples.map((s) => [s.S, s.state.T]);
      const screen: [number, number][] = path.map(([S, T]) => [plot.x(S), plot.y(T)]);
      const floor = plot.y(0);
      // The box between the loop's own extremes.
      const left = Math.min(...samples.map((s) => s.S));
      const right = Math.max(...samples.map((s) => s.S));
      if (!sketch) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        // Heat given out: everything under the loop. Work: inside it.
        for (let i = 0; i < samples.length; i++) {
          const a = samples[i];
          const b = samples[(i + 1) % samples.length];
          if (a.regenerated || Math.sign(b.S - a.S) !== (engine ? -1 : 1)) continue;
          fillPath(
            ctx,
            [
              [plot.x(a.S), plot.y(a.state.T)],
              [plot.x(b.S), plot.y(b.state.T)],
              [plot.x(b.S), floor],
              [plot.x(a.S), floor],
            ],
            INK.coldSoft,
          );
        }
        fillPath(ctx, screen, INK.workSoft);
        ctx.restore();
        drawCurve(
          ctx,
          plot,
          [
            [left, sums.coldest],
            [left, sums.hottest],
            [right, sums.hottest],
            [right, sums.coldest],
            [left, sums.coldest],
          ],
          INK.exact,
          1.5,
          [6, 4],
        );
      }
      if (sketch) {
        drawCurve(ctx, plot, sketch.map((p) => [p.S, p.T]), INK.accent, 2.5);
        label(ctx, 'let go to close the loop', plot.left + plot.width / 2, plot.top + 14, INK.dim, 'center');
      } else {
        samples.forEach((s, i) => {
          const next = samples[(i + 1) % samples.length];
          drawCurve(ctx, plot, [[s.S, s.state.T], [next.S, next.state.T]], coloured(s), 2.5, s.regenerated ? [3, 3] : []);
        });
        if (at) {
          line(ctx, plot.x(at.S), plot.y(at.state.T), plot.x(at.S), floor, 'rgba(226, 232, 240, 0.25)', 1, [2, 4]);
          disc(ctx, plot.x(at.S), plot.y(at.state.T), 6, INK.accent);
        }
        if (isDrawn) label(ctx, 'draw a loop here', plot.left + plot.width - 8, plot.top + 14, INK.dim, 'right');
        const cx = plot.x((left + right) / 2);
        if (engine && plot.y(sums.coldest) < floor - 22 && !isDrawn && pick !== 'regenerated') label(ctx, 'heat out', cx, (plot.y(sums.coldest) + floor) / 2, INK.cold, 'center');
        if (engine && plot.y(sums.coldest) - plot.y(sums.hottest) > 40 && pick === 'carnot') label(ctx, 'work', cx, (plot.y(sums.coldest) + plot.y(sums.hottest)) / 2, INK.work, 'center');
      }
    },
    [tick, samples, sketch, sMax, tTop],
  );

  const pvRef = useCanvas(
    (ctx, width, height) => {
      const vs = samples.map((s) => s.state.V * 1000);
      const ps = samples.map((s) => pressureOf(s.state) / ATM);
      const v1 = Math.max(...vs);
      const p1 = Math.max(...ps);
      const v0 = Math.min(...vs);
      const p0 = Math.min(...ps);
      const fx = (v: number) => (logs ? Math.log10(v) : v);
      const xr: [number, number] = logs ? [fx(v0) - 0.1, fx(v1) + 0.1] : [0, 1.08 * v1];
      const yr: [number, number] = logs ? [fx(p0) - 0.1, fx(p1) + 0.1] : [0, 1.08 * p1];
      const plot = makePlot(width, height, xr, yr, MARGIN);
      const text = (v: number) => {
        const x = logs ? 10 ** v : v;
        return String(Number(x.toPrecision(2)));
      };
      const ticks = ([a, b]: [number, number]) => {
        if (!logs) return niceTicks(a, b, 4);
        const out: number[] = [];
        for (let e = Math.floor(a); e <= b; e++) for (const m of b - a > 2 ? [1] : [1, 2, 5]) {
          const t = e + Math.log10(m);
          if (t >= a && t <= b) out.push(t);
        }
        return out;
      };
      drawAxes(ctx, plot, ticks(xr), ticks(yr), { xLabel: 'volume (litres per mole)', yLabel: 'pressure (atm)', fmtX: text, fmtY: text });
      const screen: [number, number][] = samples.map((_, i) => [plot.x(fx(vs[i])), plot.y(fx(ps[i]))]);
      if (!sketch) {
        if (!logs) fillPath(ctx, screen, INK.workSoft);
        samples.forEach((s, i) => {
          const k = (i + 1) % samples.length;
          drawCurve(ctx, plot, [[fx(vs[i]), fx(ps[i])], [fx(vs[k]), fx(ps[k])]], coloured(s), 2.5, s.regenerated ? [3, 3] : []);
        });
        if (at) disc(ctx, plot.x(fx(at.state.V * 1000)), plot.y(fx(pressureOf(at.state) / ATM)), 6, INK.accent);
      }
    },
    [tick, samples, logs, sketch],
  );

  const pointAt = (e: React.PointerEvent<HTMLCanvasElement>): TSPoint => {
    const [px, py] = pointerPos(e);
    const plot = tsPlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    return {
      S: clamp(plot.xInv(px), 0.5, S_MAX - 0.5),
      T: clamp(((plot.top + plot.height - py) / plot.height) * T_MAX * 1.02, T_MIN, T_MAX),
    };
  };
  const finish = () => {
    if (!sketch) return;
    const spanS = Math.max(...sketch.map((p) => p.S)) - Math.min(...sketch.map((p) => p.S));
    const spanT = Math.max(...sketch.map((p) => p.T)) - Math.min(...sketch.map((p) => p.T));
    const area = Math.abs(drawnLoop(sketch).work);
    if (sketch.length > 4 && spanS > 0.5 && spanT > 10 && area > 5) {
      setDrawn(sketch);
      phase.current = 0;
      setRunning(true);
    }
    setSketch(null);
  };

  const meanHot = sums.heatIn / sums.entropyIn;
  const meanCold = sums.heatOut / sums.entropyOut;
  return (
    <div>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={pvRef} className="h-[290px] w-full" role="img" aria-label="The loop in the pressure–volume plane" />
        {/* Only the drawing plane takes over touch scrolling. */}
        <canvas
          ref={tsRef}
          className={`h-[290px] w-full ${isDrawn ? 'cursor-crosshair touch-none' : ''}`}
          role="img"
          aria-label={isDrawn ? 'Temperature against entropy: draw a closed loop here' : 'The same loop in the temperature–entropy plane, inside the box of its extreme temperatures'}
          onPointerDown={(e) => {
            if (!isDrawn) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setSketch([pointAt(e)]);
          }}
          onPointerMove={(e) => {
            if (!sketch) return;
            const p = pointAt(e);
            const last = sketch[sketch.length - 1];
            if (Math.hypot((p.S - last.S) / S_MAX, (p.T - last.T) / T_MAX) > 0.012 && sketch.length < 400) setSketch([...sketch, p]);
          }}
          onPointerUp={finish}
          onPointerCancel={() => setSketch(null)}
        />
      </div>
      <DemoControls>
        <OptionGroup options={PICKS} value={pick} onValueChange={setPick} aria-label="Which cycle" />
        {isDrawn ? (
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((preset) => (
              <ActionButton key={preset.name} onClick={() => setDrawn(preset.points)}>
                {preset.name}
              </ActionButton>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <LabeledSlider label="Hottest" value={hot} displayValue={`${hot} K`} min={450} max={2000} step={10} tone="rose" onValueChange={setHot} />
            <LabeledSlider label="Coldest" value={cold} displayValue={`${cold} K`} min={250} max={400} step={5} tone="blue" onValueChange={setCold} />
            <LabeledSlider
              label={pick === 'carnot' || pick === 'stirling' || pick === 'regenerated' ? 'Volume ratio of the constant-temperature strokes' : 'Compression ratio'}
              value={ratio}
              displayValue={fixed(used, 2)}
              min={1.5}
              max={20}
              step={0.5}
              onValueChange={setRatio}
            />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRunning((r) => !r)} primary={!running}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <OptionGroup
            options={[
              { value: 'argon', label: 'Argon, γ = 5/3' },
              { value: 'air', label: 'Air, γ = 7/5' },
            ]}
            value={gamma > 1.5 ? 'argon' : 'air'}
            onValueChange={(v) => setGamma(v === 'argon' ? 5 / 3 : 7 / 5)}
            aria-label="Working gas"
          />
          <ToggleButton pressed={logs} onPressedChange={setLogs}>
            Logarithmic P–V axes
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(sums.heatIn, 0)} J`} label="heat in, per mole per cycle" tone="rose" />
          <DemoStat value={`${fixed(sums.heatOut, 0)} J`} label="heat out" tone="blue" />
          <DemoStat value={`${fixed(sums.work, 0)} J`} label="net work, the area inside" tone="amber" />
          <DemoStat value={engine ? `${fixed(100 * sums.efficiency, 1)}%` : 'runs backwards'} label="efficiency of this loop" />
          <DemoStat value={`${fixed(100 * sums.carnot, 1)}%`} label={`Carnot’s limit for its extremes, ${fixed(sums.coldest, 0)} K and ${fixed(sums.hottest, 0)} K`} tone="teal" />
          <DemoStat value={`${fixed(meanHot, 0)} K`} label="average temperature at which heat goes in" tone="rose" />
          <DemoStat value={`${fixed(meanCold, 0)} K`} label="average temperature at which heat comes out" tone="blue" />
          <DemoStat value={engine ? `${fixed(100 * (1 - meanCold / meanHot), 1)}%` : '—'} label="1 − (average out ÷ average in): the same efficiency" tone="teal" />
        </div>
        <DemoCallout>{comment(pick, engine, limited)}</DemoCallout>
        <Legend>
          <Key colour={INK.hot}>heat going in</Key>
          <Key colour={INK.cold}>heat coming out</Key>
          <Key colour={INK.text}>insulated</Key>
          <Key colour={INK.work}>work, the area inside</Key>
          {pick === 'regenerated' && <Key colour={INK.other} dashed>heat stored and returned by the regenerator</Key>}
          <Key colour={INK.exact} dashed>
            box of the loop’s own extremes
          </Key>
        </Legend>
        <DemoNote>
          One mole of an ideal gas with heat capacity {fixed(heatCapacityV(gamma), 1)} J/K at constant volume, taken slowly enough to be in
          balance at every moment. Entropy is counted from {isDrawn ? 'an arbitrary zero' : 'the loop’s own lowest point'}; only changes matter. In the
          temperature–entropy plane heat is the area under the path, down to absolute zero.
        </DemoNote>
      </DemoControls>
    </div>
  );
}

function comment(pick: Pick, engine: boolean, limited: boolean): string {
  if (limited) {
    return pick === 'diesel'
      ? 'These temperatures do not allow the compression ratio you asked for, so the nearest possible one is drawn. Too much compression and the gas is already at its hottest before any fuel burns; too little and the piston runs out of room before the burning is finished.'
      : 'These temperatures do not allow that much compression: squeezing alone would heat the gas past its hottest. At the most that is possible the loop is nearly a Carnot engine, and almost nothing is left inside it. Efficient, and useless.';
  }
  if (!engine) return 'Drawn anticlockwise, the loop takes in heat while it is cold and gives out more while it is hot, and the difference is work you have to put in. It is a refrigerator.';
  switch (pick) {
    case 'carnot':
      return 'All the heat goes in at the hottest temperature and all of it comes out at the coldest, so the loop is a rectangle that fills its box. No loop between these temperatures can do better.';
    case 'stirling':
      return 'The gas must be warmed from cold to hot once a cycle, and here the hot reservoir does it all, most of it at temperatures below the hottest. Switch on the regenerator to see what that costs.';
    case 'regenerated':
      return 'The heat given up while cooling is stored in a metal mesh and handed back while warming, at the same temperatures. The reservoirs now see only the two level strokes, and the efficiency is Carnot’s exactly.';
    case 'otto':
      return 'The fuel heats the gas from its compressed temperature up to the hottest, so the average is well below the top. The efficiency depends only on the compression ratio; raise the hottest temperature and you get more work, but the same fraction of the heat.';
    case 'diesel':
      return 'The fuel burns at constant pressure as the piston moves out. For the same compression ratio that is a little worse than Otto; a diesel engine wins by compressing much more.';
    case 'brayton':
      return 'A compressor, a burner and a turbine, all running continuously. Here the gas goes out at constant pressure, so it carries heat away over a whole range of temperatures. A combined-cycle plant uses that waste heat to raise steam.';
    default:
      return 'Any shape you draw stays inside its box, touching the top and the bottom somewhere. Heat that goes in below the top, or comes out above the bottom, lowers the efficiency. Only a rectangle fills the box.';
  }
}
