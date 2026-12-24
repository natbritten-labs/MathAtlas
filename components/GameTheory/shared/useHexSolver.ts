'use client';

import { useEffect, useRef, useState } from 'react';
import { HexSolver, type HexCell } from '@/lib/game-theory/hex';

interface Question { n: number; board: readonly HexCell[]; player: 1 | 2 }

/** The winning moves in a position, worked out in a worker, or on the page where workers are missing. Null while thinking, or when nothing is asked. */
export function useHexSolver(ask: Question | null): number[] | null {
  const key = ask ? `${ask.n}/${ask.player}/${ask.board.join('')}` : '';
  const [answer, setAnswer] = useState<{ key: string; moves: number[] } | null>(null);
  const worker = useRef<Worker | null>(null);
  const local = useRef(new Map<number, HexSolver>());
  const question = useRef(ask);
  question.current = ask;
  useEffect(() => () => { worker.current?.terminate(); worker.current = null; }, []);
  useEffect(() => {
    const q = question.current;
    if (!q) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const here = () => {
      timer = setTimeout(() => {
        if (!local.current.has(q.n)) local.current.set(q.n, new HexSolver(q.n));
        setAnswer({ key, moves: local.current.get(q.n)!.winningMoves(q.board, q.player) });
      }, 0);
    };
    if (typeof Worker === 'undefined') here();
    else {
      try {
        const w = (worker.current ??= new Worker(new URL('./hex.worker.ts', import.meta.url), { type: 'module' }));
        w.onmessage = (e: MessageEvent<{ id: string; moves: number[] }>) => { if (live && e.data.id === key) setAnswer({ key, moves: e.data.moves }); };
        w.onerror = () => { if (live) here(); };
        w.postMessage({ id: key, n: q.n, board: [...q.board], player: q.player });
      } catch {
        here();
      }
    }
    return () => { live = false; clearTimeout(timer); };
  }, [key]);
  return ask && answer?.key === key ? answer.moves : null;
}
