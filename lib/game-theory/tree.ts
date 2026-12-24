/**
 * Games that unfold move by move, for two players and chance. Positions a player cannot tell apart share an
 * information set, named by `info`. A behaviour strategy gives the chance of each move at each information
 * set. Players are assumed to remember what they knew and did.
 */
export type Player = 0 | 1;
export type Pay = readonly [number, number];

export type Tree =
  | { kind: 'end'; pays: Pay }
  | { kind: 'move'; player: Player; info: string; moves: readonly { name: string; to: Tree }[] }
  | { kind: 'chance'; moves: readonly { p: number; name: string; to: Tree }[] };

/** Chances of each move, by information set. A missing entry means every move is equally likely. */
export type Behaviour = Readonly<Record<string, readonly number[]>>;

export const end = (first: number, second: number): Tree => ({ kind: 'end', pays: [first, second] });
export const move = (player: Player, info: string, moves: Record<string, Tree>): Tree => ({ kind: 'move', player, info, moves: Object.entries(moves).map(([name, to]) => ({ name, to })) });

const chances = (b: Behaviour, info: string, n: number) => b[info] ?? Array.from({ length: n }, () => 1 / n);

export function expected(t: Tree, b: Behaviour): Pay {
  if (t.kind === 'end') return t.pays;
  const p = t.kind === 'chance' ? t.moves.map((m) => m.p) : chances(b, t.info, t.moves.length);
  return t.moves.reduce<Pay>((sum, m, i) => {
    if (p[i] === 0) return sum;
    const v = expected(m.to, b);
    return [sum[0] + p[i] * v[0], sum[1] + p[i] * v[1]];
  }, [0, 0]);
}

/** Every information set, with its owner and the names of its moves, in the order they are met. */
export function informationSets(t: Tree): Map<string, { player: Player; moves: string[]; size: number }> {
  const sets = new Map<string, { player: Player; moves: string[]; size: number }>();
  const walk = (n: Tree) => {
    if (n.kind === 'end') return;
    if (n.kind === 'move') {
      const s = sets.get(n.info);
      if (s) s.size++;
      else sets.set(n.info, { player: n.player, moves: n.moves.map((m) => m.name), size: 1 });
    }
    n.moves.forEach((m) => walk(m.to));
  };
  walk(t);
  return sets;
}

/**
 * Work back from the ends, for a game where everybody sees everything. At each position it gives the value
 * and every move that is best there. A tie is kept as a tie; the value then assumes the first of them.
 */
export function backwardInduction(t: Tree): { pays: Pay; best: Map<string, number[]> } {
  const best = new Map<string, number[]>();
  const walk = (n: Tree): Pay => {
    if (n.kind === 'end') return n.pays;
    const below = n.moves.map((m) => walk(m.to));
    if (n.kind === 'chance') return n.moves.reduce<Pay>((s, m, i) => [s[0] + m.p * below[i][0], s[1] + m.p * below[i][1]], [0, 0]);
    if (best.has(n.info)) throw new Error('backward induction needs every position to be known');
    const top = Math.max(...below.map((v) => v[n.player]));
    const ties = below.flatMap((v, i) => (v[n.player] === top ? [i] : []));
    best.set(n.info, ties);
    return below[ties[0]];
  };
  const pays = walk(t);
  return { pays, best };
}

/** Every complete plan for a player: one move at each of their information sets. */
export function plans(t: Tree, player: Player): Behaviour[] {
  const sets = [...informationSets(t)].filter(([, s]) => s.player === player);
  return sets.reduce<Behaviour[]>((all, [info, s]) => all.flatMap((p) => s.moves.map((_, i) => ({ ...p, [info]: s.moves.map((__, k) => (k === i ? 1 : 0)) }))), [{}]);
}

