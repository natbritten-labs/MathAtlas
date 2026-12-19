'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { playOut, pointsShare, pointsShareRecursive } from '@/lib/probability/foundations';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * The problem of points (Pascal and Fermat, 1654). A game to a fixed number of wins is stopped
 * early. How should the stakes be split? Fermat listed every way the remaining rounds could go;
 * Pascal worked backwards from the end. Both are computed here, beside games played out.
 */

const GAMES = 20_000;
const LIST_MAX = 6;

export function PointsDemo() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const [p, setP] = useState(0.5);
  const [seed, setSeed] = useState(1);
  const fermat = pointsShare(a, b, p);
  const pascal = pointsShareRecursive(a, b, p);
  const sim = useMemo(() => {
    const rng = mulberry32(seed * 1654 + a * 31 + b);
    let wins = 0;
    for (let g = 0; g < GAMES; g++) if (playOut(rng, a, b, p)) wins++;
    return wins / GAMES;
  }, [seed, a, b, p]);

  const n = a + b - 1;
  const showList = n <= LIST_MAX;
  const sequences = showList
    ? Array.from({ length: 2 ** n }, (_, m) => {
        const s = Array.from({ length: n }, (_, i) => ((m >> (n - 1 - i)) & 1 ? 'B' : 'A'));
        const aWins = s.filter((x) => x === 'A').length;
        return { s, aWins: aWins >= a };
      })
    : [];
  const aCount = sequences.filter((q) => q.aWins).length;

  let callout = `Player A needs ${a} more win${a === 1 ? '' : 's'}, B needs ${b}. At most ${n} more rounds would settle it. `;
  callout += showList
    ? `Fermat's method: list all ${2 ** n} ways those ${n} rounds could go, even the ones that would have stopped early. A wins in ${aCount} of them, so with fair rounds A should take ${aCount}/${2 ** n} of the stakes. `
    : `Fermat's method: count the ways A could win at least ${a} of ${n} imagined rounds. `;
  callout += `With each round won by A with probability ${p.toFixed(2)}, A's fair share is ${pct(fermat, 2)}; Pascal's backward recursion gives the same, ${pct(pascal, 2)}. Playing the game out ${int(GAMES)} times, A won ${pct(sim, 2)}.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <div className="space-y-3">
          <div className="flex h-8 overflow-hidden rounded-md" role="img" aria-label={`A's fair share ${pct(fermat, 1)}, B's ${pct(1 - fermat, 1)}.`}>
            <div className="flex items-center justify-center text-xs font-semibold" style={{ width: `${100 * fermat}%`, background: INK.sim, color: INK.background }}>
              {fermat > 0.12 ? `A ${pct(fermat, 1)}` : ''}
            </div>
            <div className="flex items-center justify-center text-xs font-semibold" style={{ width: `${100 * (1 - fermat)}%`, background: INK.alt, color: INK.background }}>
              {fermat < 0.88 ? `B ${pct(1 - fermat, 1)}` : ''}
            </div>
          </div>
          {showList ? (
            <div className="flex flex-wrap gap-1.5 font-mono text-xs">
              {sequences.map((q, i) => (
                <span
                  key={i}
                  className="rounded px-1.5 py-0.5"
                  style={{ background: q.aWins ? 'rgba(251,191,36,0.18)' : 'rgba(167,139,250,0.16)', color: q.aWins ? INK.sim : INK.alt }}
                >
                  {q.s.join('')}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs" style={{ color: INK.dim }}>
              {int(2 ** n)} sequences of {n} rounds: too many to list. Reduce the wins needed to see them.
            </p>
          )}
        </div>
        <Legend
          items={[
            { colour: INK.sim, label: 'A would win' },
            { colour: INK.alt, label: 'B would win' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Wins A still needs" value={a} min={1} max={10} step={1} onValueChange={(v) => setA(Math.round(v))} />
          <LabeledSlider label="Wins B still needs" value={b} min={1} max={10} step={1} onValueChange={(v) => setB(Math.round(v))} />
          <LabeledSlider label="Chance A wins a round" value={p} min={0.05} max={0.95} step={0.05} displayValue={p.toFixed(2)} onValueChange={setP} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Play out again</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(fermat, 2)} label="A's share, Fermat" tone="cyan" />
          <DemoStat value={pct(pascal, 2)} label="A's share, Pascal" tone="cyan" />
          <DemoStat value={pct(sim, 2)} label={`${int(GAMES)} games played out`} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Fermat counted equally likely sequences; with unequal rounds each sequence is weighted by pᵏ(1 − p)ⁿ⁻ᵏ. Pascal&rsquo;s recursion values each position as the
          average of the two positions one round later.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
