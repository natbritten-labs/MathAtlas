/**
 * Hex on a small board. The first player joins top to bottom and the second joins the two sides. A full board
 * always has exactly one winner, so the game cannot be drawn. Small boards are solved outright by search.
 */
export type HexCell = 0 | 1 | 2;

const STEPS = [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0]] as const;

export function hexNeighbours(n: number, at: number): number[] {
  const r = Math.floor(at / n);
  const c = at % n;
  return STEPS.flatMap(([dr, dc]) => (r + dr >= 0 && r + dr < n && c + dc >= 0 && c + dc < n ? [(r + dr) * n + c + dc] : []));
}

/** The stones that join a player's two edges, or null. */
export function hexPath(n: number, board: readonly HexCell[], player: 1 | 2): number[] | null {
  const starts = Array.from({ length: n }, (_, k) => (player === 1 ? k : k * n)).filter((i) => board[i] === player);
  const from = new Map<number, number>(starts.map((s) => [s, -1]));
  const queue = [...starts];
  for (let k = 0; k < queue.length; k++) {
    const at = queue[k];
    if (player === 1 ? at >= n * (n - 1) : at % n === n - 1) {
      const path = [];
      for (let i = at; i >= 0; i = from.get(i)!) path.push(i);
      return path;
    }
    for (const m of hexNeighbours(n, at)) if (board[m] === player && !from.has(m)) { from.set(m, at); queue.push(m); }
  }
  return null;
}

/** Solves positions on boards up to 4 × 4 and remembers what it has seen. */
export class HexSolver {
  private readonly known = new Map<number, boolean>();
  private readonly near: number[][];
  private readonly order: number[];

  constructor(readonly n: number) {
    this.near = Array.from({ length: n * n }, (_, i) => hexNeighbours(n, i));
    const middle = (n - 1) / 2;
    const far = (i: number) => Math.abs(Math.floor(i / n) - middle) + Math.abs((i % n) - middle);
    this.order = Array.from({ length: n * n }, (_, i) => i).sort((a, b) => far(a) - far(b));
  }

  private joined(stones: number, player: 1 | 2): boolean {
    const { n } = this;
    let seen = 0;
    const stack: number[] = [];
    for (let k = 0; k < n; k++) { const i = player === 1 ? k : k * n; if ((stones >> i) & 1) { seen |= 1 << i; stack.push(i); } }
    while (stack.length) {
      const at = stack.pop()!;
      if (player === 1 ? at >= n * (n - 1) : at % n === n - 1) return true;
      for (const m of this.near[at]) if ((stones >> m) & 1 && !((seen >> m) & 1)) { seen |= 1 << m; stack.push(m); }
    }
    return false;
  }

  /** Whether the player to move wins, given the stones of each as bit sets. */
  private wins(mine: number, theirs: number, player: 1 | 2): boolean {
    const key = (player === 1 ? mine : theirs) * 65536 + (player === 1 ? theirs : mine);
    const found = this.known.get(key);
    if (found !== undefined) return found;
    let answer = false;
    for (const i of this.order) {
      if (((mine | theirs) >> i) & 1) continue;
      const next = mine | (1 << i);
      if (this.joined(next, player) || !this.wins(theirs, next, (3 - player) as 1 | 2)) { answer = true; break; }
    }
    this.known.set(key, answer);
    return answer;
  }

  private bits(board: readonly HexCell[], player: 1 | 2): number {
    return board.reduce<number>((s, c, i) => (c === player ? s | (1 << i) : s), 0);
  }

  /** Every move that wins against perfect play. */
  winningMoves(board: readonly HexCell[], player: 1 | 2): number[] {
    const mine = this.bits(board, player);
    const theirs = this.bits(board, (3 - player) as 1 | 2);
    return this.order.filter((i) => {
      if (board[i]) return false;
      const next = mine | (1 << i);
      return this.joined(next, player) || !this.wins(theirs, next, (3 - player) as 1 | 2);
    });
  }
}
