import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GibbsOvershoot } from '@/components/Fourier/ConvergenceGibbs/GibbsOvershoot';
import { Kernels } from '@/components/Fourier/ConvergenceGibbs/Kernels';
import { ParsevalBasel } from '@/components/Fourier/ConvergenceGibbs/ParsevalBasel';
import { exerciseDemo, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(cleanup);

describe('Convergence and Gibbs demos survive every control', () => {
  it('overshoot: stays near 9% at 401 terms, vanishes for Fejér means', () => {
    const { container } = render(<GibbsOvershoot />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: /Partial sums/ }));
    fireEvent.change(screen.getByRole('slider', { name: /terms N/ }), { target: { value: 401 } });
    expect(screen.getByText(/an overshoot of 8\.9\d% of the jump/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /Fejér means/ }));
    expect(screen.getByText(/without overshooting/)).toBeTruthy();
    expectFinite(container);
  });

  it('kernels: negative lobes, unit area and N = 0', () => {
    const { container } = render(<Kernels />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Fejér' }));
    fireEvent.change(screen.getByRole('slider', { name: 'N' }), { target: { value: 12 } });
    expect(screen.getByText(/Its total area is 1\.0000, always 1/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Dirichlet' }));
    expect(screen.getByText(/negative lobes/)).toBeTruthy();
    fireEvent.change(screen.getByRole('slider', { name: 'N' }), { target: { value: 0 } });
    expect(screen.getByText(/both kernels are the constant 1/)).toBeTruthy();
    expectFinite(container);
  });

  it('Parseval: π²/6 from the square wave and π⁴/90 from the triangle', () => {
    const { container } = render(<ParsevalBasel />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Square wave' }));
    fireEvent.change(screen.getByRole('slider', { name: 'number of terms N' }), { target: { value: 4 } });
    expect(screen.getByText(/agrees with π²\/6 = 1\.64493407 to 4 significant figures/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Triangle' }));
    expect(screen.getByText(/π⁴\/90 = 1\.08232323/)).toBeTruthy();
    fireEvent.change(screen.getByRole('slider', { name: 'number of terms N' }), { target: { value: 0 } });
    expect(screen.getByText(/After 1 term/)).toBeTruthy();
    expectFinite(container);
  });
});
