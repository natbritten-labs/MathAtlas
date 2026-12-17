import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EcaBrowserDemo } from '@/components/TheoryOfComputation/TinyUniversalSystems/EcaBrowserDemo';
import { Rule110Demo } from '@/components/TheoryOfComputation/TinyUniversalSystems/Rule110Demo';
import { pictureColumns, TagSystemsDemo } from '@/components/TheoryOfComputation/TinyUniversalSystems/TagSystemsDemo';
import { runTag, POST_TAG } from '@/lib/computation/tag';
import { exerciseDemo, expectFinite, installResizeObserver, typeIntoInputs } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Tiny Universal Systems demos', () => {
  it('EcaBrowserDemo names the symmetric partners of a rule', () => {
    const { container, unmount } = render(<EcaBrowserDemo />);
    expect(container.textContent).toMatch(/mirror image is rule 124, its complement \(swap 0 and 1\) rule 137, and both together rule 193/);
    fireEvent.click(screen.getByText('Rule 90'));
    expect(container.textContent).toMatch(/Sierpiński triangle/);
    typeIntoInputs(container);
    exerciseDemo(container);
    unmount();
  });

  it('Rule110Demo measures glider A at speed 2/3', () => {
    const { container, unmount } = render(<Rule110Demo />);
    expect(container.textContent).toMatch(/Glider A: .*repeats every 3 generations and moves 2 cells right/);
    expectFinite(container);
    exerciseDemo(container);
    unmount();
  });

  it('the tag picture is as wide as the longest word, not the shortest', () => {
    const run = runTag(POST_TAG, 'babbaabbbaab', 3000, 20_000, 601);
    expect(pictureColumns(run.words)).toBe(56);
    expect(pictureColumns(['a'.repeat(900)])).toBe(400);
    expect(pictureColumns([])).toBe(1);
  });

  it('TagSystemsDemo runs Post’s system to a halt and a cycle', () => {
    const { container, unmount } = render(<TagSystemsDemo />);
    expect(container.textContent).toMatch(/Halted after 418 steps/);
    fireEvent.click(screen.getByText('baabaa'));
    expect(container.textContent).toMatch(/so it cycles for ever/);
    fireEvent.click(screen.getByText('Cyclic tag system'));
    expectFinite(container);
    typeIntoInputs(container, ['', 'a ->', 'a -> b', 'xyz', '1 0 1']);
    exerciseDemo(container);
    unmount();
  });
});
