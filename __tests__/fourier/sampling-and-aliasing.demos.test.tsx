import React from 'react';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AliasingHeard } from '@/components/Fourier/Sampling/AliasingHeard';
import { WagonWheel } from '@/components/Fourier/Sampling/WagonWheel';
import { SincReconstruction } from '@/components/Fourier/Sampling/SincReconstruction';
import { ZeroPadding } from '@/components/Fourier/Sampling/ZeroPadding';
import { exerciseComponent, exerciseDemo, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const slider = (name: string, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value } });

describe('Sampling and Aliasing demos', () => {
  it('aliasing: folds, measures the alias and plays both sounds', () => {
    exerciseComponent(AliasingHeard);
    const { container } = render(<AliasingHeard />);
    slider('sampling rate fₛ', 4000);
    slider('tone frequency', 3100);
    expect(container.textContent).toMatch(/above the Nyquist frequency of 2000 Hz/);
    expect(container.textContent).toMatch(/900 Hz/);
    slider('tone frequency', 1200);
    expect(container.textContent).toMatch(/below the Nyquist frequency/);
    slider('tone frequency', 4000);
    expect(container.textContent).toMatch(/0 Hz/);
    expect(container.textContent).toMatch(/silent/);
    // Exactly at the Nyquist frequency, and folded onto it, every sample of the sine is zero.
    for (const f of [2000, 6000]) {
      slider('tone frequency', f);
      expect(container.textContent).toMatch(/samples are all zero and the reconstruction is silent/);
      expect(container.textContent).not.toMatch(/\d Hz\s*measured in the reconstruction/);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    fireEvent.click(screen.getByRole('radio', { name: 'The tone itself' }));
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mute sound' }));
    expectFinite(container);
  });

  it('the wagon wheel stands still, runs backwards and animates', () => {
    vi.useFakeTimers();
    const { container } = render(<WagonWheel />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: '24 fps' }));
    slider('spokes', 6);
    slider('wheel speed', 4);
    expect(container.textContent).toMatch(/stands still/);
    slider('wheel speed', 3.5);
    expect(container.textContent).toMatch(/backwards/);
    slider('wheel speed', 1);
    expect(container.textContent).toMatch(/keeps up/);
    slider('wheel speed', 0);
    expect(container.textContent).toMatch(/not turning/);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expectFinite(container);
  });

  it('sinc reconstruction: exact above the Nyquist rate, wrong below it', () => {
    const { container } = render(<SincReconstruction />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Band-limited (top 2.5 Hz)' }));
    slider('sampling rate', 8);
    slider('terms on each side', 150);
    expect(container.textContent).toMatch(/rebuilds the signal between the samples/);
    slider('sampling rate', 4);
    expect(container.textContent).toMatch(/aliases/);
    fireEvent.click(screen.getByRole('radio', { name: 'Triangle wave' }));
    expect(container.textContent).toMatch(/never ends/);
  });

  it('zero-padding never splits the peaks; a longer recording does', () => {
    const { container } = render(<ZeroPadding />);
    exerciseDemo(container);
    slider('gap between the tones', 5);
    slider('recording length', 6);
    fireEvent.click(screen.getByRole('radio', { name: '× 64' }));
    expect(container.textContent).toMatch(/zeros add no information/);
    slider('recording length', 7);
    expect(container.textContent).toMatch(/artefact/);
    slider('recording length', 11);
    expect(container.textContent).toMatch(/peaks have split/);
    expectFinite(container);
  });
});
