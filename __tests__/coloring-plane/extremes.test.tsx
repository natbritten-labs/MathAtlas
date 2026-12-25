import React from 'react';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SurvivingColorings } from '@/components/ColoringPlane/Finite/SurvivingColorings';
import { HideTheSpindle } from '@/components/ColoringPlane/FiveFail/HideTheSpindle';
import { RollTheCircle } from '@/components/ColoringPlane/Rule/RollTheCircle';
import { SizeTheHexagons } from '@/components/ColoringPlane/Seven/SizeTheHexagons';
import { useSolver } from '@/components/ColoringPlane/shared/useSolver';
import { INK } from '@/components/ColoringPlane/shared/palette';
import { RecordRace } from '@/components/ColoringPlane/Shrink/RecordRace';
import { RaiseTheStrip } from '@/components/ColoringPlane/Strips/RaiseTheStrip';
import { WalkTheCircle } from '@/components/ColoringPlane/Strips/WalkTheCircle';
import type { ColoringProblem, SolverReport } from '@/lib/coloring-plane/solver';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const page = () => document.body.textContent ?? '';
const slide = (label: string, value: number) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });
const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

describe('demos at their extremes', () => {
  it('draws a short piece of a very long walk', () => {
    const { container } = render(<RaiseTheStrip />);
    slide('Height of the strip', 1);
    expect(page()).toContain('39,999 unit steps');
    expect(page()).toContain('Only the first 12');
    expect(container.querySelectorAll('circle').length).toBeLessThan(60);
    slide('Height of the strip', 95);
    expect(page()).not.toContain('Only the first');
  });

  it('marks the smallest hexagons that work as working', () => {
    const { container } = render(<SizeTheHexagons />);
    fireEvent.click(screen.getByRole('button', { name: 'Smallest that works' }));
    expect(container.querySelector(`line[stroke="${INK.good}"]`)).not.toBeNull();
  });

  it('knows that the center of the circle is closed to both outside colors', () => {
    render(<HideTheSpindle />);
    slide('Test point across', 0);
    slide('Test point up and down', 0);
    expect(page()).toContain('one unit from a point of color 4 and one unit from a point of color 5');
  });

  it('blames only the center’s own hexagon when the tiles are too big', () => {
    render(<RollTheCircle />);
    slide('Size of the hexagons, corner to corner', 140);
    expect(page()).toContain('own hexagon again');
  });

  it('says when the tree died, not how far the slider went', () => {
    render(<SurvivingColorings />);
    fireEvent.click(screen.getByRole('radio', { name: /Golomb/ }));
    slide('Points placed', 10);
    const drawn = screen.getAllByRole('img').map((e) => e.getAttribute('aria-label')).find((l) => l?.startsWith('A tree'))!;
    const rows = drawn.match(/\d[\d, ]*/)![0].split(',').map(Number);
    expect(page()).toContain(`Every branch has ended after ${rows.indexOf(0)} points`);
  });

  it('does not say that a circle too small for any unit step needs three colors', () => {
    render(<WalkTheCircle />);
    slide('Steps to come home', 2);
    expect(page()).toContain('smallest circle');
    expect(page()).not.toContain('or smaller circle');
  });

  it('has nothing to subtract from for the first record', () => {
    render(<RecordRace />);
    slide('Record', 1);
    expect(page()).toContain('no earlier graph');
  });
});

describe('the solver behind the pages', () => {
  const triangle: ColoringProblem = { n: 3, edges: [[0, 1], [1, 2], [0, 2]], k: 3 };
  class FakeWorker {
    static last: FakeWorker;
    onmessage: ((e: { data: SolverReport }) => void) | null = null;
    onerror: (() => void) | null = null;
    onmessageerror: (() => void) | null = null;
    ended = false;
    constructor() {
      FakeWorker.last = this;
    }
    postMessage() {}
    terminate() {
      this.ended = true;
    }
  }
  const report = (r: Partial<SolverReport>): SolverReport => ({ status: 'colorable', colors: null, decisions: 0, conflicts: 0, propagations: 0, learned: 0, restarts: 0, ...r });

  it.each(['onerror', 'onmessageerror'] as const)('answers on the page after %s', async (event) => {
    vi.stubGlobal('Worker', FakeWorker);
    const { result } = renderHook(() => useSolver());
    act(() => result.current.start('a', triangle, 100));
    expect(result.current.run?.where).toBe('worker');
    act(() => FakeWorker.last[event]!());
    await wait(30);
    expect(FakeWorker.last.ended).toBe(true);
    expect(result.current.run).toMatchObject({ where: 'page', failed: false, report: { status: 'colorable' } });
  });

  it('never shows a coloring that breaks a demand', () => {
    vi.stubGlobal('Worker', FakeWorker);
    const { result } = renderHook(() => useSolver());
    for (const [problem, colors] of [
      [triangle, [0, 0, 1]],
      [triangle, null],
      [{ ...triangle, fixed: [[0, 2]] } as ColoringProblem, [0, 1, 2]],
      [{ n: 2, edges: [], k: 2, notAllEqual: [[0, 1]] } as ColoringProblem, [1, 1]],
    ] as const) {
      act(() => result.current.start('a', problem as ColoringProblem, 100));
      act(() => FakeWorker.last.onmessage!({ data: report({ colors: colors && [...colors] }) }));
      expect(result.current.run).toMatchObject({ failed: true, report: null });
    }
  });

  it('ignores an answer that arrives after Stop, and keeps saying stopped', () => {
    vi.stubGlobal('Worker', FakeWorker);
    const { result } = renderHook(() => useSolver());
    act(() => result.current.start('a', triangle, 100));
    act(() => result.current.stop());
    act(() => FakeWorker.last.onmessage!({ data: report({ status: 'impossible' }) }));
    act(() => FakeWorker.last.onerror!());
    expect(FakeWorker.last.ended).toBe(true);
    expect(result.current.run).toMatchObject({ stopped: true, report: null });
  });

  it('reports a failure on the page instead of working forever', async () => {
    vi.stubGlobal('Worker', undefined);
    const { result } = renderHook(() => useSolver());
    act(() => result.current.start('a', { n: 1, edges: [[0, 5]], k: 2 }, 100));
    await wait(30);
    expect(result.current.run).toMatchObject({ failed: true, report: null });
  });
});
