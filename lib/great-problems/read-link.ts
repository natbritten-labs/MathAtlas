import { isModuleEnabled } from '@/lib/feature-flags';
import { getModule, isModuleId, moduleRoute, plainTitle } from '@/lib/modules';
import { plainText } from '@/lib/share/plain-text';
import type { GreatProblem } from './data';

interface ReadLink {
  href: string;
  label: string;
}

/**
 * The link to our own page on a problem, or undefined while its module isn't
 * registered or is switched off. Server only, because of the feature flags.
 */
export function readLink(problem: GreatProblem): ReadLink | undefined {
  if (!problem.read) return undefined;
  const { moduleId, slug } = problem.read;
  if (!isModuleId(moduleId) || !isModuleEnabled(moduleId)) return undefined;
  const mod = getModule(moduleId);
  const lesson = slug ? mod.pages.find((page) => page.slug === slug) : undefined;
  if (slug && !lesson) return undefined;
  const title = plainTitle(mod);
  return lesson
    ? { href: `${moduleRoute(moduleId)}/${lesson.slug}`, label: `${title}: ${plainText(lesson.title)}` }
    : { href: moduleRoute(moduleId), label: title };
}
