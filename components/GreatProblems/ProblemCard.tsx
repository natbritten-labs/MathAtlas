import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { MathText } from '@/components/shared/MathText';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { GreatProblem } from '@/lib/great-problems/data';
import { formatDate, STATUS_INFO } from '@/lib/great-problems/labels';
import { readLink } from '@/lib/great-problems/read-link';
import { StatusIcon, StatusMark } from './StatusMark';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="sm:flex sm:gap-3">
      <dt className="shrink-0 text-muted-foreground sm:w-28">{label}</dt>
      <dd className="min-w-0 text-foreground/85">{children}</dd>
    </div>
  );
}

export function ProblemCard({ problem }: { problem: GreatProblem }) {
  const read = readLink(problem);
  const { lastChange } = problem;
  return (
    <article
      id={problem.id}
      aria-labelledby={`${problem.id}-name`}
      className="flex h-full scroll-mt-6 flex-col rounded-xl border border-border bg-card p-5 target:border-primary target:ring-1 target:ring-primary sm:p-6"
    >
      <StatusMark status={problem.status} />
      <h3 id={`${problem.id}-name`} className="mt-2 text-xl font-semibold leading-snug">
        <a href={`#${problem.id}`} className="underline-offset-4 hover:underline">
          {problem.name}
        </a>
      </h3>
      <p className="mt-1 leading-relaxed text-muted-foreground">
        <MathText>{problem.question}</MathText>
      </p>
      <p className="mt-4 text-lg font-medium leading-snug">{problem.verdict}</p>
      <p className="mt-2 leading-relaxed text-foreground/85">
        <MathText>{problem.detail}</MathText>
      </p>
      {problem.parts && (
        <ul className="mt-4 space-y-2 border-l-2 border-border pl-4 text-sm">
          {problem.parts.map((part) => (
            <li key={part.label} className="flex items-start gap-2">
              <StatusIcon status={part.status} className="mt-0.5 size-4" />
              <span>
                {part.label}
                <span className="text-muted-foreground">: {STATUS_INFO[part.status].label.toLowerCase().replace('lean', 'Lean')}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <dl className="mt-5 space-y-2 text-sm leading-relaxed">
        <Fact label="First asked">{problem.posed.note}</Fact>
        <Fact label="Last change">
          <time dateTime={lastChange.date}>{formatDate(lastChange.date)}</time>.{' '}
          <MathText>{lastChange.what}</MathText>
        </Fact>
        {problem.clay && <Fact label="Clay prize">{problem.clay}</Fact>}
        {problem.prize && <Fact label="Prize">{problem.prize}</Fact>}
        <Fact label="Last checked">
          <time dateTime={problem.lastChecked}>{formatDate(problem.lastChecked)}</time>
        </Fact>
      </dl>
      <div className="mt-auto pt-4 text-sm">
        {read && (
          <ModuleLink
            href={read.href}
            className="inline-flex min-h-11 items-center gap-1.5 font-medium text-module underline-offset-4 hover:underline"
          >
            {read.label}
            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </ModuleLink>
        )}
        <details>
          <summary className="min-h-11 cursor-pointer py-3 text-muted-foreground hover:text-foreground">
            Sources<span className="sr-only"> for {problem.name}</span>
          </summary>
          <ul className="space-y-2 pb-1">
            {problem.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} className="underline decoration-border underline-offset-4 hover:decoration-current">
                  {source.label}
                </a>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </article>
  );
}
