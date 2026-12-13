import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { HandshakeGraph } from '@/components/ProofTechniques/CountingTwoWays/HandshakeGraph';
import { LatticePaths } from '@/components/ProofTechniques/CountingTwoWays/LatticePaths';
import { CatalanBijections } from '@/components/ProofTechniques/CountingTwoWays/CatalanBijections';
import { driveSliders, exerciseComponent, expectFinite, pressButtons, typeIntoInputs } from './driveDemo';

afterEach(cleanup);

describe('Counting two ways demos', () => {
  it('survives every control', () => {
    for (const Demo of [HandshakeGraph, LatticePaths, CatalanBijections]) exerciseComponent(Demo);
  });

  it('handshake: drawing edges keeps the counts equal and the odd count even', () => {
    const { container } = render(<HandshakeGraph />);
    fireEvent.click(screen.getByRole('button', { name: 'No edges' }));
    expect(container.textContent).toMatch(/0 \+ 0 \+ 0 \+ 0 \+ 0 \+ 0 \+ 0 = 0 = 2 × 0/);
    fireEvent.click(screen.getByRole('button', { name: /^Vertex 1,/ }));
    expect(container.textContent).toMatch(/Vertex v1 is selected/);
    fireEvent.click(screen.getByRole('button', { name: /^Vertex 2,/ }));
    expect(container.textContent).toMatch(/You added the edge v1v2/);
    expect(container.textContent).toMatch(/It is 2: still even/);
    fireEvent.click(screen.getByRole('button', { name: /^Vertex 2,/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Vertex 3,/ }));
    expect(container.textContent).toMatch(/It is 2: still even/);
    fireEvent.click(screen.getByRole('button', { name: 'Every edge' }));
    expect(container.textContent).toMatch(/= 42 = 2 × 21/);
    driveSliders(container);
    expectFinite(container);
  });

  it('lattice paths: Pascal split and the subset bijection', () => {
    const { container } = render(<LatticePaths />);
    expect(container.textContent).toMatch(/20 = 10 \+ 10/);
    pressButtons(container, /^Next path$/, 25);
    expect(container.textContent).toMatch(/\d+ of 20/);
    fireEvent.click(screen.getByRole('radio', { name: 'Row sum: paths and subsets' }));
    expect(container.textContent).toMatch(/goes up at steps 2, 3, 5/);
    fireEvent.click(screen.getByRole('button', { name: '1' }));
    expect(container.textContent).toMatch(/goes up at steps 1, 2, 3, 5/);
    expect(container.textContent).toMatch(/64All subsets/);
    driveSliders(container);
    expectFinite(container);
  });

  it('Catalan: draws every object, refuses bad strings, and follows a pair across', () => {
    const { container } = render(<CatalanBijections />);
    expect(container.textContent).toMatch(/all four families have C4 = 14 members/);
    fireEvent.click(screen.getByRole('button', { name: 'Triangle 2' }));
    expect(container.textContent).toMatch(/Pair 2: its “\(” is an up-step/);
    fireEvent.change(screen.getByLabelText('Bracket string'), { target: { value: '())(' } });
    expect(container.textContent).toMatch(/never opened/);
    fireEvent.change(screen.getByLabelText('Bracket string'), { target: { value: '()()()()()()()()()' } });
    expect(container.textContent).toMatch(/the pictures here go up to 8/);
    fireEvent.change(screen.getByLabelText('Bracket string'), { target: { value: '' } });
    expect(container.textContent).toMatch(/The empty string/);
    fireEvent.click(screen.getByRole('button', { name: 'Next object' }));
    expect(container.textContent).toMatch(/1 of 14/);
    pressButtons(container, /^Next object$/, 14);
    expect(container.textContent).toMatch(/1 of 14/);
    typeIntoInputs(container, ['((((((((()))))))))', '(((((((())))))))', '[()]', 'x']);
    expectFinite(container);
  });
});
