import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RamDemo } from '@/components/HowComputersWork/Memory/RamDemo';
import { DramDemo } from '@/components/HowComputersWork/Memory/DramDemo';
import { AddressMapDemo } from '@/components/HowComputersWork/Memory/AddressMapDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Memory demos', () => {
  it('RamDemo reads the addressed word and writes only that word', () => {
    const { container, unmount } = render(<RamDemo />);
    expect(container.textContent).toMatch(/so the output is 0101 = 5/);
    fireEvent.click(screen.getByText('Write 12 to address 2'));
    expect(container.textContent).toMatch(/so the output is 1100 = 12.*The last write put 12 at address 2/);
    fireEvent.click(screen.getByText('01'));
    expect(container.textContent).toMatch(/output is 1001 = 9/);
    fireEvent.click(screen.getByText('8 words (3 address bits)'));
    expect(container.textContent).toMatch(/8 words of 4 bits need 32 flip-flops/);
    exerciseDemo(container);
    unmount();
  });

  it('DramDemo states the retention time and flags a refresh that is too slow', () => {
    const { container, unmount } = render(<DramDemo />);
    expect(container.textContent).toMatch(/full cell takes 8\.3 to fall to half charge/);
    const [refresh] = container.querySelectorAll<HTMLInputElement>('input[type="range"]');
    fireEvent.change(refresh, { target: { value: '20' } });
    expect(container.textContent).toMatch(/Too slow\./);
    fireEvent.change(refresh, { target: { value: '41' } });
    expect(container.textContent).toMatch(/With no refresh/);
    exerciseDemo(container);
    unmount();
  });

  it('AddressMapDemo sizes address spaces and finds regions', () => {
    const { container, unmount } = render(<AddressMapDemo />);
    expect(container.textContent).toMatch(/2\s*16 = 65,536 addresses, 64 KiB/);
    expect(container.textContent).toMatch(/0xfff8 is in the stack region/);
    expect(container.textContent).toMatch(/pushing the stack down to 0xffd0/);
    const slider = container.querySelector<HTMLInputElement>('input[type="range"]')!;
    fireEvent.change(slider, { target: { value: '32' } });
    expect(container.textContent).toMatch(/4 GiB/);
    exerciseDemo(container);
    unmount();
  });
});
