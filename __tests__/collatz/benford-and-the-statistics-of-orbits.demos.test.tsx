import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { LeadingDigits } from '@/components/CollatzConjecture/Benford/LeadingDigits';
import { MantissaCircle } from '@/components/CollatzConjecture/Benford/MantissaCircle';
import { StoppingTimeBell } from '@/components/CollatzConjecture/Benford/StoppingTimeBell';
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

const EXTREME = ['', '0', '-5', 'abc', '2^999', '7'.repeat(300), '1', '2^64', '1e9'];

describe('Benford and the Statistics of Orbits demos', () => {
  it('LeadingDigits starts from a valid number', () => {
    const { container, unmount } = render(<LeadingDigits />);
    expect(container.querySelector('[aria-invalid="true"]')).toBeNull();
    expect(container.textContent).not.toMatch(/limited to/);
    unmount();
  });

  it('LeadingDigits survives every control and extreme input', () => {
    exerciseComponent(LeadingDigits);
    const { container, unmount } = render(<LeadingDigits />);
    const input = container.querySelector('input:not([type])') as HTMLInputElement;
    for (const v of EXTREME) {
      fireEvent.change(input, { target: { value: v } });
      expectFinite(container);
    }
    unmount();
  });

  it('LeadingDigits reacts: a long orbit matches Benford, a tiny one is too short', () => {
    const { container, unmount } = render(<LeadingDigits />);
    const input = container.querySelector('input:not([type])') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '7'.repeat(200) } });
    expect(container.textContent).toMatch(/match Benford’s law/);
    fireEvent.change(input, { target: { value: '6' } });
    expect(container.textContent).toMatch(/too few/);
    fireEvent.change(input, { target: { value: 'x' } });
    expect(container.textContent).toMatch(/Type a positive whole number/);
    unmount();
  });

  it('MantissaCircle compares sequences, and the integers are flagged as not Benford', () => {
    exerciseComponent(MantissaCircle);
    const { container, unmount } = render(<MantissaCircle />);
    fireEvent.click(screen.getByText('1, 2, 3, …, N'));
    expect(container.textContent).toMatch(/not Benford/);
    fireEvent.click(screen.getByText('Powers of 2'));
    expect(container.textContent).toMatch(/Weyl/);
    fireEvent.click(screen.getByText('An orbit under T'));
    const input = container.querySelector('input:not([type])') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '3' } });
    expect(container.textContent).toMatch(/reaches 1 after/);
    for (const v of EXTREME) {
      fireEvent.change(input, { target: { value: v } });
      expectFinite(container);
    }
    unmount();
  });

  it('StoppingTimeBell samples stopping times and compares them with the model', async () => {
    const { container, unmount } = render(<StoppingTimeBell sampleCount={40} />);
    await settle(300);
    expect(container.textContent).toMatch(/40 random 60-digit starts/);
    exerciseDemo(container);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '200' } });
    await settle(400);
    expectFinite(container);
    fireEvent.change(slider, { target: { value: '3' } });
    await settle(100);
    expect(container.textContent).toMatch(/model is crude/);
    unmount();
  });
});
