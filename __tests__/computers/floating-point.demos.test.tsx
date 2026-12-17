import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FloatExplorerDemo } from '@/components/HowComputersWork/FloatingPoint/FloatExplorerDemo';
import { PointOnePlusPointTwoDemo } from '@/components/HowComputersWork/FloatingPoint/PointOnePlusPointTwoDemo';
import { SpacingDemo } from '@/components/HowComputersWork/FloatingPoint/SpacingDemo';
import { FailuresDemo } from '@/components/HowComputersWork/FloatingPoint/FailuresDemo';
import { exerciseDemo, exerciseDemoAllowingSpecials, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Floating Point demos', () => {
  it('FloatExplorerDemo shows the exact value of 0.1 and the special values', () => {
    const { container, unmount } = render(<FloatExplorerDemo />);
    expect(container.textContent).toMatch(/0\.100000001490116119384765625/);
    expect(container.textContent).toMatch(/has no exact binary form/);
    fireEvent.click(screen.getByText('−0'));
    expect(container.textContent).toMatch(/Negative zero/);
    fireEvent.click(screen.getByText('Smallest subnormal'));
    expect(container.textContent).toMatch(/A subnormal number/);
    exerciseDemoAllowingSpecials(container);
    unmount();
  });

  it('PointOnePlusPointTwoDemo finds the one-ulp error and its cure by rounding mode', () => {
    const { container, unmount } = render(<PointOnePlusPointTwoDemo />);
    expect(container.textContent).toMatch(/rounded nearest, ties to even to 0\.30000000000000004440/);
    expect(container.textContent).toMatch(/1 step above the float nearest the true answer/);
    fireEvent.click(screen.getByText('Toward zero'));
    expect(container.textContent).toMatch(/happened to cancel out/);
    fireEvent.click(screen.getByText('Nearest, ties to even'));
    fireEvent.click(screen.getByText('binary32'));
    expect(container.textContent).toMatch(/gives exactly the binary32 value nearest/);
    exerciseDemoAllowingSpecials(container);
    unmount();
  });

  it('SpacingDemo measures gaps and cancellation', () => {
    const { container, unmount } = render(<SpacingDemo />);
    expect(container.textContent).toMatch(/first one missing is 16,777,217/);
    fireEvent.click(screen.getByText('Catastrophic cancellation'));
    fireEvent.change(container.querySelector('input[type="range"]')!, {
      target: { value: '8' },
    });
    expect(container.textContent).toMatch(/every digit is lost/);
    exerciseDemo(container);
    unmount();
  });

  it('FailuresDemo recomputes the GAO table and the Ariane conversion', () => {
    const { container, unmount } = render(<FailuresDemo />);
    expect(container.textContent).toMatch(/behind by 0\.3433 s\. The GAO report’s table gives 0\.3433 s for 100 hours, and a range-gate shift of about 687 m/);
    fireEvent.click(screen.getByText('Ariane 5 flight 501, 1996'));
    expect(container.textContent).toMatch(/Operand Error\. 40,000 does not fit/);
    fireEvent.click(screen.getByText('Keep the low 16 bits'));
    expect(container.textContent).toMatch(/turns 40,000 into -25,536/);
    exerciseDemo(container);
    unmount();
  });
});
