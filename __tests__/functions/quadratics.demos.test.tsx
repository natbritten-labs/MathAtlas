import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ThreeForms } from '@/components/Functions/Quadratics/ThreeForms';
import { SquareWithSquares } from '@/components/Functions/Quadratics/SquareWithSquares';
import { QuadraticSolver } from '@/components/Functions/Quadratics/QuadraticSolver';
import { ThrownBall } from '@/components/Functions/Quadratics/ThrownBall';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);

describe('Quadratics demos', () => {
  it('survive every control', () => {
    for (const Demo of [ThreeForms, SquareWithSquares, QuadraticSolver, ThrownBall]) exerciseComponent(Demo);
  });

  it('three forms stay in step while the vertex moves', () => {
    const { container } = render(<ThreeForms />);
    expect(container.textContent).toContain('x² − 2x − 3');
    expect(container.textContent).toContain('(x − 1)² − 4');
    expect(container.textContent).toContain('(x + 1)(x − 3)');
    const vertex = container.querySelector('[data-handle="Vertex"]')!;
    for (let i = 0; i < 8; i++) fireEvent.keyDown(vertex, { key: 'ArrowUp' });
    expect(container.textContent).toMatch(/run together into one/);
    fireEvent.keyDown(vertex, { key: 'ArrowUp' });
    expect(container.textContent).toMatch(/never reaches zero/);
  });

  it('areas solve x² + 10x = 39', () => {
    const { container } = render(<SquareWithSquares />);
    fireEvent.click(screen.getByRole('radio', { name: '3. Fill the corner' }));
    expect(container.textContent).toMatch(/39 \+ 25 = 64 and side 8\. Its side is also x \+ 5, so x = 8 − 5 = 3\./);
  });

  it('solver handles two, one, no and degenerate solutions', () => {
    const { container } = render(<QuadraticSolver />);
    expect(container.textContent).toMatch(/x = −0\.618034 and x = 1\.61803/);
    fireEvent.click(screen.getByRole('button', { name: 'x² − 6x + 9' }));
    expect(container.textContent).toMatch(/One solution, x = 3/);
    fireEvent.click(screen.getByRole('button', { name: 'x² + 2x + 5' }));
    expect(container.textContent).toMatch(/−1 ± 2i/);
    fireEvent.change(screen.getByLabelText('a'), { target: { value: '0' } });
    expect(container.textContent).toMatch(/only a straight line, and its one zero is x = −2\.5/);
  });

  it('a throw rises and falls by each world’s own gravity', () => {
    const { container } = render(<ThrownBall />);
    expect(container.textContent).toMatch(/h = −4\.9t² \+ 11\.5t \+ 1\.5/);
    fireEvent.click(screen.getByRole('radio', { name: 'Moon, g = 1.6' }));
    expect(container.textContent).toMatch(/h = −0\.8t² \+ 11\.5t \+ 1\.5/);
  });
});
