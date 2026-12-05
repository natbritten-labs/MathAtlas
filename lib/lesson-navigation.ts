/**
 * Prev/next navigation from a module's lesson list. The economics modules use
 * it in place of the per-module navigation functions the older configs repeat.
 */

export interface LessonInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export function lessonNavigation(pages: readonly LessonInfo[]) {
  const indexOf = (slug: string) => pages.findIndex((p) => p.slug === slug);
  return {
    getPageInfo: (slug: string) => pages.find((p) => p.slug === slug),
    getPreviousPage: (slug: string) => {
      const i = indexOf(slug);
      return i > 0 ? pages[i - 1] : null;
    },
    getNextPage: (slug: string) => {
      const i = indexOf(slug);
      return i >= 0 && i < pages.length - 1 ? pages[i + 1] : null;
    },
  };
}
