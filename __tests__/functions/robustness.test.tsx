import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { UndoTheChain } from '@/components/Functions/Inverses/UndoTheChain';
import { MirrorInverse } from '@/components/Functions/Inverses/MirrorInverse';
import { ExponentLadder } from '@/components/Functions/Powers/ExponentLadder';
import { ScaleABody } from '@/components/Functions/Powers/ScaleABody';
import { BoylesAir } from '@/components/Functions/Rational/BoylesAir';
import { GraphReader } from '@/components/Functions/ReadingGraphs/GraphReader';
import { TransformStudio } from '@/components/Functions/MovingGraphs/TransformStudio';
import { DomainAndRange } from '@/components/Functions/WhatIsAFunction/DomainAndRange';
import { BriggsRoots } from '@/components/Functions/Logarithms/BriggsRoots';
import { fateOf } from '@/lib/functions/compose';
import { domainIntervals, rangeOf, readFormula, sampleCurve, type Fn } from '@/lib/functions/formula';
import { crossings, findFeatures, verticalLineTest } from '@/lib/functions/graphs';
import { lineThrough } from '@/lib/functions/lines';
import { multiplyByTable } from '@/lib/functions/logs';
import { interpolant } from '@/lib/functions/polynomials';
import { solveTyped } from '@/lib/functions/quadratics';
import { FLAG } from '@/lib/functions/targets';

afterEach(cleanup);
const f = (src: string): Fn => readFormula(src).f ?? (() => NaN);
const range = (src: string) => rangeOf(sampleCurve(f(src), -8, 8, 12, 1600), f(src));

describe('library edge cases', () => {
  it('knows a logarithm runs off, however slowly, and a root does not', () => {
    expect(range('ln(x)')).toMatchObject({ unboundedBelow: true, unboundedAbove: false });
    expect(range('-ln(x - 2)')).toMatchObject({ unboundedAbove: true });
    expect(range('1/sqrt(x)')).toMatchObject({ unboundedAbove: true });
    for (const s of ['sqrt(x)', 'sqrt(9 - x^2)', 'sqrt(x^2 - 4)', '(x^2 - 1)/(x - 1)', 'x ln(x)']) expect(range(s), s).toMatchObject({ unboundedAbove: false, unboundedBelow: false });
  });
  it('finds an even pole exactly half-way between two samples', () => {
    const g = f('1/(x - 0.005)^2');
    expect(domainIntervals(sampleCurve(g, -8, 8, 12, 1600)).length).toBe(2);
    expect(sampleCurve(f('x^2'), -100, 100, 1).segments.length).toBe(1);
  });
  it('refuses log2 instead of misreading it', () => {
    expect(readFormula('log2(8)').error).toMatch(/base 2/);
    expect(readFormula('log(100)').f?.(0)).toBeCloseTo(2);
  });
  it('tests vertical strokes and the outer edges of a curve', () => {
    expect(verticalLineTest([[1, 0], [1, 2]]).most).toBe(Infinity);
    expect(crossings([[-1, 0], [1, 2]], 1)).toEqual([2]);
    expect(crossings([[3, 0], [0, 3], [-3, 0], [0, -3], [3, 0]], 3)).toEqual([0]);
  });
  it('describes slow orbits as drifting and chaos as wandering', () => {
    expect(fateOf(Math.sin, 1).kind).toBe('drifts');
    expect(fateOf((x) => -Math.sin(x), 1).kind).toBe('drifts');
    expect(fateOf((x) => x + 1, 0).kind).toBe('drifts');
    for (const r of [3.58, 3.6, 3.7, 3.9]) expect(fateOf((x) => r * x * (1 - x), 0.1).kind, String(r)).toBe('wanders');
  });
  it('gives typed quadratics an exact discriminant', () => {
    for (let k = 1; k < 1000; k += 7) expect(solveTyped({ a: k / 1000, b: (2 * k) / 1000, c: k / 1000 }).solution).toEqual({ kind: 'one', roots: [-1] });
    expect(solveTyped({ a: 0.1, b: 0.2, c: 0.1 }).discriminant).toBe(0);
  });
  it('puts proportional lines exactly through the origin', () => {
    for (let a = 1; a < 12; a++) for (let b = 1; b < 12; b++) expect(lineThrough([a / 2, b / 2], [a, b])?.c).toBe(0);
  });
  it('keeps table products in scientific form', () => {
    expect(multiplyByTable(9.9999, 1, 3).text).toBe('1 × 10¹');
  });
  it('reports a stretch of zeros once', () => {
    expect(findFeatures(f('0x'), -5, 5)).toMatchObject({ flatZero: true });
    expect(findFeatures(f('0x'), -5, 5).zeros.length).toBeLessThan(4);
    expect(findFeatures(f('x^2 - 4'), -5, 5).flatZero).toBe(false);
  });
  it('has a lopsided test shape, so a flip is not just a shift', () => {
    expect(FLAG(-0.5)).not.toBeCloseTo(FLAG(1.5));
  });
  it('gets worse with every choice of evenly spaced points the Runge demo offers, and better with crowded ones', () => {
    const g = (x: number) => 1 / (1 + x * x);
    const worst = (xs: number[]) => {
      const p = interpolant(xs.map((x) => [x, g(x)]));
      return Math.max(...Array.from({ length: 2001 }, (_, i) => Math.abs(p(i / 200 - 5) - g(i / 200 - 5))));
    };
    let [bad, good] = [0, Infinity];
    for (let n = 5; n <= 25; n += 2) {
      const e = worst(Array.from({ length: n }, (_, i) => -5 + (10 * i) / (n - 1)));
      const c = worst(Array.from({ length: n }, (_, i) => -5 * Math.cos(((2 * i + 1) * Math.PI) / (2 * n))));
      expect(e).toBeGreaterThan(bad);
      expect(c).toBeLessThan(good);
      [bad, good] = [e, c];
    }
  });
});

