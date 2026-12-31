import { ANSWERS, average, equalMixture, mark, mirror, read } from '@/lib/quantum/register';
import { smooth } from '@/components/shared/room/stage';

/** Lengths change straight away, or one crystal turns over, or all of them swing through their average */
type Kind = 'set' | 'turn' | 'swing';
interface Move { kind: Kind; from: Float64Array; to: Float64Array; begins: number; lasts: number; round: number }

/** How far round the ring one answer is from another, from 0 to 1 */
const apart = (a: number, b: number) => { const d = Math.abs(a - b); return Math.min(d, ANSWERS - d) / (ANSWERS / 2); };

/** The search as it is shown: the true amplitudes, and the way they move from one gate to the next */
export function createSearch(first: number) {
  let state = equalMixture();
  let answer = first;
  let rounds = 0;
  let roundsShown = 0;
  let chance = state[first] ** 2;
  let got: number | null = null;
  let moves: Move[] = [];
  let busyUntil = 0;
  const shown = Float32Array.from(state);
  /** How much each one is on the move in the swing */
  const stir = new Float32Array(ANSWERS);
  const ring = { seen: 0, at: average(state) };
  /** `turn`: how far over the marked crystal is, in radians. `front`: how far the swing has run round the ring, from 0 to 1. */
  const pose = { turn: 0, front: -1 };

  /** Queue a change. A new one waits for the last. */
  const go = (kind: Kind, to: Float64Array, begins: number, lasts: number) => {
    const start = Math.max(begins, busyUntil);
    moves.push({ kind, from: state, to, begins: start, lasts, round: kind === 'swing' ? rounds + 1 : rounds });
    state = to;
    busyUntil = start + lasts;
    return start;
  };
  const rest = () => { ring.seen = 0; pose.turn = 0; pose.front = -1; stir.fill(0); };
  return {
    shown, stir, ring, pose,
    get answer() { return answer; },
    get rounds() { return rounds; },
    /** Rounds that have reached the picture */
    get roundsShown() { return roundsShown; },
    /** What the last reading gave, until the search starts again */
    get got() { return got; },
    /** The chance of the marked answer as the picture stands. Turning it upside down leaves it as it is. */
    get chance() { return chance; },
    chanceOf: (i: number) => state[i] ** 2,
    busy: (clock: number) => clock < busyUntil,
    /** One round: turn the marked amplitude upside down, then reflect all of them in their average. Gives the moment it turns. */
    round(begins: number, turn: number, pause: number, swing: number) {
      const at = go('turn', mark(state, answer), begins, turn);
      go('swing', mirror(state), at + turn + pause, swing);
      rounds++;
      return at;
    },
    restart(begins: number, next = answer) {
      answer = next;
      rounds = 0;
      got = null;
      go('set', equalMixture(), begins, 1.1);
    },
    measure(random: () => number, begins: number) {
      const after = new Float64Array(ANSWERS);
      got = read(state, random);
      after[got] = 1;
      go('set', after, begins, 0.45);
      return got;
    },
    /** Drop what is still to come, and go on from what is on the screen */
    cut(clock: number) {
      if (clock >= busyUntil) return;
      state = Float64Array.from(shown);
      moves = [];
      busyUntil = clock;
    },
    /** Everything at once, for a picture that keeps still */
    settle() { moves = []; busyUntil = 0; },
    step(clock: number) {
      while (moves.length > 1 && clock >= moves[1].begins) moves.shift();
      const m = moves[0];
      if (!m) { shown.set(state); rest(); roundsShown = rounds; chance = state[answer] ** 2; return; }
      const u = Math.min(1, Math.max(0, (clock - m.begins) / m.lasts));
      if (u > 0) roundsShown = m.round;
      rest();
      if (m.kind === 'turn') {
        shown.set(u < 1 ? m.from : m.to);
        pose.turn = u < 1 ? Math.PI * smooth(u) : 0;
        chance = m.from[answer] ** 2;
        // Then the ring of the average lights up and glides from the old average to the new one
        const next = moves[1];
        const glide = next ? smooth((clock - m.begins - m.lasts * 0.6) / Math.max(0.1, next.begins - m.begins - m.lasts * 0.6)) : 0;
        ring.seen = Math.min(1, glide * 2.5);
        ring.at = average(m.from) + (average(m.to) - average(m.from)) * glide;
        return;
      }
      let sum = 0;
      for (let i = 0; i < ANSWERS; i++) {
        // The swing starts at the marked crystal and runs both ways round
        const t = m.kind === 'swing' ? smooth((u - 0.52 * apart(i, answer)) / 0.48) : smooth(u);
        shown[i] = m.from[i] + (m.to[i] - m.from[i]) * t;
        stir[i] = m.kind === 'swing' ? 4 * t * (1 - t) : 0;
        if (i === answer) chance = m.from[i] ** 2 * (1 - t) + m.to[i] ** 2 * t;
        sum += t;
      }
      if (m.kind === 'swing') {
        ring.at = average(m.from);
        ring.seen = 1 - smooth((clock - m.begins - m.lasts) / 0.35);
        pose.front = sum < ANSWERS ? (u - 0.24) / 0.52 : -1;
      }
      if (moves.length === 1 && clock > m.begins + m.lasts + 0.4) moves = [];
    },
  };
}
