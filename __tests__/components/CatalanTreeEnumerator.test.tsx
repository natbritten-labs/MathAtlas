import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { CatalanTreeEnumerator } from '@/components/Algorithms/CatalanTreeEnumerator';

afterEach(cleanup);

function setN(n: number) {
  fireEvent.change(screen.getByRole('slider', { name: 'n (nodes/pairs)' }), { target: { value: String(n) } });
}

const current = () => screen.getByText(/^Structure \d+ of \d+$/).textContent;

describe('the Catalan structure selector', () => {
  it('offers every one of the 42 structures at n = 5', () => {
    render(<CatalanTreeEnumerator />);
    setN(5);
    expect(screen.getAllByRole('radio')).toHaveLength(42);
    fireEvent.click(screen.getByRole('radio', { name: 'Structure 42' }));
    expect(current()).toBe('Structure 42 of 42');
    expect(screen.getByRole('radio', { name: 'Structure 42' })).toHaveAttribute('aria-checked', 'true');
  });

  it('steps with Previous and Next, wrapping at the ends', () => {
    render(<CatalanTreeEnumerator />);
    setN(4);
    fireEvent.click(screen.getByRole('button', { name: 'Previous structure' }));
    expect(current()).toBe('Structure 14 of 14');
    fireEvent.click(screen.getByRole('button', { name: 'Next structure' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next structure' }));
    expect(current()).toBe('Structure 2 of 14');
  });

  it('claims the arrow keys it handles, moving focus along the radios', () => {
    render(<CatalanTreeEnumerator />);
    setN(5);
    const fourteen = screen.getByRole('radio', { name: 'Structure 14' });
    fireEvent.click(fourteen);
    fourteen.focus();
    const handled = !fireEvent.keyDown(fourteen, { key: 'ArrowRight' });
    expect(handled).toBe(true);
    expect(current()).toBe('Structure 15 of 42');
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Structure 15' }));
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(current()).toBe('Structure 42 of 42');
    expect(fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight', metaKey: true })).toBe(true);
    expect(current()).toBe('Structure 42 of 42');
  });

  it('returns to the first structure when n changes', () => {
    render(<CatalanTreeEnumerator />);
    setN(5);
    fireEvent.click(screen.getByRole('radio', { name: 'Structure 30' }));
    setN(3);
    expect(current()).toBe('Structure 1 of 5');
    expect(screen.getAllByRole('radio')).toHaveLength(5);
  });

  it('marks which representation is showing', () => {
    render(<CatalanTreeEnumerator />);
    fireEvent.click(screen.getByRole('button', { name: 'Trees' }));
    expect(screen.getByRole('button', { name: 'Trees' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'All Three' })).toHaveAttribute('aria-pressed', 'false');
  });
});
