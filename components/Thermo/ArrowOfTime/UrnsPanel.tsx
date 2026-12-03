'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { createUrns, log10Recurrence, tickUrns, urnMean, urnStationary, urnVariance } from '@/lib/thermo/reversal';
import { line, useVisible } from '../Gas/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { powerText, useRedraw } from './shared';

/** Ehrenfest's urns: at each tick one numbered ball, chosen at random, changes urn. */

const SIZES = [4, 6, 8, 10, 12, 14, 16, 20, 30, 50, 100, 200, 500, 1000, 3000, 10_000];
type Rate = 'one' | 'settle' | 'fast';
const RATES: { value: Rate; label: string }[] = [
  { value: 'one', label: 'One by one' },
  { value: 'settle', label: 'Watch it settle' },
  { value: 'fast', label: 'Fast' },
];
/** The chart is this many times N ticks wide. */
const SPAN = 5;
const POINTS = 400;
const AGE_OF_UNIVERSE = 4.35e17; // seconds
const MAX_TICKS_PER_FRAME = 150_000;

function makeSim(n: number, count: number, seed: number) {
  return {
    urns: createUrns(n, count, seed),
    start: count,
    stride: Math.max(1, Math.round((SPAN * n) / POINTS)),
    points: [[0, count]] as [number, number][],
    last: -1,
    /** Ticks left out of the histogram: the journey from the start, once it is over. */
    dropped: 0,
    clock: 0,
  };
}

const BALLS_DRAWN = 600;

