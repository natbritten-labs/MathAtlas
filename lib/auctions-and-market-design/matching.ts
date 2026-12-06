/**
 * Matching markets: deferred acceptance, the Boston mechanism and top
 * trading cycles.
 *
 * Preferences are lists of indices, best first; an index missing from a list
 * is unacceptable. Students (proposers) apply to schools (receivers); each
 * school has a capacity and a strict priority order over students.
 *
 *  - Deferred acceptance (Gale & Shapley 1962): students apply to their
 *    favourite school that has not rejected them; each school holds its
 *    best applicants up to capacity and rejects the rest; nothing is final
 *    until no one is rejected. The result is stable, the best stable
 *    matching for every student, and truthful reporting is a dominant
 *    strategy for students (Dubins & Freedman 1981; Roth 1982).
 *  - Boston, or immediate acceptance: in round r each unassigned student
 *    applies to her r-th choice and schools accept permanently, in priority
 *    order, until full. Ranking a popular school first and losing can cost
 *    a student her safe second choice, so students game it (Abdulkadiroğlu
 *    & Sönmez 2003; Abdulkadiroğlu, Pathak, Roth & Sönmez 2005).
 *  - Top trading cycles (Shapley & Scarf 1974; for schools, Abdulkadiroğlu
 *    & Sönmez 2003): efficient and strategy-proof, but not stable.
 */

export interface Market {
  /** each student's ranked list of schools */
  studentPrefs: number[][];
  /** each school's priority order over students (best first) */
  schoolPriorities: number[][];
  /** seats per school */
  capacities: number[];
}

/** One-to-one: two sides of size n, each with a full ranking of the other. */
export function oneToOne(proposerPrefs: number[][], receiverPrefs: number[][]): Market {
  return { studentPrefs: proposerPrefs, schoolPriorities: receiverPrefs, capacities: receiverPrefs.map(() => 1) };
}

interface ProposalEvent {
  student: number;
  school: number;
  /** held: provisionally accepted; rejected: turned down; displaced: someone else was bumped to make room */
  result: 'held' | 'rejected';
  /** the student bumped out to make room, if any */
  bumped?: number;
}

export interface MatchResult {
  /** each student's school, or −1 */
  assignment: number[];
  /** every proposal, in order, for step-by-step playback */
  events: ProposalEvent[];
}

function rankOf(list: readonly number[]): Map<number, number> {
  return new Map(list.map((x, r) => [x, r]));
}

/**
 * Student-proposing deferred acceptance, one proposal at a time (the
 * lowest-numbered free student proposes next). The outcome does not depend
 * on that order.
 */
export function deferredAcceptance(m: Market): MatchResult {
  const nS = m.studentPrefs.length;
  const nextChoice = new Array(nS).fill(0);
  const assignment = new Array(nS).fill(-1);
  const held: number[][] = m.capacities.map(() => []);
  const prio = m.schoolPriorities.map(rankOf);
  const events: ProposalEvent[] = [];
  const free = Array.from({ length: nS }, (_, i) => i);
  let guard = 0;
  // `free` stays sorted: bumped students are inserted in place
  const reinsert = (b: number) => {
    let k = 0;
    while (k < free.length && free[k] < b) k++;
    free.splice(k, 0, b);
  };
  while (free.length > 0 && guard++ < 100000) {
    const s = free[0];
    if (nextChoice[s] >= m.studentPrefs[s].length) {
      free.shift();
      continue;
    }
    const c = m.studentPrefs[s][nextChoice[s]++];
    const rank = prio[c];
    if (!rank.has(s)) {
      events.push({ student: s, school: c, result: 'rejected' });
      continue;
    }
    const list = held[c];
    if (list.length < m.capacities[c]) {
      list.push(s);
      assignment[s] = c;
      free.shift();
      events.push({ student: s, school: c, result: 'held' });
      continue;
    }
    // full: compare with the lowest-priority student held
    let worst = 0;
    for (let k = 1; k < list.length; k++) if (rank.get(list[k])! > rank.get(list[worst])!) worst = k;
    if (m.capacities[c] > 0 && rank.get(s)! < rank.get(list[worst])!) {
      const bumped = list[worst];
      list[worst] = s;
      assignment[s] = c;
      assignment[bumped] = -1;
      free.shift();
      reinsert(bumped);
      events.push({ student: s, school: c, result: 'held', bumped });
    } else {
      events.push({ student: s, school: c, result: 'rejected' });
    }
  }
  return { assignment, events };
}

