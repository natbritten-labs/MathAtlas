import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TacticProver } from '@/components/ProofTechniques/ProofsAndComputers/TacticProver';
import { ColouringSolver } from '@/components/ProofTechniques/ProofsAndComputers/ColouringSolver';
import { ProofTimeline } from '@/components/ProofTechniques/ProofsAndComputers/ProofTimeline';
import { exerciseComponent, expectFinite } from './driveDemo';

afterEach(cleanup);

const tactic = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('Proofs and computers demos', () => {
  it('survives every control', () => {
    for (const Demo of [TacticProver, ColouringSolver, ProofTimeline]) exerciseComponent(Demo);
  });

  it('checks a proof of P ∧ Q → Q ∧ P tactic by tactic', () => {
    const { container } = render(<TacticProver />);
    expect(container.textContent).toMatch(/true in every row/);
    for (const t of ['intro', 'cases h1', 'constructor', 'exact h3', 'exact h2']) tactic(t);
    expect(container.textContent).toMatch(/No goals\. Proof complete\./);
    expect(container.textContent).toMatch(/No classical rule was used/);
    tactic('Undo');
    expect(container.textContent).not.toMatch(/Proof complete/);
  });

  it('accepts typed tactics, rejects bad ones, and needs by_contra for excluded middle', () => {
    const { container } = render(<TacticProver />);
    tactic('Excluded middle');
    const input = screen.getByLabelText('Tactic');
    for (const t of ['by_contra', 'apply h1', 'right', 'intro', 'apply h1', 'left', 'exact h2']) {
      fireEvent.change(input, { target: { value: t } });
      tactic('Run');
    }
    expect(container.textContent).toMatch(/This proof used by_contra, the classical rule/);
    tactic('Restart proof');
    const fresh = screen.getByLabelText('Tactic');
    fireEvent.change(fresh, { target: { value: 'exact h7' } });
    tactic('Run');
    expect(container.textContent).toMatch(/There is no hypothesis called h7/);
    fireEvent.change(fresh, { target: { value: 'delete everything' } });
    tactic('Run');
    expect(container.textContent).toMatch(/is not one of the tactics/);
  });

  it('says no proof exists for a formula with a false row', () => {
    const { container } = render(<TacticProver />);
    fireEvent.change(screen.getByLabelText('Goal formula'), { target: { value: '(P -> Q) -> Q' } });
    tactic('Prove this');
    expect(container.textContent).toMatch(/No proof exists: the truth table has a false row \(P = F, Q = F\)/);
    fireEvent.change(screen.getByLabelText('Goal formula'), { target: { value: 'P &&' } });
    tactic('Prove this');
    expect(container.textContent).toMatch(/ends too early|left/);
  });

  it('finds a colouring, proves S(3) = 13, and reports its cap', async () => {
    const { container } = render(<ColouringSolver />);
    expect(await screen.findByText(/^Colourable\. The colouring above was checked again/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'x + y = z, k colours' }));
    expect(await screen.findByText(/n = 13 is the largest that works for 3 colours/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('n for Schur triples'), { target: { value: '14' } });
    expect(await screen.findByText(/This proves S\(3\) = 13/)).toBeTruthy();
    expectFinite(container);
  }, 30_000);

  it('filters the timeline and explains each kind of checking', () => {
    const { container } = render(<ProofTimeline />);
    expect(container.textContent).toMatch(/The Four Colour Theorem/);
    fireEvent.click(screen.getByRole('radio', { name: 'SAT solving' }));
    expect(container.textContent).toMatch(/Boolean Pythagorean triples/);
    expect(container.textContent).toMatch(/A “yes” comes with a colouring anyone can check/);
    fireEvent.click(screen.getByRole('button', { name: 'Later' }));
    expect(container.textContent).toMatch(/Schur number five/);
    fireEvent.click(screen.getByRole('radio', { name: 'AI systems' }));
    expect(container.textContent).toMatch(/AlphaProof/);
    fireEvent.click(screen.getByRole('button', { name: 'Earlier' }));
    expect(container.textContent).toMatch(/unit-distance/);
  });
});
