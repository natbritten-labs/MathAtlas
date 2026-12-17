/**
 * The latency ladder of a computer, as orders of magnitude, from Jeff Dean's slide "Numbers
 * Everyone Should Know" in his keynote "Designs, Lessons and Advice from Building Large
 * Distributed Systems" at LADIS 2009 (the ACM SIGOPS workshop on Large-Scale Distributed Systems
 * and Middleware, October 2009; slides at
 * https://www.cs.cornell.edu/projects/ladis2009/talks/dean-keynote-ladis2009.pdf, retrieved
 * 17 December 2026). These are 2009 figures for a typical server. Today's numbers differ (main
 * memory is still about 100 ns; flash storage, absent from the list, sits between memory and
 * disk), but the ratios between levels, which are what the lesson uses, have held. Later versions
 * of the list (for example Colin Scott's interactive "Latency Numbers Every Programmer Should Know",
 * which extrapolates by year) give different figures; these are Dean's 2009 originals.
 */

export interface Latency {
  what: string;
  /** Nanoseconds, as on the slide. */
  ns: number;
  /** Which part of the hierarchy, for colouring. */
  level: 'cpu' | 'cache' | 'memory' | 'network' | 'disk';
}

export const DEAN_2009: readonly Latency[] = [
  { what: 'L1 cache reference', ns: 0.5, level: 'cache' },
  { what: 'Branch mispredict', ns: 5, level: 'cpu' },
  { what: 'L2 cache reference', ns: 7, level: 'cache' },
  { what: 'Mutex lock/unlock', ns: 25, level: 'cpu' },
  { what: 'Main memory reference', ns: 100, level: 'memory' },
  { what: 'Compress 1 KB with Zippy', ns: 3_000, level: 'cpu' },
  { what: 'Send 2 KB over 1 Gbps network', ns: 20_000, level: 'network' },
  { what: 'Read 1 MB sequentially from memory', ns: 250_000, level: 'memory' },
  { what: 'Round trip within a datacenter', ns: 500_000, level: 'network' },
  { what: 'Disk seek', ns: 10_000_000, level: 'disk' },
  { what: 'Read 1 MB sequentially from disk', ns: 20_000_000, level: 'disk' },
  {
    what: 'Send a packet California → Netherlands → California',
    ns: 150_000_000,
    level: 'network',
  },
];

/** A duration in nanoseconds in the friendliest unit. */
export function formatNs(ns: number): string {
  if (!Number.isFinite(ns)) return '—';
  if (ns >= 1e9) return `${+(ns / 1e9).toPrecision(3)} s`;
  if (ns >= 1e6) return `${+(ns / 1e6).toPrecision(3)} ms`;
  if (ns >= 1e3) return `${+(ns / 1e3).toPrecision(3)} µs`;
  return `${+ns.toPrecision(3)} ns`;
}

/**
 * The same durations rescaled so that one L1 reference takes one second: a way to feel the ratios.
 */
export const humanScale = (ns: number, l1 = 0.5) => ns / l1;
