'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { countI, muMoves, searchMu, MU_START, type MuMove } from '@/lib/proofs/muPuzzle';
import { INK } from '../shared/palette';

/**
 * Hofstadter's MU puzzle. The reader applies the four rules from MI; the number of I's, and its
 * remainder on division by 3, is shown after every step. The remainder starts at 1, doubling
 * swaps 1 and 2, and removing three I's leaves it alone, so it never reaches 0, the remainder MU
 * would need.
 */

const RULE_TEXT: Record<MuMove['rule'], string> = {
  I: 'xI → xIU',
  II: 'Mx → Mxx',
  III: 'III → U',
  IV: 'UU → (nothing)',
};

function Letters({ s }: { s: string }) {
  return (
    <span className="break-all font-mono">
      {[...s].map((ch, i) => (
        <span
          key={i}
          style={{ color: ch === 'I' ? INK.object : ch === 'U' ? INK.second : INK.text }}
        >
          {ch}
        </span>
      ))}
    </span>
  );
}

export function MuPuzzle() {
  const [history, setHistory] = useState<{ s: string; move: MuMove | null }[]>([{ s: MU_START, move: null }]);
  const [target, setTarget] = useState('MU');
  const [limit, setLimit] = useState(10);
  const [searched, setSearched] = useState<ReturnType<typeof searchMu> | null>(null);

  const current = history[history.length - 1];
  const s = current.s;
  const moves = useMemo(() => muMoves(s), [s]);
  const prev = history.length > 1 ? history[history.length - 2].s : null;
  const iNow = countI(s);
  const iBefore = prev === null ? null : countI(prev);

  const t = target.trim().toUpperCase();
  const tValid = /^M[IU]*$/.test(t) && t.length <= 40;
  const tResidue = countI(t) % 3;

  const apply = (m: MuMove) => setHistory([...history, { s: m.result, move: m }].slice(-60));

  return (
    <DemoFrame>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        <p className="text-center text-3xl tracking-widest">
          <Letters s={s} />
        </p>
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs" style={{ color: INK.dim }}>
          {history.slice(-8).map((h, i) => (
            <span key={i}>
              {h.move ? <span style={{ color: INK.step }}>{`rule ${h.move.rule} → `}</span> : null}
              <Letters s={h.s.length > 24 ? h.s.slice(0, 24) + '…' : h.s} />
            </span>
          ))}
        </div>
      </div>
      <DemoControls>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Moves available from {s.length > 20 ? 'this string' : s}:</p>
          <div className="flex flex-wrap gap-2">
            {moves.slice(0, 12).map((m, k) => (
              <ActionButton key={k} onClick={() => apply(m)} aria-label={`Rule ${m.rule} at ${m.at + 1}`}>
                <span className="font-mono text-xs">
                  {m.rule}: {RULE_TEXT[m.rule]}
                  {m.rule === 'III' || m.rule === 'IV' ? ` at ${m.at + 1}` : ''}
                </span>
              </ActionButton>
            ))}
            {moves.length === 0 && <span className="text-sm text-muted-foreground">No rule applies within the 40-letter limit.</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setHistory(history.slice(0, -1))} disabled={history.length <= 1}>
            Undo
          </ActionButton>
          <ActionButton onClick={() => setHistory([{ s: MU_START, move: null }])} disabled={history.length <= 1}>
            Back to MI
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={s.length} label="Letters" />
          <DemoStat value={iNow} label="Number of I’s" tone="teal" />
          <DemoStat value={iNow % 3} label="I’s mod 3: the invariant (never 0)" tone="emerald" />
        </div>
        <DemoCallout tone="emerald">
          {current.move === null ? (
            <>
              Start from MI and try to reach MU. MI has one I, remainder 1 on division by 3. MU has none, remainder 0. Apply rules and watch the remainder: it is the only thing that
              matters.
            </>
          ) : (
            <>
              Rule {current.move.rule} ({RULE_TEXT[current.move.rule]}) took the I’s from {iBefore} to {iNow}
              {current.move.rule === 'II' ? ', doubling them' : current.move.rule === 'III' ? ', removing three' : ', unchanged'}. Mod 3 the remainder went from {iBefore! % 3} to{' '}
              {iNow % 3}.{' '}
              {current.move.rule === 'II'
                ? 'Doubling turns 1 into 2 and 2 into 4, which is 1 mod 3: it never makes 0.'
                : current.move.rule === 'III'
                  ? 'Taking away 3 never changes a remainder mod 3.'
                  : 'Rules I and IV do not touch the I’s at all.'}{' '}
              So the remainder is never 0, and MU is never reached.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs text-muted-foreground">Ask about a target string (M followed by I’s and U’s)</span>
            <input className="w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground" value={target} spellCheck={false} aria-label="Target string" onChange={(e) => setTarget(e.target.value)} />
          </label>
          <LabeledSlider label="Search every string up to this length" value={limit} min={2} max={14} onValueChange={(v) => { setLimit(v); setSearched(null); }} />
        </div>
        <ActionButton onClick={() => setSearched(searchMu(limit))}>Search from MI</ActionButton>
        <DemoCallout tone={tValid && tResidue === 0 ? 'rose' : undefined}>
          {!tValid ? (
            <>A target must be M followed by up to 39 letters I and U, such as MIU or MUUI.</>
          ) : tResidue === 0 ? (
            <>
              {t} has {countI(t)} I’s, a multiple of 3. The invariant rules it out: no sequence of moves from MI reaches it, however long.
              {searched ? ` The search agrees: none of the ${searched.reached.toLocaleString('en-US')} strings it reached has a multiple of 3 I’s.` : ''}
            </>
          ) : (
            <>
              {t} has {countI(t)} I’s, remainder {tResidue}, so the invariant does not rule it out.{' '}
              {searched
                ? searched.seen.has(t)
                  ? `The search found it, without passing through any string longer than ${searched.maxLength}.`
                  : `The search, keeping every string to ${searched.maxLength} letters, did not reach it. A longer detour does: every M-string whose I-count is not a multiple of 3 can be derived, but showing that takes a construction. An invariant can prove a string unreachable, never reachable.`
                : 'Run the search to look for a route.'}
            </>
          )}
        </DemoCallout>
        {searched && (
          <DemoNote>
            Search to length {searched.maxLength}: {searched.reached.toLocaleString('en-US')} strings reached; with I’s ≡ 0, 1, 2 (mod 3): {searched.byResidue.join(', ')}.
            {searched.foundMU ? ' MU was reached.' : ' MU was not reached.'}
          </DemoNote>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
