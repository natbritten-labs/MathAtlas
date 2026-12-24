// @vitest-environment node
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { lessonLayout } from '@/lib/module-layout';
import { MATH_MODULES } from '@/lib/modules';
import { getSiteUrl } from '@/lib/site-url';
import {
  atlasStructuredData,
  lessonStructuredData,
  moduleStructuredData,
  serializeJsonLd,
  siteStructuredData,
} from '@/lib/share/structured-data';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const site = getSiteUrl();

type Node = Record<string, unknown>;
const graph = (data: Node) => data['@graph'] as Node[];
const ofType = (data: Node, type: string) => graph(data).find((node) => node['@type'] === type)!;

/** Every URL-valued field anywhere in the data, which must all be absolute links to this site. */
function urls(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(urls);
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, v]) =>
      ['url', 'item', '@id', 'urlTemplate', 'image'].includes(key) && typeof v === 'string' ? [v] : urls(v),
    );
  }
  return [];
}

function expectAbsoluteUrls(data: Node) {
  const found = urls(data);
  expect(found.length).toBeGreaterThan(0);
  for (const url of found) expect(url.startsWith(`${site}/`), url).toBe(true);
}

/** The JSON-LD scripts in some rendered HTML, parsed. */
function scripts(html: string): Node[] {
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
}

describe('lesson structured data', () => {
  const data = lessonStructuredData('fractals', 'mandelbrot');

  it('describes the lesson as an interactive, free learning resource', () => {
    expect(data['@context']).toBe('https://schema.org');
    expect(ofType(data, 'LearningResource')).toMatchObject({
      '@id': `${site}/fractals/mandelbrot#lesson`,
      name: 'The Mandelbrot Set',
      url: `${site}/fractals/mandelbrot`,
      image: `${site}/og/fractals/mandelbrot`,
      inLanguage: 'en',
      isAccessibleForFree: true,
      learningResourceType: 'interactive',
      publisher: { '@type': 'Organization', name: 'MathAtlas', url: `${site}/` },
      isPartOf: {
        '@type': 'Course',
        '@id': `${site}/fractals#course`,
        name: 'Fractals',
        url: `${site}/fractals`,
        provider: { '@type': 'Organization', name: 'MathAtlas' },
      },
    });
  });

  it('has a Home, module, lesson breadcrumb', () => {
    expect(ofType(data, 'BreadcrumbList').itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'MathAtlas', item: `${site}/` },
      { '@type': 'ListItem', position: 2, name: 'Fractals', item: `${site}/fractals` },
      { '@type': 'ListItem', position: 3, name: 'The Mandelbrot Set', item: `${site}/fractals/mandelbrot` },
    ]);
  });

  it('writes registry text as plain text', () => {
    const course = ofType(lessonStructuredData('electromagnetism', 'maxwell-equations'), 'LearningResource').isPartOf;
    expect(course).toMatchObject({ name: 'Electromagnetism' });
  });

  it('rejects a lesson the registry does not have', () => {
    expect(() => lessonStructuredData('fractals', 'no-such-lesson')).toThrow(/no-such-lesson/);
  });
});

describe('module structured data', () => {
  const data = moduleStructuredData('fractals');

  it('describes the module as a free course made of its lessons', () => {
    const fractals = MATH_MODULES.find((m) => m.id === 'fractals')!;
    const course = ofType(data, 'Course');
    expect(course).toMatchObject({
      '@id': `${site}/fractals#course`,
      name: 'Fractals',
      url: `${site}/fractals`,
      inLanguage: 'en',
      isAccessibleForFree: true,
      provider: { '@type': 'Organization', name: 'MathAtlas', url: `${site}/` },
    });
    expect(course.description).toBeTruthy();
    expect(course.hasPart).toHaveLength(fractals.pages.length);
    expect((course.hasPart as Node[])[0]).toEqual({
      '@type': 'LearningResource',
      '@id': `${site}/fractals/${fractals.pages[0].slug}#lesson`,
      name: fractals.pages[0].title,
      url: `${site}/fractals/${fractals.pages[0].slug}`,
    });
  });

  it('has a Home, module breadcrumb', () => {
    expect(ofType(data, 'BreadcrumbList').itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'MathAtlas', item: `${site}/` },
      { '@type': 'ListItem', position: 2, name: 'Fractals', item: `${site}/fractals` },
    ]);
  });
});

