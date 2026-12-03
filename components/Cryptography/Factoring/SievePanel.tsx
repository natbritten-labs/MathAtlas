'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { factorOverBase, sieveWindow, type SieveCell } from '@/lib/crypto/factoring';
import { INK, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { Dark, Line, Num } from './shared';
import type { SieveRun } from './TheSieve';

/**
 * The sieve itself on a window of x values. Each cell is one x, with g(x) = (m + x)² − n; its
 * outline is as tall as log₂|g(x)|. The primes of the factor base go through one at a time: a prime
 * p divides g(x) exactly when x is one of two roots mod p, so it lands on every p-th cell from each
 * root and adds log₂ p to those cells, with no division at all. Cells whose total reaches the
 * dashed threshold are the candidates; the ones that factor completely light up.
 */

const WIDTH = 36;
const SEARCH = 600;

export function SievePanel({ run }: { run: SieveRun }) {
  const { n, qs } = run;
  const { base, m } = qs.state;

  // The window of WIDTH cells near x = 0 with the most smooth values.
  const cells = useMemo(() => {
    if (!base.length) return [] as SieveCell[];
    const all = sieveWindow(n, m, base, -SEARCH / 2, SEARCH);
    let best = 0;
    let bestCount = -1;
    for (let s = 0; s + WIDTH <= all.length; s++) {
      let c = 0;
      for (let i = s; i < s + WIDTH; i++) if (all[i].smooth) c++;
      if (c > bestCount) {
        bestCount = c;
        best = s;
      }
    }
    return all.slice(best, best + WIDTH);
  }, [n, m, base]);

  const [k, setK] = useState(0); // primes sieved so far
  const [running, setRunning] = useState(true);
  const [clock, setClock] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const total = base.length;
  const perStep = 0.7;

  useAnimationLoop((dt) => {
    let t = clock + dt;
    let next = k;
    while (t >= perStep && next < total) {
      t -= perStep;
      next++;
    }
    setClock(t);
    if (next !== k) setK(next);
    if (next >= total) setRunning(false);
  }, running && total > 0);

  const restart = (play: boolean) => {
    setK(0);
    setClock(0);
    setRunning(play);
  };

  const pmax = base.length ? base[base.length - 1].p : 2;
  const slack = Math.log2(pmax) + 2;
  const current = k > 0 && k <= total ? base[k - 1] : null;
  const sums = cells.map((c) => c.hits.filter((j) => j < k).reduce((s, j) => s + base[j].logp, 0));
  const lit = cells.map((c, i) => c.smooth && sums[i] >= c.log2g - slack && k >= total);
  const candidates = cells.filter((c, i) => sums[i] >= c.log2g - slack).length;
  const smoothCount = lit.filter(Boolean).length;

  const ref = useCanvas(
    (ctx, w, h) => {
      if (!cells.length) return;
      const left = 8;
      const right = 8;
      const top = 40;
      const bottom = 26;
      const cw = (w - left - right) / cells.length;
      const maxLog = Math.max(...cells.map((c) => c.log2g), 1);
      const H = h - top - bottom;
      const yOf = (v: number) => top + H - (Math.max(0, v) / maxLog) * H;
      // Arcs for the current prime, hopping p cells at a time from each root.
      if (current) {
        const hitIdx = cells.map((c, i) => (c.hits.includes(k - 1) ? i : -1)).filter((i) => i >= 0);
        ctx.strokeStyle = INK.key;
        ctx.lineWidth = 1.4;
        for (let a = 0; a < hitIdx.length; a++) {
          const i = hitIdx[a];
          const x = left + (i + 0.5) * cw;
          ctx.beginPath();
          ctx.arc(x, top - 6, 3, 0, 2 * Math.PI);
          ctx.fillStyle = INK.key;
          ctx.fill();
        }
        // Hops between successive hits of the same root.
        for (const r of [current.r1, current.r2]) {
          const idx = cells.map((c, i) => ((((c.x - r) % current.p) + current.p) % current.p === 0 ? i : -1)).filter((i) => i >= 0);
          for (let a = 1; a < idx.length; a++) {
            const x1 = left + (idx[a - 1] + 0.5) * cw;
            const x2 = left + (idx[a] + 0.5) * cw;
            const mid = (x1 + x2) / 2;
            const lift = Math.min(26, 6 + (x2 - x1) * 0.25);
            ctx.beginPath();
            ctx.moveTo(x1, top - 6);
            ctx.quadraticCurveTo(mid, top - 6 - lift, x2, top - 6);
            ctx.stroke();
          }
          if (current.r1 === current.r2) break;
        }
      }
      cells.forEach((c, i) => {
        const x = left + i * cw;
        const bw = Math.max(2, cw - 2);
        // Outline: log₂|g(x)|.
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1, yOf(c.log2g), bw, top + H - yOf(c.log2g));
        // Fill: the sieve total so far.
        const fresh = current !== null && c.hits.includes(k - 1);
        ctx.fillStyle = lit[i] ? INK.attack : fresh ? INK.key : INK.accent;
        ctx.globalAlpha = lit[i] || fresh ? 0.95 : 0.65;
        ctx.fillRect(x + 1, yOf(sums[i]), bw, top + H - yOf(sums[i]));
        ctx.globalAlpha = 1;
        // Threshold.
        ctx.strokeStyle = INK.measured;
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        ctx.moveTo(x + 1, yOf(c.log2g - slack));
        ctx.lineTo(x + 1 + bw, yOf(c.log2g - slack));
        ctx.stroke();
        ctx.setLineDash([]);
        if (picked === i) {
          ctx.strokeStyle = INK.text;
          ctx.lineWidth = 2;
          ctx.strokeRect(x, top - 1, bw + 2, H + 2);
        }
      });
      const every = Math.ceil(36 / Math.max(1, cw));
      cells.forEach((c, i) => {
        if (i % every !== 0) return;
        label(ctx, String(c.x), left + (i + 0.5) * cw, h - 12, INK.dim, 'center', '10px ui-sans-serif, system-ui, sans-serif');
      });
      label(
        ctx,
        current ? `p = ${current.p}: roots x ≡ ${current.r1}${current.r1 !== current.r2 ? ` and ${current.r2}` : ''} (mod ${current.p})` : k >= total ? 'every prime sieved' : 'press Play to sieve',
        left,
        12,
        current ? INK.key : INK.dim,
      );
    },
    [cells, k, picked, current, total],
  );

  const pick = picked !== null ? cells[picked] : null;
  const pickF = pick ? factorOverBase(pick.g, pick.x, base) : null;

  return (
    <>
      <Dark>
        <canvas
          ref={ref}
          className="h-[240px] w-full cursor-pointer rounded-md"
          aria-label="The sieve: one bar per x, filling with the logarithms of the primes that divide g(x)"
          onClick={(e) => {
            const [px] = pointerPos(e);
            const w = e.currentTarget.clientWidth;
            const i = Math.floor(((px - 8) / (w - 16)) * cells.length);
            if (i >= 0 && i < cells.length) setPicked(i === picked ? null : i);
          }}
        />
        <Legend>
          <Key colour="rgba(203, 213, 225, 0.6)">log₂|g(x)| (bar outline)</Key>
          <Key colour={INK.accent}>sieve total</Key>
          <Key colour={INK.key}>just hit by p</Key>
          <Key colour={INK.measured} dashed>
            threshold
          </Key>
          <Key colour={INK.attack}>smooth: a relation</Key>
        </Legend>
        {pick ? (
          <div className="space-y-1 rounded-lg border p-3 text-xs" style={{ borderColor: 'rgba(148, 163, 184, 0.35)' }}>
            <Line name="x =">
              <span className="font-mono">{pick.x}</span>
              <span className="text-slate-400">, so X = m + x = </span>
              <Num value={m + BigInt(pick.x)} colour={INK.plain} />
            </Line>
            <Line name="g(x) = X² − n =">
              <Num value={pick.g} />
            </Line>
            {pickF && (
              <Line name="over the factor base:">
                <span className="font-mono">
                  {pickF.exponents[0] % 2 ? '−1 · ' : ''}
                  {base
                    .map((b, j) => [b.p, pickF.exponents[j + 1]] as [number, number])
                    .filter(([, e]) => e > 0)
                    .map(([p, e], j) => (
                      <React.Fragment key={p}>
                        {j > 0 && ' · '}
                        {p}
                        {e > 1 && <sup>{e}</sup>}
                      </React.Fragment>
                    ))}
                  {pickF.cofactor !== BigInt(1) && <span className="text-slate-400"> · {pickF.cofactor.toString()} (left over)</span>}
                </span>
                <span style={{ color: pick.smooth ? INK.attack : '#94a3b8' }}>{pick.smooth ? ' — smooth, a relation' : ' — not smooth'}</span>
              </Line>
            )}
          </div>
        ) : (
          <div className="text-[11px] text-slate-400">Tap a bar to see its g(x) factored.</div>
        )}
      </Dark>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && k >= total) restart(true);
            else setRunning((r) => !r);
          }}
          onStep={() => {
            setRunning(false);
            setK((v) => (v >= total ? 0 : v + 1));
          }}
          onReset={() => restart(false)}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${Math.min(k, total)} of ${total}`} label="primes sieved" />
          <DemoStat value={current ? current.p : '—'} label="current prime p" />
          <DemoStat value={candidates} label="cells over the threshold (in view)" />
          <DemoStat value={k >= total ? smoothCount : '…'} label="relations in view (smooth and over the threshold)" tone="rose" />
        </div>
        <DemoCallout>
          Testing every g(x) by trial division would cost a division per prime per x. The sieve instead finds the two roots of (m + x)² ≡ n mod p once,
          then steps through memory p cells at a time adding log₂ p. Only cells whose total gets close to log₂|g(x)| are worth factoring.
        </DemoCallout>
        <DemoNote>
          n = <span className="font-mono">{n.toString()}</span>, m = ⌈√n⌉ = <span className="font-mono">{m.toString()}</span>. The view shows {cells.length} of the{' '}
          {qs.state.sieved.toLocaleString('en-GB')} values of x the sieve covered. Logarithms are rounded to whole bits and powers of a prime are counted once, so
          the threshold sits {slack.toFixed(1)} bits below the outline; only primes p with n a square mod p can ever divide g(x), and only those are in the base.
        </DemoNote>
      </DemoControls>
    </>
  );
}
