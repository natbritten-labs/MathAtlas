import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PrimeGame } from '@/components/CollatzConjecture/FractranAndUndecidability/PrimeGame';
import { FractranInterpreter } from '@/components/CollatzConjecture/FractranAndUndecidability/FractranInterpreter';
import { MapCensus } from '@/components/CollatzConjecture/FractranAndUndecidability/MapCensus';
import { driveSliders, exerciseComponent, expectFinite, pressButtons, typeIntoInputs } from '../proofs/driveDemo';

afterEach(cleanup);

const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

describe('FRACTRAN and Undecidability demos', () => {
  it('survives every control', () => {
    for (const Demo of [PrimeGame, FractranInterpreter]) exerciseComponent(Demo);
  });

  it('PRIMEGAME: one step at a time, then a run that finds 2, 3, 5, 7', async () => {
    const { container } = render(<PrimeGame />);
    expect(container.textContent).toMatch(/press Run/);
    pressButtons(container, /^One step$/, 19);
    expect(container.textContent).toMatch(/2 to the 2/);
    fireEvent.click(screen.getByRole('button', { name: 'Run' }));
    for (let i = 0; i < 100 && !/exactly the primes/.test(container.textContent ?? ''); i++) await wait(20);
    expect(container.textContent).toMatch(/exactly the primes, in order/);
    expect(container.textContent).not.toMatch(/2 to the [^.]*\b(4|6|8|9|10|12|14|15)\b,/);
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restart from 2' }));
    expect(container.textContent).toMatch(/press Run/);
    expectFinite(container);
  });

  it('interpreter: multiplication, addition, a program that never halts, and bad input', () => {
    const { container } = render(<FractranInterpreter />);
    expect(container.textContent).toMatch(/Halted after .* with n = 5⁴²/);
    fireEvent.click(screen.getByRole('button', { name: 'Addition' }));
    expect(container.textContent).toMatch(/n = 3⁹/);
    fireEvent.click(screen.getByRole('button', { name: 'Runs for ever' }));
    expect(container.textContent).toMatch(/Still running after 200,000 steps/);
    fireEvent.click(screen.getByRole('button', { name: 'PRIMEGAME' }));
    expect(container.textContent).toMatch(/Powers of 2 reached: 2 to the 2, 3, 5, 7/);
    fireEvent.change(screen.getByLabelText('Program'), { target: { value: '3/2, x' } });
    expect(container.textContent).toMatch(/is not a fraction/);
    fireEvent.change(screen.getByLabelText('Program'), { target: { value: Array.from({ length: 60 }, (_, i) => `${1000003 + 2 * i}/${999983 - 2 * i}`).join(', ') } });
    expectFinite(container);
    typeIntoInputs(container, ['', '2^999999', '7', '1/0']);
    expectFinite(container);
  });

  it('census: refutes some maps for certain and leaves others open', async () => {
    const { container } = render(<MapCensus />);
    for (let i = 0; i < 200 && /running/.test(container.textContent ?? ''); i++) await wait(20);
    expect(container.textContent).toMatch(/\(3n \+ 1\)\/2holds so farall 500 starts reach 1/);
    expect(container.textContent).toMatch(/\(7n \+ 1\)\/2undecided/);
    expect(container.textContent).toMatch(/\(5n \+ 1\)\/2fails5 falls into the cycle through 13/);
    expect(container.textContent).toMatch(/\(3n − 1\)\/2fails/);
    expect(container.textContent).toMatch(/Π⁰₂-complete/);
    driveSliders(container);
    expectFinite(container);
  });
});
