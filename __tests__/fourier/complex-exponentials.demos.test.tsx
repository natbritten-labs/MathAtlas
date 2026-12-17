import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { EulerSeries } from '@/components/Fourier/ComplexExponentials/EulerSeries';
import { Phasors } from '@/components/Fourier/ComplexExponentials/Phasors';
import { WindingMachine } from '@/components/Fourier/ComplexExponentials/WindingMachine';
import { exerciseDemo, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(cleanup);

describe('Complex Exponentials demos survive every control', () => {
  it('Euler series: grows, then converges; θ = π lands on −1', () => {
    const { container } = render(<EulerSeries />);
    exerciseDemo(container);
    fireEvent.change(screen.getByRole('slider', { name: 'angle θ' }), { target: { value: 6.28 } });
    fireEvent.change(screen.getByRole('slider', { name: 'number of terms' }), { target: { value: 4 } });
    expect(screen.getByText(/The terms are still growing/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'θ = π' }));
    expect(screen.getByText(/e\^\(iπ\) \+ 1 = 0|At θ = π the spiral ends at −1/)).toBeTruthy();
    expectFinite(container);
  });

  it('phasors: one arrow and two, at zero amplitude and zero frequency', () => {
    const { container } = render(<Phasors />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: /One arrow/ }));
    fireEvent.change(screen.getByRole('slider', { name: 'angular frequency ω' }), { target: { value: 0 } });
    expect(screen.getByText(/the arrow stands still/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /two arrows/ }));
    expect(screen.getByText(/negative frequencies/)).toBeTruthy();
    fireEvent.change(screen.getByRole('slider', { name: 'amplitude A' }), { target: { value: 0 } });
    expectFinite(container);
  });

  it('winding machine: the centre leaves the origin only at the signal’s frequencies', () => {
    const { container } = render(<WindingMachine />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: '2 Hz + 3 Hz' }));
    fireEvent.change(screen.getByRole('slider', { name: 'length of signal T' }), { target: { value: 4 } });
    fireEvent.change(screen.getByRole('slider', { name: 'winding frequency ν' }), { target: { value: 3 } });
    expect(screen.getByText(/ν matches the 3.0 Hz component/)).toBeTruthy();
    fireEvent.change(screen.getByRole('slider', { name: 'winding frequency ν' }), { target: { value: 4.5 } });
    expect(screen.getByText(/There is no 4.50 Hz in this signal/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Offset + 1.5 Hz' }));
    fireEvent.change(screen.getByRole('slider', { name: 'winding frequency ν' }), { target: { value: 0 } });
    expect(screen.getByText(/the constant term/)).toBeTruthy();
    expectFinite(container);
  });

  it('winding machine: a near miss on a long signal is not called a match', () => {
    render(<WindingMachine />);
    fireEvent.click(screen.getByRole('radio', { name: '2 Hz' }));
    fireEvent.change(screen.getByRole('slider', { name: 'length of signal T' }), { target: { value: 8 } });
    fireEvent.change(screen.getByRole('slider', { name: 'winding frequency ν' }), { target: { value: 2.04 } });
    expect(screen.queryByText(/half the component’s amplitude/)).toBeNull();
    fireEvent.change(screen.getByRole('slider', { name: 'winding frequency ν' }), { target: { value: 2 } });
    expect(screen.getByText(/close to half the component’s amplitude/)).toBeTruthy();
  });

  it('Euler series: one term is just the 1', () => {
    render(<EulerSeries />);
    fireEvent.change(screen.getByRole('slider', { name: 'number of terms' }), { target: { value: 1 } });
    expect(screen.getByText(/One term so far/)).toBeTruthy();
  });
});
