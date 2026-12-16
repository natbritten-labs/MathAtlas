import React from 'react';
import { describe, it, expect, vi, afterEach, beforeAll } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { CLTConvergenceDemo } from '@/components/Probability/CentralLimit/CLTConvergenceDemo';

beforeAll(() => {
  // jsdom has no canvas; the demo skips drawing when there is no context.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(cleanup);

describe('CLTConvergenceDemo view toggle', () => {
  it('defaults to the raw view and switches to the standardized one', () => {
    render(<CLTConvergenceDemo />);
    const raw = screen.getByRole('radio', { name: 'Raw sample means' });
    const std = screen.getByRole('radio', { name: /Standardized/ });
    expect(raw).toHaveAttribute('aria-checked', 'true');
    expect(std).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByTestId('clt-axis-label')).toHaveTextContent('x-axis: sample mean x̄');

    fireEvent.click(std);
    expect(std).toHaveAttribute('aria-checked', 'true');
    expect(raw).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByTestId('clt-axis-label')).toHaveTextContent('x-axis: z = (x̄ − μ)/(σ/√n)');
    expect(screen.getByRole('img')).toHaveAttribute('data-view-mode', 'standardized');
  });

  it('handles arrow keys inside the group without letting them reach page navigation', () => {
    const pageNav = vi.fn();
    window.addEventListener('keydown', pageNav);
    render(<CLTConvergenceDemo />);
    const raw = screen.getByRole('radio', { name: 'Raw sample means' });
    raw.focus();
    fireEvent.keyDown(raw, { key: 'ArrowRight' });
    expect(screen.getByRole('radio', { name: /Standardized/ })).toHaveAttribute('aria-checked', 'true');
    expect(pageNav).not.toHaveBeenCalled();
    window.removeEventListener('keydown', pageNav);
  });

  it('reports σ/√n for each panel as n changes', () => {
    render(<CLTConvergenceDemo />);
    expect(screen.getByTestId('clt-sd-readout')).toHaveTextContent('Exponential 1.000');
    fireEvent.change(screen.getByRole('slider'), { target: { value: '25' } });
    expect(screen.getByTestId('clt-sd-readout')).toHaveTextContent('Exponential 0.200');
  });
});