export function UrnsPanel() {
  const [sizeIndex, setSizeIndex] = useState(3);
  const [rate, setRate] = useState<Rate>('settle');
  const [running, setRunning] = useState(true);
  const [share, setShare] = useState(1);
  const [logBars, setLogBars] = useState(false);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const n = SIZES[sizeIndex];
  const seed = useRef(1);
  const ref = useRef<ReturnType<typeof makeSim> | null>(null);
  ref.current ??= makeSim(n, n, seed.current);
  const s = ref.current;
  const { urns } = s;

  const rebuild = (over: Partial<{ n: number; share: number }> = {}) => {
    const size = over.n ?? n;
    seed.current++;
    ref.current = makeSim(size, Math.round(size * (over.share ?? share)), seed.current);
    setRunning(true);
    redraw();
  };

  const oneTick = () => {
    s.last = tickUrns(urns);
    if (urns.t === 2 * SPAN * n) {
      urns.visits.fill(0);
      s.dropped = urns.t;
    }
    if (urns.t % s.stride === 0) {
      s.points.push([urns.t, urns.count]);
      if (s.points.length > 3 * POINTS) s.points.splice(0, POINTS);
    }
  };
  const advance = (dt: number) => {
    const perSecond = rate === 'one' ? 2 : rate === 'settle' ? Math.max(3, 0.5 * n) : Infinity;
    const deadline = performance.now() + 7;
    if (perSecond === Infinity) {
      for (let k = 0; k < MAX_TICKS_PER_FRAME && performance.now() < deadline; k += 1000) for (let j = 0; j < 1000; j++) oneTick();
    } else {
      s.clock += dt * perSecond;
      for (; s.clock >= 1; s.clock--) oneTick();
    }
    redraw();
  };
  useAnimationLoop(advance, running && visible);

  const width = SPAN * n;
  const log10Wait = n * Math.log10(2);
  const measured = urns.gaps.n > 0 ? urns.gaps.sum / urns.gaps.n : NaN;
  const error = urns.gaps.n > 1 ? Math.sqrt(Math.max(0, urns.gaps.square / urns.gaps.n - measured ** 2) / urns.gaps.n) : NaN;

  const urnRef = useCanvas(
    (ctx, w, h) => {
      const gap = 24;
      const uw = Math.min(260, (w - 3 * gap) / 2);
      const uh = h - 56;
      const top = 30;
      const ox = [w / 2 - gap / 2 - uw, w / 2 + gap / 2];
      const drawn = Math.min(n, BALLS_DRAWN);
      // Balls pack upwards from the bottom; the cell is small enough for all of them to fit in one urn.
      const cell = Math.min(34, Math.sqrt((uw * uh) / (drawn * 1.15)));
      const perRow = Math.max(1, Math.floor((uw - 4) / cell));
      const size = Math.min(cell, (uh - 2) / Math.ceil(drawn / perRow));
      for (const side of [0, 1]) {
        ctx.fillStyle = INK.panel;
        ctx.fillRect(ox[side], top, uw, uh);
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ox[side], top);
        ctx.lineTo(ox[side], top + uh);
        ctx.lineTo(ox[side] + uw, top + uh);
        ctx.lineTo(ox[side] + uw, top);
        ctx.stroke();
      }
      label(ctx, `first urn: ${urns.count}`, ox[0] + uw / 2, 15, INK.text, 'center');
      label(ctx, `second urn: ${n - urns.count}`, ox[1] + uw / 2, 15, INK.text, 'center');
      const inUrn = [0, 0];
      const every = n / drawn;
      const held = [0, 0];
      if (n <= BALLS_DRAWN) {
        held[0] = urns.count;
        held[1] = n - urns.count;
      } else {
        held[0] = Math.round(urns.count / every);
        held[1] = drawn - held[0];
      }
      const place = (side: number) => {
        const k = inUrn[side]++;
        const x = ox[side] + 2 + ((k % perRow) + 0.5) * Math.min(cell, (uw - 4) / perRow);
        const y = top + uh - 1 - (Math.floor(k / perRow) + 0.5) * size;
        return [x, y];
      };
      if (n <= BALLS_DRAWN) {
        for (let i = 0; i < n; i++) {
          const [x, y] = place(urns.first[i] ? 0 : 1);
          const fresh = i === s.last && rate !== 'fast';
          disc(ctx, x, y, Math.max(1.2, 0.43 * size), fresh ? INK.accent : urns.first[i] ? INK.entropy : INK.measured);
          if (n <= 20) {
            ctx.fillStyle = INK.background;
            ctx.font = `bold ${Math.round(0.38 * size)}px ui-sans-serif, system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(i + 1), x, y);
          }
        }
      } else {
        for (const side of [0, 1]) {
          for (let k = 0; k < held[side]; k++) {
            const [x, y] = place(side);
            disc(ctx, x, y, Math.max(1.2, 0.43 * size), side === 0 ? INK.entropy : INK.measured);
          }
        }
      }
      label(ctx, n > BALLS_DRAWN ? `each dot is about ${Math.round(every)} balls` : 'tap an urn to put every ball in it', w / 2, h - 11, INK.dim, 'center');
    },
    [tick, n, rate],
  );

  const bandOf = (t: number): [number, number] => {
    const m = urnMean(n, s.start, t);
    const sd = Math.sqrt(urnVariance(n, s.start, t));
    return [Math.max(0, m - 2 * sd), Math.min(n, m + 2 * sd)];
  };
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(width, urns.t);
      const t0 = t1 - width;
      const plot = makePlot(w, h, [t0, t1], [0, n * 1.04], { left: 58, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(t0, t1, w < 420 || t1 > 1e5 ? 2 : 4), niceTicks(0, n, 4), {
        xLabel: 'ticks',
        yLabel: 'balls in the first urn',
        fmtX: (v) => v.toLocaleString('en-US'),
        fmtY: (v) => v.toLocaleString('en-US'),
      });
      const ts = Array.from({ length: 161 }, (_, i) => t0 + (width * i) / 160);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.beginPath();
      ts.forEach((t, i) => (i === 0 ? ctx.moveTo(plot.x(t), plot.y(bandOf(t)[1])) : ctx.lineTo(plot.x(t), plot.y(bandOf(t)[1]))));
      for (const t of ts.slice().reverse()) ctx.lineTo(plot.x(t), plot.y(bandOf(t)[0]));
      ctx.closePath();
      ctx.fillStyle = 'rgba(45, 212, 191, 0.14)';
      ctx.fill();
      ctx.restore();
      drawCurve(ctx, plot, s.points.filter(([t]) => t >= t0 - 2 * s.stride), INK.measured, 1.75);
      drawCurve(ctx, plot, ts.map((t) => [t, urnMean(n, s.start, t)]), INK.exact, 2, [6, 4]);
      if (n <= 20) for (const [t, v] of s.points) if (v === n && t >= t0) disc(ctx, plot.x(t), plot.y(v), 3.5, INK.accent);
      if (urns.t <= width) line(ctx, plot.x(urns.t), plot.top, plot.x(urns.t), plot.top + plot.height, INK.muted, 1, [2, 4]);
    },
    [tick, n],
  );

  const bars = useMemo(() => {
    const sd = Math.sqrt(n) / 2;
    const from = Math.max(0, Math.floor(n / 2 - 5 * sd));
    const to = Math.min(n, Math.ceil(n / 2 + 5 * sd));
    const bin = Math.max(1, Math.ceil((to - from + 1) / 60));
    const count = Math.ceil((to - from + 1) / bin);
    const exact = Array.from({ length: count }, (_, b) => {
      let p = 0;
      for (let k = from + b * bin; k < Math.min(n + 1, from + (b + 1) * bin); k++) p += urnStationary(n, k);
      return p;
    });
    return { from, bin, count, exact };
  }, [n]);
  const histRef = useCanvas(
    (ctx, w, h) => {
      const { from, bin, count, exact } = bars;
      const seen = exact.map((_, b) => {
        let v = 0;
        for (let k = from + b * bin; k < Math.min(n + 1, from + (b + 1) * bin); k++) v += urns.visits[k];
        return urns.t > s.dropped ? v / (urns.t - s.dropped) : 0;
      });
      const top = logBars ? 0 : 1.35 * Math.max(...exact);
      const bottom = logBars ? Math.max(-12, Math.floor(Math.log10(Math.min(...exact.filter((p) => p > 0))) - 0.3)) : 0;
      const y = (p: number) => (logBars ? Math.log10(Math.max(1e-30, p)) : p);
      const plot = makePlot(w, h, [from - 0.5, from + count * bin - 0.5], [bottom, top], { left: 58, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(from, from + count * bin - 1, 4).filter((v) => Number.isInteger(v)), logBars ? niceTicks(bottom, 0, 4) : niceTicks(0, top, 3), {
        xLabel: 'balls in the first urn',
        yLabel: 'share of ticks',
        fmtX: (v) => v.toLocaleString('en-US'),
        fmtY: (v) => (logBars ? (v === 0 ? '1' : `10^{${fixed(v, 0)}}`) : sig(v, 2)),
      });
      for (let b = 0; b < count; b++) {
        const x0 = plot.x(from + b * bin - 0.5);
        const x1 = plot.x(from + (b + 1) * bin - 0.5);
        if (seen[b] > 0) {
          const py = Math.max(plot.top, plot.y(y(seen[b])));
          ctx.globalAlpha = 0.6;
          ctx.fillStyle = INK.measured;
          ctx.fillRect(x0 + 0.5, py, Math.max(1, x1 - x0 - 1), Math.max(0, plot.top + plot.height - py));
          ctx.globalAlpha = 1;
        }
        if (y(exact[b]) >= bottom) disc(ctx, (x0 + x1) / 2, plot.y(y(exact[b])), 3, INK.exact);
      }
    },
    [tick, n, logBars],
  );

  const seconds = log10Wait - 9; // at a thousand million ticks a second
  const ages = seconds - Math.log10(AGE_OF_UNIVERSE);
  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={urnRef}
          className="h-[210px] w-full cursor-pointer"
          role="img"
          aria-label={`Two urns holding ${urns.count} and ${n - urns.count} balls. Tap an urn to put every ball in it.`}
          onClick={(e) => {
            const first = pointerPos(e)[0] < e.currentTarget.clientWidth / 2;
            setShare(first ? 1 : 0);
            rebuild({ share: first ? 1 : 0 });
          }}
        />
        <div className="grid md:grid-cols-[3fr_2fr]">
          <canvas ref={chartRef} className="h-[240px] w-full" role="img" aria-label="Number of balls in the first urn against time, with the exact average and a band of two standard deviations." />
          <canvas ref={histRef} className="h-[240px] w-full" role="img" aria-label="Share of ticks spent at each count, beside the binomial distribution." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => {
              oneTick();
              redraw();
            }}
            onReset={() => rebuild()}
            resetLabel="Start again"
          />
          <OptionGroup options={RATES} value={rate} onValueChange={setRate} aria-label="Speed" />
          <ToggleButton pressed={logBars} onPressedChange={setLogBars} tone="teal">
            Log bars
          </ToggleButton>
          <ActionButton
            onClick={() => {
              setSizeIndex(3);
              setRate('fast');
              rebuild({ n: 10 });
            }}
          >
            Ten balls, fast: watch them all come back
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Number of balls, N"
            value={sizeIndex}
            displayValue={n.toLocaleString('en-US')}
            min={0}
            max={SIZES.length - 1}
            onValueChange={(v) => {
              setSizeIndex(v);
              rebuild({ n: SIZES[v] });
            }}
          />
          <LabeledSlider
            label="Share in the first urn at the start"
            value={share}
            displayValue={`${Math.round(n * share).toLocaleString('en-US')} balls`}
            min={0}
            max={1}
            step={0.05}
            onValueChange={(v) => {
              setShare(v);
              rebuild({ share: clamp(v, 0, 1) });
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={urns.t.toLocaleString('en-US')} label="ticks so far" />
          <DemoStat value={powerText(log10Recurrence(n, n), log10Wait > 100 ? 0 : 1)} label="average ticks between “all in the first urn”, exactly 2^N" tone="teal" />
          <DemoStat
            value={Number.isFinite(measured) ? (Number.isFinite(error) && urns.gaps.n >= 5 ? `${sig(measured, 4)} ± ${sig(error, 2)}` : sig(measured, 4)) : 'none yet'}
            label={`measured, from ${urns.gaps.n.toLocaleString('en-US')} returns`}
          />
          <DemoStat value={`±${fixed(100 / Math.sqrt(n), n >= 1000 ? 1 : 0)}%`} label="typical wobble of the count, as a share of N/2" tone="purple" />
        </div>
        <DemoCallout>
          {n <= 20
            ? `With ${n} balls the special arrangement comes back every ${powerText(log10Wait, 1)} ticks on average. There is no arrow here, only a wandering count, and patience.`
            : ages > 0
              ? `At a thousand million ticks a second, the wait for all ${n.toLocaleString('en-US')} to be back together would be about ${powerText(ages, log10Wait > 100 ? 0 : 1)} times the age of the universe. The return is certain; nobody will see it.`
              : `At a thousand million ticks a second, the wait for all ${n} to be back together would be about ${powerText(seconds, 1)} seconds. A few dozen balls more and it outlasts the universe.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>this run</Key>
          <Key colour={INK.exact} dashed>
            <span>
              exact average N/2 + (n<sub>0</sub> − N/2)(1 − 2/N)<sup>t</sup>, band of two standard deviations, and binomial
            </span>
          </Key>
          <Key colour={INK.accent}>all back in the first urn; the ball just moved</Key>
        </Legend>
        <DemoNote>
          An idealisation: one ball per tick, chosen evenly at random, with no memory. A whole history played backwards is exactly as likely as it was
          forwards, once the urns have settled. The bars leave out the first {2 * SPAN}N ticks once they are over. At the fastest setting the chart shows every {s.stride === 1 ? 'tick' : `${s.stride}th tick`}. Gaps between returns vary widely, and many are
          short: just after a return the odd ball often comes straight back.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
