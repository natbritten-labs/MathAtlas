'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, FONT, superscript, WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { masterTheorem, recursionLevels, solveExactly, type DivideConquer } from '@/lib/algorithms/core/recurrence';
import { INK } from '../shared/palette';
import { RECURRENCE_PRESETS } from './presets';

const D_VALUES = [0, 0.5, 1, 1.5, 2, 2.5, 3];
const fmtBig = (v: number) => (v >= 1e6 ? v.toExponential(2).replace('e+', ' × 10^') : Math.round(v).toLocaleString('en-GB'));

/**
 * The recursion tree of T(n) = a·T(n/b) + nᵈ drawn level by level: how many subproblems, how big,
 * and how much work the level does in total. Whether the bars shrink, stay level or grow decides
 * which case of the master theorem applies.
 */
export function RecursionTreeDemo() {
  const [rec, setRec] = useState<DivideConquer>({ a: 2, b: 2, d: 1 });
  const [exp, setExp] = useState(10);
  const n = 2 ** exp;
  const levels = recursionLevels(rec, n);
  const maxWork = Math.max(...levels.map((l) => l.work));
  const verdict = masterTheorem(rec);
  const total = solveExactly(rec, n);
  const preset = RECURRENCE_PRESETS.find((p) => p.rec.a === rec.a && p.rec.b === rec.b && p.rec.d === rec.d)?.value ?? '';
  const crit = verdict.critical;
  const callout =
    verdict.case === 'leaves'
      ? `log_${rec.b} ${rec.a} = ${crit.toFixed(3)} is bigger than d = ${rec.d}: each level does ${(rec.a / rec.b ** rec.d).toFixed(2)} times the work of the one above, so the bars grow and the ${fmtBig(levels[levels.length - 1].nodes)} leaves dominate. T(n) = Θ(${verdict.growth}).`
      : verdict.case === 'root'
        ? `d = ${rec.d} is bigger than log_${rec.b} ${rec.a} = ${crit.toFixed(3)}: each level does only ${(rec.a / rec.b ** rec.d).toFixed(2)} of the work of the one above, a shrinking geometric series, so the top level dominates. T(n) = Θ(${verdict.growth}).`
        : `d = log_${rec.b} ${rec.a} = ${rec.d}: splitting into ${rec.a} pieces of 1/${rec.b} the size leaves the work per level unchanged, so every one of the ${levels.length - 1} levels costs the same. T(n) = Θ(${verdict.growth}).`;
  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <PixelSvg height={Math.max(200, 22 * levels.length + 30)} label={`Work per level of the recursion tree for T(n) = ${rec.a}T(n/${rec.b}) + n^${rec.d}`}>
          {(w) => {
            const labelW = Math.min(150, w * 0.36);
            const barW = w - labelW - 16;
            return (
              <g>
                <text x={8} y={14} fontSize={FONT.tick} fill={INK.dim}>
                  level: subproblems × size
                </text>
                <text x={labelW + 8} y={14} fontSize={FONT.tick} fill={INK.dim}>
                  work on the level
                </text>
                {levels.map((l, k) => {
                  const y = 24 + k * 22;
                  const frac = maxWork > 0 ? l.work / maxWork : 0;
                  const leaf = k === levels.length - 1;
                  return (
                    <g key={k}>
                      <text x={8} y={y + 13} fontSize={FONT.tick} fill={INK.text}>
                        {k}: {l.nodes < 1e5 ? l.nodes.toLocaleString('en-GB') : `${rec.a}${superscript(k)}`} × {l.size.toLocaleString('en-GB')}
                      </text>
                      <rect x={labelW + 8} y={y + 2} width={Math.max(1, frac * barW)} height={15} rx={2} fill={leaf ? INK.done : verdict.case === 'root' && k === 0 ? INK.current : INK.item} opacity={0.85} />
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Algorithm" options={RECURRENCE_PRESETS.map((p) => ({ value: p.value, label: p.label }))} value={preset} onValueChange={(v) => setRec(RECURRENCE_PRESETS.find((p) => p.value === v)!.rec)} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="a: subproblems per call" value={rec.a} min={1} max={9} onValueChange={(a) => setRec((r) => ({ ...r, a }))} />
          <LabeledSlider label="b: each is 1/b the size" value={rec.b} min={2} max={4} onValueChange={(b) => setRec((r) => ({ ...r, b }))} />
          <LabeledSlider label="d: combining costs nᵈ" value={D_VALUES.indexOf(rec.d)} min={0} max={D_VALUES.length - 1} displayValue={rec.d} onValueChange={(i) => setRec((r) => ({ ...r, d: D_VALUES[i] }))} />
          <LabeledSlider label="n" value={exp} min={4} max={20} displayValue={`2${superscript(exp)} = ${n.toLocaleString('en-GB')}`} onValueChange={setExp} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`n^${crit.toFixed(2)}`} label={`leaves: a^(log_b n) = n^(log_b a)`} />
          <DemoStat value={fmtBig(total)} label="T(n), exactly" />
          <DemoStat value={`Θ(${verdict.growth})`} label="master theorem" tone="emerald" className={WRAP_STAT} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Green: the leaves, each costing 1. Sizes round up (⌈n/b⌉) when b does not divide them.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
