import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { PointCounter } from '@/components/Fermat/TwoWorlds/PointCounter';
import { EtaExpander } from '@/components/Fermat/TwoWorlds/EtaExpander';
import { BlindMatch } from '@/components/Fermat/TwoWorlds/BlindMatch';
import { FreyBuilder } from '@/components/Fermat/FreyCurve/FreyBuilder';
import { LevelStripper } from '@/components/Fermat/FreyCurve/LevelStripper';
import { HolesOfX0 } from '@/components/Fermat/FreyCurve/HolesOfX0';
import { SwitchPath } from '@/components/Fermat/Wiles/SwitchPath';
import { LiftingLadder } from '@/components/Fermat/Wiles/LiftingLadder';
import { ChainBreaker } from '@/components/Fermat/Wiles/ChainBreaker';
import { EulerSums } from '@/components/Fermat/Beyond/EulerSums';
import { ExponentSorter } from '@/components/Fermat/Beyond/ExponentSorter';
import { BealTester } from '@/components/Fermat/Beyond/BealTester';
import { ProofChecker } from '@/components/Fermat/Machine/ProofChecker';
import { StatementTester } from '@/components/Fermat/Machine/StatementTester';
import { TrustMap } from '@/components/Fermat/Machine/TrustMap';

afterEach(cleanup);
const text = () => document.body.textContent ?? '';

