import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { exceptions } from '@/lib/goldbach/exceptions';
import { ExceptionsYouCanSee } from '@/components/Goldbach/Almost/ExceptionsYouCanSee';
import { PatternThatBroke } from '@/components/Goldbach/Belief/PatternThatBroke';
import { ClearTheWindow } from '@/components/Goldbach/Checking/ClearTheWindow';
import { MajorArcsLab } from '@/components/Goldbach/Circle/MajorArcsLab';
import { PeaksAtFractions } from '@/components/Goldbach/Circle/PeaksAtFractions';
import { PolynomialsModP } from '@/components/Goldbach/Cousins/PolynomialsModP';
import { HowManyDoYouNeed } from '@/components/Goldbach/Few/HowManyDoYouNeed';
import { BoundTheRest } from '@/components/Goldbach/Harder/BoundTheRest';
import { PairArches } from '@/components/Goldbach/Question/PairArches';
import { TwoOrThree } from '@/components/Goldbach/Question/TwoOrThree';
import { MultiplyTheFactors } from '@/components/Goldbach/Series/MultiplyTheFactors';
import { SlideTheRow } from '@/components/Goldbach/Splitting/SlideTheRow';
import { ClimbTheLadder } from '@/components/Goldbach/Three/ClimbTheLadder';

afterEach(cleanup);
const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const slide = (label: string, value: number) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });

describe('what the demos tell the reader', () => {
  it('counts the exceptions it shows', () => {
    expect(exceptions('prime-square', 100_000)).toHaveLength(21);
    render(<ExceptionsYouCanSee />);
    expect(page()).toContain('misses 21 numbers up to here, and the last is 21,679');
    slide('Look up to X', 10);
    expect(page()).toContain('more to come');
    pick('prime + twice a square');
    expect(page()).toContain('It looks perfect up to here');
  });

  it('names the wait at 98, and the numbers with a single split', () => {
    render(<PairArches />);
    press('98');
    expect(page()).toContain('19 + 79');
    slide('Even number', 4);
    expect(page()).toContain('a single split, 2 + 2');
  });

  it('says what a sum of three does and does not give', () => {
    render(<TwoOrThree />);
    expect(page()).toContain('some smaller even number splits');
  });

  it('keeps singular and plural straight', () => {
    render(<SlideTheRow />);
    slide('Shift, which is the sum', 4);
    expect(page()).toContain('1 match at 4');
    cleanup();
    render(<ClearTheWindow />);
    slide('Small primes used', 1);
    expect(page()).toContain('The prime 3 alone leaves');
    cleanup();
    render(<MultiplyTheFactors />);
    press('30,032');
    expect(page()).toContain('The only odd prime in 30,032 is 1,877. It multiplies');
  });

  it('tells a peak from a slope and from a cancelled peak', () => {
    render(<PeaksAtFractions />);
    slide('Your α', 0);
    expect(page()).toContain('every step points the same way');
    slide('Your α', 2500);
    expect(page()).toContain('There is no peak at 1/4');
  });

  it('does not praise arcs that cover the circle', () => {
    render(<MajorArcsLab />);
    pick('Primes to 1,000');
    slide('Major arcs at fractions with denominator up to', 40);
    expect(page()).toContain('so of course they give nearly everything');
    cleanup();
    render(<BoundTheRest />);
    slide('Number to split', 9);
    expect(page()).toContain('raise the number before you judge');
  });

  it('shows Pólya’s pattern holding, and then failing at Tanaka’s number', () => {
    render(<PatternThatBroke />);
    expect(page()).toContain('never rises above zero in this view');
    pick('A little further');
    expect(page()).toContain('At x = 906,150,257 the balance is +1');
  });

  it('admits when the ladder is stuck', () => {
    render(<ClimbTheLadder />);
    expect(page()).toContain('Stuck at');
    slide('Even numbers checked up to', 98);
    expect(page()).toContain('carry the check from 98 past 100,000');
  });

  it('explains the parity rule for polynomials mod 2', () => {
    render(<PolynomialsModP />);
    pick('mod 2');
    expect(page()).toContain('at T = 0 and at T = 1');
  });

  it('separates probable primes from proved ones', () => {
    render(<HowManyDoYouNeed />);
    expect(page()).not.toContain('probable primes');
    press(/10.*30.*1/);
    expect(page()).toContain('probable primes');
  });
});
