'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { exampleById } from '@/lib/skolem/data';
import { analysePair, bakerHorizon, horizonSides } from '@/lib/skolem/baker';
import { ModularZeroSearch, makeRecurrence } from '@/lib/skolem/recurrence';
import { INK, disc, drawAxes, drawCurve, label, makePlot, superscript, useCanvas } from '../shared/canvas';
import { num, tenTo } from '../shared/format';

/**
 * Baker’s theorem as a search horizon: a zero at n needs the angle within ρⁿ of its target, Baker
 * keeps it at least n^(−C) away, and n·ln(1/ρ) overtakes C·ln n at a computable N₀. Everything
 * past N₀ is ruled out; everything before it can be searched.
 */

const PRESETS = ['berstel', 'bavencoffe-4', 'bavencoffe-5'];
const SECONDS_PER_YEAR = 3.156e7;
const UNIVERSE_YEARS = 1.38e10;

function duration(seconds: number): string {
  if (!Number.isFinite(seconds)) return '–';
  if (seconds < 1) return 'under a second';
  if (seconds < 120) return `${Math.round(seconds)} seconds`;
  if (seconds < 7200) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 2 * 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 2 * SECONDS_PER_YEAR) return `${Math.round(seconds / 86400)} days`;
  return `${num(seconds / SECONDS_PER_YEAR, 2)} years`;
}

