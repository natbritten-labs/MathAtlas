'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { formatBig, log10Abs } from '@/lib/skolem/bigint';
import { type OrbitVerdict, decideOrbit, orbit, toMatrix, toVector } from '@/lib/skolem/matrix';
import { matPow, matVec } from '@/lib/skolem/recurrence';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';

/**
 * The orbit problem: given M, x and y, is y = Mⁿx for some n? Kannan and Lipton (1980) showed it is
 * decidable in polynomial time. The procedure here is simpler and says which argument it used: an
 * eigenvalue of modulus other than 0 and 1 leaves one candidate n; when every eigenvalue is 0 or a
 * root of unity the orbit is polynomial along progressions and the equation is solved exactly.
 */

interface Case {
  id: string;
  label: string;
  M: number[][];
  x: number[];
  note: string;
}

const CASES: readonly Case[] = [
  { id: 'hyperbolic', label: 'Hyperbolic 2×2', M: [[2, 1], [1, 1]], x: [1, 0], note: 'eigenvalues φ² ≈ 2.618 and 1/φ² ≈ 0.382' },
  { id: 'gaussian', label: 'Rotate and scale by 3 + 4i', M: [[3, -4], [4, 3]], x: [1, 0], note: 'complex eigenvalues 3 ± 4i of modulus 5' },
  { id: 'shear', label: 'Shear 3×3', M: [[1, 1, 0], [0, 1, 1], [0, 0, 1]], x: [0, 0, 1], note: 'every eigenvalue is 1; the orbit grows like n²' },
  { id: 'jordan', label: 'Quarter turn in a Jordan block', M: [[0, -1, 1, 0], [1, 0, 0, 1], [0, 0, 0, -1], [0, 0, 1, 0]], x: [0, 0, 1, 0], note: 'eigenvalues ±i, each twice; the orbit grows like n' },
  { id: 'periodic', label: 'Rotation of order 6', M: [[1, -1, 1], [1, 0, 0], [0, 0, 1]], x: [0, 0, 1], note: 'eigenvalues e^(±iπ/3) and 1; a periodic orbit' },
];

const fmtVec = (v: readonly bigint[]) => `(${v.map((x) => formatBig(x, 10)).join(', ')})`;
const logNorm = (v: readonly bigint[]) => Math.max(0, ...v.map((x) => (x === BigInt(0) ? 0 : log10Abs(x))));

