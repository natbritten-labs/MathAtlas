'use client';

import React, { useMemo, useState } from 'react';
import { scaleLog } from 'd3';
import { isSimple, lieGroupNotes, primePower, primePowers, psl2Order } from '@/lib/simple-groups/lie-type';
import { superscript } from '@/lib/simple-groups/sporadic';
import { DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';

const Q_MAX = 128;
const QS = primePowers(Q_MAX);
const W = 680;
const H = 330;
const M = { left: 62, right: 18, top: 18, bottom: 44 };

/** Short tags for the points worth naming on the plot. */
const TAGS: Record<number, string> = {
  2: '≅ S₃',
  3: '≅ A₄',
  4: '≅ A₅',
  5: '≅ A₅',
  7: '≅ PSL(3, 2)',
  9: '≅ A₆',
};

function factorize(n: number): string {
  const parts: string[] = [];
  let m = n;
  for (let p = 2; p * p <= m; p++) {
    let e = 0;
    while (m % p === 0) {
      m /= p;
      e++;
    }
    if (e) parts.push(e === 1 ? `${p}` : `${p}${superscript(e)}`);
  }
  if (m > 1) parts.push(`${m}`);
  return parts.join(' · ');
}

export function PslGrowthPlot() {
  const [selected, setSelected] = useState(7);
  // Rounded so server and client render identical attributes (Math.log can differ in the last bit).
  const x = useMemo(() => {
    const s = scaleLog().domain([1.8, Q_MAX * 1.1]).range([M.left, W - M.right]);
    return (v: number) => Math.round(s(v) * 100) / 100;
  }, []);
  const y = useMemo(() => {
    const s = scaleLog().domain([4, 2.5e6]).range([H - M.bottom, M.top]);
    return (v: number) => Math.round(s(v) * 100) / 100;
  }, []);

  const points = QS.map((q) => {
    const order = Number(psl2Order(q));
    const pp = primePower(q)!;
    return { q, order, even: pp[0] === 2, simple: isSimple({ type: 'A', n: 1, q, twist: 'none' }) };
  });
  const curve = (div: number) =>
    Array.from({ length: 80 }, (_, i) => {
      const q = 2 * (Q_MAX / 2) ** (i / 79);
      return `${i ? 'L' : 'M'}${x(q).toFixed(1)},${y((q * (q * q - 1)) / div).toFixed(1)}`;
    }).join('');

  const sel = points.find((p) => p.q === selected)!;
  const notes = lieGroupNotes({ type: 'A', n: 1, q: selected, twist: 'none' });
  const xTicks = [2, 4, 8, 16, 32, 64, 128];
  const yTicks = [10, 100, 1e3, 1e4, 1e5, 1e6];

  return (
    <DemoFrame>
      <div className="bg-[#0a0a1a] p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Log-log plot of the order of PSL(2, q) against q for prime powers q up to 128">
          {yTicks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} stroke="#1e293b" />
              <text x={M.left - 8} y={y(t) + 4} textAnchor="end" fontSize={12} fill="#94a3b8">
                10{superscript(Math.round(Math.log10(t)))}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={M.top} y2={H - M.bottom} stroke="#1e293b" />
              <text x={x(t)} y={H - M.bottom + 18} textAnchor="middle" fontSize={12} fill="#94a3b8">
                {t}
              </text>
            </g>
          ))}
          <text x={(M.left + W - M.right) / 2} y={H - 6} textAnchor="middle" fontSize={12} fill="#cbd5e1">
            q (field size, log scale)
          </text>
          <text x={14} y={(M.top + H - M.bottom) / 2} textAnchor="middle" fontSize={12} fill="#cbd5e1" transform={`rotate(-90 14 ${(M.top + H - M.bottom) / 2})`}>
            |PSL(2, q)|
          </text>
          <path d={curve(1)} fill="none" stroke="#38bdf8" strokeOpacity={0.45} strokeDasharray="5 4" />
          <path d={curve(2)} fill="none" stroke="#f59e0b" strokeOpacity={0.45} strokeDasharray="5 4" />
          <text x={x(40)} y={y(40 ** 3) - 10} fontSize={11} fill="#38bdf8" textAnchor="end">
            q even: q(q² − 1)
          </text>
          <text x={x(40)} y={y(40 ** 3 / 2) + 18} fontSize={11} fill="#f59e0b" textAnchor="start">
            q odd: q(q² − 1)/2
          </text>
          {points.map((p) => {
            const active = p.q === selected;
            const color = p.even ? '#38bdf8' : '#f59e0b';
            return (
              <g key={p.q} onClick={() => setSelected(p.q)} onMouseEnter={() => setSelected(p.q)} className="cursor-pointer">
                <circle cx={x(p.q)} cy={y(p.order)} r={12} fill="transparent" />
                <circle
                  cx={x(p.q)}
                  cy={y(p.order)}
                  r={active ? 7 : 5}
                  fill={p.simple ? color : '#0a0a1a'}
                  stroke={p.simple ? (active ? '#fff' : '#0a0a1a') : '#f43f5e'}
                  strokeWidth={p.simple ? (active ? 2 : 1) : 2}
                />
                {TAGS[p.q] && (
                  <text
                    x={x(p.q) + (p.q === 4 ? -9 : 9)}
                    y={y(p.order) + (p.q === 4 ? -8 : p.q === 5 ? 14 : 4)}
                    fontSize={11}
                    fill={p.simple ? '#e2e8f0' : '#fda4af'}
                    textAnchor={p.q === 4 ? 'end' : 'start'}
                  >
                    {TAGS[p.q]}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <DemoCallout>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-semibold">PSL(2, {sel.q})</span>
            <span className="font-mono text-module">{sel.order.toLocaleString('en-US')}</span>
            <span className="text-xs text-muted-foreground">= {factorize(sel.order)}</span>
            <span className={`text-xs ${sel.simple ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}`}>
              {sel.simple ? 'simple' : 'not simple'}
            </span>
          </div>
          <p className="mt-1 text-sm text-foreground/80">
            {notes.length
              ? notes.map((x) => x.text).join(' ')
              : `It permutes the ${sel.q + 1} points of the projective line over the field with ${sel.q} elements.`}
          </p>
        </DemoCallout>
        <DemoNote>
          Hover or tap a point. Filled points are simple; the two hollow red points, q = 2 and 3, are not. Even q
          (blue) lie on the curve q(q² − 1); odd q (amber) lie on a curve exactly half as high, because for odd q
          the center {'{'}±1{'}'} of SL(2, q) is divided out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
