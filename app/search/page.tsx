import Link from 'next/link';
import type { Metadata } from 'next';
import { SearchForm } from '@/components/search/SearchForm';
import { searchAtlas } from '@/lib/search';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Search | MathAtlas',
  description: 'Find mathematical topics, lesson passages, interactive demos, and connections across MathAtlas.',
  robots: { index: false, follow: true },
};
const PAGE_SIZE = 20;

export default async function SearchPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
}) {
  const params = await searchParams;
  const query = (typeof params.q === 'string' ? params.q : '').trim().slice(0, 200);
  const results = searchAtlas(query);
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const requestedPage = typeof params.page === 'string' ? Number(params.page) : 1;
  const page = Number.isSafeInteger(requestedPage) ? Math.min(pageCount, Math.max(1, requestedPage)) : 1;
  const shown = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageHref = (number: number) => `/search?${new URLSearchParams({ q: query, page: String(number) })}`;

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto max-w-3xl pb-24">
        <Link href="/" className="text-sm text-primary underline-offset-4 hover:underline">← MathAtlas</Link>
        <h1 className="mb-3 mt-6 text-3xl font-bold">Search MathAtlas</h1>
        <p className="mb-6 text-muted-foreground">Explore modules, lessons, demo explanations, and narration. Follow connections between mathematical topics.</p>
        <SearchForm query={query} key={query} />
        {query ? (
          <>
            <p className="my-6 text-sm text-muted-foreground" role="status">
              {results.length} {results.length === 1 ? 'result' : 'results'} for “{query}”
              {pageCount > 1 && ` · Page ${page} of ${pageCount}`}
            </p>
            {results.length === 0 && <p>Try a broader term or a different spelling, such as “symmetry”, “eigenvalues”, or “PCA”.</p>}
            <ol className="space-y-4" start={(page - 1) * PAGE_SIZE + 1}>
              {shown.map(({ document, excerpt, relatedTo }) => (
                <li key={document.href}>
                  <Card className="transition-shadow hover:ring-primary/30">
                    <CardHeader className="gap-2">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        {document.moduleTitle} · {document.kind === 'module' ? 'Module overview' : document.kind === 'lesson' ? 'Lesson' : 'Page'}
                      </p>
                      <CardTitle className="text-lg">
                        <h2>
                          <Link href={document.href} className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                            {document.title}
                          </Link>
                        </h2>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {relatedTo && <p className="text-sm text-muted-foreground">Connected in the atlas to {relatedTo}</p>}
                      <CardDescription className="leading-relaxed"><p>{excerpt}</p></CardDescription>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ol>
            {pageCount > 1 && (
              <nav aria-label="Search result pages" className="mt-8 flex items-center justify-between gap-4">
                {page > 1 ? <Button asChild variant="outline"><Link href={pageHref(page - 1)}>← Previous</Link></Button> : <span />}
                <span className="text-sm text-muted-foreground">{page} / {pageCount}</span>
                {page < pageCount ? <Button asChild variant="outline"><Link href={pageHref(page + 1)}>Next →</Link></Button> : <span />}
              </nav>
            )}
          </>
        ) : (
          <div className="mt-8">
            <p className="mb-3 text-sm text-muted-foreground">Try a concept that crosses subjects</p>
            <div className="flex flex-wrap gap-3">{['Symmetry', 'Entropy', 'Eigenvalues', 'Fourier', 'PCA'].map(term => (
              <Button key={term} asChild variant="outline" className="rounded-full"><Link href={`/search?${new URLSearchParams({ q: term })}`}>{term}</Link></Button>
            ))}</div>
          </div>
        )}
      </div>
    </main>
  );
}
