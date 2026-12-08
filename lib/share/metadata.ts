import type { Metadata } from 'next';
import { parseMathText } from '@/lib/math-text';
import { getModule, moduleRoute, plainTitle, type ModuleId } from '@/lib/modules';

/**
 * Link-preview and search metadata, built from the module registry so every
 * module and lesson gets a title, description and preview card, including
 * ones added later. The cards themselves are drawn by app/og/[[...path]].
 */

export const SITE_NAME = 'MathAtlas';
export const SITE_DESCRIPTION =
  'Learn mathematics by playing with it. Interactive demos and narrated lessons, from calculus and group theory to the Riemann hypothesis.';

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 } as const;

const SUPERSCRIPT: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '−': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ',
};
const SUBSCRIPT: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '−': '₋', '=': '₌', '(': '₍', ')': '₎',
  a: 'ₐ', e: 'ₑ', o: 'ₒ', x: 'ₓ', h: 'ₕ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', p: 'ₚ', s: 'ₛ', t: 'ₜ',
};

/**
 * A registry string as plain text: "S_4" becomes "S₄" where Unicode has the
 * characters, and otherwise just loses its underscore or caret, since link
 * previews and search results can't show real subscripts.
 */
export function plainText(source: string): string {
  return parseMathText(source)
    .map(({ text, script }) => {
      if (!script) return text;
      const table = script === 'sub' ? SUBSCRIPT : SUPERSCRIPT;
      const chars = [...text];
      return chars.every((c) => c in table) ? chars.map((c) => table[c]).join('') : text;
    })
    .join('');
}

/** The preview card's address for the homepage, a module, or one of its lessons. */
export function shareImagePath(moduleId?: ModuleId, slug?: string): string {
  return ['/og', moduleId, slug].filter(Boolean).join('/');
}

/** Canonical URL, Open Graph and Twitter fields: the parts a page's own title and description don't cover. */
function shareFields({
  title,
  description,
  path,
  image,
}: {
  title: string;
  description: string;
  path: string;
  image: string;
}): Pick<Metadata, 'alternates' | 'openGraph' | 'twitter'> {
  const images = [{ url: image, ...SHARE_IMAGE_SIZE, alt: title }];
  return {
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: SITE_NAME, url: path, title, description, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

/** For the homepage, beside its own title and description. */
export function siteShareMetadata() {
  return shareFields({ title: SITE_NAME, description: SITE_DESCRIPTION, path: '/', image: shareImagePath() });
}

/** For a module's overview page, beside its own title and description. */
export function moduleShareMetadata(moduleId: ModuleId) {
  const mod = getModule(moduleId);
  return shareFields({
    title: plainTitle(mod),
    description: plainText(mod.description),
    path: moduleRoute(moduleId),
    image: shareImagePath(moduleId),
  });
}

/**
 * Everything a lesson needs, exported by its folder's layout.tsx. A lesson
 * page that exports its own title or description still wins for those.
 */
export function lessonMetadata(moduleId: ModuleId, slug: string): Metadata {
  const mod = getModule(moduleId);
  const lesson = mod.pages.find((page) => page.slug === slug);
  if (!lesson) throw new Error(`No lesson "${slug}" in module "${moduleId}"`);
  const title = `${plainText(lesson.title)} | ${plainTitle(mod)}`;
  const description = plainText(lesson.description);
  return {
    title: `${title} | ${SITE_NAME}`,
    description,
    ...shareFields({ title, description, path: `${moduleRoute(moduleId)}/${slug}`, image: shareImagePath(moduleId, slug) }),
  };
}
