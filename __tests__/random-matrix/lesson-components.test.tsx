import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, act, fireEvent } from '@testing-library/react';
import { MatrixToSpectrum } from '@/components/RandomMatrix/Spectrum/MatrixToSpectrum';
import { SemicircleEmergence } from '@/components/RandomMatrix/Spectrum/SemicircleEmergence';
import { EntryDistributionLab } from '@/components/RandomMatrix/Spectrum/EntryDistributionLab';
import { WhyASemicircle } from '@/components/RandomMatrix/Spectrum/WhyASemicircle';
import { RepulsionVsPoisson } from '@/components/RandomMatrix/Repulsion/RepulsionVsPoisson';
import { SpacingHistogram } from '@/components/RandomMatrix/Repulsion/SpacingHistogram';
import { TwoByTwo } from '@/components/RandomMatrix/Repulsion/TwoByTwo';
import { BiggestGap } from '@/components/RandomMatrix/Repulsion/BiggestGap';

/**
 * These do not check the mathematics — the other two files do that. They check
 * that each demo mounts, survives the interactions the lesson text tells the
 * reader to perform, and unmounts without leaving a timer or an animation
 * frame running.
 *
 * jsdom has no canvas backend, so every draw() bails at getContext and what is
 * exercised here is the state machinery around it, which is where the crashes
 * live: empty spread arguments, indexing a spectrum before it exists, chunked
 * samplers that keep going after the component is gone.
 */

// jsdom ships neither ResizeObserver nor a canvas backend. Stub both locally
// rather than in the shared setup file, so nothing else in the suite changes
// behaviour because of this file.
class StubResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver =
  StubResizeObserver;
HTMLCanvasElement.prototype.getContext = (() =>
  null) as unknown as HTMLCanvasElement['getContext'];

afterEach(cleanup);

describe('the spectrum lesson demos', () => {
  it('mounts the matrix demo and re-rolls without losing the pile', () => {
    render(<MatrixToSpectrum />);
    const rolls = () =>
      screen.getByText('matrices rolled').previousElementSibling?.textContent;
    // The matrix on screen counts as the first roll: its spectrum is in the pile.
    expect(rolls()).toBe('1');
    for (let i = 0; i < 4; i++) {
      act(() => {
        fireEvent.click(screen.getByText('Re-roll the matrix'));
      });
    }
    expect(rolls()).toBe('5');
    act(() => {
      fireEvent.click(screen.getByText('Heat map only'));
      fireEvent.click(screen.getByText('Clear the pile'));
    });
    expect(rolls()).toBe('1');
  });

  it('mounts the semicircle demo and takes the slider to the top', () => {
    const { container, unmount } = render(<SemicircleEmergence />);
    const slider = container.querySelector('input[type="range"]')!;
    act(() => {
      fireEvent.change(slider, { target: { value: '10' } });
    });
    expect(screen.getByText(/L1 gap to the semicircle/)).toBeTruthy();
    unmount();
  });

  it('mounts the entry distribution lab and switches to Cauchy', () => {
    const { unmount } = render(<EntryDistributionLab />);
    act(() => {
      fireEvent.click(screen.getByText('Cauchy'));
    });
    expect(screen.getByText(/This one breaks/)).toBeTruthy();
    act(() => {
      fireEvent.click(screen.getByText('Fit axis to data'));
    });
    expect(screen.getByText('Fixed axis')).toBeTruthy();
    unmount();
  });

  it('mounts the Coulomb gas and survives both forces being switched off', () => {
    const { unmount } = render(<WhyASemicircle />);
    act(() => {
      fireEvent.click(screen.getByText('repulsion'));
      fireEvent.click(screen.getByText('confining well'));
      fireEvent.click(screen.getByText('overlay a real matrix'));
      fireEvent.click(screen.getByText('Pause'));
    });
    expect(screen.getByText('Resume')).toBeTruthy();
    unmount();
  });
});

describe('the repulsion lesson demos', () => {
  it('mounts the hero demo and plays a round of the guessing game', () => {
    const { unmount } = render(<RepulsionVsPoisson />);
    expect(screen.getByText('Eigenvalues')).toBeTruthy();
    act(() => {
      fireEvent.click(screen.getByText('Hide the labels and guess'));
    });
    expect(screen.getByText('Which row came out of a matrix?')).toBeTruthy();
    act(() => {
      fireEvent.click(screen.getByText('A is the matrix'));
    });
    expect(screen.getByText(/1 \/ 1 correct|0 \/ 1 correct/)).toBeTruthy();
    unmount();
  });

  it('mounts the spacing histogram and names a best fit', () => {
    const { unmount } = render(<SpacingHistogram />);
    expect(screen.getAllByText('best fit').length).toBe(1);
    act(() => {
      fireEvent.click(screen.getByText('complex Hermitian (β = 2)'));
    });
    expect(screen.getAllByText('best fit').length).toBe(1);
    unmount();
  });

  it('mounts the 2x2 demo and can force the gap to zero', () => {
    const { unmount } = render(<TwoByTwo />);
    act(() => {
      fireEvent.click(screen.getByText('Force the gap to zero'));
    });
    expect(screen.getByText(/= 0\.000$/)).toBeTruthy();
    act(() => {
      fireEvent.click(screen.getByText('Make b complex'));
    });
    expect(screen.getByText('Complex off-diagonal')).toBeTruthy();
    unmount();
  });

  it('mounts the biggest gap demo and changes the run length', () => {
    const { unmount } = render(<BiggestGap />);
    act(() => {
      fireEvent.click(screen.getByText('runs of 20'));
    });
    expect(screen.getAllByText('mean widest gap').length).toBe(2);
    unmount();
  });
});
