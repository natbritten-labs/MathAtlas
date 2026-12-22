import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { RelatedLessonsProvider } from '@/components/shared/RelatedLessons';
import { relatedLessons } from './related-lessons';
import { JsonLd } from '@/components/shared/JsonLd';
import { isModuleEnabled, type FlaggedSection } from '@/lib/feature-flags';
import type { ModuleId } from '@/lib/modules';
import { lessonStructuredData } from '@/lib/share/structured-data';

/**
 * The layout every module folder exports (app/<id>/layout.tsx), so its
 * feature flag covers the overview and every lesson, including ones added
 * later, without each page checking it. A disabled module redirects home.
 */
export function moduleLayout(id: FlaggedSection) {
  return function ModuleLayout({ children }: { children: ReactNode }) {
    if (!isModuleEnabled(id)) {
      redirect('/');
    }
    return children;
  };
}

/**
 * The layout every lesson folder exports (app/<id>/<slug>/layout.tsx, beside
 * the lesson's metadata). Most lesson pages are client components, so this
 * server layout is where the lesson's structured data is rendered.
 */
export function lessonLayout(moduleId: ModuleId, slug: string) {
  const data = lessonStructuredData(moduleId, slug);
  return function LessonLayout({ children }: { children: ReactNode }) {
    return (
      <>
        <JsonLd data={data} />
        <RelatedLessonsProvider value={relatedLessons(moduleId, slug)}>
          {children}
        </RelatedLessonsProvider>
      </>
    );
  };
}
