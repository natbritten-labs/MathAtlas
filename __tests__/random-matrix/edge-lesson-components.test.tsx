import React from 'react';
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { render, screen, act, cleanup, fireEvent } from '@testing-library/react';
import { LargestEigenvalue } from '@/components/RandomMatrix/TracyWidom/LargestEigenvalue';
import { EdgeScaling } from '@/components/RandomMatrix/TracyWidom/EdgeScaling';
import { SkewNotBell } from '@/components/RandomMatrix/TracyWidom/SkewNotBell';
import { ThreeEdges } from '@/components/RandomMatrix/TracyWidom/ThreeEdges';
import { UniversalityLab } from '@/components/RandomMatrix/Universality/UniversalityLab';
import { GlobalVsLocal } from '@/components/RandomMatrix/Universality/GlobalVsLocal';
import { WhenItFails } from '@/components/RandomMatrix/Universality/WhenItFails';
import { WhatUniversalityBuys } from '@/components/RandomMatrix/Universality/WhatUniversalityBuys';
import { MarchenkoPastur } from '@/components/RandomMatrix/BeyondSemicircle/MarchenkoPastur';
import { PCANoiseFloor } from '@/components/RandomMatrix/BeyondSemicircle/PCANoiseFloor';
import { CircularLaw } from '@/components/RandomMatrix/BeyondSemicircle/CircularLaw';
import { WhichEnsembleWhen } from '@/components/RandomMatrix/BeyondSemicircle/WhichEnsembleWhen';
import { LongestIncreasingSubsequence } from '@/components/RandomMatrix/Everywhere/LongestIncreasingSubsequence';
import { CornerGrowth } from '@/components/RandomMatrix/Everywhere/CornerGrowth';
import { TracyWidomSightings } from '@/components/RandomMatrix/Everywhere/TracyWidomSightings';
import { UniversalityClasses } from '@/components/RandomMatrix/Everywhere/UniversalityClasses';

/**
 * Runtime smoke tests for the sixteen demos on the edge, universality, other
 * ensembles and universality-everywhere lessons.
 *
 * The mathematics lives in the four sibling test files. This one checks the
 * other half: that each component mounts, runs its chunked sampler through
 * several ticks, survives the interactions the lesson text asks the reader to
 * perform, and unmounts without leaving a timer or an animation frame behind.
 *
 * jsdom has no canvas backend, so every draw() takes its null-context path.
 * What runs for real is the sampling, the statistics and the React state
 * machinery — which is where the crashes actually are: empty spread arguments,
 * indexing a spectrum before it exists, samplers that keep writing to state
 * after the component has gone.
 */

class StubResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = StubResizeObserver;
  HTMLCanvasElement.prototype.getContext = (() =>
    null) as unknown as HTMLCanvasElement['getContext'];
  if (!('requestAnimationFrame' in globalThis)) {
    (globalThis as unknown as { requestAnimationFrame: unknown }).requestAnimationFrame = (
      cb: FrameRequestCallback,
    ) => setTimeout(() => cb(performance.now()), 16) as unknown as number;
    (globalThis as unknown as { cancelAnimationFrame: unknown }).cancelAnimationFrame = (
      id: number,
    ) => clearTimeout(id);
  }
});

afterEach(cleanup);

const components = [
  ['LargestEigenvalue', LargestEigenvalue],
  ['EdgeScaling', EdgeScaling],
  ['SkewNotBell', SkewNotBell],
  ['ThreeEdges', ThreeEdges],
  ['UniversalityLab', UniversalityLab],
  ['GlobalVsLocal', GlobalVsLocal],
  ['WhenItFails', WhenItFails],
  ['WhatUniversalityBuys', WhatUniversalityBuys],
  ['MarchenkoPastur', MarchenkoPastur],
  ['PCANoiseFloor', PCANoiseFloor],
  ['CircularLaw', CircularLaw],
  ['WhichEnsembleWhen', WhichEnsembleWhen],
  ['LongestIncreasingSubsequence', LongestIncreasingSubsequence],
  ['CornerGrowth', CornerGrowth],
  ['TracyWidomSightings', TracyWidomSightings],
  ['UniversalityClasses', UniversalityClasses],
] as const;

describe('every demo mounts and unmounts cleanly', () => {
  for (const [name, Component] of components) {
    it(`${name} survives a mount, a few ticks and an unmount`, async () => {
      const view = render(<Component />);
      await act(async () => {
        await new Promise((r) => setTimeout(r, 250));
      });
      expect(view.container.firstChild).toBeTruthy();
      view.unmount();
      // Anything still running would write to a dead component and warn here.
      await act(async () => {
        await new Promise((r) => setTimeout(r, 150));
      });
    }, 60000);
  }
});