/** School-proposing deferred acceptance for one-to-one markets: the receivers' best stable matching. */
export function receiverOptimal(m: Market): number[] {
  const swapped = deferredAcceptance({
    studentPrefs: m.schoolPriorities,
    schoolPriorities: m.studentPrefs,
    capacities: m.studentPrefs.map(() => 1),
  });
  const assignment = new Array(m.studentPrefs.length).fill(-1);
  swapped.assignment.forEach((s, school) => {
    if (s >= 0) assignment[s] = school;
  });
  return assignment;
}

export interface BostonRound {
  round: number;
  /** student → school applied to this round */
  applications: [number, number][];
  /** students accepted this round, with their school */
  accepted: [number, number][];
}

/** The Boston (immediate acceptance) mechanism, round by round. */
export function boston(m: Market): { assignment: number[]; rounds: BostonRound[] } {
  const nS = m.studentPrefs.length;
  const assignment = new Array(nS).fill(-1);
  const seatsLeft = m.capacities.slice();
  const prio = m.schoolPriorities.map(rankOf);
  const rounds: BostonRound[] = [];
  const maxLen = Math.max(0, ...m.studentPrefs.map((p) => p.length));
  for (let r = 0; r < maxLen; r++) {
    const applications: [number, number][] = [];
    for (let s = 0; s < nS; s++) if (assignment[s] < 0 && r < m.studentPrefs[s].length) applications.push([s, m.studentPrefs[s][r]]);
    const accepted: [number, number][] = [];
    const bySchool = new Map<number, number[]>();
    for (const [s, c] of applications) bySchool.set(c, [...(bySchool.get(c) ?? []), s]);
    bySchool.forEach((applicants, c) => {
      const ok = applicants.filter((s) => prio[c].has(s)).sort((a, b) => prio[c].get(a)! - prio[c].get(b)!);
      for (const s of ok.slice(0, seatsLeft[c])) {
        assignment[s] = c;
        accepted.push([s, c]);
      }
      seatsLeft[c] -= Math.min(seatsLeft[c], ok.length);
    });
    rounds.push({ round: r + 1, applications, accepted });
  }
  return { assignment, rounds };
}

/**
 * Top trading cycles for school choice: each student points to her
 * favourite school with seats left, each school to its highest-priority
 * remaining student; every cycle is carried out; repeat.
 */
export function topTradingCycles(m: Market): number[] {
  const nS = m.studentPrefs.length;
  const assignment = new Array(nS).fill(-1);
  const seats = m.capacities.slice();
  const active = new Set(Array.from({ length: nS }, (_, i) => i));
  for (let guard = 0; guard < nS + m.capacities.length + 5 && active.size > 0; guard++) {
    const studentPoints = new Map<number, number>();
    for (const s of active) {
      const c = m.studentPrefs[s].find((x) => seats[x] > 0);
      if (c === undefined) active.delete(s);
      else studentPoints.set(s, c);
    }
    if (active.size === 0) break;
    const schoolPoints = new Map<number, number>();
    for (let c = 0; c < seats.length; c++) {
      if (seats[c] <= 0) continue;
      const s = m.schoolPriorities[c].find((x) => active.has(x));
      if (s !== undefined) schoolPoints.set(c, s);
    }
    // follow pointers student → school → student until a student repeats
    const inCycle = new Set<number>();
    for (const start of active) {
      if (inCycle.has(start)) continue;
      const seen: number[] = [];
      let s: number | undefined = start;
      while (s !== undefined && !seen.includes(s)) {
        seen.push(s);
        const c = studentPoints.get(s);
        s = c === undefined ? undefined : schoolPoints.get(c);
      }
      if (s === undefined) continue;
      for (const x of seen.slice(seen.indexOf(s))) inCycle.add(x);
    }
    if (inCycle.size === 0) break;
    for (const s of inCycle) {
      const c = studentPoints.get(s)!;
      assignment[s] = c;
      seats[c]--;
      active.delete(s);
    }
  }
  return assignment;
}

