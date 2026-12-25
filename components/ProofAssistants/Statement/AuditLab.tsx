'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { AUDITS, CannotTest, type Case, PREDICATES, caseMap, test } from '@/lib/proof-assistants/evaluate';
import { SyntaxProblem, parseExpr } from '@/lib/proof-assistants/parser';
import { Board, Box, Code, Key, PixelSvg, TextField, plural, sentence } from '../shared/Kit';
import { INK } from '../shared/palette';

const COLOURS: Record<Case, string> = { holds: INK.good, idle: INK.faint, fails: INK.bad };
const reachOf = (bound: number) => 3 * bound + 12;
function examine(text: string, bound: number) {
  const world = { bound, reach: reachOf(bound), predicates: PREDICATES };
  try {
    const e = parseExpr(text);
    const found = test(e, world);
    const map = caseMap(e, world);
    const side = Array.from({ length: bound + 1 }, (_, i) => i);
    const cells = map && (map.names.length === 1 ? side.map((x) => map.at(x, 0)) : side.flatMap((y) => side.map((x) => map.at(x, y))));
    return { found, names: map?.names, cells, message: null };
  } catch (e) {
    if (e instanceof CannotTest || e instanceof SyntaxProblem) return { found: null, cells: null, names: undefined, message: e.message };
    throw e;
  }
}

export function AuditLab() {
  const [id, setId] = useState('infinite');
  const [version, setVersion] = useState(1);
  const [own, setOwn] = useState('∀ n : Nat, 1 < n → ∃ p : Nat, prime p ∧ p ∣ n');
  const [bound, setBound] = useState(16);
  const audit = AUDITS.find((a) => a.id === id);
  const text = audit ? audit.versions[version].text : own;
  const { found, cells, names, message } = useMemo(() => examine(text, bound), [text, bound]);
  const reach = reachOf(bound);
  const breaks = found?.breaks && Object.entries(found.breaks).map(([k, v]) => `${k} = ${v}`).join(', ');
  const empty = found?.ok && found.applied === 0;
  // A quantifier further in is only searched up to a limit, so a failure of the reader's own statement may be the limit's fault.
  const unsure = !audit && found?.ok === false && /[∀∃]/.test(text.replace(/^\s*∀/, ''));
  const verdict = !found ? sentence(message!)
    : unsure ? `No luck${breaks ? ` at ${breaks}` : ''}, searching up to ${reach}. It may be false, or a larger number may work.`
    : !found.ok ? (breaks ? `False. It breaks at ${breaks}.` : 'It fails in every case tried here.')
      : empty ? `The condition was not met in any of ${plural(found.tested, 'case')}. The statement is true so far, and it has said nothing.`
        : `It held in ${found.tested === 1 ? 'this test' : `all ${found.tested} cases tried`}${found.applied !== undefined && found.applied < found.tested ? `, and its condition was met in ${found.applied} of them` : ''}.`;
  return (
    <DemoFrame>
      <Board>
        {audit && <Box tone={INK.known} title="What people mean"><p className="text-sm">{audit.meant}</p></Box>}
        <Box tone={INK.type} title={audit ? 'What the file says' : 'Your statement'}><Code text={text} /></Box>
        {cells && names && (
          <div>
            <PixelSvg height={(w) => (names.length === 1 ? Math.min(44, w / cells.length + 18) : Math.min(w, 300))} label={`${cells.filter((c) => c === 'holds').length} cases hold, ${cells.filter((c) => c === 'idle').length} do not meet the condition, ${cells.filter((c) => c === 'fails').length} fail`}>
              {(w, h) => {
                const n = bound + 1;
                const s = names.length === 1 ? Math.min(w / n, 30) : (h - 18) / n;
                return (
                  <>
                    {cells.map((c, i) => <rect key={i} x={(i % n) * s + 1} y={Math.floor(i / n) * s + 1} width={s - 2} height={s - 2} rx={2} fill={COLOURS[c]} />)}
                    <text x={2} y={(names.length === 1 ? s : n * s) + 13} fontSize={11} fill={INK.dim}>{names[0]} from 0 to {bound}{names.length === 2 ? `, across. ${names[1]} from 0 to ${bound}, down` : ''}</text>
                  </>
                );
              }}
            </PixelSvg>
            <Key items={[[COLOURS.holds, 'holds'], [COLOURS.idle, 'the condition is not met, so nothing is claimed'], [COLOURS.fails, 'fails']]} />
          </div>
        )}
        <Box tone={!found ? INK.axiom : unsure ? INK.axiom : !found.ok ? INK.bad : empty ? INK.axiom : INK.good} title="Tested on small numbers"><p className="text-sm">{verdict}</p></Box>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Theorem" options={[...AUDITS.map((a) => ({ value: a.id, label: a.title })), { value: 'own', label: 'Your own' }]} value={id} onValueChange={(v) => { setId(v); setVersion(1); }} />
        {audit
          ? <OptionGroup aria-label="Version" options={audit.versions.map((_, i) => ({ value: i, label: `Version ${i + 1}` }))} value={version} onValueChange={setVersion} />
          : <TextField label="Your statement. You can use prime, even, odd, square, ∣ (divides), ∧, ∨, ¬, →, ∀, ∃" value={own} onChange={setOwn} maxLength={300} error={found ? null : message} />}
        <LabeledSlider label="Try numbers up to" value={bound} min={4} max={24} onValueChange={setBound} />
        <DemoCallout tone={!found || empty || unsure ? 'amber' : !found.ok ? 'rose' : undefined}>
          {audit ? audit.versions[version].reading : found ? (found.ok ? 'Passing a test on small numbers is no proof. But if the condition was never met, or the statement fails at once, you have learned something before trying to prove it.' : unsure ? 'A search with a limit cannot settle this. Raise the limit, or think about what a proof would need.' : 'A false statement is good news of a kind. You found out before anybody spent a year on proving it.') : 'Only statements about whole numbers can be tested here.'}
        </DemoCallout>
        <DemoNote>A checker would accept a proof of any true version, and say “accepted” in the same words. Numbers inside “there exists” are tried up to {reach}. These are tests. They can show that a statement is wrong, and never that it is right.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
