import { notFound } from 'next/navigation';
import { renderShareCard } from '@/lib/share/card';
import { GREAT_PROBLEMS_PAGE, SITE_DESCRIPTION } from '@/lib/share/metadata';
import { plainText } from '@/lib/share/plain-text';
import { isModuleEnabled } from '@/lib/feature-flags';
import { MATH_MODULES, getModule, isModuleId, plainTitle } from '@/lib/modules';

/**
 * Link-preview cards: /og for the homepage, /og/<module> for a module's
 * overview, /og/<module>/<lesson> for a lesson and /og/great-problems for the
 * status page. All are drawn at build time, the modules' from their registry.
 */

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return [
    { path: [] },
    { path: [GREAT_PROBLEMS_PAGE.id] },
    ...MATH_MODULES.filter((m) => isModuleEnabled(m.id)).flatMap((m) => [
      { path: [m.id] },
      ...m.pages.map((page) => ({ path: [m.id, page.slug] })),
    ]),
  ];
}

export async function GET(_request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const [moduleId, slug, ...rest] = (await params).path ?? [];

  if (!moduleId) {
    return renderShareCard({ title: 'Learn mathematics by playing with it', description: SITE_DESCRIPTION, accent: 'indigo' });
  }
  if (moduleId === GREAT_PROBLEMS_PAGE.id && !slug) {
    return renderShareCard({
      eyebrow: 'Great Problems',
      title: GREAT_PROBLEMS_PAGE.title,
      description: 'What is proved, what is claimed and what is still open, with dates and sources.',
      accent: 'amber',
    });
  }
  if (!isModuleId(moduleId) || rest.length > 0) notFound();

  const mod = getModule(moduleId);
  if (!slug) {
    return renderShareCard({
      title: plainTitle(mod),
      description: plainText(mod.description),
      accent: mod.accentColor,
    });
  }

  const lesson = mod.pages.find((page) => page.slug === slug);
  if (!lesson) notFound();
  return renderShareCard({
    eyebrow: plainTitle(mod),
    title: plainText(lesson.title),
    description: plainText(lesson.description),
    accent: mod.accentColor,
  });
}
