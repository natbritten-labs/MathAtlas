'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function SearchLink() {
  if (usePathname().startsWith('/embed/')) return null;
  return (
    <Button asChild data-search-link variant="secondary" size="lg" className="fixed right-4 bottom-24 z-40 h-11 rounded-full border border-border px-4 shadow-lg">
      <Link href="/search" aria-label="Search MathAtlas">
        <Search aria-hidden="true" className="size-4" />
        <span>Search</span>
      </Link>
    </Button>
  );
}