/**
 * Blocking pairs of an assignment: student s and school c where s prefers
 * c to her assignment and c either has an empty seat or holds someone of
 * lower priority than s.
 */
export function blockingPairs(m: Market, assignment: readonly number[]): [number, number][] {
  const out: [number, number][] = [];
  const prio = m.schoolPriorities.map(rankOf);
  const enrolled: number[][] = m.capacities.map(() => []);
  assignment.forEach((c, s) => {
    if (c >= 0) enrolled[c].push(s);
  });
  m.studentPrefs.forEach((prefs, s) => {
    const mine = assignment[s];
    const cut = mine < 0 ? prefs.length : prefs.indexOf(mine);
    for (const c of prefs.slice(0, cut)) {
      if (!prio[c].has(s)) continue;
      const room = enrolled[c].length < m.capacities[c];
      const worse = enrolled[c].some((t) => prio[c].get(t)! > prio[c].get(s)!);
      if (room || worse) out.push([s, c]);
    }
  });
  return out;
}

/** Every stable matching of a one-to-one market (brute force: use for n ≤ 7). */
export function allStableMatchings(m: Market): number[][] {
  const n = m.studentPrefs.length;
  const k = m.schoolPriorities.length;
  const out: number[][] = [];
  const current = new Array(n).fill(-1);
  const used = new Array(k).fill(false);
  const go = (s: number) => {
    if (s === n) {
      if (blockingPairs(m, current).length === 0) out.push(current.slice());
      return;
    }
    for (const c of m.studentPrefs[s]) {
      if (used[c]) continue;
      used[c] = true;
      current[s] = c;
      go(s + 1);
      used[c] = false;
    }
    current[s] = -1;
    go(s + 1);
  };
  go(0);
  return out;
}

/** Where school c sits in student s's list (0 = first choice), or the list length if unassigned. */
export function choiceRank(m: Market, s: number, c: number): number {
  const r = c < 0 ? -1 : m.studentPrefs[s].indexOf(c);
  return r < 0 ? m.studentPrefs[s].length : r;
}

/**
 * Can student s do better by submitting a different ranking? Tries every
 * ordering of every subset of her list of length up to `maxLen`, holding
 * everyone else fixed, and judges outcomes by her true preferences.
 */
export function bestManipulation(
  mechanism: (m: Market) => number[],
  m: Market,
  s: number,
  maxLen = 4
): { truthful: number; best: number; report: number[] } {
  const truth = m.studentPrefs[s];
  const truthful = mechanism(m)[s];
  let best = truthful;
  let report = truth.slice();
  const schools = truth.slice();
  const tryList = (list: number[]) => {
    const prefs = m.studentPrefs.slice();
    prefs[s] = list;
    const got = mechanism({ ...m, studentPrefs: prefs })[s];
    if (choiceRank(m, s, got) < choiceRank(m, s, best)) {
      best = got;
      report = list.slice();
    }
  };
  const build = (prefix: number[]) => {
    if (prefix.length > 0) tryList(prefix);
    if (prefix.length >= maxLen) return;
    for (const c of schools) if (!prefix.includes(c)) build([...prefix, c]);
  };
  build([]);
  return { truthful, best, report };
}

export const daAssignment = (m: Market) => deferredAcceptance(m).assignment;
export const bostonAssignment = (m: Market) => boston(m).assignment;

/**
 * A random school-choice market. Students share a common view of which
 * schools are good (`appeal`, higher is more popular) plus their own taste
 * (`noise`), and list `listLength` schools. Each school gives priority to
 * students in its walk zone (a quarter of students, chosen at random), then
 * breaks ties by a single lottery, as Boston and New York did.
 */