describe('the demos on the edge lesson', () => {
  it('collects samples and fills in the comparison table', async () => {
    render(<LargestEigenvalue />);
    // Nothing is claimed before there is enough data to claim it.
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
    await act(async () => {
      fireEvent.click(screen.getByText(/Add 600 samples/));
      await new Promise((r) => setTimeout(r, 3000));
    });
    expect(screen.getByText('spectra diagonalised')).toBeTruthy();
    // The published targets are always shown, whatever the sample says.
    expect(screen.getByText('-1.7711')).toBeTruthy();
  }, 60000);

  it('switches symmetry class without carrying the old sample over', async () => {
    render(<LargestEigenvalue />);
    await act(async () => {
      fireEvent.click(screen.getByText(/Add 600 samples/));
      await new Promise((r) => setTimeout(r, 2000));
    });
    await act(async () => {
      fireEvent.click(screen.getByText('β = 1'));
      await new Promise((r) => setTimeout(r, 100));
    });
    // Reset on class change: the sample count returns to zero.
    expect(screen.getByText('0')).toBeTruthy();
  }, 60000);

  it('measures an exponent near −2/3 in the browser demo too', async () => {
    render(<EdgeScaling />);
    await act(async () => {
      fireEvent.click(screen.getByText('Measure the exponent'));
      await new Promise((r) => setTimeout(r, 8000));
    });
    const label = screen.getByText('measured exponent, from the fitted line');
    const value = label.previousElementSibling?.textContent ?? '';
    expect(value).not.toBe('—');
    const slope = parseFloat(value);
    expect(Math.abs(slope + 2 / 3)).toBeLessThan(0.08);
  }, 120000);

  it('toggles the bell curve overlay', async () => {
    render(<SkewNotBell />);
    await act(async () => {
      fireEvent.click(screen.getByText(/Add 960 samples/));
      await new Promise((r) => setTimeout(r, 4000));
    });
    await act(async () => {
      fireEvent.click(screen.getByText('Hide the bell curve'));
    });
    expect(screen.getByText('Show the bell curve')).toBeTruthy();
  }, 60000);
});

describe('the demos on the universality lesson', () => {
  it('swaps entry distribution and resets the tally', async () => {
    render(<UniversalityLab />);
    await act(async () => {
      fireEvent.click(screen.getByText('Add 36 matrices'));
      await new Promise((r) => setTimeout(r, 2500));
    });
    await act(async () => {
      fireEvent.click(screen.getByText('±1 coin flips'));
      await new Promise((r) => setTimeout(r, 100));
    });
    expect(screen.getByText('distance to Wigner — smaller is better')).toBeTruthy();
    // Cauchy shows its own caveat panel, and only then.
    expect(screen.queryByText(/Cauchy is the interesting case/)).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByText('Cauchy'));
      await new Promise((r) => setTimeout(r, 100));
    });
    expect(screen.getByText(/Cauchy is the interesting case/)).toBeTruthy();
  }, 60000);

  it('rescales the global chart without disturbing the local one', async () => {
    render(<GlobalVsLocal />);
    await act(async () => {
      fireEvent.click(screen.getByText('Add 30 matrices'));
      await new Promise((r) => setTimeout(r, 3000));
    });
    const distanceLabel = screen.getByText('distance to Wigner — moves with nothing');
    const before = distanceLabel.previousElementSibling?.textContent;
    const slider = screen.getByRole('slider');
    await act(async () => {
      fireEvent.change(slider, { target: { value: '2.5' } });
    });
    const after = screen
      .getByText('distance to Wigner — moves with nothing')
      .previousElementSibling?.textContent;
    // Rescaling the entries cannot move the local statistic. Not approximately.
    expect(after).toBe(before);
  }, 60000);

  it('steps through the licensing cases', () => {
    render(<WhatUniversalityBuys />);
    fireEvent.click(screen.getByText('A quantum billiard'));
    expect(screen.getByText(/chaotic or integrable/)).toBeTruthy();
    fireEvent.click(screen.getByText('A matrix you were handed'));
    expect(screen.getByText(/Independence is doing real work/)).toBeTruthy();
  });
});

