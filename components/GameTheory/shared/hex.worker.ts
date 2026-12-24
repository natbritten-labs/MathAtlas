import { HexSolver, type HexCell } from '@/lib/game-theory/hex';

const solvers = new Map<number, HexSolver>();

self.onmessage = (e: MessageEvent<{ id: string; n: number; board: HexCell[]; player: 1 | 2 }>) => {
  const { id, n, board, player } = e.data;
  if (!solvers.has(n)) solvers.set(n, new HexSolver(n));
  self.postMessage({ id, moves: solvers.get(n)!.winningMoves(board, player) });
};
