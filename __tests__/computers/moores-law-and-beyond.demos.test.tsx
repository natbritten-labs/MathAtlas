import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TransistorDemo } from '@/components/HowComputersWork/MooresLawAndBeyond/TransistorDemo';
import { DennardDemo } from '@/components/HowComputersWork/MooresLawAndBeyond/DennardDemo';
import { AmdahlDemo } from '@/components/HowComputersWork/MooresLawAndBeyond/AmdahlDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Moore’s Law and Beyond demos', () => {
  it('TransistorDemo fits a doubling time near two years', () => {
    const { container, unmount } = render(<TransistorDemo />);
    expect(container.textContent).toMatch(/Fitted to the 32 chips from 1971 to 2025, the count doubles every 2\.\d\d years/);
    expect(container.textContent).toMatch(/Moore’s revised forecast of 1975/);
    expect(container.textContent).toMatch(/Intel 4004 \(1971, Intel\) has [\d,]+ transistors[,.]/);
    // The 4004 is the baseline, so it is not described as zero doublings beyond itself.
    expect(container.textContent).not.toMatch(/0\.0 doublings/);
    fireEvent.click(screen.getByText('Include graphics processors'));
    expect(container.textContent).toMatch(/Fitted to the 40 chips/);
    fireEvent.click(screen.getByText('Include graphics processors'));
    // A short range whose fitted line falls: no "doubles every never".
    fireEvent.change(screen.getByLabelText('Fit from'), { target: { value: '1974' } });
    fireEvent.change(screen.getByLabelText('Fit to'), { target: { value: '1975' } });
    expect(container.textContent).toMatch(/from 1974 to 1975, the count does not double/);
    expect(container.textContent).not.toMatch(/every never/);
    exerciseDemo(container);
    unmount();
  });

  it('DennardDemo shows clocks flattening and power density growing at fixed voltage', () => {
    const { container, unmount } = render(<DennardDemo />);
    expect(container.textContent).toMatch(/Before 2004, clock frequency was doubling every \d\.\d years; from 2004 on it is flat/);
    fireEvent.click(screen.getByText('Scaling rules'));
    expect(container.textContent).toMatch(/power per square millimetre stays at 1\.00/);
    fireEvent.click(screen.getByText('Voltage scales down too'));
    expect(container.textContent).toMatch(/power per square millimetre grows to 4\.0 times/);
    exerciseDemo(container);
    unmount();
  });

  it('AmdahlDemo reports the speedup and its ceiling', () => {
    const { container, unmount } = render(<AmdahlDemo />);
    expect(container.textContent).toMatch(/With 16 cores, .* runs 6\.40 times as fast/);
    expect(container.textContent).toMatch(/past 10×/);
    exerciseDemo(container);
    expect(container.textContent).not.toMatch(/Infinity|NaN/);
    unmount();
  });
});
