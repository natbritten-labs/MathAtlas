import React from 'react';
import { it, expect } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import { ExceptionHunt } from '@/components/DiophantineApproximation/Ineffective/ExceptionHunt';
import { TwoSolutions } from '@/components/DiophantineApproximation/Ineffective/TwoSolutions';
import { Certificates } from '@/components/DiophantineApproximation/Ineffective/Certificates';
import { ThueCurve } from '@/components/DiophantineApproximation/Thue/ThueCurve';
import { CertifiedSolver } from '@/components/DiophantineApproximation/Thue/CertifiedSolver';
import { ThueCone } from '@/components/DiophantineApproximation/Thue/ThueCone';
import { PowerNearMisses } from '@/components/DiophantineApproximation/Baker/PowerNearMisses';
import { BakerDavenport } from '@/components/DiophantineApproximation/Baker/BakerDavenport';
import { ClassNumberOne } from '@/components/DiophantineApproximation/Baker/ClassNumberOne';
import { FibonacciPowers } from '@/components/DiophantineApproximation/Baker/FibonacciPowers';

// jsdom has no ResizeObserver; the canvases only need it to redraw on resize.
globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} } as never;

const demos = { ExceptionHunt, TwoSolutions, Certificates, ThueCurve, CertifiedSolver, ThueCone, PowerNearMisses, BakerDavenport, ClassNumberOne, FibonacciPowers };
/** Every slider at both ends and every button pressed: nothing on screen may read NaN, undefined or Infinity. */
it.each(Object.entries(demos))('%s stays finite at every slider extreme', async (name, C) => {
  const { container, unmount } = render(<C />);
  const sliders = Array.from(container.querySelectorAll('input[type=range]')) as HTMLInputElement[];
  const check = () => {
    const t = container.textContent ?? '';
    expect(t, name).not.toMatch(/NaN|undefined|Infinity/);
  };
  check();
  for (const s of sliders) {
    for (const v of [s.min, s.max, s.min]) {
      await act(async () => { fireEvent.change(s, { target: { value: v } }); });
      check();
    }
  }
  for (const b of Array.from(container.querySelectorAll('button'))) {
    await act(async () => { fireEvent.click(b); });
    check();
  }
  for (const s of sliders) { await act(async () => { fireEvent.change(s, { target: { value: s.max } }); }); check(); }
  unmount();
}, 60000);
