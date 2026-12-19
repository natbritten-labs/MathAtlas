'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { TUESDAY, randomFamily, twoChildrenExact, type Protocol } from '@/lib/probability/conditional';
import { mulberry32 } from '@/lib/probability/random';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * "A family has two children and at least one is a boy. What is the chance both are boys?" The
 * answer depends on how you came to know about the boy. The grid lists the 196 equally likely
 * families (sex and weekday of birth of the older and the younger child); each is shaded by how
 * likely it was to produce what you learned, and the answer is the shaded share in the boy–boy corner.
 */

const PROTOCOLS: { value: Protocol; label: string; story: string }[] = [
  { value: 'any-boy', label: 'Asked: any boys?', story: 'You ask the parent “is at least one of them a boy?” and they say yes.' },
  { value: 'older-boy', label: 'Told: the older is a boy', story: 'You are told that the older child is a boy.' },
  { value: 'met-one', label: 'Met one child', story: 'You meet one of the two children, chosen at random, and it is a boy.' },
  { value: 'tuesday-boy', label: 'Asked: a boy born on a Tuesday?', story: 'You ask “is at least one a boy born on a Tuesday?” and they say yes.' },
];

const DAYS = 'MTWTFSS';

function reduced(a: number, b: number): string {
  const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
  const g = gcd(a, b) || 1;
  return `${a / g}/${b / g}`;
}

/** How much each family (older i, younger j; 0–6 boys by weekday, 7–13 girls) counts under the protocol. */
function weight(protocol: Protocol, i: number, j: number): number {
  const boyA = i < 7;
  const boyB = j < 7;
  switch (protocol) {
    case 'any-boy':
      return boyA || boyB ? 1 : 0;
    case 'older-boy':
      return boyA ? 1 : 0;
    case 'met-one':
      return ((boyA ? 1 : 0) + (boyB ? 1 : 0)) / 2;
    case 'tuesday-boy':
      return (boyA && i === TUESDAY) || (boyB && j === TUESDAY) ? 1 : 0;
  }
}

export function TwoChildrenDemo() {
  const [protocol, setProtocol] = useState<Protocol>('any-boy');
  const [sim, setSim] = useState({ families: 0, passed: 0, both: 0 });
  const rng = useRef(mulberry32(1959));
  const exact = useMemo(() => twoChildrenExact(protocol), [protocol]);
  const p = PROTOCOLS.find((x) => x.value === protocol)!;

  const simulate = (n: number) => {
    let passed = 0;
    let both = 0;
    for (let k = 0; k < n; k++) {
      const f = randomFamily(rng.current, protocol);
      if (!f.passes) continue;
      passed++;
      if (f.family[0].boy && f.family[1].boy) both++;
    }
    setSim((s) => ({ families: s.families + n, passed: s.passed + passed, both: s.both + both }));
  };

  const share = sim.passed ? sim.both / sim.passed : NaN;
  const explain: Record<Protocol, string> = {
    'any-boy': 'Three kinds of family say yes, boy–boy, boy–girl and girl–boy, all equally common, and only one of them has two boys: 1/3.',
    'older-boy': 'Now only the older child is fixed. The younger is a boy or a girl, equally likely: 1/2.',
    'met-one': 'A boy–boy family always shows you a boy; a mixed family does so only half the time. That halving brings the answer back to 1/2.',
    'tuesday-boy': `The detail matters: 27 families say yes, and 13 of them are boy–boy, so the answer is 13/27 ≈ ${pct(13 / 27)}. Two boys give two chances of a Tuesday boy, which nearly cancels the 1/3 effect.`,
  };
  let callout = `${p.story} ${explain[protocol]}`;
  if (sim.passed >= 200) callout += ` In ${int(sim.families)} simulated families, ${int(sim.passed)} fitted, and ${pct(share)} of those had two boys.`;

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(380, w * 0.92)} label="The 196 equally likely two-child families, shaded by how much each counts.">
          {(w, h) => {
            const size = Math.min(w - 40, h - 40);
            const cell = size / 14;
            const ox = 34 + (w - 40 - size) / 2;
            const oy = 26;
            return (
              <>
                <text x={ox + size / 4} y={10} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                  younger: boy
                </text>
                <text x={ox + (3 * size) / 4} y={10} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                  younger: girl
                </text>
                <text x={10} y={oy + size / 4} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle" transform={`rotate(-90 10 ${oy + size / 4})`}>
                  older: boy
                </text>
                <text x={10} y={oy + (3 * size) / 4} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle" transform={`rotate(-90 10 ${oy + (3 * size) / 4})`}>
                  older: girl
                </text>
                {cell >= 14 &&
                  Array.from({ length: 14 }, (_, k) => (
                    <g key={k} fontSize={Math.min(FONT.tick, cell * 0.6)} fill={INK.dim} textAnchor="middle">
                      <text x={ox + (k + 0.5) * cell} y={oy - 3}>
                        {DAYS[k % 7]}
                      </text>
                      <text x={ox - 7} y={oy + (k + 0.5) * cell + 4}>
                        {DAYS[k % 7]}
                      </text>
                    </g>
                  ))}
                {Array.from({ length: 196 }, (_, n) => {
                  const i = Math.floor(n / 14);
                  const j = n % 14;
                  const wgt = weight(protocol, i, j);
                  const bb = i < 7 && j < 7;
                  return (
                    <rect
                      key={n}
                      x={ox + j * cell + 0.75}
                      y={oy + i * cell + 0.75}
                      width={cell - 1.5}
                      height={cell - 1.5}
                      fill={wgt ? (bb ? INK.event : INK.exact) : 'rgba(255,255,255,0.05)'}
                      fillOpacity={wgt ? 0.25 + 0.6 * wgt : 1}
                    />
                  );
                })}
                <rect x={ox} y={oy} width={size / 2} height={size / 2} fill="none" stroke={INK.event} strokeWidth={1.5} />
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="How you found out"
          options={PROTOCOLS.map((x) => ({ value: x.value, label: x.label }))}
          value={protocol}
          onValueChange={(v) => {
            setProtocol(v);
            setSim({ families: 0, passed: 0, both: 0 });
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => simulate(1000)}>Simulate 1,000 families</ActionButton>
          <ActionButton onClick={() => simulate(100_000)}>Simulate 100,000</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={reduced(exact.favourable, exact.total)} label="counted over all families" tone="cyan" />
          <DemoStat value={pct(exact.probability)} label="P(two boys | what you learned)" tone="cyan" />
          <DemoStat value={sim.passed ? pct(share) : '—'} label={`simulated, ${int(sim.passed)} families`} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Rows are the older child, columns the younger, each split by weekday of birth. Green squares are boy–boy families that fit, cyan the others that fit, and
          paler squares count half. The count is over families and which child you met, so the fractions are in halves.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
