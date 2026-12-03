import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FeedbackLinks } from './FeedbackDialog';
import { MathText } from './MathText';

interface LessonSummary {
  slug: string;
  title: string;
  description: string;
  demoCount: number;
}

/**
 * The grid of lesson cards on a module's overview page. Wrap it (or the page)
 * in [data-accent] so hover states pick up the module colour.
 */
export function LessonGrid({ route, pages }: { route: string; pages: readonly LessonSummary[] }) {
  return (
    <>
      <ol className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 animate-fade-in">
        {pages.map((page, i) => (
          <li key={page.slug} className="flex">
            <LessonCard href={`${route}/${page.slug}`} index={i + 1} page={page} />
          </li>
        ))}
      </ol>
      <FeedbackLinks className="mt-12" />
    </>
  );
}

export function LessonCard({
  href,
  index,
  page,
}: {
  href: string;
  index: number;
  page: LessonSummary;
}) {
  return (
    <Link
      href={href}
      className="group flex w-full flex-col rounded-xl border bg-card p-5 text-card-foreground shadow-sm outline-none transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className="mb-3 font-mono text-xs text-muted-foreground tabular-nums">
        {String(index).padStart(2, '0')}
      </span>
      <h3 className="mb-1.5 text-sm font-semibold transition-colors group-hover:text-module">
        <MathText>{page.title}</MathText>
      </h3>
      <p className="mb-4 line-clamp-2 text-xs leading-snug text-muted-foreground">
        <MathText>{page.description}</MathText>
      </p>
      <div className="mt-auto flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="font-mono">{page.demoCount} {page.demoCount === 1 ? 'demo' : 'demos'}</span>
        <ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100 group-hover:text-module" />
      </div>
    </Link>
  );
}
