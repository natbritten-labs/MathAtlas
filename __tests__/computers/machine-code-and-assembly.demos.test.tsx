import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EncoderDemo } from '@/components/HowComputersWork/MachineCode/EncoderDemo';
import { AssemblyEditorDemo } from '@/components/HowComputersWork/MachineCode/AssemblyEditorDemo';
import { MemoryLoopDemo } from '@/components/HowComputersWork/MachineCode/MemoryLoopDemo';
import { exerciseDemo, installResizeObserver, settleUntil } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Machine Code and Assembly demos', () => {
  it('EncoderDemo encodes, expands li, and decodes hex', () => {
    const { container, unmount } = render(<EncoderDemo />);
    expect(container.textContent).toMatch(/addi a0, a0, -3 = 0xffd50513/);
    fireEvent.click(screen.getByText('li t0, 100000'));
    expect(container.textContent).toMatch(/2 real instructions, lui t0, 0x18 then addi t0, t0, 1696/);
    fireEvent.click(screen.getByText('Hex word → instruction'));
    expect(container.textContent).toMatch(/beq t0, t1, -8 = 0xfe628ce3/);
    const input = container.querySelector<HTMLInputElement>('input[type="text"]')!;
    fireEvent.change(input, { target: { value: 'ffffffff' } });
    expect(container.textContent).toMatch(/is not an instruction this machine knows/);
    exerciseDemo(container);
    unmount();
  });

  it('AssemblyEditorDemo runs presets, reports errors by line and stops runaway loops', async () => {
    const { container, unmount } = render(<AssemblyEditorDemo />);
    fireEvent.click(screen.getByText('Run'));
    await settleUntil(container, /Finished after/);
    expect(container.textContent).toMatch(/Finished after \d+ instructions with a0 = 55/);
    const editor = container.querySelector('textarea')!;
    fireEvent.change(editor, { target: { value: 'li a0, 1\nfrob a0\n' } });
    expect(container.textContent).toMatch(/Line 2:/);
    fireEvent.change(editor, { target: { value: 'loop:\n  addi a0, a0, 1\n  j loop' } });
    fireEvent.click(screen.getByText('Run'));
    await settleUntil(container, /Stopped after/, 15000);
    expect(container.textContent).toMatch(/Stopped after 200,000 instructions/);
    exerciseDemo(container);
    unmount();
  }, 30000);

  it('MemoryLoopDemo steps to memory accesses and sorts the reader’s array', async () => {
    const { container, unmount } = render(<MemoryLoopDemo />);
    fireEvent.click(screen.getByText('Step to the next memory access'));
    expect(container.textContent).toMatch(/lw t3, 0\(t1\) loaded 9 from 0x2000, which is element 0/);
    const input = container.querySelector<HTMLInputElement>('input[type="text"]')!;
    fireEvent.change(input, { target: { value: '5, -2, 7, 0' } });
    fireEvent.click(screen.getByText('Run to the end'));
    await settleUntil(container, /Sorted:/);
    expect(container.textContent).toMatch(/Sorted: −2, 0, 5, 7/);
    fireEvent.click(screen.getByText('Sum an array'));
    fireEvent.click(screen.getByText('Run to the end'));
    await settleUntil(container, /Done: a0/);
    expect(container.textContent).toMatch(/Done: a0 = 31, the sum of all 8 words, after 8 loads/);
    exerciseDemo(container);
    unmount();
  });
});