export function randomSchoolMarket(
  rand: () => number,
  nStudents: number,
  capacities: readonly number[],
  appeal: readonly number[],
  noise: number,
  listLength: number
): Market {
  const nC = capacities.length;
  const studentPrefs = Array.from({ length: nStudents }, () => {
    const scores = appeal.map((a) => a + noise * (rand() - 0.5) * 2);
    return scores
      .map((sc, c) => ({ sc, c }))
      .sort((x, y) => y.sc - x.sc)
      .slice(0, Math.min(listLength, nC))
      .map((x) => x.c);
  });
  const lottery = Array.from({ length: nStudents }, () => rand());
  const walk = Array.from({ length: nStudents }, () => Math.floor(rand() * nC * 4));
  const schoolPriorities = capacities.map((_, c) =>
    Array.from({ length: nStudents }, (_, s) => s).sort((a, b) => {
      const za = walk[a] === c ? 0 : 1;
      const zb = walk[b] === c ? 0 : 1;
      return za - zb || lottery[a] - lottery[b];
    })
  );
  return { studentPrefs, schoolPriorities, capacities: capacities.slice() };
}

/**
 * Proposer-proposing deferred acceptance in a one-to-one market, seen from
 * the receivers: the partner of each receiver (or −1).
 */
export function receiversPartners(proposerPrefs: number[][], receiverPrefs: number[][]): number[] {
  const a = deferredAcceptance(oneToOne(proposerPrefs, receiverPrefs)).assignment;
  const partner = new Array(receiverPrefs.length).fill(-1);
  a.forEach((r, p) => {
    if (r >= 0) partner[r] = p;
  });
  return partner;
}

/**
 * Can receiver r get a better partner, under proposer-proposing deferred
 * acceptance, by reporting a different ranking (including a shorter one)?
 * Runs bestManipulation on the market with the sides' roles swapped, so the
 * receiver plays the "student" whose report varies.
 */
export function receiverManipulation(proposerPrefs: number[][], receiverPrefs: number[][], r: number, maxLen = 4) {
  const swapped: Market = { studentPrefs: receiverPrefs, schoolPriorities: proposerPrefs, capacities: proposerPrefs.map(() => 1) };
  const mechanism = (m: Market) => receiversPartners(m.schoolPriorities, m.studentPrefs);
  return bestManipulation(mechanism, swapped, r, maxLen);
}

/** Can proposer p gain by misreporting? (Never, by Dubins–Freedman and Roth; computed to show it.) */
export function proposerManipulation(proposerPrefs: number[][], receiverPrefs: number[][], p: number, maxLen = 4) {
  return bestManipulation((m) => deferredAcceptance(m).assignment, oneToOne(proposerPrefs, receiverPrefs), p, maxLen);
}

export type SchoolMechanism = 'boston' | 'da' | 'ttc';

export interface CitySummary {
  /** share of students placed at their first choice (by their true list) */
  firstChoice: number;
  /** share placed somewhere on their list within the top three */
  topThree: number;
  /** share left without a school on their list */
  unassigned: number;
  /** student–school pairs with justified envy (blocking pairs) */
  justifiedEnvy: number;
  /** of the students checked, how many could gain by ranking differently */
  couldGain: number;
  checked: number;
}

const MECHANISMS: Record<SchoolMechanism, (m: Market) => number[]> = {
  boston: (m) => boston(m).assignment,
  da: (m) => deferredAcceptance(m).assignment,
  ttc: topTradingCycles,
};

/**
 * Outcome statistics of a mechanism on a market, judged by the true lists.
 * Gaming is checked for every `stride`-th student, trying every report of
 * up to `maxLen` schools.
 */
export function citySummary(mech: SchoolMechanism, m: Market, stride = 8, maxLen = 2): CitySummary {
  const run = MECHANISMS[mech];
  const a = run(m);
  const n = Math.max(1, a.length);
  let first = 0;
  let top3 = 0;
  let un = 0;
  a.forEach((c, s) => {
    if (c < 0) {
      un++;
      return;
    }
    const r = choiceRank(m, s, c);
    if (r === 0) first++;
    if (r < 3) top3++;
  });
  let couldGain = 0;
  let checked = 0;
  for (let s = 0; s < a.length; s += Math.max(1, stride)) {
    checked++;
    const g = bestManipulation(run, m, s, maxLen);
    if (choiceRank(m, s, g.best) < choiceRank(m, s, g.truthful)) couldGain++;
  }
  return {
    firstChoice: first / n,
    topThree: top3 / n,
    unassigned: un / n,
    justifiedEnvy: blockingPairs(m, a).length,
    couldGain,
    checked,
  };
}
