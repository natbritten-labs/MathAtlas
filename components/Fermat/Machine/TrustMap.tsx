'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { derive } from '@/lib/fermat/chain';
import { AS_OF, LEAN_PROOFS, ROUTES, TRUST_ITEMS, TRUST_RULES } from '@/lib/fermat/history';
import { num } from '@/lib/fermat/text';
import { Board, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

const NEEDS: Record<(typeof ROUTES)[number]['id'], string[]> = {
  'route-1995': ['referees'],
  'route-claude': ['claude', 'kernel', 'axioms', 'statement'],
  'route-openai': ['openai', 'kernel', 'axioms', 'statement'],
};
const NOTE: Record<(typeof ROUTES)[number]['id'], string> = {
  'route-1995': 'Wiles; Taylor and Wiles. Published and refereed.',
  'route-claude': `${LEAN_PROOFS[0].note} ${num(LEAN_PROOFS[0].lines)} lines.`,
  'route-openai': `${LEAN_PROOFS[1].note} ${num(LEAN_PROOFS[1].lines)} lines.`,
};

/** Three routes to one theorem. Withdraw your trust in something and see which routes still stand. */
export function TrustMap() {
  const [doubted, setDoubted] = useState<readonly string[]>([]);
  const { known } = useMemo(() => derive(TRUST_ITEMS.map((t) => t.id), TRUST_RULES, new Set(doubted)), [doubted]);
  const standing = ROUTES.filter((r) => known.has(r.id));
  const title = (id: string) => TRUST_ITEMS.find((t) => t.id === id)!.title;

  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-2 sm:grid-cols-3">
          {ROUTES.map((r) => {
            const on = known.has(r.id);
            return (
              <div key={r.id} className="rounded-lg border p-3" style={{ borderColor: on ? INK.z : INK.fails, opacity: on ? 1 : 0.65 }}>
                <p className="font-medium" style={{ color: on ? INK.z : INK.fails }}>{r.title}</p>
                <p className="mt-1 text-xs" style={{ color: INK.dim }}>{NOTE[r.id]}</p>
                <ul className="mt-2 space-y-1 text-xs">
                  {NEEDS[r.id].map((n) => (
                    <li key={n} style={{ color: known.has(n) ? INK.text : INK.fails, textDecoration: known.has(n) ? undefined : 'line-through' }}>{title(n)}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="rounded-lg p-3 text-center font-serif text-lg" style={{ background: INK.grid, color: known.has('theorem') ? INK.z : INK.fails }}>
          {known.has('theorem') ? 'Fermat’s Last Theorem' : 'nothing left to stand on'}
        </p>
        <Key items={[[INK.z, 'still stands'], [INK.fails, 'doubted, or resting on a doubt']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="What you trust">
          {TRUST_ITEMS.map((t) => (
            <ToggleButton key={t.id} pressed={!doubted.includes(t.id)} onPressedChange={(on) => setDoubted((d) => (on ? d.filter((x) => x !== t.id) : [...d, t.id]))}>
              {t.title}
            </ToggleButton>
          ))}
          {doubted.length > 0 && <ActionButton onClick={() => setDoubted([])}>Trust everything again</ActionButton>}
        </div>
        <DemoStat value={`${standing.length} of ${ROUTES.length}`} label="routes to the theorem still standing" alarming={standing.length === 0} />
        <DemoCallout tone={standing.length === ROUTES.length ? 'emerald' : standing.length ? 'amber' : 'rose'}>
          {doubted.length === 0
            ? 'Everything is trusted, and three routes lead to the theorem. Press something to doubt it.'
            : `${doubted.length === 1 ? TRUST_ITEMS.find((t) => t.id === doubted[0])!.detail : `You doubt ${doubted.length} things.`} ${standing.length ? `Without ${doubted.length === 1 ? 'that' : 'them'}, the theorem still follows from: ${standing.map((r) => r.title).join('; ')}.` : 'You have to doubt both human reading and something in each Lean route to get here.'}`}
        </DemoCallout>
        <DemoNote>
          Line counts are from Andrew Sutherland’s verification pages at MIT, read on {AS_OF}. The Lean proof of September 2026 follows the mathematics of the 1995 papers, so the first two routes are separate as checks and not as ideas.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
