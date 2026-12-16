import Link from 'next/link';
import type { SearchResult } from '@/lib/search/engine';
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card';

const KIND_LABELS: Record<string, string> = { module: 'Module overview', lesson: 'Lesson' };

/**
 * Search results as cards. The title is the card's only link; its ::after
 * overlay stretches over the card (the "stretched link" pattern), so the whole
 * card is clickable while screen readers hear one link named by the title.
 */
export function SearchResults({ results, start = 1 }: { results: SearchResult[]; start?: number }) {
  return (
    <ol className="space-y-4" start={start}>
      {results.map(({ document, excerpt, relatedTo }) => (
        <li key={document.href}>
          <Card className="relative transition-shadow hover:ring-primary/40 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-primary/60">
            {/* A plain div rather than CardHeader: its @container would contain the overlay. */}
            <div className="grid gap-2 px-(--card-spacing)">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {document.moduleTitle} · {KIND_LABELS[document.kind] ?? 'Page'}
              </p>
              <CardTitle className="text-lg">
                <h2>
                  <Link
                    href={document.href}
                    className="underline-offset-4 outline-none group-hover/card:underline focus-visible:underline after:absolute after:inset-0 after:rounded-xl after:content-['']"
                  >
                    {document.title}
                  </Link>
                </h2>
              </CardTitle>
            </div>
            <CardContent className="space-y-2">
              {relatedTo && <p className="text-sm text-muted-foreground">Connected in the atlas to {relatedTo}</p>}
              <CardDescription className="leading-relaxed"><p>{excerpt}</p></CardDescription>
            </CardContent>
          </Card>
        </li>
      ))}
    </ol>
  );
}
