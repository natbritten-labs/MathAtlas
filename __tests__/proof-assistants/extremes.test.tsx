import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CheckAProof } from '@/components/ProofAssistants/Formal/CheckAProof';
import { RulesLightUp } from '@/components/ProofAssistants/Kernel/RulesLightUp';
import { MilnersDoor } from '@/components/ProofAssistants/Kernel/MilnersDoor';
import { NeverEnds } from '@/components/ProofAssistants/Cheat/NeverEnds';
import { TeachIt } from '@/components/ProofAssistants/Search/TeachIt';
import { NumberBoard } from '@/components/ProofAssistants/Tactics/NumberBoard';
import { WhenASecondHelps } from '@/components/ProofAssistants/Wrong/WhenASecondHelps';

afterEach(cleanup);
const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const slide = (label: string, value: number) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });

describe('demos at their extremes', () => {
  it('survives any text in the proof editor', () => {
    render(<CheckAProof />);
    const box = screen.getByLabelText(/^Proof text/);
    for (const text of ['', ' ', '\n\n', 'theorem', '((((', 'theorem x : := y', '∀', 'def f : Nat := f', '💥', `theorem deep : ${'¬'.repeat(4000)}True := sorry`, 'theorem big : 999999999 = 999999999 := Eq.refl', 'theorem __proto__ : 1 = 1 := Eq.refl', 'def constructor : Nat := 0', 'axiom a : 0 = 1\naxiom a : 0 = 1', '-- only a comment']) {
      fireEvent.change(box, { target: { value: text } });
      expect(page().length, text.slice(0, 20)).toBeGreaterThan(100);
    }
  });

  it('ends every run of the rules with a verdict', () => {
    render(<RulesLightUp />);
    for (const [label, words] of [['Swap an “and”', 'swap is accepted'], ['2 + 2 = 4', 'four is accepted'], ['A new type', 'Tree is accepted'], ['A wrong proof', 'refused by the kernel'], ['A proof that cites itself', 'refused by the kernel']]) {
      pick(label);
      press('To the end');
      expect(page(), label).toContain(words);
    }
  });

  it('keeps the shelf of theorems within its limit and the door shut', () => {
    render(<MilnersDoor />);
    press(/^Forge/);
    expect(page()).toContain('The door stays shut');
    for (let i = 0; i < 12; i++) press(/^Assume/);
    expect(page()).toContain('The shelf is full at 12');
    press('Clear the shelf');
    expect(page()).toContain('Everything starts with “assume”');
    press(/^Assume/);
    expect(page()).not.toContain('fails in some case');
  });

  it('never finishes the paradox, and always finishes the sum', () => {
    render(<NeverEnds />);
    press('To the end');
    expect(page()).toContain('stopped at the step limit');
    pick(/An honest term/);
    press('To the end');
    expect(page()).toContain('It ends after');
  });

  it('explains itself with no mistakes, and with one checker', () => {
    render(<WhenASecondHelps />);
    slide('Chance that one checker is fooled by a mistake of its own', 0);
    expect(page()).toContain('What is left is the 4% they share');
    slide('Chance of a mistake shared by all', 0);
    expect(page()).toContain('Then one is enough');
    slide('Checkers', 1);
    expect(page()).toContain('shown to 1 checker');
  });

  it('teaches with nothing and with everything', () => {
    render(<TeachIt />);
    press('None');
    expect(page()).toContain('Without examples');
    press('All of them');
    expect(page()).toContain('keep some problems back');
  });

  it('takes a goal of the reader’s own, or says why not', () => {
    render(<NumberBoard />);
    pick('Your own');
    expect(page()).not.toContain('undefined');
  });
});
