import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PaintTheEdge } from '@/components/ComplexAnalysis/Harmonic/PaintTheEdge';
import { LaurentRings } from '@/components/ComplexAnalysis/Series/LaurentRings';

afterEach(cleanup);

describe('handles that snap', () => {
  it.each([
    ['the centre of a Laurent ring leaves 0', LaurentRings, /^The centre c/, ['ArrowRight']],
    ['the brush moves along the edge', PaintTheEdge, /^The brush on the edge/, ['ArrowRight', 'ArrowDown']],
  ] as const)('%s with the arrow keys', (_, Demo, name, keys) => {
    render(<Demo />);
    const label = () => screen.getByRole('button', { name }).getAttribute('aria-label');
    const before = label();
    for (const key of keys) fireEvent.keyDown(screen.getByRole('button', { name }), { key });
    expect(label()).not.toBe(before);
  });
});
