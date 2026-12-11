import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LetterSort } from '@/components/Topology/Basics/LetterSort';
import { MugToDoughnut } from '@/components/Topology/Basics/MugToDoughnut';
import { EulerBuilder } from '@/components/Topology/Basics/EulerBuilder';
import { driveOptions, driveSliders, expectFinite, pressButtons } from './driveDemo';

afterEach(cleanup);

describe('What Is Topology? demos', () => {
  it('sorts the letters and reacts to every letter, sort and style of Q', () => {
    const { container } = render(<LetterSort />);
    driveOptions(container, false);
    for (const letter of ['Q', 'K', 'B', 'O']) {
      fireEvent.click(screen.getByRole('button', { name: `Letter ${letter}` }));
      expectFinite(container);
    }
    expect(container.textContent).toMatch(/Q/);
  });

  it('scrubs the mug to the doughnut without a WebGL context', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<MugToDoughnut />);
    driveSliders(container);
    pressButtons(container);
    expectFinite(container);
  });

  it('cuts, raises and drills every solid and keeps counting', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<EulerBuilder />);
    const solids = screen.getAllByRole('radio');
    for (let i = 0; i < solids.length; i++) {
      fireEvent.click(screen.getAllByRole('radio')[i]);
      for (let k = 0; k < 20; k++) {
        for (const name of [/Cut off a corner/, /Raise a pyramid/, /Drill a tunnel/]) {
          const b = screen.getByRole('button', { name });
          if (!(b as HTMLButtonElement).disabled) fireEvent.click(b);
        }
      }
      expectFinite(container);
      expect(screen.getByText('Every edge on two faces').previousSibling?.textContent).toBe('yes');
    }
    fireEvent.click(screen.getByRole('radio', { name: 'Cube' }));
    fireEvent.click(screen.getByRole('button', { name: /Drill a tunnel/ }));
    expect(screen.getByText('V − E + F').previousSibling?.textContent).toBe('0');
  });
});
