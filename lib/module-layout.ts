import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { isModuleEnabled, type FlaggedSection } from '@/lib/feature-flags';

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
 * The layout every lesson folder exports (app/<id>/<slug>/layout.tsx). It
 * renders nothing of its own: it exists so the folder can export the
 * lesson's metadata, since most lesson pages are client components.
 */
export function LessonLayout({ children }: { children: ReactNode }) {
  return children;
}