describe('the demos on the other-ensembles lesson', () => {
  it('moves the Marchenko–Pastur edges with the aspect ratio', async () => {
    render(<MarchenkoPastur />);
    const edgeLabel = () => screen.getByText('upper edge (1 + √λ)²').previousElementSibling
      ?.textContent;
    // lambda = 0.5 gives (1 + sqrt(0.5))^2 = 2.9142.
    expect(edgeLabel()).toBe('2.9142');
    await act(async () => {
      fireEvent.change(screen.getByRole('slider'), { target: { value: '1' } });
    });
    // lambda = 1 gives exactly 4.
    expect(edgeLabel()).toBe('4.0000');
  });

  it('announces the spike threshold correctly on both sides of it', async () => {
    render(<PCANoiseFloor />);
    // Starts with no signal at all.
    expect(screen.getByText(/There is no signal here at all/)).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByText('Just above threshold'));
    });
    expect(screen.getByText(/is above the threshold/)).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByText('Just below threshold'));
    });
    expect(screen.getByText(/is below the threshold/)).toBeTruthy();
  }, 60000);

  it('computes real complex eigenvalues and lands them in the disc', async () => {
    render(<CircularLaw />);
    await act(async () => {
      fireEvent.click(screen.getByText('Add 8 matrices'));
      await new Promise((r) => setTimeout(r, 4000));
    });
    const insideText =
      screen.getByText('inside the unit disc').previousElementSibling?.textContent ?? '';
    expect(insideText).not.toBe('—');
    expect(parseFloat(insideText)).toBeGreaterThan(90);
    const medianText =
      screen.getByText('median radius — uniform on a disc gives 0.7071').previousElementSibling
        ?.textContent ?? '';
    expect(Math.abs(parseFloat(medianText) - Math.SQRT1_2)).toBeLessThan(0.06);
  }, 60000);

  it('switches between the three ensembles in the guide', () => {
    render(<WhichEnsembleWhen />);
    fireEvent.click(screen.getByText('Ginibre'));
    expect(screen.getByText('The circular law')).toBeTruthy();
    fireEvent.click(screen.getByText('Wishart'));
    expect(screen.getByText(/Marchenko–Pastur, with an aspect ratio/)).toBeTruthy();
  });
});

describe('the demos on the universality-everywhere lesson', () => {
  it('shuffles decks and reports a length near 2 sqrt n', async () => {
    render(<LongestIncreasingSubsequence />);
    await act(async () => {
      fireEvent.click(screen.getByText(/Shuffle 400 more/));
      await new Promise((r) => setTimeout(r, 4000));
    });
    const ratioText =
      screen.getByText('ratio — heading for 1, from below').previousElementSibling?.textContent ??
      '';
    expect(ratioText).not.toBe('—');
    const ratio = parseFloat(ratioText);
    expect(ratio).toBeGreaterThan(0.85);
    expect(ratio).toBeLessThan(1);
  }, 60000);

  it('grows interfaces and lands on the Tracy–Widom mean', async () => {
    render(<CornerGrowth />);
    await act(async () => {
      fireEvent.click(screen.getByText('Grow more'));
      await new Promise((r) => setTimeout(r, 4000));
    });
    const meanText =
      screen.getByText(/measured mean — Tracy–Widom gives/).previousElementSibling?.textContent ??
      '';
    expect(meanText).not.toBe('—');
    expect(Math.abs(parseFloat(meanText) + 1.7711)).toBeLessThan(0.25);
  }, 60000);

  it('expands and collapses the gallery entries', () => {
    render(<TracyWidomSightings />);
    // The first entry starts open.
    expect(screen.getByText(/Sampled directly in the lesson on the edge/)).toBeTruthy();
    fireEvent.click(screen.getByText('Random growth interfaces'));
    expect(screen.getByText(/The corner growth model above is measured/)).toBeTruthy();
  });

  it('switches universality class and keeps the skewness targets straight', async () => {
    render(<UniversalityClasses />);
    expect(screen.getByText(/0\.2241 — and it stays there/)).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByText('Gaussian'));
      await new Promise((r) => setTimeout(r, 100));
    });
    // 2/sqrt(400) = 0.1, the limit the Gaussian panel is heading away from.
    expect(screen.getByText(/2\/√400 = 0\.100 → 0/)).toBeTruthy();
    await act(async () => {
      // The four-term option: the most skewed sum on offer.
      fireEvent.click(screen.getByRole('button', { name: '4' }));
      await new Promise((r) => setTimeout(r, 100));
    });
    expect(screen.getByText(/2\/√4 = 1\.000 → 0/)).toBeTruthy();
  }, 60000);
});