/** The best a player can do against a fixed behaviour of the other, allowing for what they cannot see. */
export function bestResponse(t: Tree, player: Player, b: Behaviour): { value: number; plan: Behaviour } {
  // Positions in each of the player's information sets, with the chance that chance and the other player lead there.
  const sets = new Map<string, { node: Extract<Tree, { kind: 'move' }>; reach: number }[]>();
  const walk = (n: Tree, reach: number) => {
    if (n.kind === 'end') return;
    if (n.kind === 'move' && n.player === player) {
      const list = sets.get(n.info);
      if (list) list.push({ node: n, reach });
      else sets.set(n.info, [{ node: n, reach }]);
      n.moves.forEach((m) => walk(m.to, reach));
      return;
    }
    const p = n.kind === 'chance' ? n.moves.map((m) => m.p) : chances(b, n.info, n.moves.length);
    n.moves.forEach((m, i) => walk(m.to, reach * p[i]));
  };
  walk(t, 1);
  const chosen = new Map<string, number>();
  const pick = (info: string): number => {
    const known = chosen.get(info);
    if (known !== undefined) return known;
    const list = sets.get(info)!;
    const worth = list[0].node.moves.map((_, i) => list.reduce((s, { node, reach }) => s + reach * worthOf(node.moves[i].to), 0));
    const i = worth.indexOf(Math.max(...worth));
    chosen.set(info, i);
    return i;
  };
  const worthOf = (n: Tree): number => {
    if (n.kind === 'end') return n.pays[player];
    if (n.kind === 'move' && n.player === player) return worthOf(n.moves[pick(n.info)].to);
    const p = n.kind === 'chance' ? n.moves.map((m) => m.p) : chances(b, n.info, n.moves.length);
    return n.moves.reduce((s, m, i) => s + (p[i] === 0 ? 0 : p[i] * worthOf(m.to)), 0);
  };
  const best = worthOf(t);
  const plan: Record<string, readonly number[]> = {};
  sets.forEach((list, info) => { const i = pick(info); plan[info] = list[0].node.moves.map((_, k) => (k === i ? 1 : 0)); });
  return { value: best, plan };
}

const CLOSE = 1e-9;

export function isNash(t: Tree, b: Behaviour): boolean {
  const now = expected(t, b);
  return ([0, 1] as const).every((p) => bestResponse(t, p, b).value <= now[p] + CLOSE);
}

/** Positions where a game within the game starts: nothing inside is confused with anything outside. */
export function subgames(t: Tree): Tree[] {
  const everywhere = informationSets(t);
  const found: Tree[] = [];
  const walk = (n: Tree) => {
    if (n.kind === 'end') return;
    if ([...informationSets(n)].every(([info, s]) => everywhere.get(info)!.size === s.size) && (n.kind === 'chance' || everywhere.get(n.info)!.size === 1)) found.push(n);
    n.moves.forEach((m) => walk(m.to));
  };
  walk(t);
  return found;
}

/** An equilibrium of the whole game that is also one in every game within it, reached or not. */
export const isSubgamePerfect = (t: Tree, b: Behaviour): boolean => subgames(t).every((s) => isNash(s, b));

/** Where play ends up when nobody randomises: the names of the moves taken. */
export function pathOf(t: Tree, b: Behaviour): string[] {
  const names: string[] = [];
  let n = t;
  while (n.kind === 'move') {
    const p = chances(b, n.info, n.moves.length);
    const i = p.indexOf(Math.max(...p));
    names.push(n.moves[i].name);
    n = n.moves[i].to;
  }
  return names;
}

/** Quantal responses: at every position moves are chosen with odds e^(sharpness × expected payoff), found from the end back. */
export function quantalResponse(t: Tree, sharpness: number): { behaviour: Behaviour; pays: Pay } {
  const behaviour: Record<string, readonly number[]> = {};
  const walk = (n: Tree): Pay => {
    if (n.kind === 'end') return n.pays;
    const below = n.moves.map((m) => walk(m.to));
    let p: number[];
    if (n.kind === 'chance') p = n.moves.map((m) => m.p);
    else {
      const top = Math.max(...below.map((v) => v[n.player]));
      const w = below.map((v) => Math.exp(sharpness * (v[n.player] - top)));
      const sum = w.reduce((a, c) => a + c, 0);
      p = w.map((v) => v / sum);
      behaviour[n.info] = p;
    }
    return below.reduce<Pay>((s, v, i) => [s[0] + p[i] * v[0], s[1] + p[i] * v[1]], [0, 0]);
  };
  const pays = walk(t);
  return { behaviour, pays };
}
