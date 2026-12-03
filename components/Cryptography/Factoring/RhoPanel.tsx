'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { floydGcdTrace, primesUpTo, rhoExpected, rhoWalk, type RhoWalk } from '@/lib/crypto/factoring';
import { INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { Dark, Num } from './shared';

/**
 * Inside Pollard's rho. Modulo a small prime p the walk xᵢ₊₁ = xᵢ² + c must repeat, after about
 * √(πp/2) steps: a tail, then a cycle, the shape of the letter ρ. Floyd's tortoise (xᵢ) and hare
 * (x₂ᵢ) meet on the cycle. The first picture puts the values on a clock of p positions; the second
 * unrolls the walk into the ρ. Below, what Eve actually computes: the same walk modulo n = p · q,
 * where she cannot see the cycle but gcd(xᵢ − x₂ᵢ, n) reveals p the moment the walk mod p meets.
 */

const PRIMES = primesUpTo(5000).filter((p) => p >= 11);
const Q = BigInt(1000003);
const X0 = 2;

/** Index of the k-th value of the walk (k may run past the first repeat, around the cycle). */
function at(walk: RhoWalk, k: number): number {
  return k < walk.xs.length ? k : walk.mu + ((k - walk.mu) % walk.lambda);
}

const TORTOISE = INK.plain;
const HARE = INK.key;

function ClockCanvas({ walk, p, step }: { walk: RhoWalk; p: number; step: number }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) / 2 - 26;
      const pos = (v: number): [number, number] => {
        const a = -Math.PI / 2 + (2 * Math.PI * v) / p;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      };
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.stroke();
      if (p <= 240) {
        for (let v = 0; v < p; v++) {
          const [x, y] = pos(v);
          disc(ctx, x, y, 1.2, INK.muted);
        }
      }
      for (const v of [0, Math.round(p / 4), Math.round(p / 2), Math.round((3 * p) / 4)]) {
        const a = -Math.PI / 2 + (2 * Math.PI * v) / p;
        label(ctx, String(v), cx + (R + 14) * Math.cos(a), cy + (R + 14) * Math.sin(a), INK.dim, 'center');
      }
      const reach = Math.min(2 * step, walk.xs.length);
      // Chords from each value to the next.
      for (let k = 0; k < reach; k++) {
        const from = walk.xs[at(walk, k)];
        const to = walk.xs[at(walk, k + 1)];
        const [x1, y1] = pos(from);
        const [x2, y2] = pos(to);
        ctx.strokeStyle = k + 1 > walk.mu ? 'rgba(248, 113, 113, 0.7)' : 'rgba(203, 213, 225, 0.55)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      for (let k = 0; k <= Math.min(reach, walk.xs.length - 1); k++) {
        const [x, y] = pos(walk.xs[k]);
        disc(ctx, x, y, 3, k >= walk.mu ? INK.attack : INK.measured);
      }
      const t = walk.xs[at(walk, step)];
      const hv = walk.xs[at(walk, 2 * step)];
      const [tx, ty] = pos(t);
      const [hx, hy] = pos(hv);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = HARE;
      ctx.beginPath();
      ctx.arc(hx, hy, 9, 0, 2 * Math.PI);
      ctx.stroke();
      disc(ctx, tx, ty, 5.5, TORTOISE);
      label(ctx, `x_0 = ${X0}`, pos(walk.xs[0])[0], pos(walk.xs[0])[1] + 14, INK.measured, 'center');
      label(ctx, `${p} positions (x mod p)`, 8, 12, INK.dim);
    },
    [walk, p, step],
  );
  return <canvas ref={ref} className="h-[260px] w-full rounded-md" aria-label="The walk on a clock of p positions" />;
}

