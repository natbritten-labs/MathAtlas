import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PigeonholeBoxes } from '@/components/ProofTechniques/PigeonholePrinciple/PigeonholeBoxes';
import { ErdosSzekeres } from '@/components/ProofTechniques/PigeonholePrinciple/ErdosSzekeres';
import { EqualSubsets } from '@/components/ProofTechniques/PigeonholePrinciple/EqualSubsets';
import { DirichletBoxes } from '@/components/ProofTechniques/PigeonholePrinciple/DirichletBoxes';
import { driveSliders, exerciseComponent, expectFinite, typeIntoInputs } from './driveDemo';

afterEach(cleanup);

describe('Pigeonhole demos', () => {
  it('survives every control', () => {
    for (const Demo of [PigeonholeBoxes, ErdosSzekeres, EqualSubsets, DirichletBoxes]) exerciseComponent(Demo);
  });

  it('boxes: reacts to the reader’s placements', () => {
    const { container } = render(<PigeonholeBoxes />);
    expect(container.textContent).toMatch(/no two together/);
    fireEvent.click(screen.getByRole('button', { name: 'Drop an object in box 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Drop an object in box 1' }));
    expect(container.textContent).toMatch(/above the guaranteed 2/);
    fireEvent.click(screen.getByRole('button', { name: 'Spread evenly' }));
    expect(container.textContent).toMatch(/the least possible/);
    fireEvent.click(screen.getByRole('button', { name: 'Empty the boxes' }));
    expect(container.textContent).toMatch(/Click the boxes to drop objects in/);
    for (let i = 0; i < 60; i++) fireEvent.click(screen.getByRole('button', { name: 'Drop an object in box 3' }));
    expect(container.textContent).toMatch(/Objects n \(up to 48\)/);
    driveSliders(container);
    expectFinite(container);
  });

  it('Erdős–Szekeres: explains labels, the tight block sequence and the escape', () => {
    const { container } = render(<ErdosSzekeres />);
    expect(container.textContent).toMatch(/labels fit in the dashed 3 × 3 block/);
    fireEvent.click(screen.getAllByRole('button', { name: /^Term 1,/ })[0]);
    expect(container.textContent).toMatch(/Term 1 \(value \d+\) has label \(1, 1\)/);
    fireEvent.click(screen.getByRole('button', { name: 'Blocks: n² terms, no long run' }));
    expect(container.textContent).toMatch(/9 = 3² terms and the longest monotone run has only 3/);
    fireEvent.click(screen.getByRole('button', { name: 'Append a new largest term' }));
    expect(container.textContent).toMatch(/10 terms, but only 9 labels fit/);
    fireEvent.change(screen.getByLabelText('Sequence'), { target: { value: '1, 2, 2' } });
    expect(container.textContent).toMatch(/2 appears twice/);
    typeIntoInputs(container);
    expectFinite(container);
  });

  it('equal subsets: finds a match among ten numbers and none among powers of two', () => {
    const { container } = render(<EqualSubsets />);
    expect(container.textContent).toMatch(/1,023 subsets but only \d+ possible totals/);
    fireEvent.click(screen.getByRole('button', { name: 'Powers of two' }));
    expect(container.textContent).toMatch(/No two subsets share a total/);
    fireEvent.click(screen.getByRole('button', { name: 'The ten largest' }));
    expect(container.textContent).toMatch(/1,023 subsets but only 945 possible totals/);
    fireEvent.change(screen.getByLabelText('Numbers'), { target: { value: '5, 100' } });
    expect(container.textContent).toMatch(/from 1 to 99/);
    expectFinite(container);
  });

  it('Dirichlet: shows the shared box, handles rational and bad input', () => {
    const { container } = render(<DirichletBoxes />);
    expect(container.textContent).toMatch(/8 points \(q = 0 to 7\), 7 boxes/);
    fireEvent.click(screen.getByRole('radio', { name: 'Your own' }));
    fireEvent.change(screen.getByLabelText('Your α'), { target: { value: '3/5' } });
    expect(container.textContent).toMatch(/is exactly the whole number 3/);
    fireEvent.change(screen.getByLabelText('Your α'), { target: { value: '1/0' } });
    expect(container.textContent).toMatch(/denominator 0/);
    typeIntoInputs(container);
    driveSliders(container);
    expectFinite(container);
  });
});
