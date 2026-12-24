import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ErasedSudoku } from '@/components/Codes/Disguise/ErasedSudoku';
import { OneBadSample } from '@/components/Codes/Disguise/OneBadSample';
import { SevenHats } from '@/components/Codes/Disguise/SevenHats';
import { LoopOnACube } from '@/components/Codes/Iterative/LoopOnACube';
import { TwoDecoders } from '@/components/Codes/Iterative/TwoDecoders';
import { SurfacePatch } from '@/components/Codes/Quantum/SurfacePatch';
import { ThreeQubits } from '@/components/Codes/Quantum/ThreeQubits';
import { DamageMessage } from '@/components/Codes/ReedSolomon/DamageMessage';
import { LoseSomeDisks } from '@/components/Codes/Storage/LoseSomeDisks';

afterEach(cleanup);
const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('what the demos tell the reader', () => {
  it('the cube settles on the loop that was sent', () => {
    render(<LoopOnACube />);
    expect(page()).toContain('4 corners have an odd number');
    press('One more round');
    press('One more round');
    expect(page()).toContain('this is the loop that was sent');
  });

  it('two decoders finish what one cannot', () => {
    render(<TwoDecoders />);
    fireEvent.change(screen.getByLabelText('Turns taken'), { target: { value: '16' } });
    expect(page()).toContain('All 600 bits are right');
  });

  it('text survives three lost disks and not four', () => {
    render(<LoseSomeDisks />);
    press('Destroy one more');
    expect(page()).toContain('3 disks gone and nothing lost');
    expect(page()).toContain('This sentence need not.');
    press('Destroy one more');
    expect(page()).toContain('cannot fit on them');
  });

  it('a line of flips across the patch is silent and fatal', () => {
    render(<SurfacePatch />);
    press('A line from top to bottom');
    expect(page()).toContain('sets off no alarm at all');
    press('Clear');
    press('Flip this qubit');
    expect(page()).toContain('It found exactly the right qubits');
  });

  it('one drifting qubit is always brought back', () => {
    render(<ThreeQubits />);
    for (let i = 0; i < 6; i++) {
      press('Ask whether neighbours agree');
      press('Make the repair');
      expect(page()).toContain('The stored state is back, exactly');
    }
  });

  it('a changed qubit makes the old answer unavailable', () => {
    render(<ThreeQubits />);
    press('Ask whether neighbours agree');
    expect(screen.getByText('After the repair')).toHaveProperty('disabled', false);
    fireEvent.change(screen.getByLabelText('Drift of qubit 1'), { target: { value: '0' } });
    expect(screen.getByText('After the repair')).toHaveProperty('disabled', true);
  });

  it('does not call a word with missing bytes undamaged', () => {
    render(<DamageMessage />);
    press('As many erased');
    expect(page()).toContain('8 gaps filled. The budget is used up exactly.');
    press('Undo all damage');
    expect(page()).toContain('Nothing is damaged');
  });

  it('hats, samples and grids', () => {
    render(<SevenHats />);
    expect(page()).toContain('112 of 128');
    cleanup();
    render(<OneBadSample />);
    press(/^Sample 4, clean/);
    expect(page()).toContain('which is clean. With 2 bad samples');
    cleanup();
    render(<ErasedSudoku />);
    press('Leave only four clues');
    expect(page()).toContain('12 of 16');
    expect(page()).toContain('Only one grid fits');
    press('Erase four that matter');
    expect(page()).toContain('2 complete grids agree');
  });
});
