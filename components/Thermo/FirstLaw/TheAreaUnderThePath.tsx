'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  curvePressure,
  gammaOf,
  internalEnergy,
  legEnd,
  legPoints,
  runningAccount,
  temperature,
  type Domain,
  type Leg,
  type PathAccount,
  type State,
} from '@/lib/thermo/first-law';
import { R_GAS } from '@/lib/thermo/constants';
import { INK, arrow, disc, drawAxes, drawCurve, heatColour, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { drawSignedBars, line, signed, useRedraw } from './shared';

/**
 * The pressure–volume plane for one mole of ideal gas. The reader draws a path,
 * freehand or leg by leg; the area under it is the work done by the gas, the
 * heat follows from the first law, and a table compares their paths.
 */

const DOMAIN: Domain = { V: [4, 40], P: [20, 400] };
const A: State = { V: 10, P: 300 };
const B: State = { V: 32, P: 150 };
const SNAP = 26; // pixels
const MAX_POINTS = 6000;

type Tool = 'free' | Exclude<Leg, 'straight'>;
const TOOLS: { value: Tool; label: string }[] = [
  { value: 'free', label: 'Freehand' },
  { value: 'isotherm', label: 'Constant temperature' },
  { value: 'adiabat', label: 'No heat (adiabat)' },
  { value: 'isobar', label: 'Constant pressure' },
  { value: 'isochore', label: 'Constant volume' },
];
type Ends = 'open' | 'loop';
const ENDS: { value: Ends; label: string }[] = [
  { value: 'open', label: 'From A to B' },
  { value: 'loop', label: 'Loop: back to A' },
];
const GASES = [
  { value: 3, label: 'f = 3: helium, argon' },
  { value: 5, label: 'f = 5: nitrogen, air' },
  { value: 6, label: 'f = 6: steam, roughly' },
];

const at = (V: number, P: number): State => ({ V, P });
/** Corners joined leg by leg; each adiabat or isotherm ends where its curve meets the given volume. */
function build(start: State, legs: [Leg, State][], f: number): State[] {
  const path = [start];
  for (const [kind, to] of legs) {
    const from = path[path.length - 1];
    const end = kind === 'isotherm' || kind === 'adiabat' ? { V: to.V, P: curvePressure(kind, from, to.V, f) } : to;
    path.push(...legPoints(kind, from, end, f).slice(1));
  }
  return path;
}

interface Ready {
  name: string;
  make: (f: number) => State[];
}
const READY: Record<Ends, Ready[]> = {
  open: [
    { name: 'Straight line', make: (f) => build(A, [['straight', B]], f) },
    { name: 'Expand, then cool', make: (f) => build(A, [['isobar', at(B.V, A.P)], ['isochore', B]], f) },
    { name: 'Cool, then expand', make: (f) => build(A, [['isochore', at(A.V, B.P)], ['isobar', B]], f) },
    { name: 'Isotherm, then heat', make: (f) => build(A, [['isotherm', B], ['isochore', B]], f) },
    { name: 'Adiabat, then heat', make: (f) => build(A, [['adiabat', B], ['isochore', B]], f) },
  ],
  loop: [
    { name: 'Rectangle, clockwise', make: (f) => build(A, [['isobar', at(30, 300)], ['isochore', at(30, 100)], ['isobar', at(10, 100)], ['isochore', A]], f) },
    { name: 'Rectangle, anticlockwise', make: (f) => build(A, [['isochore', at(10, 100)], ['isobar', at(30, 100)], ['isochore', at(30, 300)], ['isobar', A]], f) },
    {
      name: 'Two isotherms, clockwise',
      make: (f) => build(A, [['isotherm', at(28, 0)], ['isochore', at(28, 60)], ['isotherm', at(10, 0)], ['isochore', A]], f),
    },
    { name: 'There and back', make: (f) => build(A, [['straight', B], ['straight', A]], f) },
  ],
};

interface Row {
  name: string;
  ends: Ends;
  f: number;
  account: PathAccount;
}

/** Colour for an absolute temperature: blue near 100 K, pale at about 500 K, red at 1300 K. */
const kelvinColour = (T: number) => heatColour(T / 1300);

/** A cartoon gas: points moving at a speed set by the temperature. Not a simulation of collisions. */
function newCartoon() {
  const dots: { x: number; y: number; dx: number; dy: number }[] = [];
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996;
    dots.push({ x: (i * 0.618) % 1, y: (i * 0.7549) % 1, dx: Math.cos(a), dy: Math.sin(a) });
  }
  return dots;
}

