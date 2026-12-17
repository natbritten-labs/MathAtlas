import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FilterLab } from '@/components/Fourier/Filtering/FilterLab';
import { FilterDesign } from '@/components/Fourier/Filtering/FilterDesign';
import { Denoise } from '@/components/Fourier/Filtering/Denoise';
import { Equaliser } from '@/components/Fourier/Filtering/Equaliser';
import { exerciseDemo, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(cleanup);

const slider = (name: string, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value } });
const stat = (label: RegExp) => {
  const labels = Array.from(document.querySelectorAll('div')).filter((d) => d.previousElementSibling && label.test(d.textContent ?? ''));
  labels.sort((a, b) => (a.textContent ?? '').length - (b.textContent ?? '').length);
  return Number((labels[0].previousElementSibling?.textContent ?? '').replace('−', '-').replace(/[^0-9.\-+e]/g, ''));
};

describe('Filtering demos', () => {
  it('filter lab: every filter, sound and cutoff, and both sounds play', () => {
    const { container } = render(<FilterLab />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Low-pass' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Voice “ah”' }));
    slider('cutoff frequency', Math.log10(200));
    expect(container.textContent).toMatch(/muffled hum/);
    fireEvent.click(screen.getByRole('radio', { name: 'High-pass' }));
    fireEvent.click(screen.getByRole('radio', { name: 'A major chord' }));
    expect(container.textContent).toMatch(/missing fundamental/);
    fireEvent.click(screen.getByRole('radio', { name: 'Band-pass' }));
    expect(stat(/energy kept/)).toBeGreaterThanOrEqual(0);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Original' }));
    expectFinite(container);
  });

  it('filter design: truncation rings and leaks; a short Hann filter does neither', () => {
    const { container } = render(<FilterDesign />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Rectangular (plain truncation)' }));
    slider('number of taps', 201);
    expect(stat(/overshoot on a jump/)).toBeGreaterThan(7);
    expect(stat(/loudest leak/)).toBeGreaterThan(-25);
    expect(container.textContent).toMatch(/Gibbs overshoot/);
    fireEvent.click(screen.getByRole('radio', { name: 'Hann' }));
    expect(container.textContent).toMatch(/still rings/);
    slider('number of taps', 21);
    expect(stat(/overshoot on a jump/)).toBeLessThan(1);
    expect(container.textContent).toMatch(/barely overshoots/);
  });

  it('denoise: spectral gating raises the SNR; too much low-pass hurts', () => {
    const { container } = render(<Denoise />);
    exerciseDemo(container);
    slider('noise level', 0.5);
    fireEvent.click(screen.getByRole('radio', { name: 'Spectral gate' }));
    slider('filter setting', 0.4);
    expect(stat(/^improvement$/)).toBeGreaterThan(10);
    fireEvent.click(screen.getByRole('radio', { name: 'Low-pass' }));
    slider('filter setting', 0);
    expect(container.textContent).toMatch(/upper harmonics/);
    slider('noise level', 0);
    expect(container.textContent).toMatch(/No noise at all/);
    // Zero noise: the SNR is shown as infinite and the improvement as undefined, never −∞ or NaN.
    expect(container.textContent).toMatch(/∞ dB/);
    expect(container.textContent).not.toMatch(/NaN|−?Infinity/);
    fireEvent.click(screen.getByRole('radio', { name: 'No filter' }));
    expect(container.textContent).toMatch(/infinite\. Add some noise/);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expectFinite(container);
  });

  it('equaliser: presets reshape the energy, flat changes nothing', () => {
    const { container } = render(<Equaliser />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('button', { name: 'Flat' }));
    expect(container.textContent).toMatch(/unchanged/);
    const flatBass = stat(/energy in the bass/);
    fireEvent.click(screen.getByRole('button', { name: 'Bass boost' }));
    expect(stat(/energy in the bass/)).toBeGreaterThan(flatBass);
    fireEvent.click(screen.getByRole('button', { name: 'Telephone' }));
    expect(container.textContent).toMatch(/telephone line/);
    fireEvent.click(screen.getByRole('button', { name: 'Play on a loop' }));
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expectFinite(container);
  });
});
