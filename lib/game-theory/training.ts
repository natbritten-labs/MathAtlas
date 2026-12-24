import { KUHN, LEDUC, RegretSolver, exploitability, policyValue, type Method, type Policy } from './poker';

/** A request to train a poker strategy, and what comes back while it runs. Shared by the page and its worker. */
export interface TrainingJob { game: 'kuhn' | 'leduc'; method: Method; passes: number }
export interface Checkpoint { passes: number; average: number; latest: number; value: number }
export interface Progress { points: Checkpoint[]; policy: Policy; done: boolean }

export const MOST_PASSES = 20_000;

/** Yields at evenly spaced points on a logarithmic scale, so that whoever runs it can report, pause or stop. */
export function* train({ game, method, passes }: TrainingJob): Generator<Progress> {
  const rules = game === 'kuhn' ? KUHN : LEDUC;
  const solver = new RegretSolver(rules, method);
  const goal = Math.min(MOST_PASSES, Math.max(1, Math.floor(passes)));
  const points: Checkpoint[] = [];
  let next = 1;
  while (solver.iterations < goal) {
    solver.run(Math.min(next, goal) - solver.iterations);
    const policy = solver.average();
    points.push({ passes: solver.iterations, average: exploitability(rules, policy), latest: exploitability(rules, solver.latest()), value: policyValue(rules, policy) });
    next = Math.max(next + 1, Math.ceil(next * 1.3));
    yield { points: [...points], policy, done: solver.iterations >= goal };
  }
}
