import { getModule, moduleRoute, plainTitle, type MathModule, type ModuleId } from '@/lib/modules';
import { getSiteUrl, SOURCE_URL } from '@/lib/site-url';
import { shareImagePath, SITE_DESCRIPTION, SITE_NAME } from '@/lib/share/metadata';
import { plainText } from '@/lib/share/plain-text';

/**
 * schema.org structured data (JSON-LD) for search engines, built from the
 * module registry like the rest of the page metadata, so new modules and
 * lessons get it without extra work. Each module overview describes a
 * Course, each lesson a LearningResource that is part of it, and the
 * homepage the site, its publisher and the list of courses.
 */

type JsonLd = Record<string, unknown>;

const CONTEXT = 'https://schema.org';
const LANGUAGE = 'en';

/** An absolute URL on this site, since structured data has no base URL to resolve against. */
function absolute(path: string): string {
  return `${getSiteUrl()}${path}`;
}

function organization(): JsonLd {
  return {
    '@type': 'Organization',
    '@id': absolute('/#organization'),
    name: SITE_NAME,
    url: absolute('/'),
  };
}

function lessonOf(mod: MathModule, slug: string) {
  const lesson = mod.pages.find((page) => page.slug === slug);
  if (!lesson) throw new Error(`No lesson "${slug}" in module "${mod.id}"`);
  return lesson;
}

/** The module as a Course; lessons refer back to it by its @id. */
function course(moduleId: ModuleId): JsonLd {
  const mod = getModule(moduleId);
  const url = absolute(moduleRoute(moduleId));
  return {
    '@type': 'Course',
    '@id': `${url}#course`,
    name: plainTitle(mod),
    description: plainText(mod.description),
    url,
    provider: organization(),
    inLanguage: LANGUAGE,
    isAccessibleForFree: true,
  };
}

function breadcrumbs(items: { name: string; path: string }[]): JsonLd {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(({ name, path }, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: absolute(path),
    })),
  };
}

/** For the homepage: the site, its publisher, and every module as a course list. */
export function siteStructuredData(moduleIds: readonly ModuleId[]): JsonLd {
  return {
    '@context': CONTEXT,
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': absolute('/#website'),
        name: SITE_NAME,
        url: absolute('/'),
        description: SITE_DESCRIPTION,
        inLanguage: LANGUAGE,
        publisher: { '@id': absolute('/#organization') },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: absolute('/search?q={search_term_string}') },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        ...organization(),
        logo: { '@type': 'ImageObject', url: absolute('/icon-512.png'), width: 512, height: 512 },
        sameAs: [SOURCE_URL],
      },
      {
        '@type': 'ItemList',
        name: `${SITE_NAME} modules`,
        itemListElement: moduleIds.map((id, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: absolute(moduleRoute(id)),
        })),
      },
    ],
  };
}

/** For a module's overview page: the Course with its lessons, and its breadcrumb. */
export function moduleStructuredData(moduleId: ModuleId): JsonLd {
  const mod = getModule(moduleId);
  const route = moduleRoute(moduleId);
  return {
    '@context': CONTEXT,
    '@graph': [
      {
        ...course(moduleId),
        image: absolute(shareImagePath(moduleId)),
        hasPart: mod.pages.map((lesson) => {
          const url = absolute(`${route}/${lesson.slug}`);
          return { '@type': 'LearningResource', '@id': `${url}#lesson`, name: plainText(lesson.title), url };
        }),
      },
      breadcrumbs([
        { name: SITE_NAME, path: '/' },
        { name: plainTitle(mod), path: route },
      ]),
    ],
  };
}

/** For a lesson page: the LearningResource, part of its module's Course, and its breadcrumb. */
export function lessonStructuredData(moduleId: ModuleId, slug: string): JsonLd {
  const mod = getModule(moduleId);
  const lesson = lessonOf(mod, slug);
  const route = moduleRoute(moduleId);
  const path = `${route}/${slug}`;
  const url = absolute(path);
  const name = plainText(lesson.title);
  return {
    '@context': CONTEXT,
    '@graph': [
      {
        '@type': 'LearningResource',
        '@id': `${url}#lesson`,
        name,
        description: plainText(lesson.description),
        url,
        image: absolute(shareImagePath(moduleId, slug)),
        inLanguage: LANGUAGE,
        isAccessibleForFree: true,
        learningResourceType: 'interactive',
        interactivityType: 'active',
        publisher: organization(),
        isPartOf: course(moduleId),
      },
      breadcrumbs([
        { name: SITE_NAME, path: '/' },
        { name: plainTitle(mod), path: route },
        { name, path },
      ]),
    ],
  };
}

/**
 * JSON for a <script type="application/ld+json"> body. Escaping "<" keeps a
 * "</script>" inside any string from closing the tag early; JSON parsers
 * read the escape back as the same character.
 */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
