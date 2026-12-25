import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FightTheSolver } from '@/components/Logic/Sat/FightTheSolver';
import { PackTheBoard } from '@/components/Logic/Sat/PackTheBoard';
import { BuriedChest } from '@/components/Logic/Modal/BuriedChest';
import { ResolutionProver } from '@/components/Logic/Machines/ResolutionProver';
import { EqualityEngine } from '@/components/Logic/Machines/EqualityEngine';
import { MachineProofs } from '@/components/Logic/Machines/MachineProofs';
import { ProofNumber } from '@/components/Logic/Godel/ProofNumber';
import { TableauBuilderDemo } from '@/components/Logic/Tableaux/TableauBuilderDemo';
import { DecisionDiagramDemo } from '@/components/Logic/NormalForms/DecisionDiagramDemo';
import { MILESTONES } from '@/lib/logic/history';

afterEach(cleanup);
const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const until = async (words: string) => {
  for (let i = 0; i < 200 && !page().includes(words); i++) await act(() => new Promise((r) => setTimeout(r, 50)));
  expect(page()).toContain(words);
};

describe('what the demos tell the reader', () => {
  it('lets one choice run into a clash and learns from it', async () => {
    render(<FightTheSolver />);
    await until('somebody has to choose');
    press('Make x true');
    await until('One demand has lost all its letters');
    press('Find out what went wrong');
    expect(page()).toContain('¬x ∨ ¬d');
  }, 20_000);

  it('knows that dominoes cannot cover a board without two opposite corners', async () => {
    render(<PackTheBoard />);
    press('Can it be covered?');
    await until('No. The solver has a proof');
  }, 20_000);

  it('counts the places down to one', () => {
    render(<BuriedChest />);
    for (let i = 0; i < 3; i++) press('Hear the next line');
    expect(page()).toContain('is left');
    expect(page()).not.toMatch(/\b1 (places|crosses)\b/);
  });

  it('proves the mansion and says how much was wasted', async () => {
    render(<ResolutionProver />);
    press('the mansion');
    press('Let the machine do it');
    await until('Proved.');
    expect(page()).toContain('1,620');
  }, 20_000);

  it('settles both equations correctly', () => {
    render(<EqualityEngine />);
    press('To the end');
    expect(page()).toContain('so the equation follows');
    press('three and six');
    press('To the end');
    expect(page()).not.toContain('so the equation follows');
  });

  it('walks through every milestone and shows its status', () => {
    render(<MachineProofs />);
    const seen = new Set<string>();
    for (const _ of MILESTONES) {
      press('Later');
      for (const m of MILESTONES) if (page().includes(m.story)) { seen.add(m.id); expect(page()).toContain(m.status); }
    }
    expect(seen.size).toBe(MILESTONES.length);
  });

  it('calls a spoiled proof no proof, and mends it', () => {
    render(<ProofNumber />);
    expect(page()).toContain('This number is a proof of');
    press('Spoil the last line');
    expect(page()).toContain('This number is not a proof');
    press('Put it right again');
    expect(page()).toContain('This number is a proof of');
  });

  it('keeps singular and plural straight in the first tree', () => {
    render(<TableauBuilderDemo />);
    for (let i = 0; i < 2; i++) {
      expect(page()).not.toMatch(/\b1 formulas are\b|\b1 branches are\b/);
      press('Take back');
    }
    expect(page()).toContain('1 formula is waiting');
  });

  it('moves a letter with the arrow keys without moving its element, which would end a drag', () => {
    render(<DecisionDiagramDemo />);
    const a = screen.getByRole('slider', { name: /^Letter a,/ });
    const before = a.previousElementSibling;
    fireEvent.keyDown(a, { key: 'ArrowDown' });
    expect(a.getAttribute('aria-valuenow')).toBe('2');
    expect(a.isConnected && a.previousElementSibling === before).toBe(true);
  });
});
