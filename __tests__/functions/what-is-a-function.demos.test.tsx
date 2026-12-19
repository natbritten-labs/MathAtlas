import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FourViews } from '@/components/Functions/WhatIsAFunction/FourViews';
import { HiddenRule } from '@/components/Functions/WhatIsAFunction/HiddenRule';
import { VerticalLine } from '@/components/Functions/WhatIsAFunction/VerticalLine';
import { DomainAndRange } from '@/components/Functions/WhatIsAFunction/DomainAndRange';
import { readFormula } from '@/lib/functions/formula';
import { checkGuess, HIDDEN_RULES, hiddenRule } from '@/lib/functions/rules';
import { exerciseComponent, expectFinite } from '../proofs/driveDemo';

afterEach(cleanup);
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('What Is a Function? demos', () => {
  it('survive every control', () => {
    for (const Demo of [FourViews, HiddenRule, VerticalLine, DomainAndRange]) exerciseComponent(Demo);
  });

  it('four views: moves the input with the keyboard and reports missing outputs', () => {
    const { container } = render(<FourViews />);
    expect(container.textContent).toMatch(/The input 3 gives 7/);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Input x' }), { key: 'ArrowLeft' });
    expect(container.textContent).toMatch(/The input 2\.75 gives 5\.563/);
    type(/The rule/, '1/(x - 2.75)');
    expect(container.textContent).toMatch(/no answer for 2\.75/);
    type(/The rule/, '1/(x -');
    expect(container.textContent).toMatch(/Still showing 1\/\(x − 2\.75\)/);
    expectFinite(container);
  });

  it('sealed machine: accepts any formula equal to the rule, and rejects lucky guesses', () => {
    for (const [i, { src }] of HIDDEN_RULES.entries()) expect(checkGuess(hiddenRule(i), readFormula(src).f!, [1, 2]).everywhere).toBe(true);
    expect(checkGuess((x) => x * x, (x) => x, [0, 1])).toEqual({ misses: [], everywhere: false });
    const { container } = render(<HiddenRule />);
    type('Your rule', 'x + 1');
    expect(container.textContent).toMatch(/matches every number you have fed in so far, but/);
    fireEvent.click(screen.getByRole('button', { name: 'Feed it in' }));
    expect(container.textContent).toMatch(/For 1 the machine gives 3 and your rule gives 2/);
    type('Your rule', '(4x + 2)/2');
    expect(container.textContent).toMatch(/agrees with the machine everywhere/);
  });

  it('vertical line: a circle fails and a hill passes', () => {
    const { container } = render(<VerticalLine />);
    expect(container.textContent).toMatch(/meets the curve 2 times.*not the graph of a function/);
    fireEvent.click(screen.getByRole('radio', { name: 'Hill' }));
    expect(container.textContent).toMatch(/it is the graph of a function/);
    fireEvent.click(screen.getByRole('radio', { name: 'Draw your own' }));
    expect(container.textContent).toMatch(/Draw a curve/);
  });

  it('domain and range of the presets', () => {
    const { container } = render(<DomainAndRange />);
    expect(container.textContent).toMatch(/from −3 to 3\. Its outputs on this chart lie between 0 and 3/);
    const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
    press('1/(x - 2)');
    expect(container.textContent).toMatch(/Every input works except 2\./);
    press('x^2 - 4');
    expect(container.textContent).toMatch(/Every input on this chart has an output\. Its outputs on this chart lie between −4 and 60/);
    press('x + 1/x');
    expect(container.textContent).toMatch(/Every input works except 0\..*skip everything between −2 and 2/);
    press('(x^2 - 1)/(x - 1)');
    expect(container.textContent).toMatch(/except 1\./);
    press('sqrt(x^2 - 4)');
    expect(container.textContent).toMatch(/from the left edge of the chart to −2, and from 2 to the right edge/);
    type('Formula', 'sqrt(-1 - x^2)');
    expect(container.textContent).toMatch(/no value for any input/);
  });
});
