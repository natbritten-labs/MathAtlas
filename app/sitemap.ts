import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';
import { MATH_MODULES, moduleRoute } from '@/lib/modules';
import { isModuleEnabled } from '@/lib/feature-flags';
import { THE_CUBE_PAGES } from '@/lib/the-cube-config';

/**
 * Every enabled math module and lesson, from the registry, plus the original
 * cube lessons. The Economics Atlas stays out while it is unlisted.
 */
function sitemapSections(): { route: string; slugs: string[] }[] {
  return [
    ...MATH_MODULES.filter((m) => isModuleEnabled(m.id)).map((m) => ({
      route: moduleRoute(m.id),
      slugs: m.pages.map((p) => p.slug),
    })),
    { route: '/the-cube', slugs: THE_CUBE_PAGES.map((p) => p.slug) },
  ];
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();

  const entries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
  ];

  for (const { route, slugs } of sitemapSections()) {
    entries.push({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    });

    for (const slug of slugs) {
      entries.push({
        url: `${baseUrl}${route}/${slug}`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      });
    }
  }

  return entries;
}