const MARGIN = { left: 54, right: 14, top: 16, bottom: 40 };

export function TheAreaUnderThePath() {
  const [f, setF] = useState(5);
  const [ends, setEnds] = useState<Ends>('open');
  const [tool, setTool] = useState<Tool>('free');
  // The path drawn so far, and where each of its legs began, for Undo.
  const [path, setPath] = useState<State[]>(() => READY.open[1].make(5));
  const [marks, setMarks] = useState<number[]>([]);
  const [complete, setComplete] = useState(true);
  const [name, setName] = useState(READY.open[1].name);
  const [preview, setPreview] = useState<State[]>([]);
  const [curves, setCurves] = useState(true);
  const [rows, setRows] = useState<Row[]>(() =>
    [READY.open[1], READY.open[2]].map((r) => ({ name: r.name, ends: 'open' as Ends, f: 5, account: runningAccount(r.make(5), 5).at(-1)! })),
  );
  const [playing, setPlaying] = useState(true);
  const [tick, redraw] = useRedraw();
  const drawn = useRef(0);
  const progress = useRef(0);
  const cartoon = useRef(newCartoon());
  const pointer = useRef<{ from: State; last: State } | null>(null);

  const goal = ends === 'loop' ? A : B;
  const account = useMemo(() => runningAccount(path, f), [path, f]);
  const total = account[account.length - 1];
  const end = path[path.length - 1];

  // Distance along the path in chart units, so the marker moves steadily.
  const lengths = useMemo(() => {
    const out = [0];
    for (let i = 1; i < path.length; i++) {
      out.push(out[i - 1] + Math.hypot((path[i].V - path[i - 1].V) / 36, (path[i].P - path[i - 1].P) / 380));
    }
    return out;
  }, [path]);

  const finish = (points: State[], title: string, gas = f, kind = ends) => {
    setPath(points);
    setPreview([]);
    setComplete(true);
    setName(title);
    progress.current = 0;
    setPlaying(true);
    setRows((r) => [...r.slice(-6), { name: title, ends: kind, f: gas, account: runningAccount(points, gas).at(-1)! }]);
  };
  const clear = () => {
    setPath([A]);
    setMarks([]);
    setPreview([]);
    setComplete(false);
    setName('');
    progress.current = 1;
  };
  const closeUp = (points: State[]) => {
    const last = points[points.length - 1];
    const tail = legPoints('straight', last, goal, f, 60).slice(1);
    finish([...points, ...tail], `My path ${++drawn.current}`);
    setMarks([]);
  };

  const advance = (dt: number) => {
    if (playing && path.length > 1 && !pointer.current) {
      progress.current += dt / 6;
      if (progress.current > 1.25) progress.current = 0;
    }
    const V = here.V;
    const speed = Math.sqrt(Math.max(1, temperature(here)) / 300) * 0.5;
    for (const d of cartoon.current) {
      // Positions are fractions of the cylinder, so a long cylinder takes longer to cross.
      d.x += (d.dx * speed * dt * 22) / Math.max(V, 1);
      d.y += d.dy * speed * dt * 1.1;
      if (d.x < 0 || d.x > 1) {
        d.dx = -d.dx;
        d.x = Math.min(1, Math.max(0, d.x));
      }
      if (d.y < 0 || d.y > 1) {
        d.dy = -d.dy;
        d.y = Math.min(1, Math.max(0, d.y));
      }
    }
    redraw();
  };

  // Where the marker is.
  const s = Math.min(1, progress.current) * lengths[lengths.length - 1];
  let k = 0;
  if (complete && path.length > 1) {
    let lo = 0;
    let hi = lengths.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (lengths[mid] <= s) lo = mid;
      else hi = mid;
    }
    k = progress.current >= 1 ? path.length - 1 : lo;
  } else k = path.length - 1;
  const here = preview.length > 0 ? preview[preview.length - 1] : path[Math.min(k, path.length - 1)];
  const sofar = account[Math.min(k, account.length - 1)];
  useAnimationLoop(advance, true);

  const plotFor = (width: number, height: number) => makePlot(width, height, [0, DOMAIN.V[1] + 1], [0, DOMAIN.P[1] + 10], MARGIN);
  const toState = (e: React.PointerEvent<HTMLCanvasElement>): State => {
    const [px, py] = pointerPos(e);
    const plot = plotFor(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    return { V: plot.xInv(px), P: ((plot.top + plot.height - py) / plot.height) * (DOMAIN.P[1] + 10) };
  };
  const pixelsFrom = (e: React.PointerEvent<HTMLCanvasElement>, p: State) => {
    const [px, py] = pointerPos(e);
    const plot = plotFor(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    return Math.hypot(px - plot.x(p.V), py - plot.y(p.P));
  };
  const near = (width: number, height: number, p: State, q: State) => {
    const plot = plotFor(width, height);
    return Math.hypot(plot.x(p.V) - plot.x(q.V), plot.y(p.P) - plot.y(q.P)) < SNAP;
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const starting = complete;
    const from = starting ? A : end;
    // Drawing begins at A, or carries on from the end of an unfinished path.
    if (pixelsFrom(e, from) > 44) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointer.current = { from, last: from };
    if (starting) {
      clear();
      setMarks([0]);
    } else {
      setMarks((m) => [...m, path.length - 1]);
    }
    setPreview([from]);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = pointer.current;
    if (!p) return;
    const target = toState(e);
    if (tool === 'free') {
      const to = legEnd('straight', p.last, target, f, DOMAIN);
      const distance = Math.hypot((to.V - p.last.V) / 36, (to.P - p.last.P) / 380);
      if (distance < 0.004) return;
      const pieces = legPoints('straight', p.last, to, f, Math.max(1, Math.ceil(distance / 0.02))).slice(1);
      p.last = to;
      setPreview((q) => (q.length < MAX_POINTS ? [...q, ...pieces] : q));
    } else {
      setPreview(legPoints(tool, p.from, legEnd(tool, p.from, target, f, DOMAIN), f));
    }
  };
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointer.current) return;
    pointer.current = null;
    if (preview.length < 2) {
      setPreview([]);
      setMarks((m) => m.slice(0, -1));
      return;
    }
    const points = [...path, ...preview.slice(1)];
    const last = points[points.length - 1];
    const { clientWidth, clientHeight } = e.currentTarget;
    if (points.length > 8 && near(clientWidth, clientHeight, last, goal)) {
      closeUp(points);
    } else {
      setPath(points);
      setPreview([]);
      progress.current = 1;
    }
  };

  const shown = preview.length > 1 ? [...path, ...preview.slice(1)] : path;
  const shownTotal = preview.length > 1 ? runningAccount(shown, f).at(-1)! : total;

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = plotFor(width, height);
      // Temperature as a wash of colour.
      const cell = 14;
      ctx.save();
      ctx.globalAlpha = 0.16;
      for (let x = plot.left; x < plot.left + plot.width; x += cell) {
        for (let y = plot.top; y < plot.top + plot.height; y += cell) {
          const V = plot.xInv(x + cell / 2);
          const P = ((plot.top + plot.height - y - cell / 2) / plot.height) * (DOMAIN.P[1] + 10);
          ctx.fillStyle = kelvinColour(temperature({ V, P }));
          ctx.fillRect(x, y, Math.min(cell, plot.left + plot.width - x), Math.min(cell, plot.top + plot.height - y));
        }
      }
      ctx.restore();
      for (const T of width < 480 ? [100, 200, 500, 800, 1200] : [100, 200, 300, 500, 800, 1200]) {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 120; i++) {
          const V = 0.5 + (i / 120) * (DOMAIN.V[1] + 0.5);
          pts.push([V, (R_GAS * T) / V]);
        }
        ctx.globalAlpha = 0.65;
        drawCurve(ctx, plot, pts, kelvinColour(T), 1);
        ctx.globalAlpha = 1;
        const V = Math.min(DOMAIN.V[1] - 2, Math.max(5, (R_GAS * T) / 385));
        const P = (R_GAS * T) / V;
        label(ctx, `${T} K`, plot.x(V) + 4, Math.max(plot.top + 8, plot.y(P) - 8), kelvinColour(T), V > 30 ? 'center' : 'left');
      }
      // The area under the path: with a sign, going forwards or back.
      const area = new Path2D();
      area.moveTo(plot.x(shown[0].V), plot.y(0));
      for (const q of shown) area.lineTo(plot.x(q.V), plot.y(q.P));
      area.lineTo(plot.x(shown[shown.length - 1].V), plot.y(0));
      area.closePath();
      ctx.fillStyle = INK.workSoft;
      ctx.fill(area, 'evenodd');
      drawAxes(ctx, plot, [0, 10, 20, 30, 40], [0, 100, 200, 300, 400], {
        xLabel: 'volume (litres)',
        yLabel: 'pressure (kPa)',
      });
      if (curves) {
        const from = complete || preview.length > 0 ? A : end;
        for (const [kind, dash] of [['isotherm', [2, 4]], ['adiabat', [8, 4]]] as ['isotherm' | 'adiabat', number[]][]) {
          const pts: [number, number][] = [];
          for (let i = 0; i <= 100; i++) {
            const V = DOMAIN.V[0] + ((DOMAIN.V[1] - DOMAIN.V[0]) * i) / 100;
            pts.push([V, curvePressure(kind, from, V, f)]);
          }
          drawCurve(ctx, plot, pts, INK.exact, 1.5, dash);
        }
      }
      drawCurve(ctx, plot, shown.map((q) => [q.V, q.P]), INK.work, 3);
      // Direction of travel.
      for (const s of [0.3, 0.7]) {
        const i = Math.floor(s * (shown.length - 1));
        if (shown.length < 12 || i < 2) continue;
        const a = shown[i - 2];
        const b = shown[Math.min(shown.length - 1, i + 2)];
        const dx = plot.x(b.V) - plot.x(a.V);
        const dy = plot.y(b.P) - plot.y(a.P);
        const l = Math.hypot(dx, dy) || 1;
        arrow(ctx, plot.x(a.V) - (dx / l) * 4, plot.y(a.P) - (dy / l) * 4, (dx / l) * 16, (dy / l) * 16, INK.text, 2);
      }
      const ring = (p: State, text: string) => {
        disc(ctx, plot.x(p.V), plot.y(p.P), 7, INK.background);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(plot.x(p.V), plot.y(p.P), 7, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, text, plot.x(p.V) + 12, plot.y(p.P) - 12, INK.text, 'left');
      };
      ring(A, 'A');
      if (ends === 'open') ring(B, 'B');
      if (!complete && preview.length === 0) {
        ctx.strokeStyle = INK.text;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(plot.x(end.V), plot.y(end.P), 13, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      disc(ctx, plot.x(here.V), plot.y(here.P), 6, INK.accent);
      label(ctx, `${fixed(temperature(here), 0)} K`, plot.x(here.V) + 10, plot.y(here.P) + 14, INK.text, here.V > 34 ? 'right' : 'left');
    },
    [tick, shown, f, ends, curves, complete],
  );

  const cylinderRef = useCanvas(
    (ctx, width, height) => {
      const T = temperature(here);
      const left = 16;
      const top = 30;
      const h = height - top - 18;
      const full = width - 60;
      const w = Math.max(10, (full * here.V) / DOMAIN.V[1]);
      ctx.fillStyle = INK.panel;
      ctx.fillRect(left, top, w, h);
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(left + full + 6, top - 2);
      ctx.lineTo(left - 2, top - 2);
      ctx.lineTo(left - 2, top + h + 2);
      ctx.lineTo(left + full + 6, top + h + 2);
      ctx.stroke();
      const colour = kelvinColour(T);
      for (const d of cartoon.current) disc(ctx, left + 4 + d.x * (w - 8), top + 4 + d.y * (h - 8), 3, colour);
      ctx.fillStyle = INK.work;
      ctx.fillRect(left + w, top, 9, h);
      ctx.fillRect(left + w + 9, top + h / 2 - 3, Math.max(0, width - left - w - 9), 6);
      label(ctx, `${fixed(here.V, 1)} L, ${fixed(here.P, 0)} kPa, ${fixed(T, 0)} K`, left, 14, INK.text);
    },
    [tick, f],
  );

  const barsRef = useCanvas(
    (ctx, width) => {
      const now = preview.length > 1 ? shownTotal : sofar;
      const max = Math.max(2000, Math.abs(total.workBy), Math.abs(total.heat), Math.abs(total.change), Math.abs(now.heat), Math.abs(now.workBy)) * 1.05;
      drawSignedBars(
        ctx,
        12,
        12,
        width - 24,
        [
          { name: 'heat in, Q', value: now.heat, colour: now.heat >= 0 ? INK.hot : INK.cold },
          { name: 'work by gas, W', value: now.workBy, colour: INK.work },
          { name: 'energy gained', value: now.change, colour: INK.energy },
        ],
        max,
        (v) => `${signed(v / 1000, 2)} kJ`,
      );
      line(ctx, 12, 90, width - 12, 90, INK.grid, 1);
      label(ctx, 'energy gained = Q − W', 12, 102, INK.dim);
    },
    [tick, shown, f],
  );

  const clockwise = total.workBy > 0;
  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[1.5fr_1fr]" style={{ background: INK.background }}>
        <canvas
          ref={chartRef}
          className="h-[380px] w-full cursor-crosshair touch-none md:h-[430px]"
          role="img"
          aria-label={`Pressure against volume for one mole of gas, with a path from A${ends === 'open' ? ' to B' : ' back to A'}. Drag from A to draw a new path.`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        <div>
          <canvas ref={cylinderRef} className="h-[170px] w-full md:h-[250px]" role="img" aria-label={`A cylinder of gas at ${fixed(temperature(here), 0)} kelvin`} />
          <canvas
            ref={barsRef}
            className="h-[120px] w-full md:h-[180px]"
            role="img"
            aria-label={`So far: heat in ${fixed(sofar.heat, 0)} joules, work done by the gas ${fixed(sofar.workBy, 0)} joules, energy gained ${fixed(sofar.change, 0)} joules`}
          />
        </div>
      </div>
      <DemoControls>
        <div className="space-y-1 text-xs text-muted-foreground">
          <p>{complete ? 'Drag from A to draw your own path. Draw with' : 'Carry on from the dashed ring. Draw with'}</p>
          <OptionGroup options={TOOLS} value={tool} onValueChange={setTool} aria-label="Drawing tool" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={complete || (ends === 'loop' && path.length < 2)}
            onClick={() => closeUp(path)}
          >
            Straight to {ends === 'loop' ? 'A' : 'B'}
          </ActionButton>
          <ActionButton
            disabled={complete || marks.length === 0}
            onClick={() => {
              setPath((p) => p.slice(0, Math.max(1, marks[marks.length - 1] + 1)));
              setMarks((m) => m.slice(0, -1));
            }}
          >
            Undo
          </ActionButton>
          <ActionButton onClick={clear}>Clear path</ActionButton>
          <ActionButton onClick={() => setPlaying((v) => !v)}>{playing ? 'Pause' : 'Play'}</ActionButton>
          <ToggleButton pressed={curves} onPressedChange={setCurves}>
            Isotherm and adiabat
          </ToggleButton>
        </div>
        <OptionGroup
          options={ENDS}
          value={ends}
          onValueChange={(next) => {
            setEnds(next);
            setMarks([]);
            finish(READY[next][next === 'loop' ? 0 : 1].make(f), READY[next][next === 'loop' ? 0 : 1].name, f, next);
          }}
          aria-label="Where the path ends"
        />
        <div className="space-y-1 text-xs text-muted-foreground">
          <p>Ready-made paths</p>
          <div className="flex flex-wrap gap-2">
            {READY[ends].map((r) => (
              <ActionButton
                key={r.name}
                onClick={() => {
                  setMarks([]);
                  finish(r.make(f), r.name);
                }}
              >
                {r.name}
              </ActionButton>
            ))}
          </div>
        </div>
        <div className="space-y-1 text-xs text-muted-foreground">
          <p>Ways each molecule can move, f</p>
          <OptionGroup
            options={GASES}
            value={f}
            onValueChange={(next) => {
              setF(next);
              // A ready-made path is rebuilt, because its adiabats change shape; a drawn one is cleared.
              const ready = READY[ends].find((r) => r.name === name);
              setMarks([]);
              if (ready && complete) finish(ready.make(next), ready.name, next);
              else clear();
            }}
            aria-label="Degrees of freedom"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${signed(shownTotal.workBy, 0)} J`} label={`work done by the gas${ends === 'loop' ? ': net area' : ': area under the path'}`} tone="amber" />
          <DemoStat value={`${signed(shownTotal.heat, 0)} J`} label={`heat in: ${fixed(shownTotal.heatIn, 0)} J in, ${fixed(shownTotal.heatOut, 0)} J out`} tone={shownTotal.heat >= 0 ? 'rose' : 'blue'} />
          <DemoStat value={`${signed(shownTotal.change, 0)} J`} label="change in internal energy" tone="orange" />
          <DemoStat value={fixed(gammaOf(f), 3)} label="γ = 1 + 2/f: where they cross, the adiabat is this many times as steep as the isotherm" tone="teal" />
        </div>
        {rows.length > 0 && (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[500px] text-left text-xs">
              <caption className="sr-only">Paths taken, with heat, work and change of energy</caption>
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-3 font-normal">path</th>
                  <th className="py-1 pr-3 font-normal">ends</th>
                  <th className="py-1 pr-3 font-normal">f</th>
                  <th className="py-1 pr-3 font-normal">heat in, Q</th>
                  <th className="py-1 pr-3 font-normal">work by gas, W</th>
                  <th className="py-1 font-normal">ΔU = Q − W</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {rows.map((row, i) => (
                  <tr key={i} className="border-t">
                    <td className="py-1 pr-3 font-sans">{row.name}</td>
                    <td className="py-1 pr-3 font-sans">{row.ends === 'loop' ? 'loop' : 'A to B'}</td>
                    <td className="py-1 pr-3">{row.f}</td>
                    <td className="py-1 pr-3" style={{ color: row.account.heat >= 0 ? INK.hot : INK.cold }}>{signed(row.account.heat, 0)} J</td>
                    <td className="py-1 pr-3">{signed(row.account.workBy, 0)} J</td>
                    <td className="py-1 font-bold">{signed(row.account.change, 0)} J</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <DemoCallout>
          {ends === 'open' ? (
            <>
              Every path from A to B with this gas gains the same energy, {fixed((internalEnergy(B, f) - internalEnergy(A, f)) / 1000, 2)} kJ, because the energy depends only on where the gas is. The work and the heat
              depend on how it got there.
            </>
          ) : Math.abs(total.workBy) < 1 ? (
            <>A loop that encloses no area does no net work.</>
          ) : (
            <>
              Back where it started, the gas has exactly the energy it began with, so the net heat equals the net work: the enclosed area, {fixed(Math.abs(total.workBy), 0)} J.{' '}
              {clockwise
                ? 'Clockwise, heat goes in and work comes out: the sense of an engine.'
                : 'Anticlockwise, work goes in and heat comes out: the sense of a refrigerator.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.work}>path; shaded: area under it</Key>
          <Key colour={INK.hot}>heat in</Key>
          <Key colour={INK.cold}>heat out</Key>
          <Key colour={INK.energy}>energy gained</Key>
          <Key colour={INK.exact} dashed>
            isotherm (dots) and adiabat (dashes) from {complete ? 'A' : 'the end of the path'}
          </Key>
        </Legend>
        <DemoNote>
          One mole of ideal gas in three dimensions, changed slowly enough to have one pressure and one temperature all the way. A kilopascal times a litre is a joule. Here W is
          the work done by the gas, the opposite sign to the demo above. The background is coloured by temperature. For a loop the shading is the area enclosed.
          The gas in the cylinder is a cartoon: its dots move at a speed proportional to √T but do not collide.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
