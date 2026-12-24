'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { arcCounts, majorMask, minorReport, primeCircle } from '@/lib/goldbach/circle';
import { Board, PixelSvg, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

type K = 2 | 3;
const WIDTH = 6;

/** What the major arcs give, against the most that the minor arcs could take away, judged by size alone. */
export function BoundTheRest() {
  const [k, setK] = useState<K>(2);
  const [e, setE] = useState(14);
  const [Q, setQ] = useState(20);
  const N = 2 ** e;
  const n = k === 2 ? N : N - 1;
  const c = useMemo(() => primeCircle(N), [N]);
  const { report, major, minor } = useMemo(() => {
    const mask = majorMask(c, Q, WIDTH);
    const got = arcCounts(c, k, mask)[n];
    return { report: minorReport(c, mask), major: got, minor: arcCounts(c, k)[n] - got };
  }, [c, Q, k, n]);
  const bound = k === 2 ? report.minorEnergy : report.sup * report.minorEnergy;
  const wins = bound < major;
  const cheating = report.majorShare > 0.5;
  const top = Math.max(major, bound) * 1.05;
  const bars = [
    { name: 'major arcs, computed', v: major, c: INK.good },
    { name: 'minor arcs, worst case by size', v: bound, c: INK.bad },
    { name: 'minor arcs, what they really do', v: Math.abs(minor), c: INK.picked },
  ];

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={186} label={`Major arcs ${Math.round(major)}, worst case for the minor arcs ${Math.round(bound)}, true effect of the minor arcs ${Math.round(minor)}.`}>
          {(w) => bars.map((b, i) => {
            const y = 6 + i * 60;
            return (
              <g key={b.name}>
                <text x={4} y={y + 12} fontSize={13} fill={INK.text}>{b.name}</text>
                <rect x={4} y={y + 20} height={24} width={Math.max(1.5, ((w - 8) * b.v) / top)} rx={3} fill={b.c} />
                <text x={w - 4} y={y + 12} fontSize={12} textAnchor="end" fill={INK.dim}>{whole(Math.round(b.v))}</text>
              </g>
            );
          })}
        </PixelSvg>
        <p className="font-semibold" style={{ color: wins ? INK.good : INK.bad }}>
          {wins ? 'The worst case is smaller than what we have. A sum must exist.' : 'The worst case could wipe out everything we have. No conclusion.'}
        </p>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Number of primes" value={k} onValueChange={setK} options={[{ value: 2, label: 'Two primes' }, { value: 3, label: 'Three primes' }]} />
        <LabeledSlider label="Number to split" value={e} displayValue={whole(n)} min={9} max={16} onValueChange={setE} />
        <LabeledSlider label="Major arcs: denominators up to" value={Q} min={2} max={40} onValueChange={setQ} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${(bound / major).toFixed(2)}×`} label="worst case against major arcs (below 1 wins)" alarming={!wins} tone="emerald" />
          <DemoStat value={`${(100 * report.sup / c.peak).toFixed(1)}%`} label="highest point on the minor arcs, as a share of S(0)" />
          <DemoStat value={`${(100 * report.majorShare).toFixed(1)}%`} label="of the circle is major" />
        </div>
        <DemoCallout>
          {cheating
            ? `${wins ? 'This looks like a win, but' : 'Even so,'} your major arcs cover ${(100 * report.majorShare).toFixed(0)}% of the circle. As the number grows, any fixed list of arcs shrinks to nothing, so raise the number before you judge.`
            : k === 2
              ? `${wins ? 'At this size the bound just works. ' : ''}With two primes the size bound is the energy of the minor arcs, and that energy grows like N log N while the main term grows like N. ${e < 16 ? 'Raise the number and it gets worse.' : 'More arcs help a little, and the logarithm always comes back.'}`
              : wins
                ? 'With three primes one factor S(α) can be replaced by its highest value on the minor arcs. That value is a small share of S(0), and it beats the energy. This is Vinogradov’s idea.'
                : 'With three primes the bound carries an extra factor, the highest point on the minor arcs. Add denominators to push that point down until the worst case drops below the green bar.'}
        </DemoCallout>
        <DemoNote>Arcs reach {WIDTH}/N on either side of each fraction. Primes are weighted by log p.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
