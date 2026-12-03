/**
 * Lesson lists and prev/next navigation for Economics Atlas modules. Every
 * economics module has the same shape, so one helper replaces the per-module
 * navigation functions the math configs repeat.
 */

export interface EconomicsLesson {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export function lessonNavigation(pages: readonly EconomicsLesson[]) {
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
