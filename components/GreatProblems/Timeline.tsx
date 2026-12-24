import { MathText } from '@/components/shared/MathText';
import type { GreatProblem, TimelineEvent } from '@/lib/great-problems/data';
import { formatDate } from '@/lib/great-problems/labels';

const LINK = 'underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-current';

function Events({ events, names }: { events: readonly TimelineEvent[]; names: ReadonlyMap<string, string> }) {
  return (
    <ol className="mt-6 space-y-6">
      {events.map((event) => (
        <li key={`${event.date}-${event.problems[0]}-${event.source.url}`} className="sm:grid sm:grid-cols-[11rem_1fr] sm:gap-4">
          <time dateTime={event.date} className="text-sm tabular-nums text-muted-foreground sm:pt-0.5">
            {formatDate(event.date)}
          </time>
          <div className="max-w-2xl">
            <p className="leading-relaxed">
              <MathText>{event.text}</MathText>
            </p>
            <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
              {/* The Paris announcement concerns all seven prize problems, too many to list. */}
              {event.problems.length <= 3 &&
                event.problems.map((id) => (
                  <a key={id} href={`#${id}`} className={`py-1 ${LINK}`}>
                    {names.get(id)}
                  </a>
                ))}
              <a href={event.source.url} className={`py-1 ${LINK}`}>
                Source: {event.source.label}
              </a>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The given year in full, with everything earlier folded away. */
export function Timeline({
  events,
  problems,
  year,
}: {
  events: readonly TimelineEvent[];
  problems: readonly GreatProblem[];
  year: string;
}) {
  const names = new Map(problems.map((p) => [p.id, p.name]));
  const recent = events.filter((e) => e.date.startsWith(year));
  const older = events.filter((e) => !e.date.startsWith(year));
  return (
    <>
      <Events events={recent} names={names} />
      <details className="mt-6 border-t border-border">
        <summary className="min-h-11 cursor-pointer py-4 font-medium">Before {year}</summary>
        <Events events={older} names={names} />
      </details>
    </>
  );
}
