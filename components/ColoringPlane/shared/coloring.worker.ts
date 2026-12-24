import { ColoringSolver, type ColoringProblem } from '@/lib/coloring-plane/solver';

/** Runs the solver off the main thread and reports after every slice. The page stops it by ending the worker. */
self.onmessage = (e: MessageEvent<{ problem: ColoringProblem; maxConflicts: number }>) => {
  const solver = new ColoringSolver(e.data.problem, { maxConflicts: e.data.maxConflicts });
  let report = solver.run(250);
  self.postMessage(report);
  while (report.status === 'running') {
    report = solver.run(250);
    self.postMessage(report);
  }
};
