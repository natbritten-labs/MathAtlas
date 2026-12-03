'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { orderFindingReduction } from '@/lib/crypto/quantum-threat';
import { INK, label, makePlot, drawAxes, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { Dark } from './shared';

/**
 * Step 1 of Shor's algorithm, done the slow classical way: compute a⁰, a¹, a², … mod N one
 * multiplication at a time until the value 1 comes back. The bars repeat with period r; once r is
 * known, a^(r/2) and two gcds give the factors (or the reason this a fails).
 */

const SMALL = '10px ui-sans-serif, system-ui, sans-serif';
const MAX_BARS = 400;

export function PeriodPanel({ N, a }: { N: number; a: number }) {
  const res = useMemo(() => orderFindingReduction(N, a), [N, a]);
  const r = res.r;
  // Show two full periods and the return to 1; a long period gets one period and the return to 1,
  // so the 1 always appears and the factors can be read off.
  const total = r === null ? 0 : Math.min(2 * r + 1, Math.max(MAX_BARS, r + 1));
  const [shown, setShown] = useState(r === null ? 0 : 1);
  const [running, setRunning] = useState(r !== null);
  const clock = useRef(0);
  const rate = Math.min(120, Math.max(3, total / 6));
  const found = r !== null && shown > r;

  const step = () => setShown((s) => Math.min(total, s + 1));
  useAnimationLoop((dt) => {
    clock.current += dt * rate;
    const whole = Math.floor(clock.current);
    if (whole > 0) {
      clock.current -= whole;
      setShown((s) => {
        const next = Math.min(total, s + whole);
        if (next >= total) setRunning(false);
        return next;
      });
    }
  }, running && shown < total);

  const ref = useCanvas(
    (ctx, w, h) => {
      if (r === null) {
        label(ctx, `gcd(${a}, ${N}) = ${res.g}: no period needed`, w / 2, h / 2, INK.attack, 'center');
        return;
      }
      const plot = makePlot(w, h, [0, total], [0, N], { left: 40, right: 12, top: 26, bottom: 34 });
      const yTicks = [0, Math.round(N / 2), N - 1];
      const xStep = total <= 20 ? 2 : total <= 60 ? 10 : total <= 200 ? 25 : 100;
      const xTicks: number[] = [];
      for (let x = 0; x <= total; x += xStep) xTicks.push(x);
      drawAxes(ctx, plot, xTicks, yTicks, { xLabel: 'x', yLabel: `a^x mod ${N}` });
      const bw = plot.width / total;
      for (let x = 0; x < shown; x++) {
        const v = res.sequence[x % r];
        const x0 = plot.x(x);
        const isOne = v === 1;
        ctx.fillStyle = isOne ? INK.accent : x >= r ? 'rgba(203, 213, 225, 0.45)' : INK.measured;
        const y0 = plot.y(Math.max(v, N * 0.015));
        ctx.fillRect(x0 + (bw > 3 ? bw * 0.15 : 0), y0, Math.max(0.6, bw > 3 ? bw * 0.7 : bw), plot.top + plot.height - y0);
      }
      // Period brackets once 1 has come back.
      if (found) {
        ctx.strokeStyle = INK.attack;
        ctx.fillStyle = INK.attack;
        ctx.lineWidth = 2;
        for (let k = 0; (k + 1) * r <= total && k < 2; k++) {
          const xa = plot.x(k * r) + 1;
          const xb = plot.x((k + 1) * r) - 1;
          const yb = plot.top - 8;
          ctx.beginPath();
          ctx.moveTo(xa, yb + 5);
          ctx.lineTo(xa, yb);
          ctx.lineTo(xb, yb);
          ctx.lineTo(xb, yb + 5);
          ctx.stroke();
          label(ctx, `r = ${r}`, (xa + xb) / 2, yb - 7, INK.attack, 'center', SMALL);
        }
      } else if (shown > 0 && shown < total) {
        const v = res.sequence[(shown - 1) % r];
        label(ctx, `a^${shown - 1} ≡ ${v}`, plot.x(shown - 1) + bw / 2, plot.y(v) - 10, INK.text, 'center', SMALL);
      }
      if (r * 2 + 1 > MAX_BARS) label(ctx, `first ${total} values of ${2 * r + 1}`, plot.left + plot.width - 4, plot.top + 10, INK.dim, 'right', SMALL);
    },
    [N, a, shown, found, total],
  );

  const half = res.half;
  const p = found && half !== null ? res.factors : null;
  return (
    <>
      <Dark>
        <canvas ref={ref} className="h-[240px] w-full rounded-md" aria-label={`The values a to the x mod ${N}, which repeat with period r`} />
        <Legend>
          <Key colour={INK.measured}>a<sup>x</sup> mod N, computed one multiplication at a time</Key>
          <Key colour={INK.accent}>the value 1</Key>
          <Key colour={INK.attack}>the period r, once 1 comes back</Key>
        </Legend>
        {found && r !== null && (
          <div className="space-y-1 rounded-lg border border-slate-700 p-3 font-mono text-xs leading-relaxed text-slate-300">
            <div>
              a<sup>r</sup> = {a}
              <sup>{r}</sup> ≡ 1 (mod {N}), so r = <span style={{ color: INK.attack }}>{r}</span>
              {r % 2 === 1 ? ' is odd: stop.' : ' is even.'}
            </div>
            {half !== null && (
              <div>
                a<sup>r/2</sup> = {a}
                <sup>{r / 2}</sup> mod {N} = {half}
                {half === N - 1 ? ` ≡ −1: stop.` : ' ≢ ±1'}
              </div>
            )}
            {p && res.gcds && half !== null && (
              <>
                <div>
                  gcd({half} − 1, {N}) = <span style={{ color: INK.attack }}>{res.gcds[0]}</span>, gcd({half} + 1, {N}) ={' '}
                  <span style={{ color: INK.attack }}>{res.gcds[1]}</span>
                </div>
                <div>
                  {N} = <span style={{ color: INK.attack }}>{p[0]}</span> × <span style={{ color: INK.attack }}>{p[1]}</span>
                </div>
              </>
            )}
          </div>
        )}
      </Dark>
      <DemoControls>
        {r !== null && (
          <SimButtons
            running={running && shown < total}
            onToggle={() => setRunning((v) => !v)}
            onStep={step}
            onReset={() => {
              setShown(1);
              setRunning(false);
              clock.current = 0;
            }}
          />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${N}`} label="N, the number to factor" />
          <DemoStat value={r === null ? '—' : `${Math.min(shown, r)}`} label="multiplications so far" />
          <DemoStat value={found ? `${r}` : '—'} label="period r" tone="rose" />
          <DemoStat value={res.factors && (found || res.failure === 'lucky') ? `${res.factors[0]} × ${res.factors[1]}` : '—'} label="factors" tone="rose" />
        </div>
        <DemoCallout>
          {r === null
            ? res.reason
            : !found
              ? `Stepping through a^x mod ${N}: each value is the last one times ${a}. The values must repeat, because there are fewer than ${N} of them, and the first return to 1 marks the period.`
              : res.reason}
        </DemoCallout>
        <DemoNote>
          Finding r here takes r multiplications. For a 2048-bit RSA modulus r is typically hundreds of digits long, so stepping is hopeless; Shor’s insight is
          that a quantum computer can find r in a number of steps that grows only polynomially with the number of digits. The factoring step afterwards is fast
          on any computer.
        </DemoNote>
      </DemoControls>
    </>
  );
}

