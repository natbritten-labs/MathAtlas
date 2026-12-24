'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { SCHEMES, ibanRemainder, inputProblem, repairCheck, schemeOf, type SchemeId } from '@/lib/codes/check-digits';
import { Board, Cells, Ink, Key, TextField } from '../shared/Kit';
import { INK } from '../shared/palette';

const isCheck = (id: SchemeId, i: number, n: number) => (id === 'iban' ? i === 2 || i === 3 : i === n - 1);

/** Type a number, see the sum that decides whether it is valid. */
export function NumberChecker() {
  const [id, setId] = useState<SchemeId>('isbn13');
  const [text, setText] = useState(schemeOf('isbn13').sample);
  const scheme = schemeOf(id);
  const clean = text.toUpperCase().replace(/[\s-]/g, '');
  const problem = inputProblem(scheme, clean);
  const work = problem ? null : scheme.working(clean);
  const ok = !problem && scheme.valid(clean);
  const fixed = problem ? null : repairCheck(scheme, clean);

  const slip = () => {
    // Raise the first digit that can be raised, away from the check itself.
    const at = Array.from(clean).findIndex((c, i) => i > 3 && /[0-8]/.test(c) && !isCheck(id, i, clean.length));
    const place = at < 0 ? 0 : at;
    setText(clean.slice(0, place) + String((Number(clean[place]) || 0) + 1) + clean.slice(place + 1));
  };
  const swap = () => {
    const at = Array.from(clean).findIndex((c, i) => i > 3 && i + 1 < clean.length && c !== clean[i + 1] && /\d/.test(c) && /\d/.test(clean[i + 1]));
    const place = at < 0 ? 0 : at;
    setText(clean.slice(0, place) + clean[place + 1] + clean[place] + clean.slice(place + 2));
  };
  const remainder = problem ? 0 : work ? work.remainder : ibanRemainder(clean);

  return (
    <DemoFrame>
      <Board>
        {problem ? (
          <p>{problem}.</p>
        ) : (
          <>
            <Cells
              label={`${scheme.name} number, character by character`}
              size={30}
              cells={Array.from(clean, (c, i) => ({
                text: c, colour: isCheck(id, i, clean.length) ? INK.check : INK.data, below: work ? work.terms[i] : undefined,
                label: `Place ${i + 1}: ${c}${work ? `, ${id === 'damm' ? 'the running value becomes' : 'adds'} ${work.terms[i]}` : ''}`,
              }))}
            />
            <p className="font-mono text-base">
              {id === 'damm' ? (
                <>The walk ends on {work!.remainder}. </>
              ) : work ? (
                <>
                  total {work.total} = {work.modulus} × {Math.floor(work.total / work.modulus)} + {work.remainder}.{' '}
                </>
              ) : (
                <>remainder on division by 97: {remainder}. </>
              )}
              <Ink c={ok ? INK.fixed : INK.hit}>{ok ? 'Valid' : 'Not valid'}</Ink>
            </p>
          </>
        )}
        <Key items={[[INK.data, 'your number'], [INK.check, id === 'iban' ? 'check digits' : 'check digit'], ...(work ? [[INK.dim, id === 'damm' ? 'below: the running value' : 'below: what each place adds'] as const] : [])]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Scheme" value={id} onValueChange={(v) => { setId(v); setText(schemeOf(v).sample); }} options={SCHEMES.map((s) => ({ value: s.id, label: s.name }))} />
        <TextField label={`${scheme.name}, used for ${scheme.where}`} value={text} onChange={setText} maxLength={48} />
        <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-foreground">
          Do not type a real card or account number, here or on any page that has no need of it. The samples are specimens. Nothing you type leaves this page.
        </p>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={slip} disabled={!!problem}>Get one digit wrong</ActionButton>
          <ActionButton onClick={swap} disabled={!!problem}>Swap two neighbours</ActionButton>
          <ActionButton onClick={() => fixed && setText(fixed)} disabled={!fixed || ok}>Recalculate the check</ActionButton>
          <ActionButton onClick={() => setText(scheme.sample)}>Back to the sample</ActionButton>
        </div>
        <DemoCallout tone={problem ? undefined : ok ? 'emerald' : 'rose'}>
          {problem
            ? 'Keep typing. The sum appears as soon as the number has the right length and characters.'
            : ok
              ? `This number passes. That means only that it obeys the rule: about 1 in ${id === 'isbn10' ? 11 : id === 'iban' ? 97 : 10} strings of characters typed at random would pass too, and passing does not mean that the ${id === 'isbn10' || id === 'isbn13' ? 'book' : 'account'} exists.`
              : `This number fails, so something was copied wrongly. The rule cannot say which character, because changing any one of several places could make the sum come right.${fixed ? ` If everything else is right, the check should be ${id === 'iban' ? fixed.slice(2, 4) : fixed.at(-1)}.` : ''}`}
        </DemoCallout>
        <DemoNote>{scheme.rule}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
