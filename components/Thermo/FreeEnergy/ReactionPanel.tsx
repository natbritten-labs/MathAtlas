'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng, type Rng } from '@/lib/mechanics/numerics';
import { equilibriumConstant, extentFree, extentShares, propensities, react, reactionTotal, spreadOf, type Conditions, type Counts, type ReactionKind } from '@/lib/thermo/free-energy';
import { RunningMean } from '@/lib/thermo/kinetic';
import { withError } from '../Boltzmann/shared';
import { line, useGasLoop, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';

/** Molecules that change into one another, or join and part: both ways at once, and the mixture that results. */

const KINDS: { value: ReactionKind; label: string }[] = [
  { value: 'swap', label: 'A ⇌ B' },
  { value: 'join', label: 'A + B ⇌ C' },
];
const A = INK.other;
const B = INK.cold;
const C = INK.pressure;
const SPAN = 500;
const MOST = 260;
const V_MAX = 2.5;
const V_MIN = 0.5;

interface Body {
  x: number;
  y: number;
  kind: 0 | 1 | 2;
  flash: number;
}

const START: Record<ReactionKind, Conditions> = {
  swap: { kind: 'swap', dE: 1, dS: 1.6, T: 1, V: 1, catalyst: false },
  join: { kind: 'join', dE: -2, dS: 0.5, T: 1, V: 1, catalyst: false },
};
const FIRST: Record<ReactionKind, Counts> = { swap: { a: 120, b: 0, c: 0 }, join: { a: 60, b: 60, c: 0 } };

function scatter(n: Counts, rng: Rng): Body[] {
  const out: Body[] = [];
  const add = (kind: 0 | 1 | 2, count: number) => {
    for (let i = 0; i < count; i++) out.push({ x: rng.uniform(), y: rng.uniform(), kind, flash: 0 });
  };
  add(0, n.a);
  add(1, n.b);
  add(2, n.c);
  return out;
}

function make(n: Counts, seed: number) {
  const rng = makeRng(seed);
  return {
    seed,
    n: { ...n },
    rng,
    show: makeRng(seed + 7),
    bodies: scatter(n, rng),
    history: [] as [number, number, number][],
    forward: [] as number[],
    backward: [] as number[],
    extent: new RunningMean(),
    tally: new Map<number, number>(),
    since: 0,
  };
}

export function ReactionPanel() {
  const [o, setO] = useState<Conditions>(START.swap);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(FIRST.swap, 5);
  const s = sim.current;
  const join = o.kind === 'join';

  /** Carry a reaction out in the picture. Which molecules react does not matter to the counts. */
  const showEvent = (forward: boolean) => {
    const { bodies, show } = s;
    const pick = (kind: number) => {
      const start = show.int(Math.max(1, bodies.length));
      for (let i = 0; i < bodies.length; i++) if (bodies[(start + i) % bodies.length].kind === kind) return (start + i) % bodies.length;
      return -1;
    };
    if (!join) {
      const i = pick(forward ? 0 : 1);
      if (i >= 0) Object.assign(bodies[i], { kind: forward ? 1 : 0, flash: 1 });
      return;
    }
    if (forward) {
      const i = pick(0);
      if (i < 0) return;
      let best = -1;
      let near = Infinity;
      bodies.forEach((b, j) => {
        const d = b.kind === 1 ? (b.x - bodies[i].x) ** 2 + (b.y - bodies[i].y) ** 2 : Infinity;
        if (d < near) {
          near = d;
          best = j;
        }
      });
      if (best < 0) return;
      Object.assign(bodies[i], { kind: 2, flash: 1 });
      bodies.splice(best, 1);
    } else {
      const i = pick(2);
      if (i < 0) return;
      Object.assign(bodies[i], { kind: 0, flash: 1 });
      bodies.push({ x: clamp(bodies[i].x + 0.04, 0, 1), y: bodies[i].y, kind: 1, flash: 1 });
    }
  };

  const step = (h: number) => {
    let f = 0;
    let b = 0;
    react(s.n, o, h, s.rng, (ahead) => {
      if (ahead) f++;
      else b++;
      // Past a few dozen changes in one frame there is nothing to see; the picture is put right below.
      if (f + b <= 30) showEvent(ahead);
    });
    if (f + b > 30) s.bodies = scatter(s.n, s.show);
    for (const m of s.bodies) {
      m.x = clamp(m.x + 0.012 * s.show.gaussian(), 0, 1);
      m.y = clamp(m.y + 0.018 * s.show.gaussian(), 0, 1);
      m.flash = Math.max(0, m.flash - 0.06);
    }
    s.history.push([s.n.a, s.n.b, s.n.c]);
    if (s.history.length > SPAN) s.history.shift();
    s.forward.push(f);
    s.backward.push(b);
    if (s.forward.length > 120) {
      s.forward.shift();
      s.backward.shift();
    }
    s.since += h;
    const k = propensities({ a: 1, b: 1, c: 1 }, o);
    // Start averaging a few relaxation times after anything was changed.
    const relax = 1 / (join ? k.forward * (s.n.a + s.n.b) + k.backward : k.forward + k.backward);
    if (s.since > 5 * relax) {
      const x = join ? s.n.c : s.n.b;
      s.extent.add(x);
      s.tally.set(x, (s.tally.get(x) ?? 0) + 1);
    }
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, 1, 1 / 60);

  const afresh = () => {
    s.since = 0;
    s.extent = new RunningMean();
    s.tally = new Map();
    redraw();
  };
  const change = (part: Partial<Conditions>) => {
    setO({ ...o, ...part });
    afresh();
  };
  const restart = (n: Counts, next = o) => {
    sim.current = make(n, s.seed + 1);
    setO(next);
    setRunning(true);
    redraw();
  };
  const add = (kind: 0 | 1, count: number) => {
    if (kind === 0) s.n.a += count;
    else s.n.b += count;
    for (let i = 0; i < count; i++) s.bodies.push({ x: s.show.uniform(), y: s.show.uniform(), kind, flash: 1 });
    afresh();
  };

  const key = join ? `${s.n.a + s.n.c} ${s.n.b + s.n.c}` : `${s.n.a + s.n.b}`;
  const predicted = useMemo(() => {
    const free = extentFree(s.n, o);
    const p = extentShares(s.n, o);
    return { free, p, ...spreadOf(p) };
    // The counts enter only through their conserved totals, which `key` holds.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [o, key]);
  const extent = join ? s.n.c : s.n.b;
  const total = reactionTotal(s.n, o.kind);
  const rate = (list: number[]) => (list.length ? (list.reduce((x, y) => x + y, 0) * 60) / list.length : 0);
  const K = equilibriumConstant(o);

  const boxWidth = (w: number) => (join ? ((w - 24) * o.V) / V_MAX : w - 24);
  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const bw = boxWidth(w);
      const top = 54;
      const bh = h - top - 12;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(12, top, bw, bh);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(12, top, bw, bh);
      if (join) {
        ctx.fillStyle = INK.pressure;
        ctx.fillRect(12 + bw - 3, top, 6, bh);
        label(ctx, 'drag', 12 + bw + 8, top + bh / 2, INK.pressure);
      }
      const r = 4;
      for (const m of s.bodies) {
        const px = 12 + r + 2 + m.x * Math.max(0, bw - 2 * r - 8);
        const py = top + r + 2 + m.y * (bh - 2 * r - 4);
        if (m.flash > 0) disc(ctx, px, py, r + 5 * m.flash, 'rgba(255, 255, 255, 0.35)');
        if (m.kind === 2) {
          disc(ctx, px - 3, py, r + 1, C);
          disc(ctx, px + 3, py, r + 1, C);
        } else disc(ctx, px, py, r, m.kind === 0 ? A : B);
      }
      const f = rate(s.forward);
      const b = rate(s.backward);
      const scale = Math.min(6, (w * 0.32) / Math.max(1, f, b));
      const left = join ? 'A + B' : 'A';
      label(ctx, `${left} → ${join ? 'C' : 'B'}: ${fixed(f, 1)} a second`, w / 2, 11, INK.hot, 'center');
      arrow(ctx, w / 2 - (f * scale) / 2, 24, f * scale, 0, INK.hot, 3.5);
      arrow(ctx, w / 2 + (b * scale) / 2, 34, -b * scale, 0, INK.measured, 3.5);
      label(ctx, `${join ? 'C' : 'B'} → ${left}: ${fixed(b, 1)} a second`, w / 2, 46, INK.measured, 'center');
    },
    [tick, o],
  );
  const drag = useDrag((px) => {
    const el = pictureRef.current;
    if (el && join) change({ V: Math.round(clamp(((px - 12) / (el.clientWidth - 24)) * V_MAX, V_MIN, V_MAX) * 20) / 20 });
  });

  const historyRef = useCanvas(
    (ctx, w, h) => {
      const top = Math.max(60, s.n.a + s.n.c, s.n.b + s.n.c, join ? 0 : s.n.a + s.n.b) * 1.08;
      const plot = makePlot(w, h, [0, SPAN / 60], [0, top], { left: 46, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [0, 2, 4, 6, 8], niceTicks(0, top, 4), { xLabel: 'seconds shown', yLabel: 'molecules' });
      const lines: [number, string, number][] = join
        ? [
            [0, A, s.n.a + s.n.c - predicted.mean],
            [1, B, s.n.b + s.n.c - predicted.mean],
            [2, C, predicted.mean],
          ]
        : [
            [0, A, total - predicted.mean],
            [1, B, predicted.mean],
          ];
      for (const [i, colour, want] of lines) {
        line(ctx, plot.left, plot.y(want), plot.left + plot.width, plot.y(want), INK.exact, 1.25, [6, 4]);
        drawCurve(ctx, plot, s.history.map((n, t) => [t / 60, n[i]]), colour, 2);
      }
    },
    [tick, o],
  );

  const freeRef = useCanvas(
    (ctx, w, h) => {
      const { free } = predicted;
      const top = Math.min(40 * o.T, Math.max(...free) * 1.05);
      const plot = makePlot(w, h, [0, total], [-0.06 * top, top], { left: 52, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, total, 5), niceTicks(0, top, 4), { xLabel: join ? 'C molecules' : 'B molecules', yLabel: 'F over its least', fmtY: (v) => sig(v, 3) });
      // How long each mixture has lasted, from zero at the bottom.
      let peak = 0;
      let all = 0;
      s.tally.forEach((v) => {
        peak = Math.max(peak, v);
        all += v;
      });
      const bar = Math.max(1, plot.width / total);
      if (all > 0) {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
        s.tally.forEach((v, x) => {
          const bh = (v / peak) * plot.height * 0.45;
          ctx.fillRect(plot.x(x) - bar / 2, plot.top + plot.height - bh, Math.max(1, bar - 0.5), bh);
        });
      }
      drawCurve(ctx, plot, free.map((f, x) => [x, f]), INK.free, 2.5);
      line(ctx, plot.x(predicted.mean), plot.top, plot.x(predicted.mean), plot.top + plot.height, INK.exact, 1.5, [6, 4]);
      const x = clamp(extent, 0, total);
      disc(ctx, plot.x(x), clamp(plot.y(free[x] ?? 0) - 7, plot.top + 7, plot.top + plot.height), 7, INK.accent);
    },
    [tick, o, predicted],
  );

  const full = s.n.a + s.n.b + s.n.c >= MOST;
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={pictureRef} className={`h-[300px] w-full md:row-span-2 md:h-full ${join ? 'cursor-ew-resize touch-pan-y' : ''}`} role="img" aria-label="Molecules reacting, with arrows for the rates forwards and backwards." {...drag} />
        <canvas ref={historyRef} className="h-[210px] w-full" role="img" aria-label="Numbers of each kind of molecule against time, with the predicted averages." />
        <canvas ref={freeRef} className="h-[220px] w-full" role="img" aria-label="Free energy of the mixture against how far the reaction has gone; a ball marks the mixture now." />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.1)} onReset={() => restart(FIRST[o.kind])}>
          <OptionGroup options={KINDS} value={o.kind} onValueChange={(kind) => restart(FIRST[kind], START[kind])} aria-label="Which reaction" />
        </SimButtons>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => restart(join ? { a: 60, b: 60, c: 0 } : { a: 120, b: 0, c: 0 })}>{join ? 'Start all apart' : 'Start all A'}</ActionButton>
          <ActionButton onClick={() => restart(join ? { a: 0, b: 0, c: 60 } : { a: 0, b: 120, c: 0 })}>{join ? 'Start all joined' : 'Start all B'}</ActionButton>
          <ActionButton onClick={() => add(0, 30)} disabled={full}>
            Add 30 A
          </ActionButton>
          <ActionButton onClick={() => add(1, 30)} disabled={full}>
            Add 30 B
          </ActionButton>
          <ToggleButton pressed={o.catalyst} onPressedChange={(catalyst) => change({ catalyst })}>
            Catalyst
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature" value={o.T} displayValue={`kT = ${fixed(o.T, 1)}`} min={0.6} max={2.5} step={0.1} onValueChange={(T) => change({ T })} tone="rose" />
          <LabeledSlider
            label={join ? 'Energy of C, over A and B apart' : 'Energy of B, over A'}
            value={o.dE}
            displayValue={fixed(o.dE, 1)}
            min={join ? -4 : -2}
            max={join ? 0 : 2}
            step={0.1}
            onValueChange={(dE) => change({ dE })}
            tone="orange"
          />
          <LabeledSlider
            label={join ? 'Inner arrangements of C' : 'Inner arrangements of B, to each of A'}
            value={o.dS}
            displayValue={`× ${fixed(Math.exp(o.dS), 1)}`}
            min={0}
            max={2}
            step={0.1}
            onValueChange={(dS) => change({ dS })}
            tone="violet"
          />
          {join && <LabeledSlider label="Volume" value={o.V} displayValue={fixed(o.V, 2)} min={V_MIN} max={V_MAX} step={0.05} onValueChange={(V) => change({ V })} tone="fuchsia" />}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={withError(s.extent.mean, s.extent.error, (v) => fixed(v, 1))} label={`average number of ${join ? 'C' : 'B'} since it settled; exact ${fixed(predicted.mean, 1)}`} />
          <DemoStat value={`${fixed(Math.sqrt(predicted.variance), 1)}`} label="how far it keeps wandering, either way" tone="teal" />
          <DemoStat value={sig(K, 3)} label={join ? 'K, which N_C V/(N_A N_B) settles at for large numbers' : 'K, which N_B/N_A settles at'} tone="teal" />
          <DemoStat value={fixed(-o.T * Math.log(K), 2)} label="ΔG° = −kT ln K = ΔE − TΔS" tone="emerald" />
        </div>
        <DemoCallout>
          {s.extent.count < 60
            ? 'Rolling down. More go one way than the other only because there are more of them to go, and the gap between the two rates closes as the ball nears the bottom.'
            : join
              ? 'Settled, yet nothing has stopped: the two rates are equal. Squeeze the box and pairs meet more often while splitting does not change, so the balance shifts towards fewer molecules. Heat it, and it shifts the way that takes heat in.'
              : 'Settled, yet nothing has stopped: the two rates are equal. Start from the other end, or put in the catalyst, and it comes to the same mixture. F says where, the hill between says how soon.'}
        </DemoCallout>
        <Legend>
          <Key colour={A}>A</Key>
          <Key colour={B}>B</Key>
          {join && <Key colour={C}>C, an A and a B joined</Key>}
          <Key colour={INK.free}>free energy of the mixture</Key>
          <Key colour={INK.measured}>time spent at each mixture</Key>
          <Key colour={INK.exact} dashed>
            predicted average
          </Key>
        </Legend>
        <DemoNote>
          k = 1. The counts are run one reaction at a time with Gillespie’s exact method (1977), for molecules that are well mixed; where they are in the picture, and which ones react, is for show. F is −kT ln of the exact number of weighted arrangements for each mixture.
          The catalyst lowers the hill between by {fixed(1.3, 1)}, for both directions alike.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
