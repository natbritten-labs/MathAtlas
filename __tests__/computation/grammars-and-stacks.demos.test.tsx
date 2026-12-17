import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GrammarDemo } from '@/components/TheoryOfComputation/GrammarsAndStacks/GrammarDemo';
import { AmbiguityDemo } from '@/components/TheoryOfComputation/GrammarsAndStacks/AmbiguityDemo';
import { PdaDemo } from '@/components/TheoryOfComputation/GrammarsAndStacks/PdaDemo';
import { exerciseDemo, installResizeObserver, typeIntoInputs } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Grammars and Stacks demos', () => {
  it('GrammarDemo generates, parses with CYK and derives', () => {
    const { container, unmount } = render(<GrammarDemo />);
    expect(container.textContent).toMatch(/aaabbb is in the language.*exactly one parse tree/);
    expect(container.textContent).toMatch(/S ⇒ aSb ⇒ aaSbb ⇒ aaaSbbb ⇒ aaabbb/);
    expect(container.textContent).toMatch(/Shortest words generated: εabaabbaaabbbaaaabbbb/);
    fireEvent.change(screen.getByLabelText('Word to parse'), { target: { value: 'aabbb' } });
    expect(container.textContent).toMatch(/aabbb is not in the language/);
    fireEvent.click(screen.getByText('Arithmetic'));
    expect(container.textContent).toMatch(/1\+2\*3 is in the language/);
    const grammar = screen.getByLabelText('Grammar (capital letters are nonterminals; | separates alternatives)');
    fireEvent.change(grammar, { target: { value: 'S -> S S | a' } });
    fireEvent.change(screen.getByLabelText('Word to parse'), { target: { value: 'aaaa' } });
    expect(container.textContent).toMatch(/5 different parse trees: the grammar is ambiguous/);
    fireEvent.change(grammar, { target: { value: 's -> a' } });
    expect(container.textContent).toMatch(/line 1/i);
    typeIntoInputs(container, ['', 'S ->', 'S -> S', 'S -> SS | SS | ε', 'S -> aSb\nT -> U', '->', 'S -> ' + 'a'.repeat(20)]);
    exerciseDemo(container);
    unmount();
  });

  it('AmbiguityDemo shows two trees worth 7 and 9, then one', () => {
    const { container, unmount } = render(<AmbiguityDemo />);
    expect(container.textContent).toMatch(/2 parse trees for the same string.*give 7, 9|2 parse trees for the same string.*give 9, 7/);
    expect(container.querySelectorAll('svg').length).toBe(2);
    fireEvent.click(screen.getByText('Sums of products'));
    expect(container.textContent).toMatch(/One parse tree, so one meaning: 1\+2\*3 = 7/);
    fireEvent.change(screen.getByLabelText('Expression'), { target: { value: '(1+2)*3' } });
    expect(container.textContent).toMatch(/= 9/);
    fireEvent.click(screen.getByText('E → E+E | E*E | digit'));
    fireEvent.change(screen.getByLabelText('Expression'), { target: { value: '1+2+3+4' } });
    expect(container.textContent).toMatch(/5 parse trees.*give 10/);
    exerciseDemo(container);
    unmount();
  });

  it('PdaDemo accepts with its stack and rejects unbalanced input', () => {
    const { container, unmount } = render(<PdaDemo />);
    expect(container.textContent).toMatch(/An accepting run exists/);
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/with 4 symbols on the stack/);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: slider.max } });
    expect(container.textContent).toMatch(/accepted/);
    fireEvent.change(screen.getByLabelText('Word over {a, b}'), { target: { value: 'aabbb' } });
    expect(container.textContent).toMatch(/Rejected\./);
    fireEvent.click(screen.getByText('w wᴿ'));
    expect(container.textContent).toMatch(/An accepting run exists/);
    fireEvent.change(screen.getByLabelText('Word over {a, b}'), { target: { value: 'abab' } });
    expect(container.textContent).toMatch(/Rejected/);
    exerciseDemo(container);
    unmount();
  });
});
