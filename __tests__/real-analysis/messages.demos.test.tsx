import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { formula } from '@/lib/real-analysis/formula';
import { tailJudge } from '@/lib/real-analysis/duel';
import { loadDemo } from './demos';

afterEach(cleanup);

async function open(folder: string, name: string) {
  const Demo = await loadDemo(folder, name);
  const { container } = render(<Demo />);
  const text = () => container.textContent ?? '';
  return {
    text,
    type: (k: number, value: string) => fireEvent.change(container.querySelectorAll('input:not([type="range"])')[k], { target: { value } }),
    slide: (name: RegExp, value: number) => {
      const all = Array.from(container.querySelectorAll<HTMLInputElement>('input[type="range"]'));
      const slider = all.find((s) => name.test(s.getAttribute('aria-label') ?? '') || name.test(s.id && (container.querySelector(`label[for="${s.id}"]`)?.textContent ?? '')) || name.test(s.closest('div')?.textContent ?? ''));
      fireEvent.change(slider!, { target: { value: String(value) } });
    },
    press: (name: string) => fireEvent.click(Array.from(container.querySelectorAll('button')).find((b) => b.textContent === name)!),
  };
}

describe('claims about sequences', () => {
  it('never calls a sequence without values convergent', async () => {
    for (const s of ['1/0', 'sqrt(10 - n)', 'ln(-n)']) {
      const f = formula(s, 'n');
      expect(tailJudge(f.expr, f.f).judge(20, 0, 0.5).status, s).toBe('hole');
    }
    const d = await open('Sequences', 'EpsilonNDefinition');
    d.type(0, 'ln(-n)');
    expect(d.text()).toContain('has no value');
  });
  it('says so when the curtains have nothing to rest on', async () => {
    const d = await open('Limsup', 'LimsupCurtain');
    d.type(0, 'sqrt(-n)');
    expect(d.text()).toContain('No term from number');
    d.type(0, 'n^n');
    expect(d.text()).toContain('too large to compute');
    expect(d.text()).toContain('still moving');
  });
});

describe('claims about sequences of functions', () => {
  it('certifies the tube only when the whole graph fits', async () => {
    const d = await open('FunctionSequences', 'UniformConvergenceDemo');
    expect(d.text()).toContain('Part of the graph is still outside');
    d.press('Find an n that fits');
    expect(d.text()).toContain('The whole graph is inside the tube');
    d.type(0, 'n x e^(-n x)');
    expect(d.text()).toContain('largest distance is not shrinking');
    d.type(1, 'ln(-1)');
    expect(d.text()).toContain('no value');
  });
  it('notices functions that never settle', async () => {
    const d = await open('FunctionSequences', 'PointwiseConvergenceDemo');
    d.type(0, 'sin(n x)');
    expect(d.text()).toContain('the values do not settle, as far as n = one million');
  });
});

describe('claims about limits in two variables', () => {
  it.each([
    ['m/(m + n)', 'two different answers'],
    ['m n/(m^2 + n^2)', 'ends somewhere else'],
    ['1/(m + n)', 'evidence, not proof'],
    ['cos(pi m)/n', 'no limit was seen'],
    ['(1 + 1/m)^n', 'two different answers'],
  ])('%s', async (source, says) => {
    const d = await open('LimitsSwap', 'InterchangeLimits');
    d.type(0, source);
    expect(d.text()).toContain(says);
  });
});

describe('claims about integrals', () => {
  it('refuses unbounded functions and functions with gaps', async () => {
    const d = await open('Integration', 'UpperLowerSums');
    d.type(0, '1/x');
    expect(d.text()).toContain('not bounded');
    d.type(0, 'ln(-1 - x)');
    expect(d.text()).toContain('no value at all');
  });
});

describe('claims about repeated maps', () => {
  it.each([
    ['cos(x)', 'exactly one fixed point'],
    ['1 + 1/x', 'exactly one fixed point'],
    ['3.3 x (1 - x)', 'had not settled'],
    ['x + 0.2', 'leads out of this interval'],
    ['ln(x - 9)', 'no value'],
  ])('%s', async (source, says) => {
    const d = await open('FixedPoints', 'CobwebContraction');
    d.type(0, source);
    expect(d.text()).toContain(says);
  });
  it('tells a unique solution from a choice of many, and from one that runs away', async () => {
    const d = await open('FixedPoints', 'PicardIteration');
    expect(d.text()).toContain('lead to the same solution');
    d.type(0, 'sqrt(abs(y))');
    expect(d.text()).toContain('There are many solutions');
    d.type(0, 'y^2');
    expect(d.text()).toContain('runs off to infinity');
    d.type(0, 'ln(-1)');
    expect(d.text()).toContain('no value at the starting point');
  });
  it('promises nothing for a map that does not shrink', async () => {
    const d = await open('FixedPoints', 'MapOnTheGround');
    expect(d.text()).toContain('exactly on the place it shows');
    d.press('Too large');
    expect(d.text()).toContain('nothing is promised');
  });
});

describe('claims about approximation', () => {
  it('knows a best polynomial, a spoilt one and an exact one', async () => {
    const d = await open('Approximating', 'BestApproximation');
    expect(d.text()).toContain('So this is the best polynomial of degree 4 or less');
    d.type(0, 'x^3 - x');
    expect(d.text()).toContain('is the function itself');
    d.type(0, '1/x');
    expect(d.text()).toContain('no polynomial stays close');
  });
  it('sees a jump in the reader’s curve', async () => {
    const d = await open('Approximating', 'ApproximationStudio');
    d.press('Step');
    expect(d.text()).toContain('Your curve has a jump');
    d.press('Tent');
    d.press('Waves');
    expect(d.text()).toContain('end joined to its beginning');
  });
});
