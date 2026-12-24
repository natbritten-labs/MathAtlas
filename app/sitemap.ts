import type { MetadataRoute } from 'next';
import { ATLASES } from '@/lib/atlases';
import { getSiteUrl } from '@/lib/site-url';
import { MATH_MODULES, moduleRoute } from '@/lib/modules';
import { isModuleEnabled } from '@/lib/feature-flags';
import { THE_CUBE_PAGES } from '@/lib/the-cube-config';

/**
 * Every enabled math module and lesson, from the registry, plus the original
 * cube lessons.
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

/**
 * No lastModified: stamping every URL with the build time tells search engines
 * that every page changed on every deploy, so they learn to ignore it.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();

  const entries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      changeFrequency: 'weekly',
      priority: 1,
    },
    ...ATLASES.filter((atlas) => atlas.route !== '/').map((atlas) => ({
      url: `${baseUrl}${atlas.route}`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
    {
      url: `${baseUrl}/atlas`,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/great-problems`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
  ];

  for (const { route, slugs } of sitemapSections()) {
    entries.push({
      url: `${baseUrl}${route}`,
      changeFrequency: 'monthly',
      priority: 0.8,
    });

    for (const slug of slugs) {
      entries.push({
        url: `${baseUrl}${route}/${slug}`,
        changeFrequency: 'monthly',
        priority: 0.6,
      });
    }
  }

  return entries;
}