export function BakerHorizon() {
  const [id, setId] = useState('berstel');
  const [logC, setLogC] = useState(12);
  const rec = useMemo(() => {
    const e = exampleById(id);
    return makeRecurrence(e.coeffs, e.init);
  }, [id]);
  const pa = useMemo(() => analysePair(rec), [rec]);
  const zeros = exampleById(id).zeros ?? [];
  const lastZero = zeros.length ? zeros[zeros.length - 1] : 0;
  const N0 = pa ? bakerHorizon(pa, logC) : Infinity;
  const [speed, setSpeed] = useState<number | null>(null);

  // Measure how fast this browser runs the modular zero search, for the time estimate.
  useEffect(() => {
    const s = new ModularZeroSearch(rec);
    const t0 = performance.now();
    let steps = 0;
    while (performance.now() - t0 < 30) {
      s.advance(5000);
      steps += 5000;
    }
    setSpeed(steps / ((performance.now() - t0) / 1000));
  }, [rec]);

  const xMax = Math.min(22, Math.max(4, Math.log10(Math.max(N0, 10)) + 1.5));

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!pa) return;
      const decay: [number, number][] = [];
      const baker: [number, number][] = [];
      let hi = 1;
      for (let i = 0; i <= 240; i++) {
        const x = 0.3 + ((xMax - 0.3) * i) / 240;
        const s = horizonSides(pa, logC, 10 ** x);
        const d = s.decay > 0 ? Math.log10(s.decay) : NaN;
        const b = s.baker > 0 ? Math.log10(s.baker) : NaN;
        decay.push([x, d]);
        baker.push([x, b]);
        if (Number.isFinite(d)) hi = Math.max(hi, d);
        if (Number.isFinite(b)) hi = Math.max(hi, b);
      }
      const lo = -1;
      const plot = makePlot(width, height, [0, xMax], [lo, hi + 1], { left: 46, right: 12, top: 14, bottom: 38 });
      const ticks = Array.from({ length: Math.floor(xMax / 2) + 1 }, (_, i) => i * 2);
      const yt = Array.from({ length: Math.floor((hi + 1) / 5) + 1 }, (_, i) => i * 5);
      drawAxes(ctx, plot, ticks, yt, { xLabel: 'n (log scale)', fmtX: (v) => (v === 0 ? '1' : `10${superscript(v)}`), fmtY: (v) => `10^${v}` });
      const xN = Math.log10(N0);
      if (Number.isFinite(xN) && xN <= xMax) {
        ctx.fillStyle = INK.provedSoft;
        ctx.fillRect(plot.x(xN), plot.top, plot.x(xMax) - plot.x(xN), plot.height);
        drawCurve(
          ctx,
          plot,
          [
            [xN, lo],
            [xN, hi + 1],
          ],
          INK.proved,
          2
        );
        label(ctx, 'N₀', plot.x(xN) + (plot.x(xN) > plot.left + plot.width * 0.8 ? -5 : 5), plot.top + 10, INK.proved, plot.x(xN) > plot.left + plot.width * 0.8 ? 'right' : 'left');
      }
      drawCurve(ctx, plot, baker, INK.open, 2.5);
      drawCurve(ctx, plot, decay, INK.dominant, 2.5);
      const xz = Math.log10(Math.max(1, lastZero));
      disc(ctx, plot.x(xz), plot.y(lo + 0.6), 5, INK.zero);
      label(ctx, `last zero, ${lastZero}`, plot.x(xz) + 8, plot.y(lo + 0.6), INK.zero, 'left');
    },
    [pa, logC, N0, xMax, lastZero]
  );

  const seconds = speed && Number.isFinite(N0) ? N0 / speed : NaN;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[260px] w-full rounded"
          role="img"
          aria-label="On log scales, the exponential decay a zero needs, n times log of one over rho, against Baker's bound C log n; past their crossing N zero no zero is possible"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(N0) ? (N0 < 1e6 ? Math.round(N0).toLocaleString('en-US') : `10^${num(Math.log10(N0), 3)}`) : '–'} label="Baker’s horizon N₀" tone="emerald" />
          <DemoStat value={lastZero} label="where the zeros actually stop" tone="rose" />
          <DemoStat value={speed ? `${num(speed / 1e6, 2)} M/s` : '–'} label="this browser’s search speed" />
          <DemoStat value={duration(seconds)} label="to search up to N₀ at that speed" tone="violet" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Sequence</span>
          <OptionGroup aria-label="Sequence" options={PRESETS.map((p) => ({ value: p, label: exampleById(p).label }))} value={id} onValueChange={setId} />
        </div>
        <LabeledSlider label="Baker’s constant C, in |Λ| > n^(−C)" min={0} max={16} step={0.5} value={logC} displayValue={`C = ${tenTo(logC)}`} onValueChange={setLogC} tone="violet" />
        <Legend>
          <Key colour={INK.dominant}>n·ln(1/ρ): how fast the target shrinks, in nats</Key>
          <Key colour={INK.open}>C·ln n: Baker’s floor on how close the angle can get</Key>
          <Key colour={INK.proved}>past N₀: no zeros possible</Key>
        </Legend>
        <HorizonCallout logC={logC} N0={N0} lastZero={lastZero} seconds={seconds} />
        <DemoNote>
          A zero at n needs the distance δ from nθ + φ to the nearest odd multiple of π/2 to satisfy δ ≤ (π/2)·K·ρⁿ, with K from the sizes of the parts. Baker’s
          theorem says δ = |nθ + φ − (k + ½)π| &gt; n<sup>−C</sup>, with C effectively computable from the degrees and heights of λ/λ̄ and c̄/c. Here C is a slider:
          Matveev’s explicit version (Izv. Math. 64, 2000) gives constants of very roughly 10¹⁰ to 10¹⁵ for forms like these. The speed is measured on this page with
          the modular search from{' '}
          <ModuleLink href="/skolem-problem/does-it-ever-hit-zero">
            Does It Ever Hit Zero?
          </ModuleLink>
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function HorizonCallout({ logC, N0, lastZero, seconds }: { logC: number; N0: number; lastZero: number; seconds: number }) {
  if (!Number.isFinite(N0)) return <DemoCallout tone="violet">No horizon: either the pair does not strictly dominate, or there are no smaller roots for the decay to beat.</DemoCallout>;
  if (logC <= 3) {
    return (
      <DemoCallout tone="emerald">
        With a constant as small as {tenTo(logC)}, the horizon is N₀ = {Math.round(N0).toLocaleString('en-US')}, and a search that far takes{' '}
        {Number.isFinite(seconds) ? duration(seconds) : 'moments'}. Real constants from Baker’s method are nothing like this small; slide C up to the range Matveev’s
        theorem gives.
      </DemoCallout>
    );
  }
  const universe = seconds / (SECONDS_PER_YEAR * UNIVERSE_YEARS);
  return (
    <DemoCallout tone="violet">
      With C = {tenTo(logC)} the horizon is about 10<sup>{num(Math.log10(N0), 3)}</sup>: no zero can lie beyond it, while the last zero is at {lastZero}. The
      question is decided, because the horizon is finite and computable, but a direct search to it would take {duration(seconds)}
      {universe > 1 ? `, about ${num(universe, 2)} times the age of the universe` : ''}. In practice such bounds are first cut down with continued fractions, a
      reduction going back to Baker and Davenport (1969), often to something a computer can search quickly. The theoretical point is that some finite search
      suffices.
    </DemoCallout>
  );
}
