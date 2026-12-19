import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { RootDragger } from '@/components/Functions/Polynomials/RootDragger';
import { ZoomOut } from '@/components/Functions/Polynomials/ZoomOut';
import { ThroughThePoints } from '@/components/Functions/Polynomials/ThroughThePoints';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('Polynomials demos', () => {
  it('survive every control', () => {
    for (const Demo of [RootDragger, ZoomOut, ThroughThePoints]) exerciseComponent(Demo);
  });

  it('roots: the expanded formula follows, and double roots touch', () => {
    const { container } = render(<RootDragger />);
    expect(container.textContent).toContain('(x + 3)x(x − 2)= x³ + x² − 6x');
    press('A double root');
    expect(container.textContent).toContain('(x + 2)²(x − 2)');
    expect(container.textContent).toMatch(/touches the axis and turns back/);
    const root = container.querySelector('[data-handle="Root 3"]')!;
    for (let i = 0; i < 8; i++) fireEvent.keyDown(root, { key: 'ArrowLeft' });
    expect(container.textContent).toMatch(/3 equal factors\. An odd power changes sign/);
  });

  it('zooming out shrinks the gap to the highest power', () => {
    const { container } = render(<ZoomOut />);
    const gap = () => Number(/(?:than|to) ([\d.]+)% of the half-height/.exec(container.textContent ?? '')?.[1]);
    const near = gap();
    fireEvent.change(screen.getByLabelText('Zoom out'), { target: { value: '3' } });
    expect(near).toBeGreaterThan(20);
    expect(gap()).toBeLessThan(0.1);
    expect(container.textContent).toMatch(/down on the left and up on the right/);
  });

  it('interpolation: exact at the points, and worse with more evenly spaced ones', () => {
    const { container } = render(<ThroughThePoints />);
    expect(container.textContent).toMatch(/5 points, and one polynomial of degree 4/);
    const worst = () => Number(/by up to ([\d.]+) in between/.exec(container.textContent ?? '')?.[1]);
    const at = (n: number) => {
      fireEvent.change(screen.getByLabelText('Number of points'), { target: { value: String(n) } });
      return worst();
    };
    fireEvent.click(screen.getByRole('radio', { name: 'Evenly spaced on a curve' }));
    expect(worst()).toBeCloseTo(1.92, 1);
    expect(at(21)).toBeGreaterThan(50);
    fireEvent.click(screen.getByRole('radio', { name: 'Crowded near the ends' }));
    const few = at(5);
    expect(at(21)).toBeLessThan(few / 5);
  });
});
