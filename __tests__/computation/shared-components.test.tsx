import React, { useState } from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AutomatonEditor, withLayout, type EditableAutomaton } from '@/components/TheoryOfComputation/shared/AutomatonEditor';
import { StateDiagram, circleLayout, layoutStates } from '@/components/TheoryOfComputation/shared/StateDiagram';
import { TapeView } from '@/components/TheoryOfComputation/shared/TapeView';
import { CodeField, WordField } from '@/components/TheoryOfComputation/shared/CodeField';
import { accepts, divisibilityDFA, nthFromLastNFA } from '@/lib/computation/automata';
import { addState, parseTargets, removeState, setTransition, toggleAccepting, MAX_EDIT_STATES } from '@/lib/computation/automaton-edit';
import { exerciseDemo, expectFinite, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

function Harness({ initial, deterministic, onValue }: { initial: EditableAutomaton; deterministic: boolean; onValue: (v: EditableAutomaton) => void }) {
  const [v, setV] = useState(initial);
  return (
    <AutomatonEditor
      value={v}
      onChange={(n) => {
        setV(n);
        onValue(n);
      }}
      deterministic={deterministic}
      label="test machine"
    />
  );
}

describe('automaton editing', () => {
  it('adds, removes and rewires states', () => {
    let a = divisibilityDFA(3);
    a = addState(a);
    expect(a.states).toBe(4);
    a = setTransition(a, 3, '0', 0, true);
    a = setTransition(a, 3, '0', 1, true);
    expect(a.edges.filter((e) => e.from === 3)).toEqual([{ from: 3, to: 1, symbol: '0' }]);
    a = toggleAccepting(a, 3);
    expect(a.accepting[3]).toBe(true);
    a = removeState(a, 1);
    expect(a.states).toBe(3);
    expect(a.edges.every((e) => e.from < 3 && e.to < 3)).toBe(true);
    let big = divisibilityDFA(MAX_EDIT_STATES);
    big = addState(big);
    expect(big.states).toBe(MAX_EDIT_STATES);
    const nfa = setTransition(nthFromLastNFA(2), 0, '1', 1, false);
    expect(accepts(nfa, '10')).toBe(false);
    expect(parseTargets(divisibilityDFA(3), 'r0, r2').targets).toEqual([0, 2]);
    expect(parseTargets(divisibilityDFA(3), 'zz').error).toMatch(/zz/);
  });

  it('lays out states inside the unit square', () => {
    for (const p of [...layoutStates(7, divisibilityDFA(7).edges), ...circleLayout(5)]) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(1);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(1);
    }
    expect(layoutStates(0, [])).toEqual([]);
  });
});

describe('shared components', () => {
  it('the editor edits by table and toolbar without breaking', () => {
    let latest: EditableAutomaton | null = null;
    const { container, unmount } = render(<Harness initial={withLayout(divisibilityDFA(3))} deterministic onValue={(v) => (latest = v)} />);
    expect(container.querySelectorAll('circle').length).toBeGreaterThanOrEqual(3);
    fireEvent.click(screen.getByText('Add a state'));
    expect(latest!.automaton.states).toBe(4);
    const select = screen.getByLabelText('q3 on 1') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: '0' } });
    expect(latest!.automaton.edges).toContainEqual({ from: 3, to: 0, symbol: '1' });
    fireEvent.click(screen.getByLabelText('Delete r1'));
    expect(latest!.automaton.states).toBe(3);
    exerciseDemo(container);
    unmount();
  });

  it('the NFA editor accepts typed targets and reports unknown names', () => {
    let latest: EditableAutomaton | null = null;
    const { container, unmount } = render(<Harness initial={withLayout(nthFromLastNFA(2))} deterministic={false} onValue={(v) => (latest = v)} />);
    const cell = screen.getByLabelText('q0 on ε') as HTMLInputElement;
    fireEvent.change(cell, { target: { value: 'q2' } });
    expect(latest!.automaton.edges).toContainEqual({ from: 0, to: 2, symbol: '' });
    fireEvent.change(cell, { target: { value: 'nowhere' } });
    expect(container.textContent).toMatch(/no state called nowhere/);
    exerciseDemo(container);
    unmount();
  });

  it('diagrams, tapes and fields render finite markup', () => {
    const { container, unmount } = render(
      <div>
        <StateDiagram
          label="d"
          states={[
            { label: 'a', x: 0, y: 0.5, accepting: true },
            { label: '{q0,q1,q2,q3}', x: 1, y: 0.5 },
            { label: 'c', x: 0.5, y: 0.5 },
          ]}
          edges={[
            { from: 0, to: 1, label: 'x' },
            { from: 1, to: 0, label: 'y' },
            { from: 1, to: 1, label: 'z' },
            { from: 0, to: 1, label: 'w' },
            { from: 0, to: 9, label: 'bad' },
          ]}
          active={[1]}
          activeEdges={[[0, 1]]}
        />
        <TapeView cells={['1', '0', '_', '1']} from={-2} head={0} state="carry" label="tape" />
        <CodeField label="rules" value="x" onChange={() => {}} error="bad rule on line 2" />
        <WordField label="word" value="x" onChange={() => {}} error="nope." />
      </div>,
    );
    expect(container.textContent).toMatch(/x, w/);
    expect(container.textContent).toMatch(/Bad rule on line 2\./);
    expectFinite(container);
    unmount();
  });
});
