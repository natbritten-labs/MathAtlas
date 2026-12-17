import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { hasStableState, type Circuit } from '@/lib/computers/logic';
import { ringOscillator, srLatch } from '@/lib/computers/circuits';
import { autoLayout } from '@/lib/computers/layout';
import { CircuitEditor } from '@/components/HowComputersWork/shared/CircuitEditor';
import { installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

const latch: Circuit = {
  gates: [
    { id: 'S', kind: 'INPUT', inputs: [] },
    { id: 'R', kind: 'INPUT', inputs: [] },
    { id: 'G1', kind: 'NOR', inputs: ['R', 'G2'] },
    { id: 'G2', kind: 'NOR', inputs: ['S', 'G1'] },
    { id: 'Y', kind: 'OUTPUT', inputs: ['G1'] },
  ],
};
const ring: Circuit = {
  gates: [
    { id: 'G1', kind: 'NOT', inputs: ['G1'] },
    { id: 'Y', kind: 'OUTPUT', inputs: ['G1'] },
  ],
};

describe('stable states of loops', () => {
  it('finds them in a latch and not in an odd ring', () => {
    expect(hasStableState(srLatch(), { S: 0, R: 0 })).toBe(true);
    expect(hasStableState(srLatch(), { S: 1, R: 1 })).toBe(true);
    expect(hasStableState(ringOscillator(3), { EN: 1 })).toBe(false);
    expect(hasStableState(ringOscillator(3), { EN: 0 })).toBe(true);
    expect(hasStableState(ring, {})).toBe(false);
  });

  it('the circuit editor calls a latch with both inputs off undecided, not oscillating, and a NOT fed by itself oscillating', () => {
    const edit = (c: Circuit, inputs: Record<string, 0 | 1>) => ({ circuit: c, layout: autoLayout(c), inputs });
    const a = render(<CircuitEditor value={edit(latch, { S: 0, R: 0 })} onChange={() => {}} label="t" />);
    expect(a.container.textContent).toMatch(/has stable states, but nothing has chosen one/);
    expect(a.container.textContent).not.toMatch(/never settles/);
    a.unmount();
    const b = render(<CircuitEditor value={edit(latch, { S: 1, R: 0 })} onChange={() => {}} label="t" />);
    expect(b.container.textContent).not.toMatch(/never settles|nothing has chosen/);
    b.unmount();
    const c = render(<CircuitEditor value={edit(ring, {})} onChange={() => {}} label="t" />);
    expect(c.container.textContent).toMatch(/never settles/);
    c.unmount();
  });
});
