'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { TOOLS, reachable, trapsHolding } from '@/lib/logic/truth';
import { Board, Caption, INK, Key, Presets, listed, plural } from '../shared/kit';

/** The regions of two overlapping disks: both, only the first, only the second, neither. */
function Venn({ mask, on }: { mask: number; on: boolean }) {
  const c = on ? INK.yes : 'rgba(148,163,184,0.35)';
  const first = 'M40,14A20,20 0 1 0 40,46A20,20 0 0 1 40,14Z';
  const second = 'M40,14A20,20 0 1 1 40,46A20,20 0 0 0 40,14Z';
  const lens = 'M40,14A20,20 0 0 1 40,46A20,20 0 0 1 40,14Z';
  return (
    <svg viewBox="0 0 80 60" className="block w-full" aria-hidden>
      <rect x={1} y={1} width={78} height={58} rx={6} fill={mask & 1 ? c : 'transparent'} stroke={on ? 'rgba(226,232,240,0.5)' : 'rgba(148,163,184,0.25)'} />
      {([[8, lens], [4, first], [2, second]] as const).map(([bit, d]) => <path key={bit} d={d} fill={mask & bit ? c : INK.background} stroke={INK.background} strokeWidth={1.5} />)}
      <circle cx={28} cy={30} r={20} fill="none" stroke="rgba(226,232,240,0.55)" />
      <circle cx={52} cy={30} r={20} fill="none" stroke="rgba(226,232,240,0.55)" />
    </svg>
  );
}
const inWords = (mask: number): string => {
  if (mask === 0) return 'never true';
  if (mask === 15) return 'always true';
  return `true for ${listed([[8, 'both'], [4, 'p alone'], [2, 'q alone'], [1, 'neither']].filter(([b]) => mask & (b as number)).map(([, t]) => t as string))}`;
};
const ORDER = [0, 8, 4, 2, 1, 12, 10, 9, 6, 5, 3, 14, 13, 11, 7, 15];
const SETS: Record<string, readonly string[]> = { 'just ↑': ['nand'], '∧ ∨ →': ['and', 'or', 'imp'], '¬ ∧': ['not', 'and'], '¬ ↔ ⊕': ['not', 'iff', 'xor'], '→ ⊥': ['imp', 'bot'] };

export function ConnectiveExplorerDemo() {
  const [tools, setTools] = useState<readonly string[]>(['and', 'or', 'imp']);
  const [pick, setPick] = useState(6);
  const made = useMemo(() => reachable(tools), [tools]);
  const traps = useMemo(() => trapsHolding(tools), [tools]);
  const it = made.get(pick);
  const full = made.size === 16;
  return (
    <DemoFrame>
      <Board>
        <Caption>Each picture is one way for a sentence about p and q to be true: p is the first disk, q the second, and the lit regions are the cases where it holds. Press one to see how to build it.</Caption>
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8 sm:gap-2">
          {ORDER.map((mask) => {
            const b = made.get(mask);
            return (
              <button key={mask} type="button" aria-pressed={pick === mask} aria-label={`${inWords(mask)}: ${b ? `built as ${b.text}` : 'out of reach'}`} onClick={() => setPick(mask)} className="rounded-lg p-1 text-center focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ outline: pick === mask ? `2px solid ${INK.picked}` : undefined }}>
                <Venn mask={mask} on={!!b} />
                <span className="mt-1 block text-[11px]" style={{ color: b ? INK.good : INK.dim }}>{b ? (b.cost ? `✓ ${plural(b.cost, 'sign')}` : '✓ free') : '✕'}</span>
              </button>
            );
          })}
        </div>
        <Key items={[[INK.yes, 'can be built'], ['rgba(148,163,184,0.5)', 'out of reach']]} />
        <p className="min-h-12 text-sm">
          {inWords(pick)[0].toUpperCase() + inWords(pick).slice(1)}:{' '}
          {it ? <span className="font-mono text-base [overflow-wrap:anywhere]" style={{ color: INK.yes }}>{it.text}</span> : <span style={{ color: INK.no }}>no formula with these signs does it, however long.</span>}
        </p>
      </Board>
      <DemoControls>
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Your signs</p>
          <div className="flex flex-wrap gap-1.5">
            {TOOLS.map((t) => (
              <ToggleButton key={t.id} pressed={tools.includes(t.id)} onPressedChange={(on) => setTools(on ? [...tools, t.id] : tools.filter((x) => x !== t.id))} aria-label={`${t.sign}, ${t.name}`}>
                <span className="font-mono text-base">{t.sign}</span> {t.name}
              </ToggleButton>
            ))}
          </div>
        </div>
        <Presets items={Object.keys(SETS).map((k) => [k] as const)} onPick={(k) => setTools(SETS[k])} />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <DemoStat value={`${made.size} of 16`} label="truth tables on p and q within reach" />
          <DemoStat value={String(tools.length)} label="signs in use" />
        </div>
        <DemoCallout tone={full ? 'emerald' : undefined}>
          {full ? (
            <>These signs are enough for everything: any truth table, with any number of letters, can be written with them.{tools.length === 1 ? ' One sign alone does it.' : ''}</>
          ) : !tools.length ? (
            <>With no signs at all you only have p and q themselves.</>
          ) : (
            <>Some tables stay dark because every sign you chose shares a habit. This set <strong>{listed(traps.map((t) => t.name))}</strong>: {traps[0]?.why ?? ''}.</>
          )}
        </DemoCallout>
        <DemoNote>The search builds every reachable table in the fewest signs. Emil Post showed that five habits explain every failure: avoid all five and nothing is out of reach.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
