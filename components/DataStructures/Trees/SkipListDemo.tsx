'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { seededRng } from '@/lib/algorithms/core/random';
import { createSkipList, skipDelete, skipExpectedSearch, skipInsert, skipSearch, topLevel, type SkipList } from '@/lib/data-structures/skip-list';
import { INK } from '../shared/palette';
import { parseWhole } from '../shared/parse';

const MAX = 20;

function makeList(n: number, p: number, seed: number): SkipList {
  const list = createSkipList(p, seed);
  const rng = seededRng(seed + 99);
  while (list.keys.length < n) skipInsert(list, 1 + Math.floor(rng() * 99));
  return list;
}

/**
 * A skip list: a sorted list with express lanes built by coin flips. A search runs along the top
 * lane, dropping down a lane whenever the next key would overshoot.
 */
export function SkipListDemo() {
  const [p, setP] = useState(0.5);
  const [seed, setSeed] = useState(2);
  const [list, setList] = useState(() => makeList(14, 0.5, 2));
  const [keyText, setKeyText] = useState('50');
  const [lastInsert, setLastInsert] = useState<{ key: number; level: number } | null>(null);
  const key = parseWhole(keyText, 0, 999);
  const result = useMemo(() => (key === null ? null : skipSearch(list, key)), [list, key]);
  const copy = (l: SkipList): SkipList => ({ ...l, keys: [...l.keys], levels: [...l.levels] });
  const levels = topLevel(list);
  const n = list.keys.length;
  const onPath = new Map<string, 'right' | 'down' | 'found'>();
  for (const s of result?.steps ?? []) if (s.peek !== null) onPath.set(`${s.level}:${s.peek}`, s.move);
  const visited = new Set((result?.steps ?? []).map((s) => `${s.level}:${s.at}`));
  const rebuild = (nextP: number, nextSeed: number) => {
    setList(makeList(14, nextP, nextSeed));
    setLastInsert(null);
  };
  return (
    <DemoFrame>
      <div className="overflow-x-auto" style={{ background: INK.background }}>
        <PixelSvg height={30 + levels * 30} label={`A skip list of ${n} keys with ${levels} lanes`}>
          {(w, h) => {
            const cols = n + 1;
            const cw = (w - 12) / cols;
            const X = (i: number) => 6 + (i + 1) * cw + cw / 2;
            const Y = (lv: number) => h - 16 - (lv - 1) * 30;
            return (
              <g>
                {Array.from({ length: levels }, (_, li) => {
                  const lv = li + 1;
                  const idx = list.keys.map((_, i) => i).filter((i) => list.levels[i] >= lv);
                  const pts = [-1, ...idx];
                  return (
                    <g key={lv}>
                      {pts.slice(1).map((j, m) => (
                        <line key={j} x1={X(pts[m])} y1={Y(lv)} x2={X(j)} y2={Y(lv)} stroke={onPath.get(`${lv}:${j}`) === 'right' || onPath.get(`${lv}:${j}`) === 'found' ? INK.pointer : INK.grid} strokeWidth={onPath.has(`${lv}:${j}`) ? 2.5 : 1.2} />
                      ))}
                      <rect x={X(-1) - 9} y={Y(lv) - 9} width={18} height={18} rx={3} fill={visited.has(`${lv}:-1`) ? INK.pointer : INK.panelLight} />
                    </g>
                  );
                })}
                {list.keys.map((kk, i) =>
                  Array.from({ length: list.levels[i] }, (_, li) => {
                    const lv = li + 1;
                    const isFound = result?.found && result.index === i;
                    const peeked = onPath.get(`${lv}:${i}`);
                    const fill = isFound && peeked === 'found' ? INK.done : peeked === 'down' ? INK.wrong : visited.has(`${lv}:${i}`) ? INK.pointer : lastInsert && lastInsert.key === kk ? INK.moving : INK.item;
                    return (
                      <g key={`${i}-${lv}`}>
                        <rect x={X(i) - Math.min(14, cw * 0.45)} y={Y(lv) - 10} width={Math.min(28, cw * 0.9)} height={20} rx={3} fill={fill} />
                        <text x={X(i)} y={Y(lv) + 4} textAnchor="middle" fontSize={10} fontWeight={600} fill={INK.background}>
                          {kk}
                        </text>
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
        <TextField label="Key to search for, insert or delete (0 to 999)" value={keyText} onChange={(v) => {
            setKeyText(v);
            setLastInsert(null);
          }} error={key === null ? 'enter a whole number from 0 to 999' : null} numeric />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (key === null) return;
              const next = copy(list);
              const lv = skipInsert(next, key);
              setLastInsert(lv ? { key, level: lv } : null);
              setList(next);
            }}
            disabled={key === null || n >= MAX}
          >
            Insert
          </ActionButton>
          <ActionButton
            onClick={() => {
              if (key === null) return;
              const next = copy(list);
              if (skipDelete(next, key)) setList(next);
              setLastInsert(null);
            }}
            disabled={key === null}
          >
            Delete
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              rebuild(p, seed + 1);
            }}
          >
            Flip new coins
          </ActionButton>
        </div>
        <LabeledSlider
          label="Promotion probability p"
          value={Math.round(p * 100)}
          min={20}
          max={80}
          step={5}
          displayValue={p.toFixed(2)}
          onValueChange={(v) => {
            setP(v / 100);
            rebuild(v / 100, seed);
          }}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={result ? result.comparisons : '–'} label="comparisons for this search" />
          <DemoStat value={skipExpectedSearch(Math.max(2, n), p).toFixed(1)} label="typical: log₁/ₚ(n) / p" />
          <DemoStat value={levels} label="lanes" />
        </div>
        <DemoCallout>
          {lastInsert
            ? `Inserted ${lastInsert.key} (orange). Its height came from coin flips: it was promoted while a coin with chance ${p.toFixed(2)} came up heads, reaching ${lastInsert.level} lane${lastInsert.level === 1 ? '' : 's'}. No rebalancing: the randomness does the balancing.`
            : result
              ? `The search for ${key} (pink path) starts at the top-left and runs right while the next key is smaller, dropping a lane when it would overshoot (red). ${result.found ? `Found in ${result.comparisons} comparisons.` : `${key} is absent: ${result.comparisons} comparisons to be sure.`} A plain sorted list would need up to ${n}. Insert or delete it with the buttons.`
              : 'Type a key.'}
        </DemoCallout>
        <DemoNote>Each key reaches lane k with chance pᵏ⁻¹, so about half the keys are on lane 2, a quarter on lane 3, and so on when p = 1/2. Up to {MAX} keys here, so the lanes fit a phone screen.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
