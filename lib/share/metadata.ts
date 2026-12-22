import type { Metadata } from 'next';
import { plainText } from './plain-text';
import { atlasTitle, getAtlas, type AtlasId } from '@/lib/atlases';
import { getModule, moduleRoute, plainTitle, type ModuleId } from '@/lib/modules';

/**
 * Link-preview and search metadata, built from the module registry so every
 * module and lesson gets a title, description and preview card, including
 * ones added later. The cards themselves are drawn by app/og/[[...path]].
 */

export const SITE_NAME = 'MathAtlas';
export const SITE_DESCRIPTION =
  'Explore mathematics with interactive demos and narrated lessons. Zoom into fractals, graph functions and see how changing an equation changes its shape.';

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 } as const;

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

/** For a page outside the module registry, with the site's own preview card. */
export function pageShareMetadata(page: { title: string; description: string; path: string }) {
  return shareFields({ ...page, image: shareImagePath() });
}

/** Everything a sister atlas's homepage needs: Physics, Computer Science or Economics. */
export function atlasMetadata(id: Exclude<AtlasId, 'math'>): Metadata {
  const atlas = getAtlas(id);
  const title = atlasTitle(id);
  return {
    title: `${title}: Interactive ${atlas.name} | ${SITE_NAME}`,
    description: atlas.description,
    ...shareFields({ title, description: atlas.description, path: atlas.route, image: shareImagePath() }),
  };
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
