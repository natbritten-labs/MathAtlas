'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { groupDigits } from '@/lib/collatz/input';
import { HEURISTIC_MAPS, advanceCensus, predictedDrift, startCensus, type CycleCensus, type HeuristicMap } from '@/lib/collatz/strategies';
import { FONT, PixelSvg } from '../shared/chart';
import { INK } from '../shared/palette';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';

/**
 * The probabilistic argument proves too much. Every start up to N is followed under the shortcut
 * form of 3n + 1, 3n − 1 or 5n + 1 until it drops to a start already classified, returns to itself
 * (a new cycle) or escapes a cap. The measured drift of ln x per step and the share of odd steps are
 * shown beside the cycles found: 3n + 1 and 3n − 1 have the same statistics, yet 3n − 1 has three
 * cycles. Chunked; pauses off screen.
 */

const LIMITS = [1_000, 20_000, 200_000] as const;
const CHUNK = 1500;

export function HeuristicTooMuch({ limits = LIMITS }: { limits?: readonly number[] }) {
  const [map, setMap] = useState<HeuristicMap>('minus');
  const [limit, setLimit] = useState<number>(limits[1] ?? limits[0]);
  const box = useRef<HTMLDivElement>(null);
  const start = useMemo(() => startCensus(map, limit), [map, limit]);
  const advance = useMemo(() => (c: CycleCensus) => ({ ...advanceCensus(c, c.n + CHUNK) }), []);
  const running = useMemo(() => (c: CycleCensus) => c.n < c.labels.length - 1, []);
  const census = usePausableRun(box, start, advance, running);
  const spec = HEURISTIC_MAPS.find((m) => m.id === map)!;
  const drift = census.steps ? census.logSum / census.steps : 0;
  const predicted = predictedDrift(spec.multiplier);
  const oddShare = census.steps ? census.oddSteps / census.steps : 0;
  const done = !running(census);

  const groups = [
    ...census.cycles.map((c, i) => ({ label: c.members.length <= 6 ? c.members.join(' → ') : `${c.members.slice(0, 4).join(' → ')} → … (${c.members.length} values)`, n: c.starts, colour: i === 0 ? INK.holds : INK.fails })),
    ...(census.unresolved ? [{ label: 'escaped past 2⁵⁰ or 5,000 steps', n: census.unresolved, colour: INK.open }] : []),
  ];

  const callout =
    census.n === 0
      ? 'Classifying starts…'
      : map === 'minus'
        ? `For 3n − 1 the parities look just as fair (${(100 * oddShare).toFixed(1)}% odd steps) and ln x falls by ${(-drift).toFixed(3)} per step on average, against ${(-predicted).toFixed(3)} predicted: the same heuristic, the same verdict that every orbit should fall. Yet ${census.cycles.length} cycles turn up among the starts up to ${groupDigits(census.n)}${census.cycles.length >= 3 ? ', through 5 and 17 as well as 1' : ''}. So an argument built only on these averages cannot prove the Collatz conjecture; it would prove a false statement about 3n − 1 too. The same holds for 3n + 1 on the negative integers, which is 3n − 1 in disguise.`
        : map === 'plus'
          ? `Every start up to ${groupDigits(census.n)} falls into 1 → 2 → 1 (under the shortcut map, 1 ↦ 2 ↦ 1). The parities look fair (${(100 * oddShare).toFixed(1)}% odd) and ln x falls by ${(-drift).toFixed(3)} per step against ${(-predicted).toFixed(3)} predicted. The heuristic fits; switch to 3n − 1 to see the same heuristic fit a map with other cycles.`
          : `For 5n + 1 the heuristic predicts growth, ${predicted.toFixed(3)} per step, and ${groupDigits(census.unresolved)} of ${groupDigits(census.n)} starts escape the cap, as it suggests. It also has the cycles through 13 and 17, which no average can see. Whether any 5n + 1 orbit really goes to infinity is unknown.`;

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={Math.max(90, 34 + groups.length * 30)} label={`Where the starts up to ${census.n} end under ${spec.label}: one bar per cycle found, and one for starts that escaped.`}>
          {(w) => {
            const left = 8;
            const right = w - 60;
            const max = Math.max(1, census.n);
            return (
              <>
                {groups.map((g, i) => {
                  const y0 = 10 + i * 30;
                  const len = ((right - left) * g.n) / max;
                  return (
                    <g key={i}>
                      <text x={left} y={y0 + 10} fontSize={FONT.tick} fill={INK.text}>
                        {g.label}
                      </text>
                      <rect x={left} y={y0 + 14} width={Math.max(1, len)} height={10} fill={g.colour} fillOpacity={0.85} />
                      <text x={left + Math.max(1, len) + 6} y={y0 + 23} fontSize={FONT.tick} fill={INK.dim}>
                        {((100 * g.n) / max).toFixed(g.n / max < 0.01 ? 2 : 1)}%
                      </text>
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <div className="h-1.5 w-full overflow-hidden rounded bg-white/10" aria-hidden>
          <div className="h-full" style={{ width: `${(100 * census.n) / Math.max(1, limit)}%`, background: INK.orbit }} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Map" options={HEURISTIC_MAPS.map((m) => ({ value: m.id, label: m.label }))} value={map} onValueChange={setMap} />
        <OptionGroup aria-label="Starts" options={limits.map((l) => ({ value: l, label: `1 to ${groupDigits(l)}` }))} value={limit} onValueChange={setLimit} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={drift.toFixed(3)} label={`Mean change of ln x per step (model ${predicted.toFixed(3)})`} />
          <DemoStat value={`${(100 * oddShare).toFixed(1)}%`} label="Odd steps (model 50%)" />
          <DemoStat value={census.cycles.length} label="Cycles found" tone={census.cycles.length > 1 ? 'rose' : 'emerald'} />
          <DemoStat value={groupDigits(census.n)} label={done ? 'Starts, all classified' : 'Starts classified'} />
        </div>
        <DemoCallout tone={map === 'plus' ? 'emerald' : 'rose'}>{callout}</DemoCallout>
        <DemoNote>
          Shortcut maps: n/2 for even n, (qn ± 1)/2 for odd n. Each start is followed until it reaches a smaller start (already classified), repeats a value (a cycle, listed
          from its smallest member) or passes 2⁵⁰ or 5,000 steps. The drift averages ln(next/current) over every step taken.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