function RhoCanvas({ walk, step }: { walk: RhoWalk; step: number }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const { mu, lambda, xs } = walk;
      const R = Math.max(18, Math.min(w / 2 - 30, (h - 40) * 0.36));
      const cx = w / 2;
      const cy = 18 + R;
      const tailTop = cy + R;
      const tailLen = Math.max(0, h - 16 - tailTop);
      const nodePos = (k: number): [number, number] => {
        if (k < mu) {
          const frac = mu === 0 ? 0 : (mu - k) / mu;
          return [cx, tailTop + frac * tailLen];
        }
        const j = k - mu;
        const a = Math.PI / 2 + (2 * Math.PI * j) / lambda;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      };
      const reach = Math.min(2 * step, xs.length);
      const few = xs.length <= 36;
      for (let k = 0; k < reach; k++) {
        const [x1, y1] = nodePos(at(walk, k));
        const [x2, y2] = nodePos(at(walk, k + 1));
        ctx.strokeStyle = k + 1 > mu ? 'rgba(248, 113, 113, 0.8)' : 'rgba(203, 213, 225, 0.6)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (k >= mu) {
          // Along the circle.
          const a1 = Math.PI / 2 + (2 * Math.PI * (k - mu)) / lambda;
          const a2 = a1 + (2 * Math.PI) / lambda;
          ctx.arc(cx, cy, R, a1, a2);
        } else {
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.stroke();
      }
      const r = few ? 4 : 2.5;
      for (let k = 0; k <= Math.min(reach, xs.length - 1); k++) {
        const [x, y] = nodePos(k);
        disc(ctx, x, y, r, k >= mu ? INK.attack : INK.measured);
        if (few) label(ctx, String(xs[k]), k < mu ? x + 9 : x + (x >= cx ? 9 : -9), y, k >= mu ? INK.attack : INK.measured, k < mu || x >= cx ? 'left' : 'right', '10px ui-sans-serif, system-ui, sans-serif');
      }
      const [tx, ty] = nodePos(at(walk, step));
      const [hx, hy] = nodePos(at(walk, 2 * step));
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = HARE;
      ctx.beginPath();
      ctx.arc(hx, hy, 9, 0, 2 * Math.PI);
      ctx.stroke();
      disc(ctx, tx, ty, 5.5, TORTOISE);
      if (mu > 0) label(ctx, `tail: ${mu}`, cx - 10, tailTop + tailLen / 2, INK.measured, 'right');
      label(ctx, `cycle: ${lambda}`, cx, cy, INK.attack, 'center');
    },
    [walk, step],
  );
  return <canvas ref={ref} className="h-[260px] w-full rounded-md" aria-label="The walk unrolled into the shape of the letter rho" />;
}

