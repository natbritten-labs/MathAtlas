'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { ATTACKS, type Settings, runA, runB } from '@/lib/proof-assistants/duel';
import { Board, Box, Caption, Code, Panels, sentence } from '../shared/Kit';
import { INK } from '../shared/palette';

export function TwoCheckers() {
  const [id, setId] = useState('both');
  const [settings, setSettings] = useState<Settings>({ aSkips: true, bShort: true, sharedRule: false });
  const results = useMemo(() => ATTACKS.map((x) => ({ a: runA(x.files(), settings), b: runB(x.files(), settings) })), [settings]);
  const i = ATTACKS.findIndex((x) => x.id === id);
  const attack = ATTACKS[i];
  const { a, b } = results[i];
  const honest = id === 'honest';
  const flip = (k: keyof Settings) => setSettings({ ...settings, [k]: !settings[k] });
  const verdict = (ok: boolean, name: string, flaw: string | null, why?: string) => (
    <Box tone={ok === honest ? INK.good : ok ? INK.bad : INK.good} title={name}>
      <p className="text-sm font-semibold" style={{ color: ok ? (honest ? INK.good : INK.bad) : INK.good }}>{ok ? (honest ? '✓ Accepts it, rightly' : '✓ Accepts it, wrongly') : '✕ Refuses it'}</p>
      {why && <p className="mt-1 text-xs" style={{ color: INK.dim }}>{sentence(why)}</p>}
      <p className="mt-1 text-xs" style={{ color: flaw ? INK.axiom : INK.dim }}>{flaw ?? 'No planted mistake.'}</p>
    </Box>
  );
  return (
    <DemoFrame>
      <Board>
        <Box tone={INK.type} title={`The file: ${attack.title}`}>
          <Code text={attack.text} small />
          <p className="mt-2 text-xs" style={{ color: INK.dim }}>{attack.how}</p>
        </Box>
        <Panels>
          {verdict(a.ok, 'Checker A rewrites terms', settings.aSkips ? 'Its mistake: it skips arguments that the result does not mention.' : settings.sharedRule ? 'It follows the bad rule book.' : null, a.message)}
          {verdict(b, 'Checker B runs them as programs', settings.bShort ? 'Its mistake: it compares names by their last part only.' : settings.sharedRule ? 'It follows the bad rule book.' : null)}
        </Panels>
        <div>
          <Caption>All five files, with the checkers as they are now</Caption>
          <table className="mt-1 w-full text-xs">
            <thead><tr style={{ color: INK.dim }}><th className="text-left font-normal">File</th><th className="font-normal">A</th><th className="font-normal">B</th><th className="font-normal">Both needed</th></tr></thead>
            <tbody>
              {ATTACKS.map((x, j) => {
                const fair = x.id === 'honest';
                const mark = (ok: boolean) => <td className="py-1 text-center font-semibold" style={{ color: ok === fair ? INK.good : INK.bad }}>{ok ? 'yes' : 'no'}</td>;
                return (
                  <tr key={x.id} style={{ borderTop: `1px solid ${INK.faint}`, background: x.id === id ? INK.panel : undefined }}>
                    <td className="py-1">{x.title}</td>{mark(results[j].a.ok)}{mark(results[j].b)}{mark(results[j].a.ok && results[j].b)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="File" options={ATTACKS.map((x) => ({ value: x.id, label: x.title }))} value={id} onValueChange={setId} />
        <div role="group" aria-label="Mistakes" className="flex flex-wrap gap-2">
          <ToggleButton pressed={settings.aSkips} onPressedChange={() => flip('aSkips')}>Mistake in A</ToggleButton>
          <ToggleButton pressed={settings.bShort} onPressedChange={() => flip('bShort')}>Mistake in B</ToggleButton>
          <ToggleButton pressed={settings.sharedRule} onPressedChange={() => flip('sharedRule')}>Mistake in the rule book of both</ToggleButton>
        </div>
        <DemoCallout tone={honest ? 'emerald' : a.ok && b ? 'rose' : a.ok || b ? 'amber' : 'emerald'}>
          {honest ? 'Both say yes to an honest proof, whatever is wrong with them. That is why such mistakes can go unnoticed for years.'
            : a.ok && b ? (id === 'shared' ? 'Two programs, one rule book, one wrong answer. No number of checkers with the same rules will notice.' : 'Two different mistakes, and one file that uses both. Repair either checker and it fails.')
              : a.ok || b ? `They disagree, and that is worth a great deal. One of them must be wrong, and here it is ${a.ok ? 'A' : 'B'}.`
                : 'Neither is fooled.'}
        </DemoCallout>
        <DemoNote>We planted these mistakes in our own two checkers. They are not the mistakes that Lean had. What is copied from life is the pattern: in July 2026 one file got past two real kernels, by a different bug in each.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
