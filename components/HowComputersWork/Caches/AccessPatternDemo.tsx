'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import { ELEMENT, GRID, NODE, patternTrace, runTrace, type Pattern } from '@/lib/computers/cache-patterns';
import { INK } from '../shared/palette';

/**
 * A direct-mapped cache running real access patterns over 256 values: a 16 × 16 matrix of 4-byte
 * integers read by rows or by columns, an array scanned in order, and a linked list whose 16-byte
 * nodes (4 KiB in all) were allocated in shuffled order. Each cell shows whether its last access hit
 * or missed; purple outlines mark the data the cache holds right now.
 */

const PATTERNS: Record<Pattern, string> = {
  rows: 'Matrix by rows',
  columns: 'Matrix by columns',
  array: 'Array in order',
  list: 'Linked list',
};
type Lines = 16 | 64;
type Block = 8 | 16 | 32;

export function AccessPatternDemo() {
  const [pattern, setPattern] = useState<Pattern>('columns');
  const [lines, setLines] = useState<Lines>(16);
  const [block, setBlock] = useState<Block>(16);
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const trace = useMemo(() => patternTrace(pattern), [pattern]);
  const config = useMemo(() => ({ sets: lines, ways: 1, blockSize: block, policy: 'LRU' as const }), [lines, block]);
  const all = useMemo(() => runTrace(config, trace).results, [config, trace]);
  const upto = useMemo(() => runTrace(config, trace.slice(0, pos)), [config, trace, pos]);
  const hits = upto.cache.hits;
  const misses = upto.cache.misses;
  const finalRate = all.filter((r) => r.hit).length / all.length;
  const unit = pattern === 'list' ? NODE : ELEMENT;

  const acc = useRef(0);
  useLoop(ref, playing && pos < trace.length, (dt) => {
    acc.current += dt * 60;
    const n = Math.floor(acc.current);
    if (n < 1) return;
    acc.current -= n;
    const next = Math.min(trace.length, pos + n);
    setPos(next);
    if (next >= trace.length) setPlaying(false);
  });

  const lastResult = new Map<number, boolean>();
  for (let i = 0; i < pos; i++) lastResult.set(trace[i].element, all[i].hit);
  const cached = new Set<number>();
  upto.cache.lines.forEach((set, s) =>
    set.forEach((l) => {
      if (!l.valid) return;
      const base = (l.tag * config.sets + s) * config.blockSize;
      for (let a = base; a < base + config.blockSize; a += unit) cached.add(Math.floor(a / unit));
      if (config.blockSize < unit) cached.add(Math.floor(base / unit));
    }),
  );
  const current = pos > 0 ? trace[pos - 1] : null;
  const currentHit = pos > 0 ? all[pos - 1].hit : null;
  const restart = () => {
    setPos(0);
    setPlaying(false);
  };

  const perBlock = Math.max(1, block / unit);
  let callout: React.ReactNode;
  if (pos < trace.length)
    callout =
      pos === 0 ? (
        <>Press Play or Step. Every read checks the cache first; a miss fetches the whole {block}-byte block containing the address from memory.</>
      ) : (
        <>
          Read {pattern === 'list' ? `node ${current!.element}` : `element ${current!.element} (row ${Math.floor(current!.element / GRID)}, column ${current!.element % GRID})`} at
          address {current!.address}: <strong style={{ color: currentHit ? INK.good : INK.fault }}>{currentHit ? 'hit' : 'miss'}</strong>, in set {all[pos - 1].set}. So far {hits}{' '}
          hits and {misses} misses.
        </>
      );
  else if (pattern === 'rows' || pattern === 'array')
    callout = (
      <>
        Hit rate {Math.round(finalRate * 100)}%. Reading in memory order, each miss brings in a block of {perBlock} elements and the next {perBlock - 1} reads hit: spatial
        locality. Bigger blocks raise the hit rate for this pattern.
      </>
    );
  else if (pattern === 'columns')
    callout =
      finalRate === 0 ? (
        <>
          Hit rate 0%. Down a column, consecutive reads are a whole row ({GRID * ELEMENT} bytes) apart, so each lands in a different block. By the time the next column wants the
          rest of a block, it has been evicted: a column needs {GRID} blocks and they collide in a {lines}
          -line cache. Same data, same arithmetic, every read from memory.
        </>
      ) : (
        <>
          Hit rate {Math.round(finalRate * 100)}%. This cache can hold every block a column touches, so the blocks survive until the next columns use them. Real matrices are far
          larger than any cache, which is why the loop order matters.
        </>
      );
  else
    callout = (
      <>
        Hit rate {Math.round(finalRate * 100)}%. The nodes were allocated in shuffled order, so following the next pointers jumps around memory and{' '}
        {finalRate === 0
          ? 'every node is a new block.'
          : 'almost every node is in a block the cache does not hold; the few hits are nodes that happen to share a block with one visited shortly before.'}{' '}
        An array of the same 256 values, read in order, gets {Math.round(runTrace(config, patternTrace('array')).cache.hitRate * 100)}
        %.
      </>
    );

  const cellCount = GRID;
  return (
    <DemoFrame>
      <div ref={ref} className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.min(380, Math.max(220, (w - 130) * 0.92)) + 30} label="The data, coloured by hit or miss, and the cache lines">
          {(w, h) => {
            const cacheW = lines === 16 ? 70 : 128;
            const size = Math.max(10, Math.min(22, Math.floor(Math.min(w - cacheW - 24, h - 34) / cellCount)));
            const gx = 4;
            const gy = 22;
            const cx = gx + size * cellCount + 18;
            const lineH = Math.max(8, Math.floor((size * cellCount) / 16));
            return (
              <g>
                <text x={gx} y={14} fontSize={FONT.tick} fill={INK.dim}>
                  {pattern === 'list' ? '256 list nodes, 16 bytes each' : '16 × 16 matrix of 4-byte integers'}
                </text>
                {Array.from({ length: cellCount * cellCount }, (_, k) => {
                  const r = Math.floor(k / cellCount);
                  const c = k % cellCount;
                  const res = lastResult.get(k);
                  return (
                    <rect
                      key={k}
                      x={gx + c * size + 0.5}
                      y={gy + r * size + 0.5}
                      width={size - 1}
                      height={size - 1}
                      rx={2}
                      fill={res === undefined ? INK.panelLight : res ? 'rgba(52, 211, 153, 0.55)' : 'rgba(251, 113, 133, 0.6)'}
                      stroke={current?.element === k ? INK.one : cached.has(k) ? INK.machine : 'none'}
                      strokeWidth={current?.element === k ? 2.5 : 1.5}
                    />
                  );
                })}
                <text x={cx} y={14} fontSize={FONT.tick} fill={INK.dim}>
                  cache: {lines} lines
                </text>
                {upto.cache.lines.map((set, s) => {
                  const col = Math.floor(s / 16);
                  const row = s % 16;
                  const valid = set[0].valid;
                  const isCurrent = pos > 0 && all[pos - 1].set === s;
                  return (
                    <rect
                      key={s}
                      x={cx + col * 30}
                      y={gy + row * lineH}
                      width={26}
                      height={lineH - 2}
                      rx={2}
                      fill={valid ? 'rgba(192, 132, 252, 0.35)' : INK.panel}
                      stroke={isCurrent ? (currentHit ? INK.good : INK.fault) : INK.machineDim}
                      strokeWidth={isCurrent ? 2 : 1}
                    />
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup<Pattern>
          aria-label="Access pattern"
          value={pattern}
          onValueChange={(p) => {
            setPattern(p);
            restart();
          }}
          options={(Object.keys(PATTERNS) as Pattern[]).map((p) => ({
            value: p,
            label: PATTERNS[p],
          }))}
        />
        <div className="flex flex-wrap gap-3">
          <OptionGroup<Lines>
            aria-label="Cache lines"
            value={lines}
            onValueChange={(l) => {
              setLines(l);
              restart();
            }}
            options={[
              { value: 16, label: '16 lines' },
              { value: 64, label: '64 lines' },
            ]}
          />
          <OptionGroup<Block>
            aria-label="Block size"
            value={block}
            onValueChange={(b) => {
              setBlock(b);
              restart();
            }}
            options={[
              { value: 8, label: '8-byte blocks' },
              { value: 16, label: '16-byte' },
              { value: 32, label: '32-byte' },
            ]}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={pos >= trace.length}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setPos((p) => Math.min(trace.length, p + 1))} disabled={pos >= trace.length}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setPos(trace.length)} disabled={pos >= trace.length}>
            Run to the end
          </ActionButton>
          <ActionButton onClick={restart}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-4 gap-3">
          <DemoStat value={`${pos}/${trace.length}`} label="reads" />
          <DemoStat value={hits} label="hits" />
          <DemoStat value={misses} label="misses" />
          <DemoStat value={pos ? `${Math.round((hits / pos) * 100)}%` : '—'} label="hit rate" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Direct-mapped: each block can go in exactly one line, chosen by the address bits just above the offset. Green: last read hit. Rose: missed. Purple outline: in the cache
          now. Capacity: {lines * block} bytes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