const type = (label: RegExp | string, value: string) => fireEvent.change(screen.getByRole('textbox', { name: label }), { target: { value } });

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('demo edge cases', () => {
  it('lets every rung of the exponent ladder be chosen', () => {
    const { container } = render(<ExponentLadder />);
    for (const name of ['Halves', 'Thirds', 'Quarters']) {
      fireEvent.click(screen.getByText(name));
      const count = container.querySelectorAll('rect[rx="1.5"]').length;
      for (let i = 0; i < count; i++) fireEvent.click(container.querySelectorAll('rect[rx="1.5"]')[i]);
    }
    expect(container.textContent).not.toMatch(/NaN|undefined/);
  });
  it('keeps the yellow points when the formula has no value under them', () => {
    const { container, unmount } = render(<GraphReader />);
    type(/Formula/, '1/x');
    const b = container.querySelector('[data-handle="Second point"]')!;
    for (let i = 0; i < 4; i++) fireEvent.keyDown(b, { key: 'ArrowLeft' });
    expect(container.textContent).toMatch(/no value/);
    fireEvent.keyDown(container.querySelector('[data-handle="Second point"]')!, { key: 'ArrowLeft' });
    expect(container.textContent).not.toMatch(/fallen where/);
    unmount();
    const t = render(<TransformStudio />);
    type(/original graph/, 'ln(x)');
    for (let i = 0; i < 5; i++) fireEvent.keyDown(t.container.querySelector('[data-handle="Point on the original graph"]')!, { key: 'ArrowLeft' });
    expect(t.container.textContent).toMatch(/has no value/);
  });
  it('moves handles on uneven axes with the arrow keys', () => {
    const a = render(<ScaleABody />);
    const handle = () => a.container.querySelector('[data-handle="Scale"]')!;
    const before = handle().getAttribute('aria-valuenow');
    fireEvent.keyDown(handle(), { key: 'ArrowLeft' });
    expect(Number(handle().getAttribute('aria-valuenow'))).toBeLessThan(Number(before));
    a.unmount();
    const { container } = render(<BoylesAir />);
    fireEvent.keyDown(container.querySelector('[data-handle="Choose a reading"]')!, { key: 'ArrowLeft' });
    expect(container.textContent).toMatch(/into 46 divisions/);
  });
  it('says why a chain cannot be undone', () => {
    const { container } = render(<UndoTheChain />);
    for (let i = 0; i < 2; i++) fireEvent.click(screen.getByText('Remove the last step'));
    // 20 → 2²⁰ → 2^(2²⁰) is far too large; it is not a division by zero.
    for (let i = 0; i < 2; i++) press('2 to that power');
    expect(container.textContent).toMatch(/too large or too small/);
    expect(container.textContent).not.toMatch(/Dividing by zero/);
    for (let i = 0; i < 2; i++) fireEvent.click(screen.getByText('Remove the last step'));
    // 20 → 8000 → −4000 → 2^−4000, which a computer rounds to 0.
    for (const s of ['cube', 'multiply by −0.5', '2 to that power']) press(s);
    expect(container.textContent).toMatch(/too large or too small/);
    expect(container.textContent).not.toMatch(/Every step is undone/);
  });
  it('handles a level function in the mirror demo', () => {
    const { container } = render(<MirrorInverse />);
    type(/run backwards/, '3');
    expect(container.textContent).toMatch(/a whole stretch of inputs/);
  });
  it('describes the domain and range of ln x', () => {
    const { container } = render(<DomainAndRange />);
    type(/Formula/, 'ln(x)');
    expect(container.textContent).toMatch(/from 0 \(but not itself\) to the right edge.*run off downwards from 2\.079/);
  });
  it('does not call the exact logarithm of 10 a poor guess', () => {
    const { container } = render(<BriggsRoots />);
    fireEvent.change(screen.getByRole('slider', { name: 'Find the logarithm of' }), { target: { value: '10' } });
    expect(container.textContent).toMatch(/by definition/);
  });
});
