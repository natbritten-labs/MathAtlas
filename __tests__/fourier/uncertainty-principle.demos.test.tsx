import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SqueezePulse } from '@/components/Fourier/Uncertainty/SqueezePulse';
import { BeatTheBound } from '@/components/Fourier/Uncertainty/BeatTheBound';
import { SpectrogramTradeoff } from '@/components/Fourier/Uncertainty/SpectrogramTradeoff';
import { exerciseDemo, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(cleanup);

const slider = (name: string, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value } });
/** The value of the DemoStat whose label (which may contain sub/superscripts) matches. */
const stat = (label: RegExp) => {
  const labels = Array.from(document.querySelectorAll('div')).filter((d) => d.previousElementSibling && label.test(d.textContent ?? ''));
  labels.sort((a, b) => (a.textContent ?? '').length - (b.textContent ?? '').length);
  return Number(labels[0].previousElementSibling?.textContent?.replace('−', '-'));
};

describe('The Uncertainty Principle demos', () => {
  it('squeeze a pulse: the Gaussian sits at 1/2 at every width, others above', () => {
    const { container } = render(<SqueezePulse />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Gaussian' }));
    for (const v of [-0.3, 0.5, 1.6]) {
      slider('width', v);
      expect(stat(/σₜ·σω, measured/)).toBeCloseTo(0.5, 3);
    }
    for (const name of ['Raised cosine', 'Triangle', 'Two-sided exponential', 'Chirped Gaussian']) {
      fireEvent.click(screen.getByRole('radio', { name }));
      if (name === 'Chirped Gaussian') {
        const beta = screen.getByRole('slider', { name: 'chirp rate β' }) as HTMLInputElement;
        fireEvent.change(beta, { target: { value: beta.max } });
      }
      expect(stat(/σₜ·σω, measured/), name).toBeGreaterThan(0.5);
      expect(Math.abs(stat(/σₜ·σω, measured/) - stat(/σₜ·σω, exact/)), name).toBeLessThan(0.01);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Play as a tone burst' }));
    expectFinite(container);
  });

  it('beat the bound: drawings never go below 1/2, clearing is handled', () => {
    const { container } = render(<BeatTheBound />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(container.textContent).toMatch(/Draw something/);
    const svg = container.querySelector('svg[aria-label="Draw a pulse here"]')!;
    fireEvent.pointerDown(svg, { clientX: 0, clientY: 0, pointerId: 1 });
    fireEvent.pointerMove(svg, { clientX: 400, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(svg, { clientX: 1, clientY: 1, pointerId: 1 });
    fireEvent.pointerUp(svg, { pointerId: 1 });
    expectFinite(container);
    fireEvent.click(screen.getByRole('button', { name: 'Gaussian' }));
    expect(stat(/σₜ·σω \(at least 0.5\)/)).toBeGreaterThanOrEqual(0.5);
    expect(container.textContent).toMatch(/as close to 1\/2/);
    fireEvent.click(screen.getByRole('button', { name: 'Two bumps' }));
    expect(stat(/σₜ·σω \(at least 0.5\)/)).toBeGreaterThan(1);
  });

  it('the spectrogram: short windows split the clicks, long ones the tones', () => {
    const { container } = render(<SpectrogramTradeoff />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Two close tones, two quick clicks' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Hann' }));
    slider('window length', 7);
    expect(container.textContent).toMatch(/two thin vertical lines/);
    slider('window length', 12);
    expect(container.textContent).toMatch(/two lines/);
    fireEvent.click(screen.getByRole('button', { name: 'Play the sound' }));
    expectFinite(container);
  });
});
