'use client';

import { createContext, useContext, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { RelatedLesson } from '@/lib/related-lessons';
import { MathText } from './MathText';

// Only the selected links cross the server boundary, never the full registry.
const RelatedLessonsContext = createContext<RelatedLesson[]>([]);

export function RelatedLessonsProvider({ value, children }: { value: RelatedLesson[]; children: ReactNode }) {
  return <RelatedLessonsContext value={value}>{children}</RelatedLessonsContext>;
}

export function RelatedLessons() {
  const lessons = useContext(RelatedLessonsContext);
  if (!lessons.length) return null;

  return (
    <nav aria-labelledby="related-lessons" className="mt-12 border-t pt-6">
      <h2 id="related-lessons" className="mb-4 text-xl font-semibold tracking-tight">Related lessons</h2>
      <div className={lessons.length > 1 ? 'grid gap-4 sm:grid-cols-2' : undefined}>
        {lessons.map(({ href, moduleTitle, title, description }) => (
          <Link key={href} href={href} prefetch={false}
            className="group block rounded-xl border p-5 transition-colors hover:border-module/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-module">
            <span className="flex items-center justify-between gap-2 text-sm font-medium text-module">
              {moduleTitle}
              <ArrowUpRight aria-hidden className="size-4 shrink-0" />
            </span>
            <span className="mt-1 block font-semibold group-hover:underline underline-offset-4"><MathText>{title}</MathText></span>
            <span className="mt-2 block text-sm text-pretty text-muted-foreground"><MathText>{description}</MathText></span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
