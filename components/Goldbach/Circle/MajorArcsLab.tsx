'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { arcCounts, farey, majorMask, primeCircle } from '@/lib/goldbach/circle';
import { Board, Key, PixelSvg, plural, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

type K = 2 | 3;

/** The circle method lab: pick the major arcs and see how much of the true count they give. */
export function MajorArcsLab() {
  const [k, setK] = useState<K>(2);
  const [N, setN] = useState(4000);
  const [Q, setQ] = useState(8);
  const [w10, setW] = useState(20);
  const [back, setBack] = useState(0);
  const c = useMemo(() => primeCircle(N), [N]);
  const mask = useMemo(() => majorMask(c, Q, w10 / 10), [c, Q, w10]);
  const full = useMemo(() => arcCounts(c, k), [c, k]);
  const major = useMemo(() => arcCounts(c, k, mask), [c, k, mask]);
  const n = k === 2 ? N - 2 * back : N - 1 - 2 * back;
  const truth = full[n];
  const got = major[n];
  const share = got / truth;
  const covered = mask.reduce((a, b) => a + b, 0) / c.M;
  const arcs = Q ? farey(Q).length : 0;
  const spikes = useMemo(() => {
    const count = 720;
    const step = c.M / count;
    return Array.from({ length: count }, (_, i) => {
      let best = Math.floor(i * step);
      let on = false;
      for (let j = Math.floor(i * step); j < Math.floor((i + 1) * step); j++) {
        if (c.size[j] > c.size[best]) best = j;
        if (mask[j]) on = true;
      }
      return { t: (2 * Math.PI * (i + 0.5)) / count, s: c.size[best] / c.peak, on };
    });
  }, [c, mask]);
  const err = Math.abs(100 * (share - 1));

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(380, w)} label={`The circle with ${arcs} major arcs covering ${(100 * covered).toFixed(1)} percent of it. They give ${(100 * share).toFixed(1)} percent of the true count for ${n}.`}>
          {(w, h) => {
            const size = Math.min(w, h);
            const outer = size / 2 - 28;
            const R = outer * 0.58;
            const tall = outer * 0.42;
            return (
              <g transform={`translate(${w / 2},${h / 2})`}>
                {spikes.map((s, i) => {
                  const r2 = R + tall * Math.sqrt(s.s);
                  return <line key={i} x1={R * Math.cos(s.t)} y1={-R * Math.sin(s.t)} x2={r2 * Math.cos(s.t)} y2={-r2 * Math.sin(s.t)} stroke={s.on ? INK.good : INK.bad} strokeWidth={s.on ? 2.4 : 1.2} />;
                })}
                <circle r={R} fill="none" stroke={INK.slate} />
                <text y={-8} textAnchor="middle" fontSize={24} fontWeight={700} fill={INK.good}>{(100 * share).toFixed(1)}%</text>
                <text y={12} textAnchor="middle" fontSize={12} fill={INK.text}>of the true count</text>
                <text y={28} textAnchor="middle" fontSize={12} fill={INK.text}>from the major arcs</text>
                {[[0, '0'], [0.25, '1/4'], [0.5, '1/2'], [0.75, '3/4']].map(([a, t]) => {
                  const f = 2 * Math.PI * Number(a);
                  const r = R + tall + 15;
                  return <text key={t} x={r * Math.cos(f)} y={-r * Math.sin(f) + 4} fontSize={12} fill={INK.dim} textAnchor="middle">{t}</text>;
                })}
              </g>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.good, 'major arcs'], [INK.bad, 'minor arcs, the rest']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Number of primes" value={k} onValueChange={setK} options={[{ value: 2, label: 'Two primes' }, { value: 3, label: 'Three primes' }]} />
        <OptionGroup aria-label="Primes up to" value={N} onValueChange={setN} options={[1000, 4000, 16_000].map((v) => ({ value: v, label: `Primes to ${whole(v)}` }))} />
        <LabeledSlider label="Major arcs at fractions with denominator up to" value={Q} min={0} max={40} onValueChange={setQ} />
        <LabeledSlider label="Reach of each arc, on either side" value={w10} displayValue={`${(w10 / 10).toFixed(1)}/N`} min={2} max={100} step={2} onValueChange={setW} />
        <LabeledSlider label="Number n to split" value={back} displayValue={whole(n)} min={0} max={100} onValueChange={setBack} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setQ(1); setW(20); }}>Only the peak at 0</ActionButton>
          <ActionButton onClick={() => { setQ(10); setW(40); }}>Denominators to 10</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={whole(Math.round(truth))} label="true weighted count" />
          <DemoStat value={whole(Math.round(got))} label={`from ${plural(arcs, 'major arc')}`} tone="emerald" />
          <DemoStat value={whole(Math.round(truth - got))} label="from the minor arcs" tone="rose" />
        </div>
        <DemoCallout>
          {Q === 0
            ? 'With no major arcs everything is minor, and you know nothing. Add the fraction 0 first.'
            : covered > 0.5
              ? `Your arcs cover ${(100 * covered).toFixed(0)}% of the circle, so of course they give nearly everything. A proof needs arcs that stay a small part of the circle as N grows.`
              : Q === 1
                ? `The peak at 0 alone gives ${(100 * share).toFixed(0)}%. It knows how common primes are and nothing about remainders${k === 3 ? ', not even that primes are odd' : ''}. Allow denominator 2 and see the jump.`
                : `${plural(arcs, 'arc')}, ${(100 * covered).toFixed(1)}% of the circle, come within ${err < 0.05 ? '0.1' : err.toFixed(1)}% of the true count for ${whole(n)}. ${Q < 8 ? 'Allow more denominators and the match usually improves.' : k === 2 ? 'Try three primes with the same arcs: the match is usually closer.' : 'Try two primes with the same arcs: the match is usually looser.'}`}
        </DemoCallout>
        <DemoNote>Each prime p counts with weight log p, the custom in this method. The circle is sampled at {whole(c.M)} equally spaced points, which gives the integrals exactly. Spike heights are drawn on a square-root scale.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
