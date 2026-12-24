import type { GreatProblem, ProblemStatus } from '@/lib/great-problems/data';
import { STATUS_INFO, STATUS_ORDER } from '@/lib/great-problems/labels';

const START = 1600;
const TICKS = [1600, 1700, 1800, 1900, 2000];

const GRID = 'sm:grid sm:grid-cols-[17rem_1fr_5rem] sm:gap-x-4';

/** Solid for settled, striped while refereeing is awaited, outlined while claimed or open. */
const BARS: Record<ProblemStatus, string> = {
  proved: 'border-emerald-600 bg-emerald-600 dark:border-emerald-500 dark:bg-emerald-500',
  disproved: 'border-rose-600 bg-rose-600 dark:border-rose-500 dark:bg-rose-500',
  lean: 'border-sky-600 text-sky-600 [background:repeating-linear-gradient(135deg,currentColor_0_3px,transparent_3px_7px)] dark:border-sky-400 dark:text-sky-400',
  claimed: 'border-dashed border-amber-600 dark:border-amber-400',
  open: 'border-r-0 border-muted-foreground',
};

/** How long each question stood: one bar from when it was asked to when it was answered, or to now. */
export function LifespanChart({ problems, now }: { problems: readonly GreatProblem[]; now: number }) {
  const at = (year: number) => ((year - START) / (now - START)) * 100;
  const rows = [...problems].sort((a, b) => a.posed.year - b.posed.year);
  const axis = (
    <div aria-hidden="true" className={GRID}>
      <div className="relative h-5 text-xs tabular-nums text-muted-foreground sm:col-start-2">
        {TICKS.map((year) => (
          <span key={year} className={`absolute ${year === START ? '' : '-translate-x-1/2'}`} style={{ left: `${at(year)}%` }}>
            {year}
          </span>
        ))}
      </div>
    </div>
  );
  return (
    <figure className="mt-6">
      <ul className="mb-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
        {STATUS_ORDER.filter((status) => problems.some((p) => p.status === status)).map((status) => (
          <li key={status} className="flex items-center gap-2">
            <span aria-hidden="true" className={`h-3 w-7 rounded-xs border ${BARS[status]}`} />
            {STATUS_INFO[status].label}
          </li>
        ))}
      </ul>
      {axis}
      <ol>
        {rows.map((problem) => {
          const { posed, settled } = problem;
          const end = settled ?? now;
          const left = at(posed.year);
          return (
            <li key={problem.id} className={`relative py-1.5 ${GRID} sm:items-center`}>
              <a href={`#${problem.id}`} className="block py-1 pr-20 text-sm leading-snug underline-offset-4 hover:underline sm:pr-0 sm:text-right">
                {problem.name}
              </a>
              <div aria-hidden="true" className="relative h-5">
                {TICKS.map((year) => (
                  <span key={year} className="absolute -inset-y-1.5 w-px bg-border" style={{ left: `${at(year)}%` }} />
                ))}
                <span
                  className={`absolute top-1 h-3 rounded-xs border ${BARS[problem.status]}`}
                  style={{ left: `${left}%`, width: `${at(end) - left}%` }}
                />
              </div>
              <span className="absolute right-0 top-2.5 text-sm tabular-nums text-muted-foreground sm:static">
                {end - posed.year} years
                <span className="sr-only">
                  , from {posed.year} to {settled ?? 'now'}. {STATUS_INFO[problem.status].label}.
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      {axis}
    </figure>
  );
}
