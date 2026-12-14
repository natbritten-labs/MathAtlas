import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { SyracuseValuations } from '@/components/CollatzConjecture/AlmostAll/SyracuseValuations';
import { LogDensityDemo } from '@/components/CollatzConjecture/AlmostAll/LogDensityDemo';
import { AlmostBoundedCheck } from '@/components/CollatzConjecture/AlmostAll/AlmostBoundedCheck';
import { exerciseComponent, exerciseDemo, expectFinite } from '../proofs/driveDemo';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

const settle = (ms = 30) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });

const EXTREME = ['', '0', '-5', 'abc', '2^1000', '9'.repeat(300), '1', '2^64', '3.5'];

describe('Almost All demos', () => {
  it('SyracuseValuations survives every control and extreme input', () => {
    exerciseComponent(SyracuseValuations);
    const { container, unmount } = render(<SyracuseValuations />);
    const input = container.querySelector('input:not([type])') as HTMLInputElement;
    for (const v of EXTREME) {
      fireEvent.change(input, { target: { value: v } });
      expectFinite(container);
    }
    unmount();
  });

  it('SyracuseValuations reacts: 2^k − 1 climbs, a power of 2 has no steps, a range is exact', () => {
    const { container, unmount } = render(<SyracuseValuations />);
    const input = container.querySelector('input:not([type])') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '2^200 - 1' } });
    expect(container.textContent).toMatch(/first 199 valuations are all 1/);
    fireEvent.change(input, { target: { value: '2^64' } });
    expect(container.textContent).toMatch(/no steps/);
    fireEvent.change(input, { target: { value: '12345' } });
    fireEvent.click(screen.getByText('Consecutive odd numbers'));
    expect(container.textContent).toMatch(/exactly half of them/);
    unmount();
  });

  it('LogDensityDemo counts and moves without NaN', async () => {
    const { container, unmount } = render(<LogDensityDemo countTo={20_000} />);
    await settle(80);
    expect(container.textContent).toMatch(/no natural density/);
    exerciseDemo(container);
    fireEvent.click(screen.getByText('Moving a sample'));
    fireEvent.click(screen.getByText('Log-uniform starts'));
    expectFinite(container);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '0' } });
    expect(container.textContent).toMatch(/Before any steps/);
    fireEvent.change(slider, { target: { value: '30' } });
    expect(container.textContent).toMatch(/still close to a log-uniform block/);
    fireEvent.click(screen.getByText('Uniform starts'));
    expect(container.textContent).toMatch(/no longer looks uniform/);
    expectFinite(container);
    unmount();
  });

  it('AlmostBoundedCheck samples orbits and every one falls below f(N)', async () => {
    const { container, unmount } = render(<AlmostBoundedCheck sampleCount={12} />);
    await settle(400);
    expect(container.textContent).toMatch(/12 of 12 sampled 100-digit starts have fallen below/);
    exerciseDemo(container);
    // Extremes of the digit slider.
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '300' } });
    await settle(400);
    expectFinite(container);
    fireEvent.change(slider, { target: { value: '3' } });
    await settle(60);
    expectFinite(container);
    expect(container.textContent).toMatch(/3-digit starts/);
    unmount();
  });

  it('AlmostBoundedCheck does not compare with a zero prediction for f(N) = N', async () => {
    const { container, unmount } = render(<AlmostBoundedCheck sampleCount={12} />);
    fireEvent.click(screen.getByRole('radio', { name: 'N' }));
    await settle(400);
    expect(container.textContent).toMatch(/12 of 12 sampled 100-digit starts have fallen below N/);
    expect(container.textContent).toMatch(/predicts almost none/);
    expect(container.textContent).not.toMatch(/against 0 predicted/);
    unmount();
  });
});
