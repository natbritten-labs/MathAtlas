'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { seededRng } from '@/lib/algorithms/core/random';
import { HashTable } from '@/lib/data-structures/hash-table';
import { chainingExpected, linearProbingExact } from '@/lib/data-structures/hashing';
import { INK } from '../shared/palette';

const SLOTS = 1024;
const ALPHAS = Array.from({ length: 19 }, (_, i) => (i + 1) * 0.05);

interface Snapshot {
  alpha: number;
  linHit: number;
  linMiss: number;
  chainHit: number;
  chainMiss: number;
  occupied: boolean[];
  longest: number;
}

function measure(seed: number): Snapshot[] {
  const lin = new HashTable({ collision: 'linear', hash: 'fnv1a', capacity: SLOTS, maxLoad: null });
  const chain = new HashTable({ collision: 'chaining', hash: 'fnv1a', capacity: SLOTS, maxLoad: null });
  const out: Snapshot[] = [];
  const rng = seededRng(seed);
  for (const alpha of ALPHAS) {
    while (lin.size < Math.round(alpha * SLOTS)) {
      // Random strings, so the measurement is of the hash on typical keys.
      const key = Math.floor(rng() * 2 ** 40).toString(36);
      lin.insert(key);
      chain.insert(key);
    }
    const a = lin.averageProbes();
    const c = chain.averageProbes();
    out.push({ alpha, linHit: a.hit, linMiss: a.miss, chainHit: c.hit, chainMiss: c.miss, occupied: lin.slots.map((s) => s !== null), longest: lin.clusterLengths().reduce((m, l) => Math.max(m, l), 0) });
  }
  return out;
}

/**
 * Fill a 1,024-slot table with random keys and measure the average probes to find a key and to
 * miss one, for linear probing and for chaining, against Knuth's exact averages.
 */
export function LoadFactorDemo() {
  const [seed, setSeed] = useState(1);
  const [ai, setAi] = useState(13);
  const snaps = useMemo(() => measure(seed), [seed]);
  const s = snaps[ai];
  const alpha = s.alpha;
  const series = [
    { label: 'linear probing, miss', colour: INK.wrong, points: snaps.map((x) => [x.alpha, x.linMiss] as [number, number]) },
    { label: 'linear probing, hit', colour: INK.moving, points: snaps.map((x) => [x.alpha, x.linHit] as [number, number]) },
    { label: 'chaining, hit', colour: INK.item, points: snaps.map((x) => [x.alpha, x.chainHit] as [number, number]) },
    { label: 'theory: miss', colour: INK.wrong, dashed: true, points: ALPHAS.map((a) => [a, linearProbingExact(SLOTS, Math.round(a * SLOTS), false)] as [number, number]) },
    { label: 'theory: hit', colour: INK.moving, dashed: true, points: ALPHAS.map((a) => [a, linearProbingExact(SLOTS, Math.round(a * SLOTS), true)] as [number, number]) },
    { label: 'theory: chaining', colour: INK.item, dashed: true, points: ALPHAS.map((a) => [a, chainingExpected(a, true)] as [number, number]) },
  ];
  let callout: string;
  if (alpha <= 0.5) callout = `At α = ${alpha.toFixed(2)} a search costs about ${s.linHit.toFixed(2)} probes on average, whatever the table’s size: that is what “constant time” means for a hash table. The cost depends on how full the table is, not how big.`;
  else if (alpha < 0.8) callout = `Runs of filled slots (above) start to merge. A key that lands anywhere in a run must probe to its end, and it then makes the run longer: clusters grow fastest where they are already long. Misses now cost ${s.linMiss.toFixed(1)} probes.`;
  else callout = `At α = ${alpha.toFixed(2)} the longest run is ${s.longest} slots and a miss averages ${s.linMiss.toFixed(0)} probes; over many tables this size the average is ${linearProbingExact(SLOTS, Math.round(alpha * SLOTS), false).toFixed(0)}. Chaining degrades gently (${s.chainHit.toFixed(2)} to find a key), which is why probing tables resize at about 0.7.`;
  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.max(40, Math.round((w / 64) * 16 * 0.55))} label={`The 1,024 slots of the linear-probing table at load factor ${alpha.toFixed(2)}`}>
          {(w, h) => {
            const cw = w / 64;
            const ch = h / 16;
            return (
              <g>
                {s.occupied.map((o, i) => (
                  <rect key={i} x={(i % 64) * cw} y={Math.floor(i / 64) * ch} width={cw} height={ch - 1} fill={o ? INK.item : INK.empty} />
                ))}
              </g>
            );
          }}
        </PixelSvg>
        <CountChart logX={false} logY xLabel="load factor α (keys ÷ slots)" yLabel="average probes" label="Average probes against load factor" height={250} series={series} />
      </div>
      <DemoControls>
        <LabeledSlider label="Load factor α" value={ai} min={0} max={ALPHAS.length - 1} displayValue={alpha.toFixed(2)} onValueChange={setAi} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={s.linHit.toFixed(2)} label="probing: to find a key" />
          <DemoStat value={s.linMiss.toFixed(1)} label="probing: to miss" alarming={s.linMiss > 10} />
          <DemoStat value={s.chainHit.toFixed(2)} label="chaining: to find a key" />
          <DemoStat value={s.longest} label="longest run of filled slots" />
        </div>
        <ActionButton onClick={() => setSeed((x) => x + 1)}>New random keys</ActionButton>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Measured with FNV-1a on 1,024 slots, counting every key compared. Dashed: the exact averages for a perfectly random hash in a table this size, from Knuth’s analysis. One table can stray far from them when it is nearly full.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
