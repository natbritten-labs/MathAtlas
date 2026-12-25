import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useGroupList, useHelper } from '@/components/GroupTheory/shared/useHelper';
import { CORNERS, EDGES, SOLVED, doMoves, faults, fromPieces, scramble, toPieces } from '@/lib/group-theory/cube';
import { groupsOfOrder, isListed } from '@/lib/group-theory/catalogue';
import { permOrder, seeded } from '@/lib/group-theory/perm';
import { asFarAsItGoes, perform, remainder } from '@/lib/group-theory/tasks';

const shuffled = (n: number, random: () => number) => {
  const p = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
};
/** A cube put back together with no care at all. */
const reassembled = (random: () => number) => ({
  cp: shuffled(CORNERS.length, random),
  co: CORNERS.map(() => Math.floor(random() * 3)),
  ep: shuffled(EDGES.length, random),
  eo: EDGES.map(() => Math.floor(random() * 2)),
});
/** Parity by counting pairs out of order, not by cycles as the library does. */
const odd = (p: readonly number[]) => p.reduce((s, a, i) => s + p.slice(i + 1).filter((b) => b < a).length, 0) % 2;

describe('the cube solver', () => {
  // Two hundred here on every run; a small budget still has to find an answer.
  it('solves every legal scramble it is given', () => {
    const random = seeded(2026);
    for (let k = 0; k < 200; k++) {
      const p = doMoves(scramble(random, 40));
      const s = asFarAsItGoes(p, 20_000);
      expect(s, `scramble ${k}`).not.toBeNull();
      expect(doMoves(s!.moves, p)).toEqual([...SOLVED]);
      expect(s!.moves.length).toBeLessThanOrEqual(31);
    }
  }, 60_000);

  it('puts every reassembled cube in the right one of twelve classes, and takes it as near as turns can', () => {
    const random = seeded(11);
    const seen = new Set<string>();
    for (let k = 0; k < 120; k++) {
      const q = reassembled(random);
      const f = faults(q);
      expect(f.corners).toBe(q.co.reduce((a, b) => a + b, 0) % 3);
      expect(f.edges).toBe(q.eo.reduce((a, b) => a + b, 0) % 2);
      expect(f.parity).toBe((odd(q.cp) + odd(q.ep)) % 2);
      seen.add(Object.values(f).join());
      // No turn may change the class.
      const p = fromPieces(q);
      expect(faults(toPieces(doMoves(scramble(random, 9), p))!)).toEqual(f);
      if (k > 40) continue;
      const s = asFarAsItGoes(p, 20_000);
      expect(doMoves(s!.moves, p)).toEqual(remainder(q));
    }
    expect(seen.size).toBe(12);
  }, 60_000);

  it('gives the order of a turn as four', () => {
    expect(permOrder(doMoves([{ face: 'U', quarters: 1 }]))).toBe(4);
  });
});

describe('work done away from the page', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('survives being copied to a worker and back', () => {
    for (const r of [perform('order', 12), perform('profile', 'S_4'), perform('cube', doMoves(scramble(seeded(3), 12)))]) expect(JSON.stringify(structuredClone(r))).toBe(JSON.stringify(r));
    expect(perform('profile', 'not a group')).toBeNull();
    expect(perform('profile', 'S_4')).toMatchObject({ classes: 5, subgroups: 30, normal: 4, solvable: true, simple: false });
  });

  it('is done by the page when there is no worker, or when it breaks', async () => {
    for (const make of [undefined, class {
      onerror: (() => void) | null = null;
      postMessage() {
        setTimeout(() => this.onerror?.(), 0);
      }
      terminate() {}
    }]) {
      vi.stubGlobal('Worker', make);
      const { result, unmount } = renderHook(() => useHelper());
      const r = await result.current('profile', 'D_4');
      expect(r).toMatchObject({ classes: 5, centre: 2 });
      unmount();
    }
  });

  it('drops an unfinished request that a newer one replaces', async () => {
    vi.stubGlobal('Worker', undefined);
    const { result } = renderHook(() => useHelper());
    const old = vi.fn();
    void result.current('profile', 'S_3', { replace: true }).then(old);
    const r = await result.current('profile', 'Z_5', { replace: true });
    expect(r).toMatchObject({ abelian: true, classes: 5 });
    expect(old).not.toHaveBeenCalled();
  });

  it('lists small orders at once and large ones after a moment', async () => {
    vi.stubGlobal('Worker', undefined);
    const { result } = renderHook(() => useGroupList());
    const now = vi.fn();
    result.current(8, now);
    expect(now).toHaveBeenCalled();
    expect(isListed(28)).toBe(false);
    await act(() => new Promise<void>((done) => result.current(28, done)));
    expect(isListed(28)).toBe(true);
    expect(groupsOfOrder(28)).toHaveLength(4);
  });
});
