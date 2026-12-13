import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ZeckendorfDemo } from '@/components/ProofTechniques/StrongInduction/ZeckendorfDemo';
import { TrominoTiling } from '@/components/ProofTechniques/StrongInduction/TrominoTiling';
import { StructuralTree } from '@/components/ProofTechniques/StrongInduction/StructuralTree';
import { driveSliders, exerciseComponent, expectFinite, pressButtons, typeIntoInputs } from './driveDemo';

afterEach(cleanup);

describe('Strong and structural induction demos', () => {
  it('survives every control', () => {
    for (const Demo of [ZeckendorfDemo, TrominoTiling, StructuralTree]) exerciseComponent(Demo);
  });

  it('Zeckendorf: runs the proof on typed numbers, huge ones included, and refuses bad input', () => {
    const { container } = render(<ZeckendorfDemo />);
    expect(container.textContent).toMatch(/100 = F₁₁ \+ 11/);
    expect(container.textContent).toMatch(/exactly one, in teal/);
    fireEvent.click(screen.getByRole('button', { name: 'F₃₀' }));
    expect(container.textContent).toMatch(/is itself a Fibonacci number, F₃₀/);
    fireEvent.click(screen.getByRole('button', { name: '10⁹⁹' }));
    expect(container.textContent).toMatch(/100 digits/);
    pressButtons(container, /n [+−] 1/, 3);
    typeIntoInputs(container);
    fireEvent.change(screen.getByLabelText('Number to represent'), { target: { value: '12.5' } });
    expect(container.textContent).toMatch(/digits only/);
    expectFinite(container);
  });

  it('tromino: runs the recursion level by level to a full tiling', () => {
    const { container } = render(<TrominoTiling />);
    expect(container.textContent).toMatch(/Claim P\(n\)/);
    fireEvent.click(screen.getByRole('button', { name: 'Next level of the proof' }));
    expect(container.textContent).toMatch(/Level 1: each board of side 8/);
    fireEvent.click(screen.getByRole('button', { name: 'Run to the end' }));
    expect(container.textContent).toMatch(/Tiled with 21 trominoes/);
    fireEvent.change(screen.getByLabelText('Board side 2ⁿ'), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run to the end' }));
    expect(container.textContent).toMatch(/Tiled with 341 trominoes/);
    driveSliders(container);
    expectFinite(container);
  });

  it('trees: grows, prunes, inspects and parses bracket strings', () => {
    const { container } = render(<StructuralTree />);
    expect(container.textContent).toMatch(/leaves − internal nodes stays 1/);
    fireEvent.click(screen.getAllByRole('button', { name: /^Leaf at/ })[0]);
    expect((screen.getByLabelText('Bracket string') as HTMLInputElement).value).toBe('((())())()');
    fireEvent.click(screen.getByRole('radio', { name: 'Click to inspect a subtree' }));
    fireEvent.click(screen.getByRole('button', { name: 'Internal node at L' }));
    expect(container.textContent).toMatch(/inductive step for this subtree/);
    fireEvent.change(screen.getByLabelText('Bracket string'), { target: { value: '())(' } });
    expect(container.textContent).toMatch(/closes a bracket that was never opened/);
    fireEvent.change(screen.getByLabelText('Bracket string'), { target: { value: '' } });
    expect(container.textContent).toMatch(/base case of the structural induction/);
    fireEvent.click(screen.getByRole('radio', { name: 'Click to grow a leaf or prune a node' }));
    for (let i = 0; i < 40; i++) {
      const leaf = screen.getAllByRole('button', { name: /^Leaf at/ }).at(-1)!;
      fireEvent.click(leaf);
    }
    expectFinite(container);
  });
});
