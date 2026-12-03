import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function SearchForm({ query = '' }: { query?: string }) {
  return (
    <form action="/search" role="search" className="flex gap-2">
      <div className="relative min-w-0 flex-1">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <label htmlFor="atlas-search" className="sr-only">Search MathAtlas</label>
        <Input
          id="atlas-search"
          name="q"
          type="search"
          defaultValue={query}
          maxLength={200}
          placeholder="Search topics, concepts, and connections…"
          className="h-11 pl-10"
        />
      </div>
      <Button type="submit" size="lg" className="h-11 px-4">Search</Button>
    </form>
  );
}
