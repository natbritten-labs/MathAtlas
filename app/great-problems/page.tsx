import Link from 'next/link';
import type { Metadata } from 'next';
import { LifespanChart } from '@/components/GreatProblems/LifespanChart';
import { ProblemCard } from '@/components/GreatProblems/ProblemCard';
import { ProblemList } from '@/components/GreatProblems/ProblemList';
import { StatusMark } from '@/components/GreatProblems/StatusMark';
import { Timeline } from '@/components/GreatProblems/Timeline';
import { FeedbackLinks } from '@/components/shared/FeedbackDialog';
import { JsonLd } from '@/components/shared/JsonLd';
import { GREAT_PROBLEMS, TIMELINE } from '@/lib/great-problems/data';
import { formatDate, latestCheck, STATUS_INFO, STATUS_ORDER } from '@/lib/great-problems/labels';
import { GREAT_PROBLEMS_PAGE, greatProblemsShareMetadata } from '@/lib/share/metadata';
import { greatProblemsStructuredData } from '@/lib/share/structured-data';

export const metadata: Metadata = {
  title: 'Which Famous Math Problems Have Been Solved? | MathAtlas',
  description:
    'The Riemann hypothesis, P versus NP, Goldbach, abc and other famous problems: what is proved, what is claimed and what is still open, with dates and sources.',
  ...greatProblemsShareMetadata(),
};

const HEADING = 'scroll-mt-6 text-2xl font-semibold tracking-tight sm:text-3xl';
const LINK = 'underline decoration-border underline-offset-4 hover:decoration-current';

export default function GreatProblemsPage() {
  const checked = latestCheck(GREAT_PROBLEMS);
  const year = Number(checked.slice(0, 4));
  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <JsonLd data={greatProblemsStructuredData(GREAT_PROBLEMS, checked)} />
      <div className="mx-auto w-full max-w-5xl">
        <Link href="/" className="text-sm text-primary underline-offset-4 hover:underline">
          ← MathAtlas
        </Link>
        <h1 className="mt-10 max-w-3xl text-balance text-4xl font-bold tracking-tight sm:mt-14 sm:text-5xl">
          {GREAT_PROBLEMS_PAGE.title}
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-foreground/85">
          This is where each problem stands: what is proved, what is claimed, and what is still open. Last checked{' '}
          <time dateTime={checked}>{formatDate(checked)}</time>.
        </p>

        <section aria-label="At a glance" className="mt-8 divide-y divide-border border-y border-border">
          {STATUS_ORDER.map((status) => {
            const problems = GREAT_PROBLEMS.filter((p) => p.status === status);
            if (problems.length === 0) return null;
            return (
              <div key={status} className="py-4 md:grid md:grid-cols-[15rem_1fr] md:gap-6">
                <h2>
                  <StatusMark status={status} />
                </h2>
                <ul className="mt-1 flex flex-wrap gap-x-5 md:mt-0">
                  {problems.map((problem) => (
                    <li key={problem.id}>
                      <a href={`#${problem.id}`} className={`inline-block py-1.5 md:py-0.5 ${LINK}`}>
                        {problem.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Several problems are only partly settled, and their entries say which part. See{' '}
          <a href="#how-to-read-a-claim" className={LINK}>
            how to read a claim
          </a>{' '}
          for what the labels mean, or go to the{' '}
          <a href="#timeline" className={LINK}>
            timeline
          </a>
          .
        </p>

        <section aria-labelledby="problems" className="mt-16">
          <h2 id="problems" className={HEADING}>
            The problems
          </h2>
          <ProblemList
            problems={GREAT_PROBLEMS.map((problem) => ({
              id: problem.id,
              status: problem.status,
              field: problem.field,
              changed: problem.lastChange.date,
              posed: problem.posed.year,
              card: <ProblemCard problem={problem} pageChecked={checked} />,
            }))}
          />
        </section>

        <section aria-labelledby="timeline" className="mt-20">
          <h2 id="timeline" className={HEADING}>
            Timeline
          </h2>
          <Timeline events={TIMELINE} problems={GREAT_PROBLEMS} year={String(year)} />
        </section>

        <section aria-labelledby="how-long" className="mt-20">
          <h2 id="how-long" className={HEADING}>
            How long the questions stood
          </h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-foreground/85">
            Each bar starts in the year the question was asked. It ends in the year of the proof, disproof or Lean proof,
            or runs on to {year} if the question is claimed or open.
          </p>
          <LifespanChart problems={GREAT_PROBLEMS} now={year} />
        </section>

        <section aria-labelledby="how-to-read-a-claim" className="mt-20 max-w-2xl">
          <h2 id="how-to-read-a-claim" className={HEADING}>
            How to read a claim
          </h2>
          <div className="mt-4 space-y-4 leading-relaxed text-foreground/85">
            <p>
              Lean is a programming language in which a proof can be written so that a computer checks every step. If the
              check passes, the final statement follows from the definitions and the basic axioms. That rules out the gaps
              that sink many announced proofs.
            </p>
            <p>
              It doesn’t show that the statement says what people think it says: someone still has to compare it with the
              original problem. It doesn’t show that a paper released alongside makes the same argument, or explain why
              the result is true. Checking programs can also have bugs, so outsiders repeat the check with several
              independent ones.
            </p>
            <p>
              The{' '}
              <Link href="/proof-assistants" className={LINK}>
                Proof Assistants
              </Link>{' '}
              module lets you try all of this on a small checker, and break it.
            </p>
            <p>
              Refereeing is a different test. Other mathematicians read the argument, usually for a journal, and say
              whether it is right and whether they can follow it. It can take years.
            </p>
            <p>
              The Clay Mathematics Institute goes further for the Millennium Prize Problems, which carry $1 million each.
              Under{' '}
              <a
                href="https://www.claymath.org/wp-content/uploads/2022/03/millennium_prize_rules_0.pdf"
                className={LINK}
              >
                its rules
              </a>
              , a solution must be published in a qualifying outlet, at least two years must pass, and it must be generally
              accepted by mathematicians.
            </p>
          </div>
          <h3 className="mt-8 text-lg font-semibold">What the labels mean here</h3>
          <dl className="mt-3 space-y-4">
            {STATUS_ORDER.map((status) => (
              <div key={status}>
                <dt>
                  <StatusMark status={status} />
                </dt>
                <dd className="mt-1 leading-relaxed text-foreground/85">{STATUS_INFO[status].meaning}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <FeedbackLinks context="Great Problems" lead="Is something out of date?" className="pb-32 pt-20 sm:pb-20" />
    </main>
  );
}
