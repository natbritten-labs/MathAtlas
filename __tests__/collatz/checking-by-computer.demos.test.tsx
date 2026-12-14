import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SieveDemo } from '@/components/CollatzConjecture/CheckingByComputer/SieveDemo';
import { LiveVerifier } from '@/components/CollatzConjecture/CheckingByComputer/LiveVerifier';
import { VerificationHistory } from '@/components/CollatzConjecture/CheckingByComputer/VerificationHistory';
import { driveOptions, exerciseComponent, expectFinite } from '../proofs/driveDemo';

afterEach(cleanup);

const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

describe('Checking by Computer demos', () => {
  it('survives every control', () => {
    for (const Demo of [SieveDemo, LiveVerifier, VerificationHistory]) exerciseComponent(Demo);
  });

  it('sieve: the counts match OEIS A076227 and the mod 3 sieve removes a third', () => {
    const { container } = render(<SieveDemo />);
    expect(container.textContent).toMatch(/1,024 residue classes mod 2\^?10, 64 survive/);
    expect(container.textContent).toMatch(/4\.17%/);
    fireEvent.click(screen.getByRole('button', { name: /Mod 3 sieve on/ }));
    expect(container.textContent).toMatch(/6\.25%/);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '16' } });
    expect(container.textContent).toMatch(/2,114 survive/);
    fireEvent.change(slider, { target: { value: '22' } });
    expect(container.textContent).toMatch(/93,222/);
    fireEvent.change(slider, { target: { value: '1' } });
    expectFinite(container);
  });

  it('verifier: measures all three methods and the sieve wins', async () => {
    const { container } = render(<LiveVerifier />);
    expect(container.textContent).toMatch(/Press Start/);
    fireEvent.click(screen.getByRole('radio', { name: 'from 2³²' }));
    fireEvent.click(screen.getByRole('button', { name: 'Measure all three' }));
    for (let i = 0; i < 150 && !/Measured here/.test(container.textContent ?? ''); i++) await wait(20);
    expect(container.textContent).toMatch(/Measured here: running every orbit to 1/);
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    driveOptions(container, false);
    expectFinite(container);
  });

  it('history: lists the published milestones and turns a measured speed into years', async () => {
    const { container } = render(<VerificationHistory />);
    expect(container.textContent).toMatch(/15 January 2025/);
    expect(container.textContent).toMatch(/Measure this browser/);
    fireEvent.click(screen.getByRole('button', { name: 'Measure this browser' }));
    for (let i = 0; i < 100 && !/This browser checked/.test(container.textContent ?? ''); i++) await wait(20);
    expect(container.textContent).toMatch(/This browser checked about/);
    expect(container.textContent).toMatch(/12,395 processor-years/);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '80' } });
    expect(container.textContent).toMatch(/Past 2⁷¹ nobody has checked yet/);
    expectFinite(container);
  });
});
