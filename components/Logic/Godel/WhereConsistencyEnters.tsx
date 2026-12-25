'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { race } from '@/lib/logic/godel';
import { Board, Caption, INK, Key, PixelSvg } from '../shared/kit';

const LAST = 23;
type Mark = 'proof' | 'refutation';

export function WhereConsistencyEnters() {
  const [kind, setKind] = useState<'godel' | 'rosser'>('godel');
  const [at, setAt] = useState<Record<Mark, number | null>>({ proof: 7, refutation: null });
  const [pen, setPen] = useState<Mark>('proof');
  const v = useMemo(() => race(kind, at), [kind, at]);
  const press = (i: number) => {
    const other: Mark = pen === 'proof' ? 'refutation' : 'proof';
    // One number codes one proof, so it cannot be both.
    setAt({ [pen]: at[pen] === i ? null : i, [other]: at[other] === i ? null : at[other] } as Record<Mark, number | null>);
  };
  return (
    <DemoFrame>
      <Board>
        <div className="rounded-lg p-3" style={{ background: 'rgba(253,224,71,0.08)' }}>
          <Caption>{kind === 'godel' ? 'Gödel’s sentence' : 'Rosser’s sentence'}</Caption>
          <p className="text-lg">{kind === 'godel' ? '“I have no proof.”' : '“For every proof of me there is a refutation of me with a smaller number.”'}</p>
        </div>
        <Caption>All numbers in order. Suppose, just to see what happens, that one of them is a proof of the sentence, or a refutation of it. Press a number.</Caption>
        <PixelSvg height={(w) => (w < 560 ? 4 : 2) * Math.min(64, w / (w < 560 ? 6 : 12)) + 8} label={`Proof: ${at.proof ?? 'none'}. Refutation: ${at.refutation ?? 'none'}.`}>
          {(w) => {
            const cols = w < 560 ? 6 : 12;
            const s = Math.min(64, w / cols);
            const x0 = (w - s * cols) / 2;
            return Array.from({ length: LAST + 1 }, (_, i) => {
              const what = at.proof === i ? 'proof' : at.refutation === i ? 'refutation' : null;
              const ink = what === 'proof' ? INK.yes : INK.no;
              const [x, y] = [x0 + (i % cols) * s, Math.floor(i / cols) * s + 2];
              return (
                <g key={i} role="button" tabIndex={0} aria-pressed={!!what} aria-label={`Number ${i}${what ? `, a ${what}` : ''}`} className="cursor-pointer focus:outline-none focus-visible:[outline:2px_solid_#fde047]" onClick={() => press(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(i); } }}>
                  <rect x={x + 2} y={y + 2} width={s - 4} height={s - 4} rx={8} fill={what ? ink : '#1b2436'} stroke={what ? ink : INK.faint} />
                  <text x={x + s / 2} y={y + s / 2 + (what ? -2 : 5)} textAnchor="middle" fontSize={15} fontWeight={700} fill={what ? INK.background : INK.dim}>{i}</text>
                  {what && <text x={x + s / 2} y={y + s / 2 + 16} textAnchor="middle" fontSize={18} fontWeight={700} fill={INK.background}>{what === 'proof' ? '✓' : '✕'}</text>}
                </g>
              );
            });
          }}
        </PixelSvg>
        <Key items={[[INK.yes, '✓ a proof of the sentence'], [INK.no, '✕ a refutation: a proof of its denial']]} />
        <div>
          <Caption>What follows, for a theory that can check codes of proofs</Caption>
          <ol className="mt-2 space-y-2">
            {v.steps.map((s, i) => (
              <li key={i} className="rounded-lg px-3 py-2 text-sm" style={{ background: s.tone === 'clash' ? 'rgba(251,113,133,0.18)' : INK.panel, borderLeft: `4px solid ${s.tone === 'clash' ? INK.bad : s.tone === 'inside' ? INK.violet : INK.slate}` }}>
                {s.tone === 'inside' && <span className="mr-1 text-xs font-semibold" style={{ color: INK.violet }}>inside the theory:</span>}{s.text}
              </li>
            ))}
          </ol>
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Sentence" value={kind} onValueChange={(k) => setKind(k as 'godel' | 'rosser')} options={[{ value: 'godel', label: 'Gödel’s sentence' }, { value: 'rosser', label: 'Rosser’s sentence' }]} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="What to place" value={pen} onValueChange={(p) => setPen(p as Mark)} options={[{ value: 'proof', label: 'Place a proof' }, { value: 'refutation', label: 'Place a refutation' }]} />
          <ActionButton onClick={() => setAt({ proof: null, refutation: null })}>Neither exists</ActionButton>
        </div>
        <DemoCallout tone={v.inconsistent ? 'rose' : v.omegaInconsistent ? 'rose' : 'emerald'}>
          {v.inconsistent ? <>So if the theory is consistent, this cannot happen. That is where consistency enters.</> : v.omegaInconsistent ? <>Here plain consistency is not enough to complain. Gödel assumed a little more, called ω-consistency, to rule this out. Switch to Rosser’s sentence and see how the gap closes.</> : <>This is the only case left for a {kind === 'godel' ? 'theory without such faults' : 'consistent theory'}. The sentence has no proof, and it {kind === 'godel' ? 'says exactly that. So it is true.' : 'speaks only about proofs of itself, of which there are none. So it is true.'}</>}
        </DemoCallout>
        <DemoNote>The numbers here are stand-ins. A real proof would have a code with a great many digits.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
