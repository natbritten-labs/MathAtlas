'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { cn } from '@/lib/utils';
import { chebyshevU } from '@/lib/langlands/satotate';
import {
  FORMS,
  KIM_SARNAK_EXPONENT,
  TRANSFERS,
  applyTransfer,
  dirichletCoefficients,
  formClasses,
  getForm,
  getTransfer,
  squeezeAnnulus,
  squeezeExponent,
  traceOf,
  unitClass,
  type FormId,
  type PrimeClass,
  type TransferId,
} from '@/lib/langlands/dual-group';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { ease, fixed, signed } from './format';

/**
 * The functoriality machine. Panel 1: a map between dual groups carries the
 * class of a form at each prime to a class in a bigger group, and those
 * classes are the Euler factors of a new L-function. Panel 2: what the
 * symmetric powers would force on the size of the eigenvalues.
 */

const MACHINE_HEIGHT = 300;
const SQUEEZE_HEIGHT = 300;
const LIMIT = 97;
const TABLE_N = 24;
const TRAVEL_SECONDS = 0.9;
const HOLD_SECONDS = 0.6;
const K_MAX = 16;
const SQUEEZE_PRIMES = [2, 5, 11];
const SQUEEZE_MARGIN = { left: 46, right: 14, top: 16, bottom: 38 };
const OUTPUT = '#2dd4bf';

interface Status {
  id: string;
  map: string;
  who: string;
  scope: string;
  proved: boolean;
  applies: (id: TransferId) => boolean;
}

const STATUS: Status[] = [
  ...TRANSFERS.map((t) => ({
    id: t.id,
    map: `${t.power === null ? 'GL₂ × GL₂' : t.name} → ${t.target}`,
    who: t.who,
    scope: t.scope,
    proved: t.proved,
    applies: (id: TransferId) => id === t.id,
  })),
  {
    id: 'all',
    map: 'Sym^k → GL_(k+1), every k',
    who: 'Newton and Thorne (2021)',
    scope: 'Holomorphic modular forms without complex multiplication.',
    proved: true,
    applies: (id) => id !== 'tensor',
  },
  {
    id: 'maass',
    map: 'Sym^k → GL_(k+1), k ≥ 5',
    who: 'Open',
    scope: 'Maass forms.',
    proved: false,
    applies: () => false,
  },
  {
    id: 'general',
    map: 'Every map between dual groups',
    who: 'Open',
    scope: 'The functoriality conjecture in general.',
    proved: false,
    applies: () => false,
  },
];

/** A path for one travelling eigenvalue: which input circle it leaves, and its angle at each end. */
interface Route {
  from: 0 | 1;
  startAngle: number;
  endAngle: number;
}

function routes(id: TransferId, theta: number, phi: number): Route[] {
  const power = getTransfer(id).power;
  if (power === null) {
    return [
      { from: 0, startAngle: theta, endAngle: theta + phi },
      { from: 1, startAngle: -phi, endAngle: theta - phi },
      { from: 1, startAngle: phi, endAngle: -theta + phi },
      { from: 0, startAngle: -theta, endAngle: -theta - phi },
    ];
  }
  const out: Route[] = [];
  for (let j = 0; j <= power; j++) {
    const exponent = power - 2 * j;
    const sign = exponent >= 0 ? 1 : -1;
    out.push({ from: 0, startAngle: sign * theta, endAngle: exponent * theta });
  }
  return out;
}

function machineLayout(width: number, height: number, two: boolean) {
  const cy = height / 2 + 4;
  const outR = Math.min(width * 0.19, 96);
  const inR = two ? Math.min(width * 0.1, 46) : Math.min(width * 0.14, 68);
  const inX = Math.max(inR + 14, width * 0.17);
  const outX = width - Math.max(outR + 16, width * 0.24);
  const inputs: Array<[number, number]> = two ? [[inX, cy - inR - 14], [inX, cy + inR + 14]] : [[inX, cy]];
  return { cy, outR, inR, inX, outX, inputs, boxX: (inX + inR + outX - outR) / 2 };
}

