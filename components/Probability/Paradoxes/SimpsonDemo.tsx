'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { BERKELEY_STRATA, applicationShares, blendShares, pooledCell, rate, standardisedRate, strataFavouring } from '@/lib/statistics/causation';
import { ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * Simpson's paradox in the 1973 Berkeley graduate admissions. Pooled over the six largest
 * departments, men were admitted at a much higher rate than women; department by department,
 * women did as well or better in most. Women applied mostly to the departments that rejected most
 * applicants. Slide women's mix of applications towards men's and the gap closes.
 */

const MEN = INK.exact;
const WOMEN = INK.approx;

export function SimpsonDemo() {
  const [t, setT] = useState(0);
  const strata = BERKELEY_STRATA;
  const men = pooledCell(strata, 'first');
  const women = pooledCell(strata, 'second');
  const menShares = applicationShares(strata, 'first');
  const womenShares = applicationShares(strata, 'second');
  const mix = blendShares(womenShares, menShares, t);
  const womenStd = standardisedRate(strata, 'second', mix);
  const menStd = standardisedRate(strata, 'first', mix);
  const lead = strataFavouring(strata);

  let callout = `Across these six departments, ${pct(rate(men))} of ${int(men.total)} men were admitted and ${pct(rate(women))} of ${int(women.total)} women. But women had the higher admission rate in departments ${lead.second.join(', ')}, and men only in ${lead.first.join(', ')}.`;
  callout +=
    t === 0
      ? ' The difference is where people applied: more than nine in ten women applied to C to F, which admitted at most about a third of applicants, while half the men applied to A and B, which admitted most. Move the slider to give women the men’s mix of applications.'
      : ` With ${pct(t, 0)} of the way to the men’s mix of departments, women’s own department-by-department rates would give ${pct(womenStd)} overall, against ${pct(menStd)} for men with the same mix. The pooled gap was about the mix, not the treatment within departments.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <PixelSvg height={250} label="Admission rate of men and women in each of six Berkeley departments, with the share of each sex's applications going to each department.">
          {(w, h) => {
            const left = 30;
            const right = w - 8;
            const n = strata.length + 1;
            const gw = (right - left) / n;
            const top = 14;
            const bottom = h - 40;
            const y = (v: number) => bottom - (bottom - top) * v;
            const maxShare = Math.max(...menShares, ...mix);
            const groups = [...strata.map((s, i) => ({ name: s.name, m: rate(s.first), f: rate(s.second), ms: menShares[i], fs: mix[i] })), { name: 'All', m: rate(men), f: t === 0 ? rate(women) : womenStd, ms: 1, fs: 1 }];
            return (
              <>
                {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                  <g key={v}>
                    <line x1={left} x2={right} y1={y(v)} y2={y(v)} stroke={INK.grid} />
                    <text x={left - 4} y={y(v) + 4} fontSize={10} fill={INK.dim} textAnchor="end">
                      {v * 100}%
                    </text>
                  </g>
                ))}
                {groups.map((g, i) => {
                  const x0 = left + i * gw + gw * 0.12;
                  const bw = gw * 0.36;
                  return (
                    <g key={g.name}>
                      <rect x={x0} y={y(g.m)} width={bw} height={bottom - y(g.m)} fill={MEN} fillOpacity={0.85} />
                      <rect x={x0 + bw} y={y(g.f)} width={bw} height={bottom - y(g.f)} fill={WOMEN} fillOpacity={0.85} />
                      <text x={x0 + bw} y={bottom + 14} fontSize={12} fill={i === n - 1 ? INK.sim : INK.text} textAnchor="middle">
                        {g.name}
                      </text>
                      {i < n - 1 && (
                        <>
                          <rect x={x0} y={bottom + 20} width={Math.max(1, (2 * bw * g.ms) / maxShare)} height={5} fill={MEN} />
                          <rect x={x0} y={bottom + 28} width={Math.max(1, (2 * bw * g.fs) / maxShare)} height={5} fill={WOMEN} />
                        </>
                      )}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Legend
          items={[
            { colour: MEN, label: 'men' },
            { colour: WOMEN, label: 'women' },
            { colour: INK.dim, label: 'thin bars: share of applications' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <LabeledSlider label="Women’s mix of departments, towards men’s" value={t} min={0} max={1} step={0.05} displayValue={pct(t, 0)} onValueChange={setT} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(rate(men))} label="men admitted, pooled" tone="cyan" />
          <DemoStat value={pct(rate(women))} label="women admitted, pooled" tone="fuchsia" />
          <DemoStat value={pct(womenStd)} label="women, with this mix" tone="fuchsia" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Data: the six largest departments in P. J. Bickel, E. A. Hammel and J. W. O&rsquo;Connell, &ldquo;Sex Bias in Graduate Admissions: Data from Berkeley&rdquo;,
          Science 187 (1975), as used in the Statistics module. Departments are identified only by letter in the paper. The &ldquo;All&rdquo; bar for women shows the
          rate with the chosen mix.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
