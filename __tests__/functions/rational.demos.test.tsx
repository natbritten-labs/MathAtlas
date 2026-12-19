import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ZerosAndPoles } from '@/components/Functions/Rational/ZerosAndPoles';
import { NearThePole } from '@/components/Functions/Rational/NearThePole';
import { BoylesAir } from '@/components/Functions/Rational/BoylesAir';
import { approach, verdict } from '@/lib/functions/approach';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const slide = (name: string, value: number) => fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } });

describe('Rational Functions demos', () => {
  it('survive every control', () => {
    for (const Demo of [ZerosAndPoles, NearThePole, BoylesAir]) exerciseComponent(Demo);
  });

  it('a zero dragged on to a pole leaves a hole', () => {
    const { container } = render(<ZerosAndPoles />);
    expect(container.textContent).toMatch(/down on the left and up on the right\. Far from the middle the graph levels off towards 2/);
    const zero = container.querySelector('[data-handle="Zero 1"]')!;
    for (let i = 0; i < 6; i++) fireEvent.keyDown(zero, { key: 'ArrowRight' });
    expect(container.textContent).toMatch(/no pole left.*a factor cancels/);
    press('Slanting');
    expect(container.textContent).toMatch(/follows the line y = x − 1/);
    press('Double pole');
    expect(container.textContent).toMatch(/both sides run off upwards, because the factor is squared/);
  });

  it('tells a pole from a hole from a jump', () => {
    const { container } = render(<NearThePole />);
    slide('Steps, each ten times closer', 6);
    expect(container.textContent).toMatch(/left they run off downwards.*right they run off upwards/);
    press('(x^2 - 4)/(x - 2)');
    expect(container.textContent).toMatch(/settle near 4.*That is a hole/);
    press('|x|/x');
    slide('Close in on x =', 0);
    expect(container.textContent).toMatch(/settle near −1.*settle near 1\. .*no single number would join/);
  });

  it('verdicts on known behaviour', () => {
    const right = (f: (x: number) => number, a: number) => verdict(approach(f, a).map((r) => r.right));
    expect(right((x) => Math.sin(x) / x, 0)).toMatchObject({ kind: 'settles' });
    expect(right(Math.sqrt, 0)).toMatchObject({ kind: 'settles' });
    expect(right((x) => -1 / Math.sqrt(x), 0)).toEqual({ kind: 'grows', sign: -1 });
    expect(verdict(approach(Math.sqrt, 0).map((r) => r.left))).toEqual({ kind: 'empty' });
    expect(right((x) => Math.sin(1 / x), 0)).toEqual({ kind: 'unsettled' });
  });

  it('Boyle: the product stays within a few per cent', () => {
    const { container } = render(<BoylesAir />);
    press('Use the average of space × pressure');
    const miss = Number(/worst miss is ([\d.]+)%/.exec(container.textContent ?? '')?.[1]);
    expect(miss).toBeLessThan(2);
  });
});
