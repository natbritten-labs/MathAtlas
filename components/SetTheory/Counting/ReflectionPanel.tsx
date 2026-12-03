'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { binomial, formatBig } from '@/lib/set-theory/counting';
import { firstBadStep, heights, reflect, reflectionCounts, stepSequences } from '@/lib/set-theory/bijective';
import { INK, useAnimationLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';

/**
 * The reflection principle, step by step. Paths of n up steps and n down steps; a bad one dips to −1.
 * Mark its first visit to −1, then fold everything after that point across the line y = −1: the
 * path now ends at −2. Folding again undoes it, so bad paths and paths ending at −2 (n − 1 ups,
 * n + 1 downs) are in bijection, and the good paths number C(2n, n) − C(2n, n + 1).
 */

type Phase = 'show' | 'mark' | 'fold' | 'done';

export function ReflectionPanel() {
  const [n, setN] = useState(3);
  const [badOnly, setBadOnly] = useState(true);
  const all = useMemo(() => stepSequences(n, n), [n]);
  const list = useMemo(() => (badOnly ? all.filter((p) => firstBadStep(p) >= 0) : all), [all, badOnly]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('show');
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [reflected, setReflected] = useState<Set<string>>(() => new Set());
  const wait = useRef(0);

  useEffect(() => {
    setIndex(0);
    setPhase('show');
    setT(0);
    setRunning(false);
    setReflected(new Set());
  }, [n, badOnly]);

  const path = list[Math.min(index, list.length - 1)] ?? [];
  const bad = firstBadStep(path);
  const image = reflect(path);
  const counts = reflectionCounts(n);

  const advance = () => {
    if (phase === 'show' && bad >= 0) setPhase('mark');
    else if (phase === 'mark') {
      setPhase('fold');
      setT(0);
    } else if (phase === 'fold') {
      setT(1);
      finish();
    } else nextPath();
  };
  const finish = () => {
    setPhase('done');
    if (image) setReflected((s) => new Set(s).add(image.join(',')));
  };
  const nextPath = () => {
    if (index + 1 >= list.length) {
      setRunning(false);
      return;
    }
    setIndex(index + 1);
    setPhase('show');
    setT(0);
  };

  useAnimationLoop((dt) => {
    if (phase === 'fold') {
      const nt = Math.min(1, t + dt * 1.4);
      setT(nt);
      if (nt >= 1) finish();
      return;
    }
    if (!running) return;
    wait.current += dt;
    if (wait.current < 0.7) return;
    wait.current = 0;
    advance();
  }, running || phase === 'fold');

  const reset = () => {
    setRunning(false);
    setIndex(0);
    setPhase('show');
    setT(0);
    setReflected(new Set());
  };

  // Geometry: x = step 0…2n, y from −(n + 2) to n.
  const h = heights(path);
  const cols = 2 * n;
  const cell = Math.min(30, 320 / cols);
  const yMin = -(n + 2);
  const yMax = n;
  const W = cols * cell + 40;
  const H = (yMax - yMin) * cell + 24;
  const X = (i: number) => 28 + i * cell;
  const Y = (y: number) => 12 + (yMax - y) * cell;
  const folded = phase === 'fold' || phase === 'done' ? (phase === 'done' ? 1 : t) : 0;
  const shown = h.map((y, i) => (bad >= 0 && i > bad + 1 ? y + folded * (-2 - 2 * y) : y));
  const showMark = bad >= 0 && phase !== 'show';

  return (
    <>
      <div className="space-y-4 p-3 md:p-4">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full rounded-xl" style={{ maxHeight: 360, background: INK.background }} role="img" aria-label={describe(path, bad, phase)}>
          {Array.from({ length: yMax - yMin + 1 }, (_, k) => {
            const y = yMax - k;
            return (
              <g key={y}>
                <line x1={X(0)} x2={X(cols)} y1={Y(y)} y2={Y(y)} stroke={y === 0 ? INK.axis : INK.grid} strokeWidth={y === 0 ? 1.5 : 1} />
                <text x={X(0) - 8} y={Y(y) + 3.5} fontSize={9} textAnchor="end" fill={INK.dim}>
                  {y < 0 ? `−${-y}` : y}
                </text>
              </g>
            );
          })}
          {showMark && <line x1={X(0)} x2={X(cols)} y1={Y(-1)} y2={Y(-1)} stroke={INK.bad} strokeWidth={1.5} strokeDasharray="6 4" />}
          {/* the two endpoints */}
          <circle cx={X(cols)} cy={Y(0)} r={6} fill="none" stroke={INK.good} strokeWidth={2} />
          <circle cx={X(cols)} cy={Y(-2)} r={6} fill="none" stroke={INK.diagonal} strokeWidth={2} />
          {path.map((_, i) => {
            const after = bad >= 0 && i > bad;
            const colour = after && folded > 0 ? INK.diagonal : bad >= 0 && i <= bad && showMark ? INK.result : bad < 0 ? INK.good : INK.result;
            return (
              <line
                key={i}
                x1={X(i)}
                y1={Y(shown[i])}
                x2={X(i + 1)}
                y2={Y(shown[i + 1])}
                stroke={colour}
                strokeWidth={3.5}
                strokeLinecap="round"
                opacity={after && folded > 0 && folded < 1 ? 0.9 : 1}
              />
            );
          })}
          {/* the unfolded ghost while folding */}
          {bad >= 0 && folded > 0 &&
            path.map((_, i) =>
              i > bad ? <line key={`g${i}`} x1={X(i)} y1={Y(h[i])} x2={X(i + 1)} y2={Y(h[i + 1])} stroke={INK.result} strokeOpacity={0.25} strokeWidth={2} strokeDasharray="3 3" /> : null,
            )}
          {showMark && <circle cx={X(bad + 1)} cy={Y(-1)} r={6} fill={INK.bad} />}
        </svg>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`C(${2 * n}, ${n}) = ${formatBig(counts.all)}`} label="all paths, n up and n down" />
          <DemoStat value={`C(${2 * n}, ${n + 1}) = ${formatBig(counts.bad)}`} label="bad: as many as paths ending at −2" />
          <DemoStat value={formatBig(counts.good)} label="good: never below the axis, C_n" tone="emerald" />
          <DemoStat value={`${reflected.size} / ${formatBig(counts.bad)}`} label="bad paths folded, all images different" />
        </div>
        <DemoCallout>{caption(path, bad, phase, n)}</DemoCallout>
      </div>
      <DemoControls>
        <LabeledSlider label="n (up steps = down steps)" value={n} min={1} max={6} onValueChange={setN} />
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={advance} onReset={reset}>
          <ToggleButton pressed={badOnly} onPressedChange={setBadOnly}>
            Bad paths only
          </ToggleButton>
        </SimButtons>
        <div className="font-mono text-xs text-muted-foreground" aria-live="polite">
          path {list.length ? Math.min(index, list.length - 1) + 1 : 0} of {list.length}
        </div>
        <DemoNote>
          Bad paths are blue and good ones, which never dip, emerald: the good ones are the Dyck paths. The emerald ring marks the ordinary end at 0 and the yellow ring
          the reflected end at −2. The rose dot is the first visit to −1, on the dashed mirror line, and the folded part turns yellow.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function describe(path: readonly number[], bad: number, phase: Phase): string {
  const word = path.map((s) => (s > 0 ? 'up' : 'down')).join(', ');
  if (bad < 0) return `A good path: ${word}. It never goes below the axis.`;
  return `A bad path: ${word}. It first reaches −1 at step ${bad + 1}.${phase === 'done' ? ' The rest has been reflected, so it now ends at −2.' : ''}`;
}

function caption(path: readonly number[], bad: number, phase: Phase, n: number): string {
  if (path.length === 0) return '—';
  if (bad < 0) return `This path never goes below the axis: it is a Dyck path, one of the C_${n} good ones. Step on to the next.`;
  switch (phase) {
    case 'show':
      return 'This path dips below the axis. Press Step to find where it first touches −1.';
    case 'mark':
      return `It first reaches −1 after step ${bad + 1}. Everything after that point is about to be reflected in the line y = −1.`;
    case 'fold':
      return 'Folding: each up step after the mark becomes a down step and each down step an up step.';
    default:
      return `Reflected. The remaining steps went from −1 back up to 0; flipped, they go from −1 down to −2. The new path has ${n - 1} ups and ${n + 1} downs, and folding it again at its first −1 gives back the original, so this is a bijection: bad paths number C(${2 * n}, ${n + 1}) = ${formatBig(binomial(2 * n, n + 1))}.`;
  }
}
