'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { OW_CLOSE, OW_DIGITS, OW_EXACT_LIMIT, type OwScan, advanceOwScan, newOwScan } from '@/lib/skolem/positivity';
import { INK, disc, drawAxes, drawCurve, label, makePlot, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';
import { grouped, num, tenTo } from '../shared/format';

/**
 * Ouaknine and Worrell’s order-6 sequence u(n) = (n + c)(5ⁿ − Re λⁿ) + b·Im λⁿ with λ = 3 + 4i. It is
 * negative exactly when y(n) = (n + c)·tan(πδₙ) falls strictly between 0 and −b, where δₙ is the
 * signed distance from n·θ/2π to the nearest integer. So whether it is ever negative depends on how
 * close n·θ/2π can come to an integer, from one side, measured against 1/n: a Diophantine constant
 * of θ/2π that nobody knows how to compute.
 */

const SLICE = 20000;
const Y_RANGE = OW_CLOSE;

export function OrderSixObstruction() {
  const [b, setB] = useState(1);
  const [c, setC] = useState(0);
  const [logTarget, setLogTarget] = useState(5);
  const scan = useRef<OwScan>(newOwScan(1, 0));
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const target = Math.round(10 ** logTarget);

  const reset = (nb: number, nc: number) => {
    scan.current = newOwScan(nb, nc);
    setRunning(false);
    setTick((t) => t + 1);
  };

  useChunkedLoop(
    (budget) => {
      const s = scan.current;
      const t0 = performance.now();
      while (s.next < target && performance.now() - t0 < budget) advanceOwScan(s, Math.min(SLICE, target - s.next));
      setTick((t) => (t + 1) % 1_000_000);
      const more = s.next < target;
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const s = scan.current;
  const xMax = Math.max(3, logTarget);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, xMax], [-Y_RANGE, Y_RANGE], { left: 40, right: 14, top: 14, bottom: 38 });
      const xt = Array.from({ length: Math.floor(xMax) + 1 }, (_, i) => i);
      drawAxes(ctx, plot, xt, [-6, -4, -2, 0, 2, 4, 6], {
        xLabel: 'n (log scale)',
        fmtX: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
        fmtY: (v) => String(v).replace('-', '−'),
      });
      // The window where u(n) < 0: between 0 and −b.
      const lo = Math.max(-Y_RANGE, Math.min(0, -b));
      const hi = Math.min(Y_RANGE, Math.max(0, -b));
      if (hi > lo) {
        ctx.fillStyle = INK.zeroSoft;
        ctx.fillRect(plot.left, plot.y(hi), plot.width, plot.y(lo) - plot.y(hi));
        label(ctx, `u(n) < 0 here: y between 0 and ${String(-b).replace('-', '−')}`, plot.left + 6, plot.y(b > 0 ? lo : hi) + (b > 0 ? -9 : 9), INK.zero, 'left');
      }
      drawCurve(ctx, plot, [[0, 0], [xMax, 0]], INK.axis, 1);
      const reach = Math.log10(Math.max(1, s.next));
      ctx.fillStyle = INK.provedSoft;
      ctx.fillRect(plot.left, plot.top + plot.height - 4, plot.x(Math.min(reach, xMax)) - plot.left, 4);
      for (const p of s.close) {
        if (p.n < 1) continue;
        const x = plot.x(Math.log10(p.n));
        disc(ctx, x, plot.y(Math.max(-Y_RANGE, Math.min(Y_RANGE, p.y))), p.negative ? 4 : 2.6, p.negative ? INK.zero : INK.term);
      }
      if (s.firstNegative !== null && s.firstNegative > 0) {
        const p = s.close.find((q) => q.n === s.firstNegative);
        if (p) label(ctx, `n = ${grouped(p.n)}`, plot.x(Math.log10(p.n)), plot.y(p.y) + (p.y < 0 ? 14 : -14), INK.zero, 'center');
      }
    },
    [s.next, s.close.length, b, xMax, s.firstNegative]
  );

  const best = s.bestSameSide;

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <canvas
          ref={ref}
          className="h-[300px] w-full rounded"
          role="img"
          aria-label="The close approaches of n·θ/2π to an integer, scaled by n, against the window where the sequence is negative"
        />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={grouped(s.next)} label="terms classified" tone="emerald" />
          <DemoStat value={s.firstNegative === null ? 'none' : grouped(s.firstNegative)} label="first negative term" tone="rose" />
          <DemoStat value={grouped(s.negatives)} label="negative terms found" tone="rose" />
          <DemoStat value={best ? num(best.y, 3) : '–'} label={`closest y on the ${b >= 0 ? 'negative' : 'positive'} side${best ? `, at n = ${grouped(best.n)}` : ''}`} tone="violet" />
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="b, the weight of Im λⁿ"
            min={-6}
            max={6}
            value={b}
            displayValue={String(b).replace('-', '−')}
            onValueChange={(v) => {
              setB(v);
              reset(v, c);
            }}
          />
          <LabeledSlider
            label="c, the offset in n + c"
            min={0}
            max={30}
            value={c}
            onValueChange={(v) => {
              setC(v);
              reset(b, v);
            }}
          />
          <LabeledSlider label="classify up to n =" min={3.5} max={7} step={0.5} value={logTarget} displayValue={tenTo(logTarget)} onValueChange={setLogTarget} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={!running} onClick={() => setRunning((r) => !r)} disabled={s.next >= target && !running}>
            {running ? 'Pause' : s.next > OW_EXACT_LIMIT && s.next < target ? 'Resume' : 'Scan'}
          </ActionButton>
          <ActionButton onClick={() => reset(b, c)}>Reset</ActionButton>
        </div>
        <p className="font-mono text-xs text-foreground/80">
          u(n) = (n + {c})·(5ⁿ − Re λⁿ) {b < 0 ? '−' : '+'} {Math.abs(b)}·Im λⁿ,  λ = 3 + 4i,  order 6, roots 5, 5, λ, λ, λ̄, λ̄
        </p>
        <Legend>
          <Key colour={INK.term}><span>y(n) = (n + c)·tan(πδₙ) for the close approaches, |y| &lt; {Y_RANGE}</span></Key>
          <Key colour={INK.zero}>u(n) &lt; 0</Key>
          <Key colour={INK.proved}>range classified</Key>
        </Legend>
        <ObstructionCallout s={s} b={b} target={target} running={running} />
        <DemoNote>
          Since 3 + 4i = (2 + i)², θ = 2·atan(1/2) and θ/2π = atan(1/2)/π, computed to {OW_DIGITS} digits in BigInt (Machin’s formula for π), so n·θ/2π mod 1 is
          exact to more than 40 digits for every n here. Up to n = {grouped(OW_EXACT_LIMIT)} the sign of u(n) is read from the exact integer; beyond, from y(n) in
          double precision, and any n within 10⁻⁹ of the window’s edge would be flagged rather than guessed ({s.tooClose.length} so far). The construction is
          from J. Ouaknine and J. Worrell, “Positivity problems for low-order linear recurrence sequences”, SODA 2014 (arXiv:1307.2779).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ObstructionCallout({ s, b, target, running }: { s: OwScan; b: number; target: number; running: boolean }) {
  if (b === 0) {
    return (
      <DemoCallout tone="emerald">
        With b = 0, u(n)/5ⁿ = (n + c)(1 − cos nθ) is never negative: positivity is easy. The Im λⁿ term is what makes the question hard.
      </DemoCallout>
    );
  }
  if (s.firstNegative !== null && s.firstNegative < 60) {
    return (
      <DemoCallout tone="rose">
        u({s.firstNegative}) is already negative: with |b| = {Math.abs(b)} the window is wide, about |b|/π measured in n·‖nθ/2π‖, and Dirichlet’s theorem
        guarantees that n·θ/2π comes within 1/n of an integer infinitely often. Make |b| smaller.
      </DemoCallout>
    );
  }
  if (s.firstNegative !== null) {
    return (
      <DemoCallout tone="rose">
        Positive for every n below {grouped(s.firstNegative)}, and then u({grouped(s.firstNegative)}) &lt; 0: at that n, n·θ/2π came within about{' '}
        {num(Math.abs(b) / (Math.PI * s.firstNegative), 2)} of an integer, from the right side. Whether such approaches happen for a given b is a question about
        the continued fraction of θ/2π.
      </DemoCallout>
    );
  }
  if (running || s.next < target) {
    return <DemoCallout>Scanning: every term so far is non-negative. Press Scan to go further.</DemoCallout>;
  }
  return (
    <DemoCallout tone="violet">
      No negative term up to {grouped(s.next)}. Is u positive? Only if n·θ/2π never gets within roughly |b|/(πn) of an integer from one side, for all n. That is
      a statement about a Diophantine approximation constant of θ/2π, a transcendental number, and Ouaknine and Worrell showed that any algorithm for Positivity
      at order 6 would compute such constants, which nobody knows how to do.
    </DemoCallout>
  );
}
