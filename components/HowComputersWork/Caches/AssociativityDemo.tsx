'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import type { Policy } from '@/lib/computers/cache';
import { ELEMENT, interleavedTrace, runTrace } from '@/lib/computers/cache-patterns';
import { INK } from '../shared/palette';

/**
 * Conflict misses and associativity. The loop reads a[i], b[i] (and c[i]) together; the arrays
 * start exactly one cache-size apart, so in a direct-mapped cache their blocks fight over the same
 * line. Spread the same 16 lines over fewer, wider sets and the conflicts go away, as long as each
 * set has a way for every array.
 */

const LINES = 16;
const BLOCK = 16;
const CAPACITY = LINES * BLOCK;
const LENGTH = 64;
const NAMES = ['a', 'b', 'c'];
const COLOURS = [INK.machine, INK.selected, INK.data];

type Ways = 1 | 2 | 4 | 16;

export function AssociativityDemo() {
  const [ways, setWays] = useState<Ways>(1);
  const [arrays, setArrays] = useState<2 | 3>(2);
  const [policy, setPolicy] = useState<Policy>('LRU');
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const sets = LINES / ways;
  const config = useMemo(() => ({ sets, ways, blockSize: BLOCK, policy }), [sets, ways, policy]);
  const trace = useMemo(() => interleavedTrace(arrays, LENGTH, CAPACITY), [arrays]);
  const all = useMemo(() => runTrace(config, trace).results, [config, trace]);
  const upto = useMemo(() => runTrace(config, trace.slice(0, pos)), [config, trace, pos]);
  const finalHits = all.filter((r) => r.hit).length;

  const acc = useRef(0);
  useLoop(ref, playing && pos < trace.length, (dt) => {
    acc.current += dt * 30;
    const n = Math.floor(acc.current);
    if (n < 1) return;
    acc.current -= n;
    const next = Math.min(trace.length, pos + n);
    setPos(next);
    if (next >= trace.length) setPlaying(false);
  });
  const restart = () => {
    setPos(0);
    setPlaying(false);
  };

  const lineOwner = (tag: number, set: number) => {
    const base = (tag * sets + set) * BLOCK;
    const k = Math.floor(base / CAPACITY);
    const first = (base % CAPACITY) / ELEMENT;
    return { k, first, last: first + BLOCK / ELEMENT - 1 };
  };
  const done = pos >= trace.length;
  const rate = Math.round((finalHits / trace.length) * 100);
  const label = ways === 1 ? 'direct-mapped' : ways === 16 ? 'fully associative' : `${ways}-way set-associative`;

  let callout: React.ReactNode;
  if (!done && pos > 0) {
    const r = all[pos - 1];
    const a = trace[pos - 1];
    callout = (
      <>
        {NAMES[a.structure]}[{a.element}] maps to set {r.set}: <strong style={{ color: r.hit ? INK.good : INK.fault }}>{r.hit ? 'hit' : 'miss'}</strong>
        {r.evicted !== null && (
          <>
            , evicting {NAMES[lineOwner(r.evicted, r.set).k]}[{lineOwner(r.evicted, r.set).first}–{lineOwner(r.evicted, r.set).last}]
          </>
        )}
        . {ways < arrays ? `Each set has ${ways} way${ways === 1 ? '' : 's'} for ${arrays} arrays that all want it.` : 'Each set has room for a block of every array.'}
      </>
    );
  } else if (!done)
    callout = (
      <>
        The {arrays} arrays start {CAPACITY} bytes apart, exactly the cache’s size, so element i of each array has the same set index. Press Play to run the loop through a {label}{' '}
        cache of {LINES} lines.
      </>
    );
  else if (finalHits === 0)
    callout = (
      <>
        Hit rate 0%: every read missed, although the cache has {LINES} lines and the loop only ever needs {arrays} blocks at once. These are conflict misses: the blocks need the
        same set and it has {ways === 1 ? 'only one line' : `only ${ways} ways`}. Try {arrays === 2 ? '2' : '4'}-way with the same capacity.
      </>
    );
  else if (ways < arrays)
    callout = (
      <>
        Hit rate {rate}%: {arrays} arrays still compete for {ways} ways per set. LRU and FIFO always evict the block that is about to be needed and miss every time; random
        replacement sometimes keeps it by luck, so a few reads hit. Try {arrays === 2 ? '2' : '4'}-way with the same capacity.
      </>
    );
  else
    callout = (
      <>
        Hit rate {rate}%: with {ways} ways per set, the {arrays} competing blocks live side by side, and each miss brings in {BLOCK / ELEMENT} elements of one array for the next
        reads.
        {policy === 'random' ? ' Random replacement sometimes evicts a block that is about to be used, so it can do a little worse than LRU.' : ''} Same capacity, same program:
        only where a block is allowed to go has changed.
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={(w) => 92 + Math.min(260, Math.max(130, w * 0.42))} label="The arrays, coloured by hit or miss, and the cache's sets and ways">
          {(w, h) => {
            const left = 26;
            const cell = (w - left - 6) / LENGTH;
            const rowsTop = 8;
            const gridTop = 30 + arrays * 16;
            const gridH = h - gridTop - 4;
            const rowH = gridH / sets;
            const colW = (w - 56) / ways;
            const lastIndex = new Map<string, boolean>();
            for (let i = 0; i < pos; i++) lastIndex.set(`${trace[i].structure}:${trace[i].element}`, all[i].hit);
            return (
              <g fontSize={FONT.tick}>
                {Array.from({ length: arrays }, (_, k) => (
                  <g key={k}>
                    <text x={4} y={rowsTop + k * 16 + 11} fill={COLOURS[k]} fontFamily="ui-monospace, monospace" fontSize={FONT.label}>
                      {NAMES[k]}
                    </text>
                    {Array.from({ length: LENGTH }, (_, i) => {
                      const res = lastIndex.get(`${k}:${i}`);
                      const isNow = pos > 0 && trace[pos - 1].structure === k && trace[pos - 1].element === i;
                      return (
                        <rect
                          key={i}
                          x={left + i * cell}
                          y={rowsTop + k * 16}
                          width={Math.max(1, cell - 0.6)}
                          height={13}
                          fill={isNow ? INK.one : res === undefined ? INK.panelLight : res ? 'rgba(52, 211, 153, 0.7)' : 'rgba(251, 113, 133, 0.7)'}
                        />
                      );
                    })}
                  </g>
                ))}
                <text x={4} y={gridTop - 6} fill={INK.dim}>
                  {label}: {sets} set{sets === 1 ? '' : 's'} × {ways} way
                  {ways === 1 ? '' : 's'}
                </text>
                {upto.cache.lines.map((set, s) =>
                  set.map((l, wIdx) => {
                    const owner = l.valid ? lineOwner(l.tag, s) : null;
                    const x = 50 + wIdx * colW;
                    const y = gridTop + s * rowH;
                    const now = pos > 0 && all[pos - 1].set === s && all[pos - 1].way === wIdx;
                    return (
                      <g key={`${s}-${wIdx}`}>
                        {wIdx === 0 && sets <= 16 && rowH >= 11 && (
                          <text x={44} y={y + rowH / 2 + 4} textAnchor="end" fill={INK.dim}>
                            {s}
                          </text>
                        )}
                        <rect
                          x={x + 1}
                          y={y + 1}
                          width={colW - 2}
                          height={rowH - 2}
                          rx={3}
                          fill={owner ? `${COLOURS[owner.k]}44` : INK.panel}
                          stroke={now ? (all[pos - 1].hit ? INK.good : INK.fault) : owner ? COLOURS[owner.k] : INK.machineDim}
                          strokeWidth={now ? 2.5 : 1}
                        />
                        {owner && colW > 54 && rowH >= 14 && (
                          <text x={x + colW / 2} y={y + rowH / 2 + 4} textAnchor="middle" fill={COLOURS[owner.k]} fontFamily="ui-monospace, monospace">
                            {NAMES[owner.k]}[{owner.first}–{owner.last}]
                          </text>
                        )}
                      </g>
                    );
                  }),
                )}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup<Ways>
          aria-label="Associativity"
          value={ways}
          onValueChange={(v) => {
            setWays(v);
            restart();
          }}
          options={[
            { value: 1, label: 'Direct-mapped' },
            { value: 2, label: '2-way' },
            { value: 4, label: '4-way' },
            { value: 16, label: 'Fully associative' },
          ]}
        />
        <div className="flex flex-wrap gap-3">
          <OptionGroup<2 | 3>
            aria-label="Arrays"
            value={arrays}
            onValueChange={(v) => {
              setArrays(v);
              restart();
            }}
            options={[
              { value: 2, label: 'a and b' },
              { value: 3, label: 'a, b and c' },
            ]}
          />
          <OptionGroup<Policy>
            aria-label="Replacement"
            value={policy}
            onValueChange={(v) => {
              setPolicy(v);
              restart();
            }}
            options={[
              { value: 'LRU', label: 'LRU' },
              { value: 'FIFO', label: 'FIFO' },
              { value: 'random', label: 'Random' },
            ]}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={done}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setPos((p) => Math.min(trace.length, p + 1))} disabled={done}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setPos(trace.length)} disabled={done}>
            Run to the end
          </ActionButton>
          <ActionButton onClick={restart}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${pos}/${trace.length}`} label="reads" />
          <DemoStat value={upto.cache.hits} label="hits" />
          <DemoStat value={pos ? `${Math.round(upto.cache.hitRate * 100)}%` : '—'} label="hit rate" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Every configuration has {LINES} lines of {BLOCK} bytes, {CAPACITY} bytes in all. LRU evicts the line used least recently, FIFO the one loaded first, Random any (with a
          fixed seed, so runs repeat).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