function coefficientText(v: number | null): string {
  return v === null ? '·' : fixed(v, 2);
}

export function FunctorialityMachine() {
  const [transferId, setTransferId] = useState<TransferId>('sym3');
  const [formId, setFormId] = useState<FormId>('11a');
  const [secondId, setSecondId] = useState<FormId>('37a');
  const [index, setIndex] = useState(2);
  const [travel, setTravel] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [k, setK] = useState(4);
  const [squeezeP, setSqueezeP] = useState(5);
  const hold = useRef(0);

  const transfer = getTransfer(transferId);
  const two = transfer.power === null;
  const form = getForm(formId);
  const second = getForm(secondId);

  const firstClasses = useMemo(() => formClasses(formId, LIMIT), [formId]);
  const secondClasses = useMemo(() => formClasses(secondId, LIMIT), [secondId]);
  /** The primes where every input form is unramified, with the classes there. */
  const usable = useMemo(() => {
    const out: Array<{ p: number; a: PrimeClass & { theta: number }; b: PrimeClass & { theta: number } }> = [];
    firstClasses.forEach((a, i) => {
      const b = two ? secondClasses[i] : a;
      if (a.theta !== null && b.theta !== null) out.push({ p: a.p, a: { ...a, theta: a.theta }, b: { ...b, theta: b.theta } });
    });
    return out;
  }, [firstClasses, secondClasses, two]);

  const at = usable[Math.min(index, usable.length - 1)];
  const theta = at.a.theta;
  const phi = at.b.theta;
  const image = useMemo(
    () => applyTransfer(transferId, unitClass(theta), two ? unitClass(phi) : undefined),
    [transferId, theta, phi, two],
  );
  const traceFromSum = traceOf(image).re;
  const traceFromAp = transfer.power === null ? at.a.trace * at.b.trace : chebyshevU(transfer.power, at.a.trace / 2);
  const agree = Math.abs(traceFromSum - traceFromAp) < 1e-9;

  const table = useMemo(() => {
    const first = new Map(firstClasses.map((c) => [c.p, c]));
    const other = new Map(secondClasses.map((c) => [c.p, c]));
    const single = (classes: Map<number, PrimeClass>) => (p: number) => {
      const c = classes.get(p);
      return c && c.theta !== null ? unitClass(c.theta) : null;
    };
    const transferred = (p: number) => {
      const a = single(first)(p);
      const b = two ? single(other)(p) : a;
      return a && b ? applyTransfer(transferId, a, two ? b : undefined) : null;
    };
    return {
      first: dirichletCoefficients(single(first), TABLE_N),
      second: dirichletCoefficients(single(other), TABLE_N),
      output: dirichletCoefficients(transferred, TABLE_N),
    };
  }, [firstClasses, secondClasses, transferId, two]);

  const goTo = (next: number) => {
    setIndex(next);
    setTravel(0);
    hold.current = 0;
  };

  useAnimationLoop((dt) => {
    if (travel < 1) {
      setTravel(Math.min(1, travel + dt / TRAVEL_SECONDS));
      return;
    }
    if (!playing) return;
    hold.current += dt;
    if (hold.current < HOLD_SECONDS) return;
    if (index >= usable.length - 1) setPlaying(false);
    else goTo(index + 1);
  }, playing || travel < 1);

  // ---- Panel 1: the machine ------------------------------------------------
  const machineRef = useCanvas(
    (ctx, width, height) => {
      const g = machineLayout(width, height, two);
      const circle = (x: number, y: number, r: number) => {
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x - r - 6, y);
        ctx.lineTo(x + r + 6, y);
        ctx.stroke();
      };

      // the conveyor and the machine
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      for (const [x, y] of g.inputs) {
        ctx.beginPath();
        ctx.moveTo(x + g.inR, y);
        ctx.lineTo(g.boxX, g.cy);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(g.boxX, g.cy);
      ctx.lineTo(g.outX - g.outR, g.cy);
      ctx.stroke();
      ctx.lineCap = 'butt';
      const boxW = Math.max(54, Math.min(84, width * 0.17));
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(g.boxX - boxW / 2, g.cy - 30, boxW, 60);
      ctx.fill();
      ctx.stroke();
      label(ctx, two ? '⊗' : transfer.name, g.boxX, g.cy - 8, INK.accent, 'center', 'bold 15px ui-sans-serif, system-ui, sans-serif');
      label(ctx, `→ ${transfer.target}`, g.boxX, g.cy + 12, INK.text, 'center');

      // the input classes
      const angles = [theta, phi];
      const names = [form.name, second.name];
      g.inputs.forEach(([x, y], i) => {
        circle(x, y, g.inR);
        for (const sign of [1, -1]) {
          disc(ctx, x + g.inR * Math.cos(angles[i]), y - sign * g.inR * Math.sin(angles[i]), 5, INK.automorphic);
        }
        label(ctx, `${names[i]} at p = ${at.p}`, x, y - g.inR - 12, INK.automorphic, 'center');
      });

      // the output class, and the eigenvalues on their way to it
      circle(g.outX, g.cy, g.outR);
      const s = ease(travel);
      for (const route of routes(transferId, theta, phi)) {
        const [x0, y0] = g.inputs[Math.min(route.from, g.inputs.length - 1)];
        const angle = route.startAngle + (route.endAngle - route.startAngle) * s;
        const r = g.inR + (g.outR - g.inR) * s;
        const x = x0 + (g.outX - x0) * s + r * Math.cos(angle);
        const y = y0 + (g.cy - y0) * s - r * Math.sin(angle);
        if (travel >= 1) {
          ctx.strokeStyle = OUTPUT;
          ctx.globalAlpha = 0.4;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(g.outX, g.cy);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        disc(ctx, x, y, 5.5, OUTPUT);
      }
      label(ctx, `class in ${transfer.target}: ${image.length} eigenvalues`, g.outX, g.cy - g.outR - 12, OUTPUT, 'center');
      label(ctx, `sum = ${fixed(traceFromSum, 3)}`, g.outX, g.cy + g.outR + 14, OUTPUT, 'center');
    },
    [transferId, transfer, two, form, second, theta, phi, at.p, travel, image, traceFromSum],
  );

  // ---- Panel 2: the squeeze ------------------------------------------------
  const exponent = squeezeExponent(k);
  const annulus = squeezeAnnulus(squeezeP, exponent);
  const proved = squeezeAnnulus(squeezeP, KIM_SARNAK_EXPONENT);
  const widest = squeezeAnnulus(squeezeP, squeezeExponent(1));

  const annulusRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const unit = (Math.min(width, height) / 2 - 22) / widest.outer;
      const ring = (radius: number, colour: string, dash: number[], lineWidth = 1.5) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = lineWidth;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.arc(cx, cy, radius * unit, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      };
      // the annulus allowed by Sym^k
      ctx.fillStyle = INK.accentSoft;
      ctx.beginPath();
      ctx.arc(cx, cy, annulus.outer * unit, 0, 2 * Math.PI);
      ctx.moveTo(cx + annulus.inner * unit, cy);
      ctx.arc(cx, cy, annulus.inner * unit, 0, 2 * Math.PI, true);
      ctx.fill('evenodd');
      ring(widest.outer, INK.muted, [2, 4], 1);
      ring(widest.inner, INK.muted, [2, 4], 1);
      ring(annulus.outer, INK.accent, []);
      ring(annulus.inner, INK.accent, []);
      ring(proved.outer, INK.match, [6, 4]);
      ring(proved.inner, INK.match, [6, 4]);
      ring(1, INK.truth, [3, 3], 2);
      disc(ctx, cx, cy, 2.5, INK.dim);
      label(ctx, `where α may lie if Sym^${k} is automorphic`, 12, 16, INK.accent);
      label(ctx, `p = ${squeezeP}`, width - 12, 16, INK.dim, 'right');
      label(ctx, '|α| = 1: Ramanujan', cx, cy + unit + (annulus.outer - 1) * unit + 14, INK.truth, 'center');
    },
    [k, squeezeP, annulus.outer, annulus.inner, proved.outer, proved.inner, widest.outer, widest.inner],
  );

  const plotFor = (width: number, height: number) => makePlot(width, height, [0, K_MAX + 1], [0, 0.32], SQUEEZE_MARGIN);
  const plotRef = useCanvas(
    (ctx, width, height) => {
      const plot = plotFor(width, height);
      drawAxes(ctx, plot, [1, 4, 8, 12, 16], [0, 0.1, 0.2, 0.3], {
        xLabel: 'symmetric power k',
        yLabel: 'exponent e_k in |α| ≤ p^(e_k)',
      });
      drawCurve(ctx, plot, [[0, KIM_SARNAK_EXPONENT], [K_MAX + 1, KIM_SARNAK_EXPONENT]], INK.match, 1.5, [6, 4]);
      drawCurve(ctx, plot, [[0, 0.002], [K_MAX + 1, 0.002]], INK.truth, 2, [3, 3]);
      const pts: [number, number][] = [];
      for (let j = 1; j <= K_MAX; j++) pts.push([j, squeezeExponent(j)]);
      drawCurve(ctx, plot, pts, INK.muted, 1);
      for (const [j, e] of pts) {
        const x = plot.x(j);
        const y = plot.y(e);
        if (j <= 4) disc(ctx, x, y, 4.5, INK.match);
        else {
          disc(ctx, x, y, 4.5, INK.background);
          ctx.strokeStyle = INK.open;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, 2 * Math.PI);
          ctx.stroke();
        }
        if (j === k) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 9, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      label(ctx, '7/64, proved (Kim and Sarnak)', plot.left + plot.width - 6, plot.y(KIM_SARNAK_EXPONENT) - 10, INK.match, 'right');
      label(ctx, '0: the Ramanujan conjecture', plot.left + plot.width - 6, plot.y(0) - 11, INK.truth, 'right');
    },
    [k],
  );

  const pickK = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x] = pointerPos(e);
    const plot = plotFor(e.currentTarget.clientWidth, SQUEEZE_HEIGHT);
    setK(Math.max(1, Math.min(K_MAX, Math.round(plot.xInv(x)))));
  };

  const formOptions = FORMS.map((f) => ({ value: f.id, label: f.name }));
  const rows = [
    { name: `${form.name}`, values: table.first, tone: 'text-sky-400' },
    ...(two ? [{ name: `${second.name}`, values: table.second, tone: 'text-sky-400' }] : []),
    { name: two ? `${form.name} ⊗ ${second.name}` : `${transfer.name} ${form.name}`, values: table.output, tone: 'text-teal-300' },
  ];
  const formula =
    transfer.power === 2 ? 't² − 1' : transfer.power === 3 ? 't³ − 2t' : transfer.power === 4 ? 't⁴ − 3t² + 1' : 't·u';

  return (
    <DemoFrame>
      {/* Panel 1 */}
      <canvas
        ref={machineRef}
        className="block w-full"
        style={{ height: MACHINE_HEIGHT }}
        aria-label={`The class of ${form.name} at the prime ${at.p} entering the map ${transfer.name} and leaving as ${image.length} eigenvalues on the unit circle`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Map of dual groups</span>
          <OptionGroup<TransferId>
            aria-label="Map of dual groups"
            value={transferId}
            onValueChange={(next) => {
              setTransferId(next);
              goTo(index);
            }}
            options={TRANSFERS.map((t) => ({ value: t.id, label: t.power === null ? 'GL₂ × GL₂ → GL₄' : `${t.name}: GL₂ → ${t.target}` }))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Form</span>
          <OptionGroup<FormId>
            aria-label="Input form"
            value={formId}
            onValueChange={(next) => {
              setFormId(next);
              goTo(index);
            }}
            options={formOptions}
          />
          {two && (
            <>
              <span className="text-xs text-muted-foreground">Second form</span>
              <OptionGroup<FormId>
                aria-label="Second input form"
                value={secondId}
                onValueChange={(next) => {
                  setSecondId(next);
                  goTo(index);
                }}
                options={formOptions}
              />
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={index >= usable.length - 1 && !playing} onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause' : 'Play through the primes'}
          </ActionButton>
          <ActionButton disabled={index >= usable.length - 1} onClick={() => goTo(index + 1)}>
            Next prime
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              goTo(0);
            }}
          >
            Reset
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            p = {at.p}, prime {Math.min(index, usable.length - 1) + 1} of {usable.length} unramified primes below 100
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={two ? `${signed(at.a.ap)}, ${signed(at.b.ap)}` : signed(at.a.ap)}
            label={two ? `a_p of ${form.name} and of ${second.name} at p = ${at.p}` : `a_p of ${form.name} at p = ${at.p}`}
            tone="amber"
          />
          <DemoStat
            value={two ? `${fixed((theta * 180) / Math.PI, 1)}°, ${fixed((phi * 180) / Math.PI, 1)}°` : `${fixed((theta * 180) / Math.PI, 1)}°`}
            label={two ? 'the angles θ and φ of the two input classes' : 'the angle θ of the input class'}
            tone="cyan"
          />
          <DemoStat value={fixed(traceFromSum, 6)} label={`trace of the output: its ${image.length} eigenvalues added up`} tone={agree ? 'emerald' : 'cyan'} />
          <DemoStat
            value={fixed(traceFromAp, 6)}
            label={`${formula}, straight from ${two ? 't and u, the two a_p' : 't = a_p'} divided by p^(${(form.weight - 1) / 2})${two && second.weight !== form.weight ? ` and p^(${(second.weight - 1) / 2})` : ''}`}
            tone={agree ? 'emerald' : 'amber'}
            alarming={!agree}
          />
        </div>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-right font-mono text-xs tabular-nums">
            <thead>
              <tr className="text-muted-foreground">
                <th className="sticky left-0 bg-card px-2 py-1 text-left font-normal">n</th>
                {Array.from({ length: TABLE_N }, (_, i) => i + 1).map((n) => (
                  <th key={n} className={cn('px-2 py-1 font-normal', n === at.p && 'bg-violet-500/15 text-foreground')}>
                    {n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name} className="border-t">
                  <th className={cn('sticky left-0 whitespace-nowrap bg-card px-2 py-1 text-left font-bold', row.tone)}>{row.name}</th>
                  {Array.from({ length: TABLE_N }, (_, i) => i + 1).map((n) => (
                    <td key={n} className={cn('px-2 py-1', n === at.p && 'bg-violet-500/15', row.values[n] === null && 'text-rose-400')}>
                      {coefficientText(row.values[n])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ol className="grid gap-2 sm:grid-cols-2">
          {STATUS.map((status) => {
            const active = status.applies(transferId);
            return (
              <li
                key={status.id}
                className={cn(
                  'rounded-lg border px-3 py-2',
                  status.proved ? 'border-emerald-500/40' : 'border-dashed border-slate-500/70',
                  active ? 'bg-emerald-500/10' : 'opacity-70',
                )}
              >
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <span className="font-mono text-sm font-bold">
                    <MathText>{status.map}</MathText>
                  </span>
                  <span className={cn('text-xs font-medium', status.proved ? 'text-emerald-400' : 'text-slate-400')}>
                    {status.proved ? `Theorem: ${status.who}` : status.who}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">{status.scope}</div>
              </li>
            );
          })}
        </ol>
        <DemoNote>
          Sky dots are the class of the input form at p, the two numbers e<sup>iθ</sup> and e<sup>−iθ</sup> with a
          <sub>p</sub> = 2p<sup>(w−1)/2</sup> cos θ for a form of weight w; a<sub>p</sub> is counted from the curve, or
          multiplied out from the product formula for Δ. Teal dots are the image of that class under the map. The
          table lists the first coefficients of the Dirichlet series whose Euler factor at p has those eigenvalues,
          in the normalisation where the classes are unitary; a dot marks the multiples of a ramified prime, where the
          factor needs a separate recipe that this demo leaves out. Functoriality says the bottom row belongs to an
          automorphic form on the larger group.
        </DemoNote>
      </DemoControls>

      {/* Panel 2 */}
      <div className="grid border-t sm:grid-cols-2">
        <canvas
          ref={annulusRef}
          className="block w-full"
          style={{ height: SQUEEZE_HEIGHT }}
          aria-label={`The annulus around the unit circle in which a Satake eigenvalue must lie if the symmetric power ${k} is automorphic, for p = ${squeezeP}`}
        />
        <canvas
          ref={plotRef}
          className="block w-full cursor-pointer touch-none border-t sm:border-l sm:border-t-0"
          style={{ height: SQUEEZE_HEIGHT }}
          aria-label="The exponent of the bound obtained from each symmetric power, falling towards zero, with the proved exponent 7/64 marked"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pickK(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0) pickK(e);
          }}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <LabeledSlider label="Symmetric power k" value={k} min={1} max={K_MAX} onValueChange={setK} />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-xs text-muted-foreground">Prime p</span>
            <OptionGroup<number>
              aria-label="Prime for the annulus"
              value={squeezeP}
              onValueChange={setSqueezeP}
              options={SQUEEZE_PRIMES.map((value) => ({ value, label: String(value) }))}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(exponent, 4)} label={`e_k for k = ${k}: (1/2 − 1/((k+1)² + 1))/k`} tone="violet" />
          <DemoStat value={fixed(annulus.outer, 3)} label={`outer radius ${squeezeP}^(e_k) of the violet annulus`} tone="violet" />
          <DemoStat value={fixed(KIM_SARNAK_EXPONENT, 4)} label="7/64, the best exponent proved for every cusp form on GL₂" tone="emerald" />
          <DemoStat value="0" label="the Ramanujan conjecture: every eigenvalue on the unit circle" />
        </div>
        <DemoCallout tone={k <= 4 ? 'emerald' : undefined}>
          {k <= 4 ? (
            <>
              {k === 1 ? 'The form itself is' : `Sym${k === 2 ? '²' : k === 3 ? '³' : '⁴'} of every cusp form on GL₂ is known to be`}{' '}
              automorphic on GL<sub>{k + 1}</sub>, so the exponent {fixed(exponent, 4)} is a theorem.
              {k >= 2 && ' (For the few special forms whose symmetric power is not a cusp form, the Ramanujan bound is known directly.)'}{' '}
              Kim and Sarnak reached 7/64 ≈ 0.1094 by using Sym⁴ and more.
            </>
          ) : (
            <>
              If Sym<sup>{k}</sup> of a Maass form were known to be a cusp form on GL<sub>{k + 1}</sub>, its eigenvalues
              would satisfy |α| ≤ p<sup>{fixed(exponent, 4)}</sup>
              {exponent < KIM_SARNAK_EXPONENT ? ', better than anything proved' : ''}. That is open. For holomorphic
              forms without complex multiplication the symmetric powers are known (Newton and Thorne), but there
              Deligne had already proved the exponent 0.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Luo, Rudnick and Sarnak proved that the eigenvalues of a cusp form on GL<sub>n</sub> satisfy |λ| ≤ p
          <sup>1/2 − 1/(n² + 1)</sup>. If Sym<sup>k</sup> of a form on GL₂ is a cusp form on GL<sub>k+1</sub>, apply
          this to its eigenvalue α<sup>k</sup> and take a k-th root. The violet annulus is the result, the dotted one
          is k = 1, and the dashed emerald circles are the proved exponent 7/64. Filled points are symmetric powers
          known for every cusp form on GL₂; hollow ones are open for Maass forms. Every symmetric power together would
          squeeze the annulus onto the unit circle.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