export function RhoPanel() {
  const [pIndex, setPIndex] = useState(PRIMES.indexOf(101));
  const [c, setC] = useState(1);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(true);
  const [clock, setClock] = useState(0);
  const p = PRIMES[pIndex];
  const walk = useMemo(() => rhoWalk(p, c, X0), [p, c]);
  const n = BigInt(p) * Q;
  const trace = useMemo(() => floydGcdTrace(n, c, X0, 20000), [n, c]);
  const meet = walk ? walk.floyd : 0;
  const perStep = Math.min(0.5, 7 / Math.max(1, meet));

  useAnimationLoop((dt) => {
    let t = clock + dt;
    let next = step;
    while (t >= perStep && next < meet) {
      t -= perStep;
      next++;
    }
    setClock(t);
    if (next !== step) setStep(next);
    if (next >= meet) setRunning(false);
  }, running && !!walk);

  const restart = (play: boolean) => {
    setStep(0);
    setClock(0);
    setRunning(play);
  };

  if (!walk) return null;
  const met = step >= meet && step > 0;
  const rows = trace.filter((r) => r.i <= step).slice(-5).reverse();
  const xi = walk.xs[at(walk, step)];
  const x2i = walk.xs[at(walk, 2 * step)];

  return (
    <>
      <Dark>
        <div className="grid gap-3 md:grid-cols-2">
          <ClockCanvas walk={walk} p={p} step={step} />
          <RhoCanvas walk={walk} step={step} />
        </div>
        <Legend>
          <Key colour={INK.measured}>tail</Key>
          <Key colour={INK.attack}>cycle</Key>
          <Key colour={TORTOISE}>tortoise xᵢ (one step at a time)</Key>
          <Key colour={HARE}>hare x₂ᵢ (two at a time)</Key>
        </Legend>
        <div className="font-mono text-xs text-slate-300">
          step i = {step}: x<sub>i</sub> mod p = <span style={{ color: TORTOISE }}>{xi}</span>, x<sub>2i</sub> mod p = <span style={{ color: HARE }}>{x2i}</span>
          {met ? <span style={{ color: INK.attack }}> — they meet</span> : ''}
        </div>
        <div className="rounded-lg border p-3 text-xs" style={{ borderColor: 'rgba(248, 113, 113, 0.45)' }}>
          <div className="mb-1 font-semibold" style={{ color: INK.attack }}>
            What Eve computes, modulo n = p × 1000003 = {n.toString()}
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full font-mono text-[11px]">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="pr-2 font-normal">i</th>
                  <th className="pr-2 font-normal">
                    x<sub>i</sub> mod n
                  </th>
                  <th className="pr-2 font-normal">
                    x<sub>2i</sub> mod n
                  </th>
                  <th className="font-normal">
                    gcd(x<sub>i</sub> − x<sub>2i</sub>, n)
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.i} style={{ color: r.g !== BigInt(1) ? INK.attack : '#cbd5e1' }}>
                    <td className="pr-2">{r.i}</td>
                    <td className="break-all pr-2">{r.x.toString()}</td>
                    <td className="break-all pr-2">{r.y.toString()}</td>
                    <td>
                      <Num value={r.g} colour={r.g !== BigInt(1) ? INK.attack : undefined} />
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={4} className="font-sans text-slate-500">
                      Press Play or Step to move the tortoise and the hare.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Eve never sees the walk modulo p, only these numbers modulo n. The gcd stays 1 until the walk modulo p meets itself; then p divides x<sub>i</sub> − x
            <sub>2i</sub>.
          </div>
        </div>
      </Dark>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && met) restart(true);
            else setRunning((r) => !r);
          }}
          onStep={() => {
            setRunning(false);
            setStep((s) => (s >= meet ? 0 : s + 1));
          }}
          onReset={() => restart(false)}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="The hidden prime p"
            value={pIndex}
            displayValue={String(p)}
            min={0}
            max={PRIMES.length - 1}
            onValueChange={(v) => {
              setPIndex(v);
              restart(true);
            }}
          />
          <LabeledSlider
            label="The constant c in x ↦ x² + c"
            value={c}
            min={1}
            max={12}
            onValueChange={(v) => {
              setC(v);
              restart(true);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={walk.mu} label="tail length μ" />
          <DemoStat value={walk.lambda} label="cycle length λ" tone="rose" />
          <DemoStat value={meet} label="steps until they meet" />
          <DemoStat value={rhoExpected(p).toFixed(1)} label="√(πp/2), the birthday estimate of μ + λ" />
        </div>
        <DemoCallout>
          {met
            ? `After ${meet} steps Eve has p = ${p} without ever reducing modulo p. A prime of 15 digits takes about ${Math.round(rhoExpected(1e15) / 1e6)} million steps, but one of 309 digits (half of RSA-2048) about 4 × 10^154.`
            : `The walk has only ${p} places to go, so it must repeat; by the birthday paradox it does after about √(πp/2) ≈ ${rhoExpected(p).toFixed(0)} steps, long before visiting them all.`}
        </DemoCallout>
        <DemoNote>
          Grey dots are the tail, red the cycle; the blue disc is the tortoise and the amber ring the hare. The walk starts at x₀ = 2. Some choices of c give an
          unusually short or long cycle: rho’s cost is an average, not a guarantee.
        </DemoNote>
      </DemoControls>
    </>
  );
}
