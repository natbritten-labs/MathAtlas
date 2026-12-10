import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ColouringGrid } from '@/components/KnotTheory/Colourings/ColouringGrid';
import { SpellingAKnot } from '@/components/KnotTheory/KnotDiagrams/SpellingAKnot';
import { UnknotDetectors } from '@/components/KnotTheory/WhereItStands/UnknotDetectors';

afterEach(cleanup);

describe('Knot Theory demos survive awkward input', () => {
  it('the colouring grid keeps working when a picked knot drops out of it', () => {
    render(<ColouringGrid />);
    fireEvent.click(screen.getByRole('radio', { name: '10 crossings' }));
    const rows = screen.getAllByRole('button', { pressed: false }).filter((b) => b.textContent?.startsWith('10'));
    fireEvent.click(rows[rows.length - 1]);
    expect(() => fireEvent.click(screen.getByRole('radio', { name: '6 crossings' }))).not.toThrow();
    expect(screen.getAllByRole('button', { pressed: true }).some((b) => b.textContent?.startsWith('10'))).toBe(false);
  });

  it('a PD code that parses but cannot be drawn gives a message, not a crash', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<SpellingAKnot />);
    fireEvent.click(screen.getByRole('radio', { name: 'PD' }));
    for (const code of ['X[2,1,1,2]', 'X[1,5,2,4] X[3,1,4,6] X[5,3,6,2] X[7,7,8,8]']) {
      fireEvent.change(screen.getByLabelText('PD code'), { target: { value: code } });
      fireEvent.click(screen.getByRole('button', { name: 'Draw it' }));
      expect(screen.getByText(/That code was not drawn/)).toBeTruthy();
    }
  });

  it('the unknot detectors wait for the 11-crossing table instead of crashing', () => {
    render(<UnknotDetectors />);
    expect(() => fireEvent.click(screen.getByRole('radio', { name: 'Conway knot' }))).not.toThrow();
    expect(screen.getByRole('radio', { name: 'Conway knot' }).getAttribute('aria-checked')).toBe('true');
  });
});
