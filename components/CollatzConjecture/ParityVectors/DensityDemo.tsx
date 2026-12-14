'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { log10Big } from '@/lib/collatz/core';
import { groupDigits, shortNumber } from '@/lib/collatz/input';
import { guaranteedDropShare, runBijectionCheck, survivorCounts, tStoppingTimesUpTo } from '@/lib/collatz/parity';
import { Axes, FONT, PixelSvg, linear, niceTicks, superscript } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * Terras's density theorem, measured. The share F(k) of residues mod 2ᵏ whose first k steps already
 * force a drop (the coefficient 3ᵐ/2ʲ falls below 1) is computed exactly from the parity patterns,
 * checked by running every residue for k ≤ 16, and compared with the share of real starts up to
 * 2¹⁶ whose orbit has dropped below them within k steps. F(k) tends to 1.
 */

const MAX_K = 300;
const ENUM_K = 16;
const REAL_N = 65_536;

type View = 'share' | 'rest';

export function DensityDemo() {
  const [k, setK] = useState(20);
  const [view, setView] = useState<View>('share');
  const share = useMemo(() => guaranteedDropShare(MAX_K), []);
  const survivors = useMemo(() => survivorCounts(MAX_K), []);
  const enumerated = useMemo(() => Array.from({ length: ENUM_K }, (_, i) => runBijectionCheck(i + 1)).map((c) => c.guaranteed / 2 ** c.k), []);
  const real = useMemo(() => {
    const st = tStoppingTimesUpTo(REAL_N);
    const counts = new Array(MAX_K + 1).fill(0);
    for (let n = 2; n <= REAL_N; n++) counts[Math.min(MAX_K, st[n])]++;
    const out = [0];
    let acc = 0;
    for (let j = 1; j <= MAX_K; j++) {
      acc += counts[j];
      out.push(acc / (REAL_N - 1));
    }
    return out;
  }, []);

  // log₁₀ of the share not yet forced down, from the exact counts (1 − F(k) underflows in floating point).
  const restLog = useMemo(() => survivors.map((c, j) => log10Big(c) - j * Math.log10(2)), [survivors]);
  const kMax = Math.max(30, Math.min(MAX_K, Math.ceil(k * 1.5)));
  const F = share[k];
  const counted = k <= 52 ? `${groupDigits(survivors[k])} of the ${groupDigits(2 ** k)}` : `${shortNumber(survivors[k], 12)} of the 2${superscript(k)}`;
  const callout = `After ${k} steps, ${counted} residue classes mod 2${superscript(k)} are not yet forced down. So F(${k}) = ${(100 * F).toFixed(F > 0.9999 ? 6 : 3)}%: that share of all numbers must drop below themselves within ${k} steps, apart from a few small exceptions in each class. ${
    k <= ENUM_K ? `Running every residue mod 2${superscript(k)} gives ${(100 * enumerated[k - 1]).toFixed(3)}%, the same. ` : ''
  }Among the real starts 2 to ${groupDigits(REAL_N)}, ${(100 * real[k]).toFixed(3)}% have dropped within ${k} steps. The share left over, about 10${superscript(Math.floor(restLog[k]))} here, keeps shrinking as k grows, by a roughly constant factor per step: that is Terras’s theorem that almost every number has a finite stopping time.`;

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(270, Math.max(200, w * 0.5))} label={`The share of residues forced to drop within k steps, for k up to ${kMax}.`}>
          {(w, h) => {
            const b = { left: 50, right: w - 10, top: 12, bottom: h - 34 };
            const x = linear(0, kMax, b.left, b.right);
            const logMin = Math.floor(restLog[kMax]);
            const yv = view === 'share' ? (v: number) => v : (v: number) => Math.log10(Math.max(1e-300, 1 - v));
            const y = view === 'share' ? linear(0, 1, b.bottom, b.top) : linear(Math.min(-1, logMin), 0, b.bottom, b.top);
            const yTicks = view === 'share' ? [0, 0.25, 0.5, 0.75, 1] : niceTicks(Math.min(-1, logMin), 0, 4).filter(Number.isInteger);
            let curve = '';
            let realPath = '';
            for (let j = 1; j <= kMax; j++) {
              curve += `${j === 1 ? 'M' : 'L'}${x(j).toFixed(1)},${y(view === 'share' ? share[j] : restLog[j]).toFixed(1)}`;
              if (real[j] < 1) realPath += `${realPath ? 'L' : 'M'}${x(j).toFixed(1)},${y(yv(real[j])).toFixed(1)}`;
            }
            return (
              <>
                <Axes
                  box={b}
                  x={x}
                  y={y}
                  xTicks={niceTicks(0, kMax, w < 420 ? 4 : 6)}
                  yTicks={yTicks}
                  xLabel="steps k"
                  yLabel={view === 'share' ? undefined : 'share not yet forced, 1 − F(k)'}
                  formatY={view === 'share' ? (v) => `${v * 100}%` : (v) => `10${superscript(v)}`}
                />
                {view === 'share' && (
                  <text x={b.right - 4} y={b.bottom - 8} textAnchor="end" fontSize={FONT.label} fill={INK.text} stroke={INK.background} strokeWidth={3} strokeLinejoin="round" paintOrder="stroke">
                    share forced down, F(k)
                  </text>
                )}
                <path d={curve} fill="none" stroke={INK.holds} strokeWidth={2} />
                <path d={realPath} fill="none" stroke={INK.orbit} strokeWidth={1.4} strokeDasharray="4 3" />
                {enumerated.map((v, i) => (i + 1 <= kMax ? <circle key={i} cx={x(i + 1)} cy={y(yv(v))} r={3} fill={INK.orbit} /> : null))}
                <line x1={x(k)} x2={x(k)} y1={b.top} y2={b.bottom} stroke={INK.highlight} strokeDasharray="3 3" />
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <LabeledSlider label="k, the number of steps" value={k} min={1} max={MAX_K} onValueChange={(v) => setK(Math.round(v))} />
        <OptionGroup
          aria-label="Vertical scale"
          options={[
            { value: 'share', label: 'Share forced down' },
            { value: 'rest', label: 'Share left (log scale)' },
          ]}
          value={view}
          onValueChange={setView}
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={`${(100 * F).toFixed(F > 0.9999 ? 5 : 2)}%`} label={`F(${k}), exact`} tone="emerald" />
          <DemoStat value={shortNumber(survivors[k], 9)} label="Residues not yet forced (A076227)" />
          <DemoStat value={`${(100 * real[k]).toFixed(2)}%`} label={`Starts up to ${groupDigits(REAL_N)} dropped`} />
        </div>
        <DemoCallout tone="emerald">{callout}</DemoCallout>
        <DemoNote>
          Green: F(k), computed exactly by counting parity patterns whose coefficient 3ᵐ/2ʲ first falls below 1 within k steps; the counts of the rest are OEIS A076227. Blue dots:
          every residue mod 2ᵏ run live, k ≤ {ENUM_K}. Dashed blue: real orbits of 2 to {groupDigits(REAL_N)}, the share whose stopping time under T is at most k.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
