'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { full, show } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import { allStrips, randomStrip, stripCounts, stripGrowth, tileShares, type Tile } from '@/lib/combinatorics/recurrence';
import { DemoCallout, INK, Stage, Stepper, Words, several, tint, useStill, ways } from '../shared/kit';

const MOST_DRAWN = 60;
const LONG = 240;
/** A tile's tint: its length picks the hue, a second and third kind differ by a pattern of dots as well. */
const hue = (t: Tile) => tint((t.length - 1) * 3 + t.colour);

/** Cover a strip with your own set of tiles. All coverings are drawn and sorted by their last tile, which is the recurrence. */
export function TileTheStrip() {
  const [colours, setColours] = useState<readonly number[]>([1, 1, 0, 0]);
  const [n, setN] = useState(8);
  const [held, setHeld] = useState(1);
  const rng = useRef(makeRng(5));
  const [long, setLong] = useState<Tile[] | null>(() => randomStrip([1, 1, 0, 0], LONG, makeRng(11)));
  const still = useStill();
  const counts = useMemo(() => stripCounts(colours, 100), [colours]);
  // The longest strip whose coverings can all be drawn.
  const longest = useMemo(() => {
    let m = 1;
    while (m < 10 && counts[m + 1] <= BigInt(MOST_DRAWN)) m++;
    return m;
  }, [counts]);
  const cells = Math.min(n, longest);
  const all = useMemo(() => allStrips(colours, cells), [colours, cells]);
  const growth = useMemo(() => stripGrowth(colours), [colours]);
  const shares = useMemo(() => tileShares(colours), [colours]);
  const seen = colours.map((_, l) => (long ? long.filter((t) => t.length === l + 1).length / long.length : 0));
  const change = (l: number, v: number) => {
    const next = colours.map((c, i) => (i === l ? v : c));
    setColours(next);
    setLong(randomStrip(next, LONG, rng.current));
    setHeld(l + 1);
  };
  const terms = colours.flatMap((c, l) => (c && cells > l ? [{ c, l, f: counts[cells - l - 1] }] : []));
  return (
    <DemoFrame>
      <Stage height={(w) => {
        const across = Math.max(1, Math.floor((w - 16) / Math.max(cells * 17 + 12, 74)));
        return Math.max(170, Math.min(560, Math.ceil(Math.max(all.length, 1) / across) * 28 + 44));
      }} label={`All ${ways(BigInt(all.length))} to cover ${several(cells, 'cell')}: ${all.slice(0, 20).map((s) => s.map((t) => t.length).join('+')).join(', ')}`}>
        {(w) => {
          const across = Math.max(1, Math.floor((w - 16) / Math.max(cells * 17 + 12, 74)));
          const column = (w - 16) / across;
          const unit = Math.min(34, (column - 12) / cells);
          if (!all.length) return <Words x={w / 2} y={85} size={15} colour={INK.warn}>{`${several(cells, 'cell')} cannot be covered with these tiles`}</Words>;
          return (
            <>
              <Words x={10} y={14} anchor="start" size={11} colour={INK.dim}>{`every covering of ${several(cells, 'cell')}, sorted by the last tile`}</Words>
              {all.map((strip, i) => {
                const lit = strip[strip.length - 1]?.length === held;
                let x = 0;
                return (
                  <g key={strip.map((t) => `${t.length}${t.colour}`).join()} style={{ transform: `translate(${8 + (i % across) * column + (column - unit * cells) / 2}px, ${32 + Math.floor(i / across) * 28}px)`, transition: still ? undefined : 'transform 0.5s ease' }}>
                    {strip.map((t, k) => {
                      const at = x;
                      x += t.length;
                      const last = k === strip.length - 1;
                      return (
                        <g key={k}>
                          <rect x={at * unit + 1} y={0} width={t.length * unit - 2} height={20} rx={4} fill={hue(t)} fillOpacity={last ? 1 : 0.42} stroke={last && lit ? INK.exact : 'none'} strokeWidth={2} />
                          {Array.from({ length: t.colour }, (_, d) => <circle key={d} cx={at * unit + 6 + d * 6} cy={10} r={2} fill={INK.background} />)}
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap gap-x-6 gap-y-2" role="group" aria-label="Your tiles">
          {colours.map((c, l) => (
            <div key={l} className="flex items-center gap-2">
              <span aria-hidden className="inline-block h-5 rounded" style={{ width: 13 * (l + 1), background: hue({ length: l + 1, colour: 0 }) }} />
              <Stepper label={`Kinds of length ${l + 1}`} value={c} min={0} max={3} onChange={(v) => change(l, v)} />
            </div>
          ))}
        </div>
        <LabeledSlider label="Cells in the strip" min={1} max={longest} value={cells} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          {terms.map(({ c, l, f }) => (
            <button key={l} type="button" aria-pressed={held === l + 1} onClick={() => setHeld(l + 1)} className="min-h-9 rounded-md border-2 px-3 text-sm" style={{ borderColor: hue({ length: l + 1, colour: 0 }), background: held === l + 1 ? INK.panel : 'transparent' }}>
              last tile {l + 1}: {c > 1 ? `${c} × ` : ''}{full(f)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={full(BigInt(all.length))} label={`coverings of ${several(cells, 'cell')}${terms.length > 1 ? `: ${terms.map(({ c, f }) => (c > 1 ? `${c} × ${full(f)}` : full(f))).join(' + ')}` : ''}`} />
          <DemoStat value={growth ? growth.toFixed(4) : '—'} label="growth for each extra cell" tone="cyan" />
        </div>
        <DemoCallout>
          {!growth
            ? 'You have no tiles. Give yourself at least one kind.'
            : `Take the last tile off, and what is left is a covering of a shorter strip. So f(n) = ${colours.flatMap((c, l) => (c ? [`${c > 1 ? `${c} ` : ''}f(n − ${l + 1})`] : [])).join(' + ')}. A strip of 100 cells has ${show(counts[100], 12)} ${counts[100] === BigInt(1) ? 'covering' : 'coverings'}.`}
        </DemoCallout>
      </DemoControls>
      <Stage height={(w) => (w < 480 ? 178 : 130)} label={long ? `A random covering of ${LONG} cells` : `${LONG} cells cannot be covered`}>
        {(w, h) => {
          if (!long) return <Words x={w / 2} y={h / 2} size={14} colour={INK.warn}>{growth ? `${LONG} cells cannot be covered` : 'no tiles'}</Words>;
          // The long strip runs on over several lines, cut where a line is full.
          const lines = w < 480 ? 6 : 3;
          const per = LONG / lines;
          const unit = (w - 20) / per;
          const out: React.ReactNode[] = [];
          let x = 0;
          long.forEach((t, i) => {
            for (let part = 0; part < t.length; ) {
              const row = Math.floor((x + part) / per);
              const from = x + part - row * per;
              const run = Math.min(t.length - part, per - from);
              out.push(<rect key={`${i},${part}`} x={10 + from * unit + 0.5} y={30 + row * 24} width={run * unit - 1} height={17} rx={2} fill={hue(t)} fillOpacity={0.88} />);
              part += run;
            }
            x += t.length;
          });
          return (
            <>
              <Words x={10} y={14} anchor="start" size={11} colour={INK.dim}>{`one strip of ${LONG} cells, picked at random from ${show(stripCounts(colours, LONG)[LONG], 9)}`}</Words>
              {out}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <ActionButton primary onClick={() => setLong(randomStrip(colours, LONG, rng.current))} disabled={!long}>Another long strip</ActionButton>
          <span className="text-sm text-muted-foreground">
            {colours.map((c, l) => (c ? `Length ${l + 1}: ${(100 * seen[l]).toFixed(0)}% of the tiles here, ${(100 * shares[l]).toFixed(1)}% in the long run.` : '')).filter(Boolean).join(' ')}
          </span>
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
