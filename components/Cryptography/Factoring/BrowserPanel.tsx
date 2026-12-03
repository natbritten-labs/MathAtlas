'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { seededRng } from '@/lib/crypto/random';
import {
  AGE_OF_UNIVERSE_S,
  fitHeuristic,
  formatDuration,
  makeSemiprime,
  predictLog10Seconds,
  quadraticSieve,
  rescaleLog10Seconds,
  RSA_2048_DIGITS,
  scientific,
  type QuadraticSieve,
} from '@/lib/crypto/factoring';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Your own browser as a factoring machine. The quadratic sieve runs on semiprimes of 12 to 30
 * digits, in slices of about 12 ms per frame so the page stays responsive; the computer time of
 * each run is measured. Then time = c · L(n) is fitted (L the sieve's heuristic cost) and
 * extrapolated, with the sieve's growth and with the number field sieve's.
 */

const SIZES = [12, 14, 16, 18, 20, 22, 24, 26, 28, 30];
const TARGETS = [100, 250, RSA_2048_DIGITS];
const SLICE_MS = 12;
const LOG10_AGE = Math.log10(AGE_OF_UNIVERSE_S);

interface Point {
  digits: number;
  seconds: number;
}

function TimingPlot({ points, log10c }: { points: Point[]; log10c: number | null }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [10, 40], [-4, 3], { left: 48, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [10, 15, 20, 25, 30, 35, 40], [-4, -3, -2, -1, 0, 1, 2, 3], {
        xLabel: 'digits in n',
        yLabel: 'seconds',
        fmtY: (v) => (v < 0 ? `10^−${-v}` : `10^${v}`),
      });
      if (log10c !== null) {
        const pts: [number, number][] = [];
        for (let d = 10; d <= 40; d += 0.5) pts.push([d, predictLog10Seconds(log10c, d) as number]);
        drawCurve(ctx, plot, pts, INK.measured, 1.5, [5, 4]);
        label(ctx, 'fitted c · L(n)', plot.x(34), plot.y(predictLog10Seconds(log10c, 34) as number) + 14, INK.measured, 'center', '10px ui-sans-serif, system-ui, sans-serif');
      }
      for (const p of points) disc(ctx, plot.x(p.digits), plot.y(Math.log10(Math.max(p.seconds, 1e-4))), 5, INK.attack);
      if (!points.length) label(ctx, 'press “Time my browser”', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
    },
    [points, log10c],
  );
  return <canvas ref={ref} className="h-[230px] w-full rounded-md" aria-label="Measured sieve times against digits, with the fitted curve" />;
}

export function BrowserPanel() {
  const [points, setPoints] = useState<Point[]>([]);
  const [running, setRunning] = useState(false);
  const [current, setCurrent] = useState<number | null>(null);
  const job = useRef<{ index: number; qs: QuadraticSieve | null; ms: number }>({ index: 0, qs: null, ms: 0 });

  useEffect(() => {
    if (!running) return;
    let id = 0;
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      const j = job.current;
      if (j.index >= SIZES.length) {
        setRunning(false);
        setCurrent(null);
        return;
      }
      const digits = SIZES[j.index];
      if (!j.qs) {
        j.qs = quadraticSieve(makeSemiprime(seededRng(digits * 13 + 5), digits).n);
        j.ms = 0;
        setCurrent(digits);
      }
      const start = performance.now();
      while (j.qs.status === 'running' && performance.now() - start < SLICE_MS) j.qs.step(1);
      j.ms += performance.now() - start;
      if (j.qs.status !== 'running') {
        const seconds = j.ms / 1000;
        const ok = j.qs.status === 'found';
        j.qs = null;
        j.index++;
        if (ok) setPoints((ps) => [...ps, { digits, seconds }]);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [running]);

  const start = () => {
    job.current = { index: 0, qs: null, ms: 0 };
    setPoints([]);
    setRunning(true);
  };

  const log10c = points.length >= 3 ? fitHeuristic(points) : null;
  const anchor = points.length ? points[points.length - 1].digits : 0;
  const rows = TARGETS.map((d) => {
    const qs = log10c !== null ? predictLog10Seconds(log10c, d) : null;
    // The number field sieve's growth, anchored at the fitted sieve time for the largest size timed.
    const nfs = log10c !== null ? rescaleLog10Seconds(predictLog10Seconds(log10c, anchor) as number, anchor, d, 'gnfs') : null;
    return { d, qs, nfs };
  });
  const universe = (l: number | null) => (l === null ? '—' : l - LOG10_AGE < 0 ? 'less than one' : `${scientific(l - LOG10_AGE)} ×`);

  return (
    <>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        <TimingPlot points={points} log10c={log10c} />
        <Legend>
          <Key colour={INK.attack}>measured in this browser</Key>
          <Key colour={INK.measured} dashed>
            fitted growth
          </Key>
        </Legend>
        <div className="relative overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="pr-2 font-normal">digits</th>
                <th className="pr-2 font-normal">this browser, quadratic sieve growth</th>
                <th className="pr-2 font-normal">number field sieve growth</th>
                <th className="font-normal">ages of the universe (number field sieve)</th>
              </tr>
            </thead>
            <tbody className="font-mono text-slate-200">
              {rows.map((r) => (
                <tr key={r.d}>
                  <td className="pr-2">{r.d}</td>
                  <td className="pr-2">{formatDuration(r.qs)}</td>
                  <td className="pr-2" style={{ color: INK.attack }}>
                    {formatDuration(r.nfs)}
                  </td>
                  <td>{universe(r.nfs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={start} disabled={running}>
            {points.length ? 'Time it again' : 'Time my browser'}
          </ActionButton>
          {running && <span className="text-xs text-muted-foreground">working… {current !== null ? `sieving a ${current}-digit number` : ''}</span>}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${points.length} of ${SIZES.length}`} label="sizes timed" />
          <DemoStat value={points.length ? `${(points[points.length - 1].seconds * 1000).toFixed(0)} ms` : '—'} label={points.length ? `for ${anchor} digits` : 'largest size'} />
          <DemoStat value={formatDuration(rows[1].nfs)} label="RSA-250 size, one browser tab" />
          <DemoStat value={universe(rows[2].nfs)} label="RSA-2048: ages of the universe" tone="rose" />
        </div>
        <DemoCallout>
          {log10c === null
            ? 'Press the button to sieve ten semiprimes from 12 to 30 digits in this tab, a few seconds in all. The fit needs at least three sizes.'
            : `Your browser sieved a ${anchor}-digit number in ${(points[points.length - 1].seconds * 1000).toFixed(0)} ms. Scaled up by the number field sieve’s growth, RSA-2048 would take ${formatDuration(rows[2].nfs)}. The real RSA-250 took about 2,700 core-years with far better software, so treat these as orders of magnitude.`}
        </DemoCallout>
        <DemoNote>
          Times are computer time in this tab, measured slice by slice. The fit is time = c · exp(√(ln n ln ln n)) with one constant c; the number field sieve
          column assumes it would match the sieve at the largest size timed and then grow like exp(1.92 (ln n)<sup>1/3</sup> (ln ln n)<sup>2/3</sup>), which
          flatters it at small sizes. Both drop the o(1) terms.
        </DemoNote>
      </DemoControls>
    </>
  );
}
