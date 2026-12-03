/**
 * Preference profiles: who ranks which candidates in what order, and the
 * pairwise majority contests those rankings imply.
 *
 * Candidates are numbered 0, 1, 2, … (shown as A, B, C, …). A ballot is a
 * full ranking, best first. A profile lists distinct ballots with how many
 * voters cast each one, so a three-voter cycle and a three-million-voter
 * cycle are the same object with different counts.
 */

export type Ranking = readonly number[];

export interface Profile {
  /** number of candidates */
  m: number;
  ballots: readonly Ranking[];
  /** voters casting each ballot; may be fractional or zero */
  counts: ArrayLike<number>;
}

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

/** A ranking as letters, e.g. [2, 0, 1] → "C > A > B". */
export function rankingLabel(r: Ranking, sep = ' > '): string {
  return r.map((c) => LETTERS[c]).join(sep);
}

/** Every ranking of m candidates, in lexicographic order. */
export function permutations(m: number): number[][] {
  if (m === 0) return [[]];
  const out: number[][] = [];
  const rec = (prefix: number[], rest: number[]) => {
    if (!rest.length) {
      out.push(prefix);
      return;
    }
    rest.forEach((c, i) => rec([...prefix, c], [...rest.slice(0, i), ...rest.slice(i + 1)]));
  };
  rec([], Array.from({ length: m }, (_, i) => i));
  return out;
}

/** A profile from [ranking, count] pairs. */
export function makeProfile(m: number, entries: readonly (readonly [Ranking, number])[]): Profile {
  return { m, ballots: entries.map(([r]) => r), counts: entries.map(([, c]) => c) };
}

function totalVoters(p: Profile): number {
  let n = 0;
  for (let i = 0; i < p.ballots.length; i++) n += p.counts[i];
  return n;
}

/** `pos[c]` is candidate c's place on the ballot (0 = top). */
export function positions(r: Ranking): number[] {
  const pos = new Array<number>(r.length);
  r.forEach((c, i) => (pos[c] = i));
  return pos;
}

/** `M[a][b]` = number of voters who rank a above b. */
export function pairwiseMatrix(p: Profile): number[][] {
  const M = Array.from({ length: p.m }, () => new Array<number>(p.m).fill(0));
  p.ballots.forEach((r, k) => {
    const w = p.counts[k];
    if (!w) return;
    for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) M[r[i]][r[j]] += w;
  });
  return M;
}

/** The candidate who beats every other head to head by a strict majority, or null. */
export function condorcetWinner(p: Profile | number[][]): number | null {
  const M = Array.isArray(p) ? p : pairwiseMatrix(p);
  for (let a = 0; a < M.length; a++) {
    let ok = true;
    for (let b = 0; b < M.length && ok; b++) if (b !== a && M[a][b] <= M[b][a]) ok = false;
    if (ok) return a;
  }
  return null;
}

/**
 * A majority cycle a → b → c → … → a (each beating the next), if one exists
 * among the strict majority relations. Returns the shortest cycle found
 * through a depth-first search, or null when the majority relation is acyclic.
 */
export function majorityCycle(M: number[][]): number[] | null {
  const m = M.length;
  let best: number[] | null = null;
  const path: number[] = [];
  const onPath = new Array<boolean>(m).fill(false);
  const dfs = (v: number, start: number) => {
    if (best && path.length >= best.length) return;
    for (let w = 0; w < m; w++) {
      if (M[v][w] <= M[w][v]) continue;
      if (w === start && path.length >= 3) {
        best = [...path];
        return;
      }
      if (w > start && !onPath[w]) {
        onPath[w] = true;
        path.push(w);
        dfs(w, start);
        path.pop();
        onPath[w] = false;
      }
    }
  };
  for (let s = 0; s < m; s++) {
    onPath[s] = true;
    path.push(s);
    dfs(s, s);
    path.pop();
    onPath[s] = false;
  }
  return best;
}

/** Keep only the candidates in `keep` (in that order of numbering), dropping the rest from every ballot. */
export function restrictProfile(p: Profile, keep: readonly number[]): Profile {
  const index = new Map(keep.map((c, i) => [c, i]));
  return {
    m: keep.length,
    ballots: p.ballots.map((r) => r.filter((c) => index.has(c)).map((c) => index.get(c)!)),
    counts: p.counts,
  };
}

/** A small seeded generator (mulberry32) so simulations are repeatable. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A standard normal draw (Box–Muller). */
export function gaussian(rand: () => number): number {
  const u = Math.max(1e-12, rand());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

export type Culture = 'impartial' | 'spatial';

/**
 * One random election with n voters and m candidates. Under the impartial
 * culture every voter's ranking is uniformly random and independent; under
 * the spatial culture voters and candidates are points from a 2D normal
 * distribution and each voter ranks candidates by distance.
 */
export function randomProfile(m: number, n: number, rand: () => number, culture: Culture = 'impartial'): Profile {
  const ballots: number[][] = [];
  if (culture === 'impartial') {
    for (let v = 0; v < n; v++) {
      const r = Array.from({ length: m }, (_, i) => i);
      for (let i = m - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [r[i], r[j]] = [r[j], r[i]];
      }
      ballots.push(r);
    }
  } else {
    const cands = Array.from({ length: m }, () => [gaussian(rand), gaussian(rand)]);
    for (let v = 0; v < n; v++) {
      const x = gaussian(rand);
      const y = gaussian(rand);
      const d = cands.map(([cx, cy]) => (cx - x) ** 2 + (cy - y) ** 2);
      ballots.push(Array.from({ length: m }, (_, i) => i).sort((a, b) => d[a] - d[b]));
    }
  }
  return { m, ballots, counts: new Array<number>(n).fill(1) };
}

/**
 * Sequential pairwise voting along an agenda: the first two candidates
 * face off, the winner meets the third, and so on. Returns the survivor of
 * each vote (ties to the lower-numbered candidate) and the final winner.
 */
export function agendaVote(M: number[][], agenda: readonly number[]): { survivors: number[]; winner: number } {
  let champ = agenda[0];
  const survivors: number[] = [];
  for (let i = 1; i < agenda.length; i++) {
    const c = agenda[i];
    champ = M[c][champ] > M[champ][c] || (M[c][champ] === M[champ][c] && c < champ) ? c : champ;
    survivors.push(champ);
  }
  return { survivors, winner: champ };
}

/** Candidates b that every voter ranks below some other candidate a: pairs [a, b]. */
export function paretoDominated(p: Profile): [number, number][] {
  const M = pairwiseMatrix(p);
  const n = totalVoters(p);
  const out: [number, number][] = [];
  for (let a = 0; a < p.m; a++) for (let b = 0; b < p.m; b++) if (a !== b && M[a][b] === n && n > 0) out.push([a, b]);
  return out;
}
