/** Sentences that call each other true or false. Which ways of sorting them into true and false fit, and what Kripke's 1975 construction settles. */
export interface Saying {
  /** 'says': every listed sentence is as claimed. 'fact': true or false by itself. */
  kind: 'says' | 'fact';
  value?: boolean;
  about: { who: number; true: boolean }[];
}
/** All sortings in which each sentence is true exactly when what it says is so. Sentence i is bit i. */
export function sortings(s: readonly Saying[]): number[] {
  return Array.from({ length: 1 << s.length }, (_, m) => m).filter((m) => s.every((x, i) => (((m >> i) & 1) === 1) === (x.kind === 'fact' ? x.value === true : x.about.every((a) => (((m >> a.who) & 1) === 1) === a.true))));
}
export type Three = boolean | null;
/** Start with nothing settled and settle only what already-settled sentences force. The stages end when nothing changes. */
export function settle(s: readonly Saying[]): Three[][] {
  const stages: Three[][] = [s.map(() => null)];
  for (;;) {
    const old = stages[stages.length - 1];
    const now = s.map((x): Three => {
      if (x.kind === 'fact') return x.value === true;
      const parts = x.about.map((a): Three => (old[a.who] === null ? null : old[a.who] === a.true));
      return parts.includes(false) ? false : parts.includes(null) ? null : true;
    });
    if (now.every((v, i) => v === old[i])) return stages;
    stages.push(now);
  }
}
/** A way round that denies itself an odd number of times, if there is one. */
export function oddLoop(s: readonly Saying[], within: (i: number) => boolean = () => true): number[] | null {
  // Breadth first over (sentence, parity of denials so far).
  for (let start = 0; start < s.length; start++) {
    if (!within(start)) continue;
    const from = new Map<number, number>([[2 * start, -1]]);
    const queue = [2 * start];
    for (let q = 0; q < queue.length; q++) {
      const [i, odd] = [queue[q] >> 1, queue[q] & 1];
      if (s[i].kind === 'fact') continue;
      for (const a of s[i].about) {
        if (!within(a.who)) continue;
        const to = 2 * a.who + (a.true ? odd : 1 - odd);
        if (from.has(to)) continue;
        from.set(to, queue[q]);
        queue.push(to);
        if (to === 2 * start + 1) {
          const loop: number[] = [];
          for (let x = queue[q]; x >= 0; x = from.get(x)!) loop.push(x >> 1);
          return loop.reverse();
        }
      }
    }
  }
  return null;
}
