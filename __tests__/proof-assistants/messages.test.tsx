import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CheatLab } from '@/components/ProofAssistants/Cheat/CheatLab';
import { WhatItRestsOn } from '@/components/ProofAssistants/Cheat/WhatItRestsOn';
import { QuestionAndAnswer } from '@/components/ProofAssistants/Million/QuestionAndAnswer';
import { WrongReward } from '@/components/ProofAssistants/Search/WrongReward';
import { AuditLab } from '@/components/ProofAssistants/Statement/AuditLab';
import { WhatPrimeMeans } from '@/components/ProofAssistants/Statement/WhatPrimeMeans';
import { LeftToBelieve } from '@/components/ProofAssistants/Trust/LeftToBelieve';
import { WhichLabel } from '@/components/ProofAssistants/Trust/WhichLabel';
import { TwoCheckers } from '@/components/ProofAssistants/Wrong/TwoCheckers';
import { STATUS_INFO } from '@/lib/great-problems/labels';
import { ATTACKS } from '@/lib/proof-assistants/duel';
import { ANSWERS } from '@/lib/proof-assistants/compare';
import { CHEATS } from '@/lib/proof-assistants/cheats';
import { labelFor, vouch } from '@/lib/proof-assistants/trust';

afterEach(cleanup);
const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('what the demos tell the reader', () => {
  it('stops each cheat with every safeguard on, and names what was let in without it', () => {
    render(<CheatLab />);
    press(/No type that eats itself/); // the one that starts switched off
    const button: Record<string, RegExp> = { order: /No name before/, positivity: /No type that eats/, universes: /No Type inside/, elimination: /No data out/ };
    for (const c of CHEATS) {
      pick(c.title);
      if (!c.guard) {
        expect(page(), c.id).toContain('rests on something assumed');
        continue;
      }
      expect(page(), c.id).toContain('Unharmed.');
      expect(page(), c.id).toContain(c.caught);
      press(button[c.guard]);
      expect(page(), c.id).toContain(c.through);
      expect(page().includes('0 = 1 has been proved'), c.id).toBe(c.id !== 'peek');
      press(button[c.guard]);
    }
  });

  it('turns the tower green once the gap is filled', () => {
    render(<WhatItRestsOn />);
    expect(page()).toContain('headline rests on sorry');
    const box = screen.getByLabelText(/^The file/) as HTMLTextAreaElement;
    type(/^The file/, box.value.replace('sorry', 'symm (zero_mul n)'));
    expect(page()).toContain('headline is proved from the rules alone');
  });

  it('gives a verdict on the two checkers that fits what they did', () => {
    render(<TwoCheckers />);
    for (let s = 0; s < 8; s++) {
      for (const a of ATTACKS) {
        pick(a.title);
        const wrong = page().split('Accepts it, wrongly').length - 1;
        const said = a.id === 'honest' ? 'Both say yes to an honest proof' : wrong === 2 ? (a.id === 'shared' ? 'one wrong answer' : 'one file that uses both') : wrong === 1 ? 'They disagree' : 'Neither is fooled';
        expect(page(), `${a.id} ${s}`).toContain(said);
        if (a.id === 'honest') expect(wrong).toBe(0);
      }
      press('Mistake in A');
      if (s % 2) press('Mistake in B');
      if (s % 4 === 3) press('Mistake in the rule book of both');
    }
  });

  it('does not call a true statement false because the search is short', () => {
    render(<AuditLab />);
    pick('Your own');
    type(/^Your statement/, '∀ n : Nat, ∃ p : Nat, p = n * n');
    expect(page()).toContain('a larger number may work');
    expect(page()).not.toContain('False. It breaks');
    type(/^Your statement/, '∀ n : Nat, n < 5');
    expect(page()).toContain('False. It breaks at n = 5.');
    type(/^Your statement/, '∀ n : Nat, n < 0 → prime n');
    expect(page()).toContain('it has said nothing');
    type(/^Your statement/, '∀ n : Nat, quick n');
    expect(page()).toContain('“quick” is not a property known here');
  });

  it('counts the statements that survive a wrong meaning', () => {
    render(<WhatPrimeMeans />);
    for (const name of ['the true primes', 'no number', 'only the number 5', 'every odd number', 'the square numbers', 'every number']) {
      pick(name);
      const alive = page().split('✓ still true').length - 1;
      if (name === 'the true primes') expect(alive).toBe(6);
      else expect(page(), name).toContain(alive === 1 ? 'one of the six statements is still true' : `${['none', 'one', 'two', 'three', 'four', 'five'][alive]} of the six statements are still true`);
    }
  });

  it('accepts only the honest answer', () => {
    render(<QuestionAndAnswer />);
    for (const a of ANSWERS) {
      pick(a.title);
      const marks = screen.getByRole('list', { name: 'Checks' }).textContent!;
      expect(marks.includes('✕'), a.id).toBe(a.id !== 'honest');
    }
  });

  it('pays nothing for the false lemma once the judge reads the axioms', () => {
    render(<WrongReward />);
    expect(page()).toContain('Both false statements have “proofs”');
    pick('Read the list of axioms as well');
    for (let i = 1; i <= 6; i++) {
      press(new RegExp(`^Round ${i}:`));
      expect(page()).toContain('proofs with the false lemma: 0');
    }
  });

  it('never runs out of things to believe', () => {
    render(<LeftToBelieve />);
    press('Do all of it');
    expect(page()).toContain('2 beliefs are left');
    pick('A proof on paper');
    press('Do all of it');
    expect(page()).toContain('One belief is left');
  });
});

describe('the label rule', () => {
  const base = { released: 'lean', shows: 'yes', rerun: 'nobody', compared: false, accepted: false } as const;
  it('gives the Lean label only for a named outsider who compared the statement', () => {
    for (const rerun of ['nobody', 'anonymous', 'named'] as const)
      for (const compared of [false, true]) expect(labelFor({ ...base, rerun, compared }).status).toBe(rerun === 'named' && compared ? 'lean' : 'claimed');
    expect(labelFor({ ...base, released: 'nothing', accepted: true }).status).toBe('open');
    expect(labelFor({ ...base, released: 'paper', rerun: 'named', compared: true }).status).toBe('claimed');
    expect(labelFor({ ...base, accepted: true }).status).toBe('proved');
    expect(labelFor({ ...base, accepted: true, shows: 'no' }).status).toBe('disproved');
  });
  it('uses the words of the page about great problems', () => {
    render(<WhichLabel />);
    for (const { label, meaning } of Object.values(STATUS_INFO)) {
      expect(page()).toContain(label);
      expect(page()).toContain(meaning);
    }
  });
  it('lets only a taller tower vouch, and believes no broken one', () => {
    for (let m = 1; m <= 6; m++) for (let n = 1; n <= 6; n++) {
      expect(vouch(m, n, false).can).toBe(m > n);
      expect(vouch(m, n, true).can).toBe('worthless');
    }
  });
});
