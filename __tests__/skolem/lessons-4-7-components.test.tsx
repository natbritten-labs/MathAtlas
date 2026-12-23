import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PadicValuations } from '@/components/SkolemProblem/PadicProof/PadicValuations';
import { StrassmannClasses } from '@/components/SkolemProblem/PadicProof/StrassmannClasses';
import { PadicDigits } from '@/components/SkolemProblem/PadicProof/PadicDigits';
import { DominantVersusRest } from '@/components/SkolemProblem/Dominant/DominantVersusRest';
import { RatioToOne } from '@/components/SkolemProblem/Dominant/RatioToOne';
import { ThresholdRace } from '@/components/SkolemProblem/Dominant/ThresholdRace';
import { NearMisses } from '@/components/SkolemProblem/Baker/NearMisses';
import { BakerHorizon } from '@/components/SkolemProblem/Baker/BakerHorizon';
import { OrderClassifier } from '@/components/SkolemProblem/Baker/OrderClassifier';
import { TorusOrbit } from '@/components/SkolemProblem/Wall/TorusOrbit';
import { GapScan } from '@/components/SkolemProblem/Wall/GapScan';
import { OrderFiveCensus } from '@/components/SkolemProblem/Wall/OrderFiveCensus';

/**
 * Smoke tests for the demos of The p-adic Proof, Dominant Roots, Orders Up to Four and The
 * Order-Five Wall: each mounts, draws into a stub canvas without throwing, and survives the
 * interactions its lesson invites. The mathematics is tested in the lib test files.
 */

class StubResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = StubResizeObserver;
if (!('ImageData' in globalThis)) {
  (globalThis as unknown as { ImageData: unknown }).ImageData = class {
    data: Uint8ClampedArray;
    constructor(
      public width: number,
      public height: number
    ) {
      this.data = new Uint8ClampedArray(width * height * 4);
    }
  };
}

// A 2D context that accepts every call, so the drawing code runs in full.
const fakeContext = () =>
  new Proxy({} as Record<string | symbol, unknown>, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return () => ({ width: 10 });
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    },
  });
HTMLCanvasElement.prototype.getContext = (() => fakeContext()) as unknown as HTMLCanvasElement['getContext'];
Object.defineProperty(HTMLCanvasElement.prototype, 'clientWidth', { configurable: true, get: () => 390 });
Object.defineProperty(HTMLCanvasElement.prototype, 'clientHeight', { configurable: true, get: () => 300 });

const frames = async (ms = 120) => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
};

afterEach(cleanup);

describe('The p-adic Proof', () => {
  it('valuations: every preset and prime, and the class slider at its ends', () => {
    render(<PadicValuations />);
    for (const name of ['Fibonacci', 'Tribonacci', 'Order 4, nine zeros', 'Berstel']) {
      fireEvent.click(screen.getByRole('radio', { name }));
      for (const radio of screen.getAllByRole('radio').filter((r) => /\(\d+\)/.test(r.textContent ?? ''))) fireEvent.click(radio);
    }
    const sliders = screen.getAllByRole('slider');
    fireEvent.change(sliders[0], { target: { value: '0' } });
    fireEvent.change(sliders[0], { target: { value: '9999' } });
    fireEvent.change(sliders[1], { target: { value: '400' } });
    expect(screen.getAllByText(/period T/).length).toBeGreaterThan(0);
  });

  it('Strassmann: Berstel is certified with p = 3 and not with p = 5', () => {
    render(<StrassmannClasses />);
    expect(screen.getByText(/Certified\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: '5 (62)' }));
    expect(screen.getByText(/Not certified with p = 5/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Class 21' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Order 4, nine zeros' }));
    expect(screen.getAllByRole('button').length).toBeGreaterThan(10);
  });

  it('digits: class 21 of Berstel with p = 5 is the fraction 1/2, landing on 52', () => {
    render(<PadicDigits />);
    expect(screen.getAllByText(/= 52, a true zero/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Class 4' }));
    expect(screen.getByText(/no pattern: not recognisably rational/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Tribonacci' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Fibonacci' }));
  });
});

describe('Dominant Roots', () => {
  it('threshold demo: the five-zero example and the edge cases', () => {
    render(<DominantVersusRest />);
    expect(screen.getByText('0, 7, 9, 12, 13')).toBeInTheDocument();
    for (const name of ['Close race', 'Double root', 'Padovan-type', 'Berstel', 'Fibonacci']) fireEvent.click(screen.getByRole('button', { name }));
    // Every starting value zero, then a zero last coefficient.
    for (const label of ['Starting value u(0)', 'Starting value u(1)']) fireEvent.change(screen.getByLabelText(label), { target: { value: '0' } });
    expect(screen.getByText(/Every term is zero/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Starting value u(0)'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Coefficient a2'), { target: { value: '0' } });
  });

  it('ratio demo and the race, with random draws', () => {
    render(<RatioToOne />);
    for (const v of ['0', '300', '150']) fireEvent.change(screen.getByRole('slider'), { target: { value: v } });
    for (const name of ['Fibonacci', 'Close race', 'Double root']) fireEvent.click(screen.getByRole('radio', { name }));
    cleanup();
    render(<ThresholdRace />);
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'Draw six random recurrences' }));
    expect(screen.getAllByText('random').length).toBe(18);
    fireEvent.click(screen.getByRole('button', { name: 'Clear random rows' }));
  });
});

describe('Orders Up to Four', () => {
  it('near misses, the horizon and the classifier', () => {
    render(<NearMisses />);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '1000' } });
    for (const name of ['Order 4, nine zeros', 'Order 5, fourteen zeros', 'Berstel']) fireEvent.click(screen.getByRole('button', { name }));
    fireEvent.change(screen.getByLabelText('Coefficient a3'), { target: { value: '1' } });
    cleanup();
    render(<BakerHorizon />);
    for (const v of ['0', '16', '12']) fireEvent.change(screen.getByRole('slider'), { target: { value: v } });
    fireEvent.click(screen.getByRole('radio', { name: 'Order 5, fourteen zeros' }));
    cleanup();
    render(<OrderClassifier />);
    for (const name of ['Fibonacci', 'Ratio i', '2ⁿ + (−2)ⁿ', 'Two pairs on one circle', 'Order 4, nine zeros']) fireEvent.click(screen.getByRole('button', { name }));
    expect(screen.getByText(/decidable/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Two pairs on one circle' }));
    expect(screen.getByText(/the wall: no published method/)).toBeInTheDocument();
  });
});

describe('The Order-Five Wall', () => {
  it('torus: every example, the slider at its ends, and play', async () => {
    render(<TorusOrbit />);
    for (const name of ['Two pairs on one circle', 'Seven zeros', 'Eight zeros']) fireEvent.click(screen.getByRole('radio', { name }));
    for (const v of ['0', '600', '21']) fireEvent.change(screen.getByRole('slider'), { target: { value: v } });
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    await frames(300);
    fireEvent.click(screen.getByRole('button', { name: /^(Pause|Resume|Scan)$/ }));
  });

  it('gap scan starts on load, runs in slices and reset stops it', async () => {
    render(<GapScan />);
    await frames(200);
    fireEvent.click(screen.getByRole('button', { name: /^(Pause|Resume|Scan)$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Seven zeros' }));
  });

  it('census of the box [−2, 2] finishes', async () => {
    render(<OrderFiveCensus />);
    fireEvent.click(screen.getByRole('radio', { name: '2' }));
    for (let i = 0; i < 40 && !screen.queryByText(/every one of the/); i++) await frames(60);
    expect(screen.getByText(/every one of the 2,500 polynomials/)).toBeInTheDocument();
  });
});