export function OrbitProblem() {
  const [id, setId] = useState('hyperbolic');
  const [n, setN] = useState(157);
  const [miss, setMiss] = useState(false);
  const kase = CASES.find((c) => c.id === id)!;
  const M = useMemo(() => toMatrix(kase.M), [kase]);
  const x = useMemo(() => toVector(kase.x), [kase]);
  const y = useMemo(() => {
    const t = matVec(matPow(M, n), x);
    if (miss) t[0] += BigInt(1);
    return t;
  }, [M, x, n, miss]);
  const verdict = useMemo(() => decideOrbit(M, x, y), [M, x, y]);
  const span = Math.max(40, Math.ceil(n * 1.25));
  const sizes = useMemo(() => {
    const step = Math.max(1, Math.ceil(span / 200));
    const out: [number, number][] = [];
    let v = x.slice();
    const Ms = matPow(M, step);
    for (let k = 0; k <= span; k += step) {
      out.push([k, logNorm(v)]);
      v = matVec(Ms, v);
    }
    return out;
  }, [M, x, span]);
  const yLog = logNorm(y);
  const early = useMemo(() => orbit(M, x, 4), [M, x]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(1, yLog, ...sizes.map((p) => p[1])) * 1.1;
      const plot = makePlot(width, height, [0, span], [0, top], { left: 44, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(0, span, 6), niceTicks(0, top, 5), { xLabel: 'n', fmtY: (v) => `10^${v}` });
      drawCurve(ctx, plot, sizes, INK.term, 2);
      drawCurve(ctx, plot, [[0, yLog], [span, yLog]], INK.zero, 1.5, [6, 4]);
      label(ctx, 'size of y', plot.left + 6, plot.y(yLog) - 10, INK.zero, 'left');
      if (verdict.status === 'reached') {
        disc(ctx, plot.x(verdict.n), plot.y(yLog), 5, INK.proved);
        label(ctx, `Mⁿx = y at n = ${verdict.n}`, plot.x(verdict.n), plot.y(yLog) + 14, INK.proved, verdict.n > span * 0.6 ? 'right' : 'left');
      }
    },
    [sizes, yLog, span, verdict]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,230px)]">
        <canvas ref={ref} className="h-[260px] w-full rounded" role="img" aria-label="The size of Mⁿx against n, and the size of the target y" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={verdictWord(verdict)} label="does Mⁿx = y?" tone={verdict.status === 'reached' ? 'emerald' : verdict.status === 'never' ? 'rose' : 'violet'} />
          <DemoStat value={verdict.status === 'reached' ? verdict.n : '–'} label="n" tone="emerald" />
          <DemoStat value={methodWord(verdict)} label="argument used" />
          <DemoStat value={y.length} label="dimension" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Matrix" value={id} onValueChange={setId} options={CASES.map((c) => ({ value: c.id, label: c.label }))} />
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <LabeledSlider label="target y = Mᴺx with N =" min={0} max={400} value={n} onValueChange={setN} />
          <ToggleButton pressed={miss} onPressedChange={setMiss}>
            add 1 to the first entry of y
          </ToggleButton>
        </div>
        <p className="break-words font-mono text-xs text-foreground/80">
          x = {fmtVec(x)}, Mx = {fmtVec(early[1])}, M²x = {fmtVec(early[2])}, … ; y = {fmtVec(y)}
        </p>
        <Legend>
          <Key colour={INK.term}>largest entry of Mⁿx (log scale)</Key>
          <Key colour={INK.zero} dashed>
            largest entry of y
          </Key>
          <Key colour={INK.proved}>a hit</Key>
        </Legend>
        <OrbitCallout verdict={verdict} kase={kase} miss={miss} />
        <DemoNote>
          Method (lib/skolem/matrix.ts): a left eigenvector w with w·M = λw gives w·Mⁿx = λⁿ·w·x, so when |λ| ≠ 0, 1 and w·x ≠ 0 only n ≈ log(|w·y|/|w·x|)/log|λ|
          can work, and the integers around it are checked exactly. When every eigenvalue is 0 or a root of unity, (Mᴸ − I)ᵏMˢ = 0 for some L dividing 12, and
          along n = s + r + Lm the orbit is Σ C(m, j)(Mᴸ − I)ʲMˢ⁺ʳx, a polynomial in m; its integer roots are bounded (Fujiwara) and checked. R. Kannan and R. J.
          Lipton, “The orbit problem is decidable”, STOC 1980, and J. ACM 33 (1986), give a polynomial-time algorithm for every case.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function verdictWord(v: OrbitVerdict): string {
  return v.status === 'reached' ? 'yes' : v.status === 'never' ? 'never' : 'undecided';
}

function methodWord(v: OrbitVerdict): string {
  if (v.status === 'undecided') return 'none applies';
  return { search: 'direct search', eigenvalue: 'eigenvalue size', periodic: 'periodicity', polynomial: 'polynomial growth' }[v.method];
}

function OrbitCallout({ verdict, kase, miss }: { verdict: OrbitVerdict; kase: Case; miss: boolean }) {
  if (verdict.status === 'reached') {
    const how =
      verdict.method === 'eigenvalue'
        ? `The sizes of the eigencomponents pinned n down to one candidate (${kase.note}), and an exact check confirmed it.`
        : verdict.method === 'polynomial'
          ? `Every eigenvalue is a root of unity (${kase.note}), so the orbit is a polynomial in n along progressions, and the equation was solved exactly.`
          : verdict.method === 'periodic'
            ? `The orbit is periodic (${kase.note}), so y is reached at the first point of the cycle that equals it.`
            : 'Stepping the orbit found it directly.';
    return (
      <DemoCallout tone="emerald">
        y = Mⁿx at n = {verdict.n}. {how}
      </DemoCallout>
    );
  }
  if (verdict.status === 'never') {
    return (
      <DemoCallout tone="rose">
        No n works{miss ? ': moving y by one step off the orbit is enough' : ''}. Reason: {verdict.detail}. Unlike the Skolem problem, where the target is a whole
        hyperplane, a single target point is pinned down by the growth of the orbit.
      </DemoCallout>
    );
  }
  return <DemoCallout tone="violet">{verdict.detail}; searched to n = {verdict.searchedTo} without a hit. Kannan and Lipton’s algorithm covers this case.</DemoCallout>;
}
