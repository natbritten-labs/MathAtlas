import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RecordScanner } from '@/components/CollatzConjecture/HailstoneFlights/RecordScanner';
import { BandedScatter } from '@/components/CollatzConjecture/HailstoneFlights/BandedScatter';
import { StoppingTimes } from '@/components/CollatzConjecture/HailstoneFlights/StoppingTimes';
import { exerciseComponent, expectFinite, typeIntoInputs } from '../proofs/driveDemo';

afterEach(cleanup);

// jsdom has no canvas: stand in a context that accepts every drawing call, so the drawing code runs.
const realGetContext = HTMLCanvasElement.prototype.getContext;
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = function () {
    const store: Record<string | symbol, unknown> = {};
    return new Proxy(store, {
      get: (t, p) => (p in t ? t[p] : p === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(4 * w * h) }) : () => undefined),
      set: (t, p, v) => ((t[p] = v), true),
    });
  } as unknown as HTMLCanvasElement['getContext'];
});
afterAll(() => {
  HTMLCanvasElement.prototype.getContext = realGetContext;
});

const SmallRecords = () => <RecordScanner limits={[1_000, 20_000]} />;
const SmallScatter = () => <BandedScatter limits={[1_000, 5_000]} />;
const SmallStopping = () => <StoppingTimes histN={2_000} />;

describe('Hailstone Flights demos', () => {
  it('survives every control', () => {
    for (const Demo of [SmallRecords, SmallScatter, SmallStopping]) exerciseComponent(Demo);
  });

  it('records: recomputes the delay and peak records and agrees with OEIS', async () => {
    const { container } = render(<RecordScanner limits={[1_000, 20_000]} />);
    await waitFor(() => expect(container.textContent).toMatch(/Done: every start up to 20,000/), { timeout: 10_000 });
    expect(container.textContent).toMatch(/every one matching the published list in order/);
    expect(container.textContent).toMatch(/The latest is 17,647, which takes 278 steps/);
    fireEvent.click(screen.getByRole('radio', { name: 'Peak records (highest point)' }));
    expect(container.textContent).toMatch(/peak records so far, every one matching/);
    expect(container.textContent).toMatch(/9,232/);
    expectFinite(container);
  });

  it('scatter: marks the reader’s start and measures shared step counts', async () => {
    const { container } = render(<BandedScatter limits={[1_000, 5_000]} />);
    await waitFor(() => expect(container.textContent).toMatch(/All 5,000 starts drawn/), { timeout: 10_000 });
    expect(container.textContent).toMatch(/Your start 27 takes 111 steps/);
    fireEvent.change(screen.getByLabelText('Mark a start'), { target: { value: '29' } });
    expect(container.textContent).toMatch(/Your start 29 takes 18 steps, the same as 28/);
    fireEvent.change(screen.getByLabelText('Mark a start'), { target: { value: '999999' } });
    expect(container.textContent).toMatch(/at most 5000/);
    fireEvent.click(screen.getByRole('radio', { name: 'Log n' }));
    expectFinite(container);
  });

  it('stopping times: 27 drops after 96 steps; residues decide it', () => {
    const { container } = render(<StoppingTimes histN={2_000} />);
    expect(container.textContent).toMatch(/27 first drops below itself after 96 steps \(its stopping time\) and reaches 1 after 111/);
    fireEvent.change(screen.getByLabelText('Start n'), { target: { value: '13' } });
    expect(container.textContent).toMatch(/n ≡ 1 \(mod 4\) always drop in three steps/);
    fireEvent.change(screen.getByLabelText('Start n'), { target: { value: '7' } });
    expect(container.textContent).toMatch(/7 ≡ 7 \(mod 2⁴\)|decided by the last \d+ binary digits/);
    fireEvent.change(screen.getByLabelText('Start n'), { target: { value: '1' } });
    expect(container.textContent).toMatch(/no stopping time/);
    typeIntoInputs(container, ['2^999', '9'.repeat(300), '-5', '']);
    expectFinite(container);
  });
});
