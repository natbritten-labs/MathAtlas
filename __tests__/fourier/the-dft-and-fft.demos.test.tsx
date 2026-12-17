import React from 'react';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DftMatrix } from '@/components/Fourier/DftAndFft/DftMatrix';
import { ButterflySteps } from '@/components/Fourier/DftAndFft/ButterflySteps';
import { TimingRace } from '@/components/Fourier/DftAndFft/TimingRace';
import { exerciseComponent, exerciseDemo, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('The DFT and the FFT demos', () => {
  it('the DFT matrix survives every control and explains matching rows', () => {
    exerciseComponent(DftMatrix);
    const { container } = render(<DftMatrix />);
    fireEvent.change(screen.getByRole('slider', { name: 'row k' }), { target: { value: 2 } });
    expect(container.textContent).toMatch(/N\/2/);
    fireEvent.change(screen.getByRole('slider', { name: 'row k' }), { target: { value: 3 } });
    expect(container.textContent).toMatch(/closes up/);
    fireEvent.click(screen.getByRole('radio', { name: 'Impulse' }));
    expect(container.textContent).toMatch(/flat/);
    fireEvent.change(screen.getByRole('slider', { name: 'N, the number of samples' }), { target: { value: 2 } });
    expectFinite(container);
  });

  it('the butterfly runs to the end and matches the direct DFT', () => {
    const { container } = render(<ButterflySteps />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'N = 8' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start again' }));
    expect(container.textContent).toMatch(/only reorders/);
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'Next stage' }));
    expect(container.textContent).toMatch(/Done after log₂8 = 3 stages/);
    fireEvent.click(container.querySelector('svg circle')!);
    expectFinite(container);
    fireEvent.click(screen.getByRole('radio', { name: 'N = 16' }));
    expect(container.textContent).toMatch(/only reorders/);
  });

  it('the timing race runs in slices, finishes and can be stopped', () => {
    vi.useFakeTimers();
    const { container, unmount } = render(<TimingRace />);
    expect(container.textContent).toMatch(/Press Start/);
    fireEvent.click(screen.getByRole('radio', { name: 'up to 1,024' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(container.textContent).toMatch(/Timing N =|faster/);
    for (let i = 0; i < 400 && !/faster/.test(container.textContent ?? ''); i++) {
      act(() => {
        vi.advanceTimersByTime(1);
      });
    }
    expect(container.textContent).toMatch(/faster/);
    expectFinite(container);
    fireEvent.click(screen.getByRole('button', { name: 'Run again' }));
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expectFinite(container);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    unmount();
  });

  it('the DFT matrix does not claim the even rows of a square wave vanish for odd N', () => {
    render(<DftMatrix />);
    fireEvent.click(screen.getByRole('radio', { name: 'Square' }));
    fireEvent.change(screen.getByRole('slider', { name: 'N, the number of samples' }), { target: { value: 5 } });
    fireEvent.change(screen.getByRole('slider', { name: 'row k' }), { target: { value: 2 } });
    expect(screen.queryByText(/X\[2\] = 0/)).toBeNull();
    expect(screen.getByText(/With an odd N/)).toBeTruthy();
    fireEvent.change(screen.getByRole('slider', { name: 'N, the number of samples' }), { target: { value: 6 } });
    expect(screen.getByText(/X\[2\] = 0/)).toBeTruthy();
  });
});