describe('site structured data', () => {
  const data = siteStructuredData(['fractals', 'topology']);

  it('describes the site and its publisher', () => {
    expect(ofType(data, 'WebSite')).toMatchObject({ name: 'MathAtlas', url: `${site}/`, inLanguage: 'en' });
    expect(ofType(data, 'Organization')).toMatchObject({
      '@id': `${site}/#organization`,
      name: 'MathAtlas',
      logo: { url: `${site}/icon-512.png` },
    });
  });

  it('lists the modules it is given, in order', () => {
    expect(ofType(data, 'ItemList').itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, url: `${site}/fractals` },
      { '@type': 'ListItem', position: 2, url: `${site}/topology` },
    ]);
  });
});

describe('sister atlases', () => {
  const data = atlasStructuredData('physics', ['thermodynamics', 'relativity']);

  it('describes the atlas homepage as a collection of its modules, inside the site', () => {
    expect(ofType(data, 'CollectionPage')).toMatchObject({
      name: 'Physics Atlas',
      url: `${site}/physics`,
      isPartOf: { '@id': `${site}/#website` },
      mainEntity: {
        itemListElement: [
          { '@type': 'ListItem', position: 1, url: `${site}/thermodynamics` },
          { '@type': 'ListItem', position: 2, url: `${site}/relativity` },
        ],
      },
    });
    expectAbsoluteUrls(data);
  });

  it('puts the atlas in the breadcrumb trail of its modules and lessons, but not MathAtlas', () => {
    const names = (d: Node) => (ofType(d, 'BreadcrumbList').itemListElement as Node[]).map((item) => item.name);
    expect(names(moduleStructuredData('quantum'))).toEqual(['MathAtlas', 'Computer Science Atlas', 'Quantum Computing']);
    expect(names(lessonStructuredData('quantum', MATH_MODULES.find((m) => m.id === 'quantum')!.pages[0].slug))).toHaveLength(4);
    expect(names(moduleStructuredData('fractals'))).toEqual(['MathAtlas', 'Fractals']);
  });
});

describe('serializeJsonLd', () => {
  it('cannot close the script tag early, and parses back to the same data', () => {
    const data = { name: '</script><script>alert(1)</script>', note: 'a < b' };
    const json = serializeJsonLd(data);
    expect(json).not.toContain('<');
    expect(JSON.parse(json)).toEqual(data);
  });
});

describe('every page', () => {
  it('has valid JSON-LD with absolute URLs, for every module and lesson', () => {
    const ids = MATH_MODULES.map((m) => m.id);
    for (const data of [siteStructuredData(ids), ...ids.map((id) => moduleStructuredData(id))]) {
      expect(JSON.parse(serializeJsonLd(data))).toEqual(data);
      expectAbsoluteUrls(data);
    }
    for (const m of MATH_MODULES) {
      for (const { slug } of m.pages) {
        const data = lessonStructuredData(m.id, slug);
        expect(JSON.parse(serializeJsonLd(data))).toEqual(data);
        expectAbsoluteUrls(data);
      }
    }
  });

  it('renders the script in the lesson layout and the overview layout', () => {
    const lesson = renderToStaticMarkup(lessonLayout('fractals', 'mandelbrot')({ children: <p>lesson</p> }));
    expect(scripts(lesson)).toEqual([lessonStructuredData('fractals', 'mandelbrot')]);
    expect(lesson).toContain('<p>lesson</p>');

    const overview = renderToStaticMarkup(
      <ModuleOverviewLayout name="Fractals" route="/fractals" accentColor="teal" icon={null} pages={[]}>
        intro
      </ModuleOverviewLayout>,
    );
    expect(scripts(overview)).toEqual([moduleStructuredData('fractals')]);
  });
});

describe('drift', () => {
  it('every lesson layout renders its structured data', () => {
    for (const m of MATH_MODULES) {
      for (const { slug } of m.pages) {
        const file = `app/${m.id}/${slug}/layout.tsx`;
        expect(read(file), `${file} must export default lessonLayout('${m.id}', '${slug}')`).toContain(
          `export default lessonLayout('${m.id}', '${slug}');`,
        );
      }
    }
  });

  it('every module overview renders its course through ModuleOverviewLayout', () => {
    for (const m of MATH_MODULES) {
      const page = read(`app/${m.id}/page.tsx`);
      expect(page, m.id).toContain('<ModuleOverviewLayout');
      expect(page, `app/${m.id}/page.tsx must pass route="/${m.id}"`).toMatch(new RegExp(`route="/${m.id}"`));
    }
  });
});
