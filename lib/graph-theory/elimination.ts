import { maxFlow, type Network } from './flow';

/** Whether a team can still finish first, or level with the first, settled by a flow (Schwartz, 1966). */

export interface Table {
  teams: readonly string[];
  wins: readonly number[];
  /** Games left in all, those against teams outside the group included. */
  left: readonly number[];
  /** Games left between each two teams of the group. */
  against: readonly (readonly number[])[];
}

export interface Verdict {
  out: boolean;
  /** The most games the team can still win in all. */
  best: number;
  /** Teams that between them must win too much, when the team is out. */
  because: number[];
  /** Games those teams have won, games they still play among themselves, and so the average that one of them must reach. */
  won: number;
  among: number;
  average: number;
  /** Wins handed out so that the team still comes first, when it is not out: how many of the games i plays against j does i win. */
  results: number[][] | null;
  network: Network;
  flow: number[];
}

export function verdict(t: Table, x: number): Verdict {
  const best = t.wins[x] + t.left[x];
  const others = t.teams.map((_, i) => i).filter((i) => i !== x);
  const pairs = others.flatMap((i, a) => others.slice(a + 1).map((j) => [i, j])).filter(([i, j]) => t.against[i][j] > 0);
  // Source, one place per pair, one per team, sink.
  const teamAt = (i: number) => 1 + pairs.length + others.indexOf(i);
  const sink = 1 + pairs.length + others.length;
  const pipes: { from: number; to: number; capacity: number }[] = [];
  let games = 0;
  pairs.forEach(([i, j], k) => {
    games += t.against[i][j];
    pipes.push({ from: 0, to: 1 + k, capacity: t.against[i][j] }, { from: 1 + k, to: teamAt(i), capacity: 1e6 }, { from: 1 + k, to: teamAt(j), capacity: 1e6 });
  });
  for (const i of others) pipes.push({ from: teamAt(i), to: sink, capacity: Math.max(0, best - t.wins[i]) });
  const network = { n: sink + 1, pipes, source: 0, sink };
  const { flow, value, side } = maxFlow(network);
  const ahead = others.filter((i) => t.wins[i] > best);
  const because = ahead.length ? [ahead.reduce((a, i) => (t.wins[i] > t.wins[a] ? i : a))] : value < games ? others.filter((i) => side[teamAt(i)]) : [];
  const won = because.reduce((s, i) => s + t.wins[i], 0);
  const among = because.reduce((s, i, k) => s + because.slice(k + 1).reduce((r, j) => r + t.against[i][j], 0), 0);
  const out = because.length > 0;
  const results = out ? null : t.teams.map(() => t.teams.map(() => 0));
  if (results) {
    pairs.forEach(([i, j], k) => {
      results[i][j] = flow[3 * k + 1];
      results[j][i] = flow[3 * k + 2];
    });
    for (const j of others) results[x][j] = t.against[x][j];
  }
  return { out, best, because, won, among, average: because.length ? (won + among) / because.length : 0, results, network, flow };
}

/** The table on the evening of a day of a race, day −1 being the start, with what was still to be played. */
export function tableOn(race: { teams: readonly string[]; wins: readonly number[]; days: string }, day: number): { table: Table; date: string; days: number } {
  const n = race.teams.length;
  const wins = [...race.wins];
  const left = new Array<number>(n).fill(0);
  const against = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const list = race.days.split(';').map((d) => d.split(' '));
  list.forEach(([, ...games], k) => {
    for (const g of games) {
      const [w, l] = [...g].map((c) => (c === '-' ? -1 : Number(c)));
      if (k <= day) {
        if (w >= 0) wins[w]++;
        continue;
      }
      if (w >= 0) left[w]++;
      if (l >= 0) left[l]++;
      if (w >= 0 && l >= 0) {
        against[w][l]++;
        against[l][w]++;
      }
    }
  });
  return { table: { teams: race.teams, wins, left, against }, date: list[Math.min(list.length - 1, Math.max(0, day))][0], days: list.length };
}