describe('Two Worlds demos', () => {
  it.each([
    ['PointCounter', PointCounter],
    ['EtaExpander', EtaExpander],
    ['BlindMatch', BlindMatch],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('the finished product agrees with the curve at every prime', () => {
    render(<EtaExpander />);
    fireEvent.click(screen.getByText('Multiply them all'));
    expect(text()).toContain('11 of 11');
  });

  it('matches a curve to its form, admits when there is none, and rejects a singular cubic', () => {
    render(<BlindMatch />);
    expect(text()).toContain('pick out the form of level 11');
    fireEvent.click(screen.getByText('x³ − 16x + 16'));
    expect(text()).toContain('the conductor is 37');
    for (const n of ['a', 'b', 'c']) fireEvent.change(screen.getByLabelText(n), { target: { value: '0' } });
    expect(text()).toContain('repeated root');
  });
});

describe('Frey Curve demos', () => {
  it.each([
    ['FreyBuilder', FreyBuilder],
    ['LevelStripper', LevelStripper],
    ['HolesOfX0', HolesOfX0],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('normalising 3 + 125 makes the curve semistable', () => {
    render(<FreyBuilder />);
    expect(text()).toContain('not semistable');
    fireEvent.click(screen.getByText('Put the even term second and fix the signs'));
    expect(text()).toContain('so the curve is semistable');
    fireEvent.change(screen.getByLabelText('A'), { target: { value: '4' } });
    expect(text()).toContain('share a factor');
  });

  it('the rearranging button switches off once it can do no more', () => {
    render(<FreyBuilder />);
    const button = () => screen.getByText('Put the even term second and fix the signs').closest('button')!;
    for (const preset of ['3 + 125', '1 + 80', '7 + 243', '1 + 4374']) {
      fireEvent.click(screen.getByText(preset));
      if (!button().disabled) fireEvent.click(button());
      expect(button().disabled, preset).toBe(true);
      expect(text()).not.toContain('Press the button');
    }
  });

  it('a supposed solution always strips to level 2, a real sum does not', () => {
    render(<LevelStripper />);
    for (const q of [3, 13, 19]) {
      fireEvent.click(screen.getByLabelText(`${q} divides abc`));
      expect(text()).toMatch(/→ 2(?!\d)/);
    }
    fireEvent.click(screen.getByText('32 + 211 = 3⁵'));
    expect(text()).toContain('→ 422');
  });
});

describe('Wiles demos', () => {
  it.each([
    ['SwitchPath', SwitchPath],
    ['LiftingLadder', LiftingLadder],
    ['ChainBreaker', ChainBreaker],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('sends each curve through the right door', () => {
    render(<SwitchPath />);
    expect(text()).toContain('The side door');
    fireEvent.click(screen.getByText('conductor 11'));
    expect(text()).toContain('The front door');
    fireEvent.click(screen.getByText('conductor 32'));
    expect(text()).toContain('outside the theorem of 1995');
    fireEvent.click(screen.getByText('conductor 50'));
    expect(text()).toContain('both the 3-torsion and the 5-torsion'.replace('both', 'Both'));
  });

  it('loses the doubles of conductor 33 as the modulus grows', () => {
    render(<LiftingLadder />);
    expect(text()).toContain('conductor 297, 11, 77, 99 and 121');
    fireEvent.change(screen.getByLabelText(/Power of 3/), { target: { value: '2' } });
    expect(text()).toContain('only the curve of conductor 297');
    fireEvent.change(screen.getByLabelText(/Power of 3/), { target: { value: '3' } });
    expect(text()).toContain('nothing else in the collection');
  });

  it('removing a link brings down what rests on it', () => {
    render(<ChainBreaker />);
    fireEvent.click(screen.getByText('Modularity'));
    expect(text()).toContain('3 of the 4 conclusions');
    fireEvent.click(screen.getByText('Restore all'));
    fireEvent.click(screen.getByText('Level 2 is empty'));
    expect(text()).toContain('1 of the 4 conclusions falls');
  });
});

describe('Beyond Fermat demos', () => {
  it.each([
    ['EulerSums', EulerSums],
    ['ExponentSorter', ExponentSorter],
    ['BealTester', BealTester],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('a published sum is exact, and a nudge breaks it', () => {
    render(<EulerSums />);
    expect(text()).toContain('exactly 0');
    fireEvent.click(screen.getByText('Raise the first term by 1'));
    expect(text()).not.toContain('exactly 0');
  });

  it('sorts exponents and lists solutions', () => {
    render(<ExponentSorter />);
    expect(text()).toContain('41/42');
    expect(text()).toContain('17³ + 2⁷ = 71²');
    fireEvent.click(screen.getByText('3, 6, 2'));
    expect(text()).toContain('The one solution is 1 + 8 = 9');
    fireEvent.click(screen.getByText('3, 3, 3'));
    expect(text()).toContain('no solutions in positive numbers');
  });

  it('judges six typed numbers and the recipe', () => {
    render(<BealTester />);
    expect(text()).toContain('share the factor 3');
    fireEvent.click(screen.getByText('2⁵ + 7² = 3⁴'));
    expect(text()).toContain('exponent below 3');
    fireEvent.click(screen.getByText('9³ + 10³ and 12³'));
    expect(text()).toContain('larger by 1.');
    fireEvent.change(screen.getByLabelText('A'), { target: { value: '' } });
    expect(text()).toContain('Fill in all six numbers');
    fireEvent.click(screen.getByText('Use the recipe'));
    expect(text()).toContain('The two sides are equal');
  });
});

describe('Checked by Machine demos', () => {
  it.each([
    ['ProofChecker', ProofChecker],
    ['StatementTester', StatementTester],
    ['TrustMap', TrustMap],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('accepts the chain, names a flaw, and copes with any text', () => {
    render(<ProofChecker />);
    expect(text()).toContain('relies on 4 cited theorems');
    fireEvent.click(screen.getByText('A skipped step'));
    expect(text()).toContain('Rejected at line 5');
    fireEvent.click(screen.getByText('Your own'));
    fireEvent.change(screen.getByLabelText(/Proof, one step/), { target: { value: 'assume A & B\nright 1\nleft 1\npair 2 3\ndischarge 1 4' } });
    expect(text()).toContain('Accepted');
    for (const value of ['', '((((', 'mp 1 1\n\n???']) fireEvent.change(screen.getByLabelText(/Proof, one step/), { target: { value } });
    fireEvent.change(screen.getByLabelText('Goal'), { target: { value: '(A' } });
    expect(text()).toContain('not a formula yet');
  });

  it('never presents the search as the proof', () => {
    render(<StatementTester />);
    expect(text()).toContain('zero is let in');
    fireEvent.click(screen.getByText('positive whole numbers'));
    expect(text()).toContain('What makes the statement true is the proof');
  });

  it('keeps the theorem until every route is doubted', () => {
    render(<TrustMap />);
    fireEvent.click(screen.getByText('The checking programs', { selector: 'button' }));
    expect(text()).toContain('1 of 3');
    fireEvent.click(screen.getByText('Human reading', { selector: 'button' }));
    expect(text()).toContain('nothing left to stand on');
  });
});
