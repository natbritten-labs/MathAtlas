import React from 'react';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { SlideAndMultiply } from '@/components/Fourier/Convolution/SlideAndMultiply';
import { BlurAndEcho } from '@/components/Fourier/Convolution/BlurAndEcho';
import { FastMultiplication } from '@/components/Fourier/Convolution/FastMultiplication';
import { exerciseDemo, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const slider = (name: string, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value } });
const stat = (label: RegExp) => {
  const labels = Array.from(document.querySelectorAll('div')).filter((d) => d.previousElementSibling && label.test(d.textContent ?? ''));
  labels.sort((a, b) => (a.textContent ?? '').length - (b.textContent ?? '').length);
  return labels[0].previousElementSibling?.textContent ?? '';
};

describe('Convolution demos', () => {
  it('slide and multiply: boxes make a triangle, no overlap gives zero, and it animates', () => {
    vi.useFakeTimers();
    const { container } = render(<SlideAndMultiply />);
    exerciseDemo(container);
    const f = screen.getByRole('radiogroup', { name: 'f' });
    const g = screen.getByRole('radiogroup', { name: 'g' });
    fireEvent.click(within(f).getByRole('radio', { name: 'Box' }));
    fireEvent.click(within(g).getByRole('radio', { name: 'Box' }));
    slider('shift t', 0.5);
    expect(container.textContent).toMatch(/triangle formula gives 0\.500/);
    expect(stat(/^\(f ∗ g\)\(0\.50\)$/)).toBe('0.500');
    slider('shift t', 2.5);
    expect(container.textContent).toMatch(/does not overlap/);
    fireEvent.click(within(f).getByRole('radio', { name: 'Two spikes' }));
    slider('shift t', 0.5);
    expect(container.textContent).toMatch(/echo/);
    fireEvent.click(screen.getByRole('button', { name: 'Slide' }));
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expectFinite(container);
  });

  it('blur and echo: the sliding sum and the FFT agree for every kernel', () => {
    const { container } = render(<BlurAndEcho />);
    exerciseDemo(container);
    for (const signal of ['Steps and spikes', 'Plucked string']) {
      fireEvent.click(screen.getByRole('radio', { name: signal }));
      for (const name of ['Box blur', 'Gaussian blur', 'Echo', 'Edge detector']) {
        fireEvent.click(screen.getByRole('radio', { name }));
        for (const v of [1, 60]) {
          slider(name === 'Echo' ? 'echo delay' : 'kernel width', v);
          expect(Number(stat(/largest gap, sliding sum vs FFT/)), `${signal} ${name} ${v}`).toBeLessThan(1e-10);
        }
      }
    }
    fireEvent.click(screen.getByRole('radio', { name: 'Echo' }));
    expect(container.textContent).toMatch(/Listen for the repeats/);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Original' }));
    expectFinite(container);
  });

  it('fast multiplication: exact against BigInt, rejects junk, multiplies polynomials', () => {
    const { container } = render(<FastMultiplication />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Big integers' }));
    const [a, b] = Array.from(container.querySelectorAll('textarea'));
    fireEvent.change(a, { target: { value: '12345678901234567890' } });
    fireEvent.change(b, { target: { value: '98765432109876543210' } });
    expect(container.textContent).toContain((BigInt('12345678901234567890') * BigInt('98765432109876543210')).toString());
    expect(stat(/checked against BigInt/)).toBe('exact');
    fireEvent.click(screen.getByRole('button', { name: 'Random 2,000-digit pair' }));
    expect(stat(/checked against BigInt/)).toBe('exact');
    expect(stat(/^digits$/)).toBe('2000 × 2000');
    fireEvent.change(a, { target: { value: '12x' } });
    expect(container.textContent).toMatch(/Type two whole numbers/);
    fireEvent.click(screen.getByRole('radio', { name: 'Polynomials' }));
    const [p, q] = Array.from(container.querySelectorAll('input:not([type="radio"])'));
    fireEvent.change(p, { target: { value: '1, 1' } });
    fireEvent.change(q, { target: { value: '1, -1' } });
    expect(container.textContent).toMatch(/p\(x\)·q\(x\) = 1 − x2/);
    fireEvent.change(q, { target: { value: 'nonsense' } });
    expect(container.textContent).toMatch(/Type coefficients/);
    expectFinite(container);
  });
});
