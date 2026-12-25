'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { exponents, fatReport, realConditions } from '@/lib/algebraic-geometry/fatPoints';
import { nullspace } from '@/lib/algebraic-geometry/linear';
import { clamp, DemoCallout, INK, Key, Legend, words } from '../shared/kit';
import { Plane } from '../shared/Plane';
import { inkLevel } from '../shared/level';

/** General-looking places, in hundredths. */
const HOME: [number, number][] = [[-131, 67], [83, 141], [167, -59], [-53, -143], [17, 25], [-182, -68], [148, 52], [-62, 171], [65, -116], [-94, -23], [5, 97], [-6, -61]];
const CASES = [
  { name: 'Cubics through nine points', d: 3, r: 9, m: 1 },
  { name: 'Five double points', d: 4, r: 5, m: 2 },
  { name: 'Seven double points', d: 6, r: 7, m: 2 },
  { name: 'Ten triple points', d: 10, r: 10, m: 3 },
];

/** The polynomial with terms c·(x/2)^i·(y/2)^j. The picture asks for one row of points at a time, so the sums over j are kept while y stays the same. */
function rowwise(terms: number[][], d: number) {
  const row = new Float64Array(d + 1);
  let at = NaN;
  return (x: number, y: number) => {
    if (y !== at) {
      at = y;
      row.fill(0);
      for (const [i, j, c] of terms) row[i] += c * (y / 2) ** j;
    }
    let s = 0;
    for (let i = d; i >= 0; i--) s = (s * x) / 2 + row[i];
    return s;
  };
}

export function FatPoints() {
  const [d, setD] = useState(4);
  const [r, setR] = useState(5);
  const [m, setM] = useState(2);
  const [pts, setPts] = useState(HOME);
  const used = useMemo(() => pts.slice(0, r), [pts, r]);
  const times = useMemo(() => Array<number>(r).fill(m), [r, m]);
  const report = useMemo(() => fatReport(used, times, d), [used, times, d]);
  const curve = useMemo(() => {
    if (!report.actual) return null;
    const e = exponents(d);
    // coordinates of size about one keep the arithmetic well balanced
    const { basis } = nullspace(realConditions(used.map(([x, y]) => [x / 200, y / 200]), times, d), e.length);
    const v = basis[basis.length - 1];
    if (!v) return null;
    const f = rowwise(e.map(([i, j], k) => [i, j, v[k]]), d);
    // a squared equation never changes sign, so its curve is drawn as the edge of a very thin strip
    let [up, down] = [0, 0];
    for (let i = 0; i < 400; i++) {
      if (f(((i * 0.618) % 1) * 5 - 2.5, ((i * 0.7549) % 1) * 5 - 2.5) > 0) up++;
      else down++;
    }
    if (Math.min(up, down)) return f;
    const [sign, wide] = [up ? 1 : -1, 0.04];
    // for f = g² the sum of second derivatives is 2|∇g|² on the curve, so the strip has the same width everywhere
    const bend = rowwise(e.flatMap(([i, j], k) => [[i - 2, j, (v[k] * i * (i - 1)) / 4], [i, j - 2, (v[k] * j * (j - 1)) / 4]].filter(([a, b]) => a >= 0 && b >= 0)), d);
    return (x: number, y: number) => sign * f(x, y) - (wide * wide * Math.abs(bend(x, y))) / 2;
  }, [report.actual, used, times, d]);
  const extra = report.actual - report.expected;
  const need = m * Math.sqrt(r);
  const together = used.some((p, i) => used.slice(i + 1).some((s) => p[0] === s[0] && p[1] === s[1]));
  return (
    <DemoFrame>
      <Plane
        window={{ cx: 0, cy: 0, span: 2.3 }}
        label={`${r} points of multiplicity ${m}${curve ? ' and a curve through them' : ', with no curve through them'}`}
        deps={[curve]}
        handles={used.map((p, i) => ({ id: `${i}`, x: p[0] / 100, y: p[1] / 100, label: `Point ${i + 1}`, colour: INK.other, tag: m > 1 ? `×${m}` : undefined }))}
        onMove={(id, x, y) => setPts((s) => s.map((p, i) => (i === +id ? [clamp(Math.round(x * 100), -360, 360), clamp(Math.round(y * 100), -230, 230)] : p)))}
        draw={(ctx, f) => curve && inkLevel(ctx, f, curve, INK.curve, { width: 2.6, cell: 3 })}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">{CASES.map((c) => <ActionButton key={c.name} onClick={() => { setD(c.d); setR(c.r); setM(c.m); setPts(HOME); }}>{c.name}</ActionButton>)}</div>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Degree of the curve" value={d} min={1} max={12} onValueChange={setD} />
          <LabeledSlider label="Number of points" value={r} min={1} max={HOME.length} onValueChange={setR} />
          <LabeledSlider label="Times through each point" value={m} min={1} max={4} onValueChange={setM} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${report.all} − ${report.conditions}`} label="coefficients less conditions" />
          <DemoStat value={report.expected} label="independent curves expected" />
          <DemoStat value={report.actual} label="independent curves found" alarming={extra > 0} />
          <DemoStat value={need.toFixed(2)} label="multiplicity × √(number of points)" />
        </div>
        <Legend>
          <Key colour={INK.other} dot>the points you ask for</Key>
          <Key colour={INK.curve}>one curve that does it</Key>
        </Legend>
        <DemoCallout>
          <p>
            <strong>{extra > 0 ? 'More than the count allows.' : report.actual ? 'As counted.' : 'No such curve.'}</strong>{' '}
            {extra > 0
              ? together
                ? 'Two of the points coincide, so some conditions are repeated.'
                : m > 1 && ((d === 4 && r === 5) || (d === 2 && r === 2))
                  ? `The conditions outnumber the coefficients, yet a curve exists: the ${d === 4 ? 'conic through the five points' : 'line through the two points'}, taken twice. It is drawn as two close lines.`
                  : 'Some conditions follow from the others. That can come from a line or conic that is forced to be part of the curve, or from the special position of the points. Move a point to find out.'
              : report.actual
                ? `Every condition costs one coefficient, and ${words(report.actual, 'independent curve')} ${report.actual === 1 ? 'is' : 'are'} left.`
                : 'Every coefficient has been used up.'}
          </p>
          <p className="mt-2">
            {r >= 10
              ? `Masayoshi Nagata conjectured in 1959 that for ten or more points in general position the degree must be larger than ${need.toFixed(2)}, the number in the last box. Here ${d} is ${d > need ? 'larger' : 'not larger'}${report.actual ? (d > need ? ', and a curve exists.' : '. But these points are special.') : d > need ? ', which by itself does not guarantee a curve.' : ', and there is none.'}`
              : 'With nine points or fewer, every exception is understood. Set the number of points to ten or more to reach Nagata’s conjecture.'}
          </p>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
