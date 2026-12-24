import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import sitemap from '@/app/sitemap';
import { ATLAS_EDGES, getAtlasNodes } from '@/lib/atlas-graph';
import { isModuleEnabled, moduleFlagName } from '@/lib/feature-flags';
import { moduleLayout } from '@/lib/module-layout';
import { MATH_MODULES, demoCount, getModule, lessonCount, moduleCountsText, type ModuleId } from '@/lib/modules';
import { MODULE_ICONS } from '@/components/shared/ModuleIcons';
import { THE_CUBE_PAGES } from '@/lib/the-cube-config';
import { ATLASES, atlasOf } from '@/lib/atlases';

/**
 * Drift tests: the module registry (lib/modules.ts) is the single source of
 * truth, so every route, narration, sitemap entry, graph node and accent
 * colour has to agree with it.
 */

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const ids = MATH_MODULES.map((m) => m.id) as ModuleId[];

/** Top-level app folders that are not math modules. */
const NOT_MODULES = new Set(['about', '(atlases)', 'api', 'atlas', 'embed', 'great-problems', 'narrations', 'og', 'search', 'solve', 'the-cube']);

/** The atlas homepages live in a route group, which adds no URL segment. */
const ATLAS_GROUP = '(atlases)';

/** Lesson folders (app/<dir>/<slug>/page.tsx) under a top-level app folder. */
function lessonRoutes(dir: string): string[] {
  return fs
    .readdirSync(path.join(root, 'app', dir), { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(root, 'app', dir, e.name, 'page.tsx')))
    .map((e) => e.name)
    .sort();
}

afterEach(() => vi.unstubAllEnvs());

describe('module registry', () => {
  it('has unique ids and unique lesson slugs within each module', () => {
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of MATH_MODULES) {
      const slugs = m.pages.map((p) => p.slug);
      expect(new Set(slugs).size, m.id).toBe(slugs.length);
      expect(m.pages.length, m.id).toBeGreaterThan(0);
    }
  });

  it('lists every module folder in app/, and nothing else', () => {
    const folders = fs
      .readdirSync(path.join(root, 'app'), { withFileTypes: true })
      .filter((e) => e.isDirectory() && !NOT_MODULES.has(e.name))
      .map((e) => e.name)
      .sort();
    expect(folders).toEqual([...ids].sort());
  });

  it('has a lesson route for every registered lesson, and a registered lesson for every route', () => {
    for (const m of MATH_MODULES) {
      expect(fs.existsSync(path.join(root, 'app', m.id, 'page.tsx')), `${m.id} overview`).toBe(true);
      expect(lessonRoutes(m.id), m.id).toEqual(m.pages.map((p) => p.slug).sort());
    }
  });

  it('has an icon for every module', () => {
    expect(Object.keys(MODULE_ICONS).sort()).toEqual([...ids].sort());
  });

  it('uses the accent colour that the module pages render', () => {
    const layouts = (fs.readdirSync(path.join(root, 'components'), { recursive: true }) as string[])
      .filter((f) => f.endsWith('PageLayout.tsx'))
      .map((f) => read(path.join('components', f)));
    for (const m of MATH_MODULES) {
      const layout = layouts.find((s) => s.includes(`route: '/${m.id}'`));
      expect(layout, `${m.id} PageLayout`).toBeDefined();
      expect(layout!.match(/accentColor: '(\w+)'/)?.[1], `${m.id} PageLayout`).toBe(m.accentColor);
      expect(read(`app/${m.id}/page.tsx`).match(/accentColor="(\w+)"/)?.[1], `${m.id} overview`).toBe(m.accentColor);
    }
  });

  it('derives counts from the lesson lists', () => {
    const group = getModule('group-theory');
    expect(lessonCount(group)).toBe(group.pages.length);
    expect(demoCount(group)).toBe(group.pages.reduce((sum, p) => sum + p.demoCount, 0));
    expect(moduleCountsText('group-theory')).toBe(`${demoCount(group)} interactive demos across ${group.pages.length} lessons`);
  });

  it('has no hand-typed demo or lesson counts in overview metadata', () => {
    for (const id of ids) {
      expect(read(`app/${id}/page.tsx`), id).not.toMatch(/\b\d+\+? (interactive )?(demonstrations|demos|lessons)\b/);
    }
  });
});

describe('narrations', () => {
  /**
   * Lessons that have no narration script yet. Empty today: add a lesson here
   * only while its narration is being written.
   */
  const MISSING_NARRATIONS: string[] = [];

  it('has a narration script for every lesson', () => {
    const missing = MATH_MODULES.flatMap((m) =>
      m.pages
        .map((p) => `${m.id}/${p.slug}`)
        .filter((key) => !fs.existsSync(path.join(root, 'narrations', `${key}.txt`))),
    );
    expect(missing).toEqual(MISSING_NARRATIONS);
  });

  it('has no narration scripts for lessons that do not exist', () => {
    for (const m of MATH_MODULES) {
      const dir = path.join(root, 'narrations', m.id);
      const scripts = fs.readdirSync(dir).filter((f) => f.endsWith('.txt')).map((f) => f.replace(/\.txt$/, ''));
      const slugs = new Set<string>(m.pages.map((p) => p.slug));
      expect(scripts.filter((s) => !slugs.has(s) && s !== 'overview'), m.id).toEqual([]);
    }
  });
});

describe('feature flags', () => {
  it('keeps the existing environment variable names', () => {
    expect(moduleFlagName('galois-theory')).toBe('NEXT_PUBLIC_GALOIS_THEORY_ENABLED');
    expect(moduleFlagName('p-adic-numbers')).toBe('NEXT_PUBLIC_P_ADIC_NUMBERS_ENABLED');
    expect(moduleFlagName('tda')).toBe('NEXT_PUBLIC_TDA_ENABLED');
  });

  it('enables every module by default and disables one set to false', () => {
    for (const id of ids) expect(isModuleEnabled(id), id).toBe(true);
    vi.stubEnv('NEXT_PUBLIC_TOPOLOGY_ENABLED', 'false');
    expect(isModuleEnabled('topology')).toBe(false);
    expect(isModuleEnabled('galois-theory')).toBe(true);
  });

  it('gates every route of every module with its own layout', () => {
    for (const id of ids) {
      expect(read(`app/${id}/layout.tsx`), id).toMatch(new RegExp(`export default moduleLayout\\('${id}'\\);`));
    }
  });

  it('leaves flag checks to the layouts, not individual pages', () => {
    for (const id of ids) {
      const pages = (fs.readdirSync(path.join(root, 'app', id), { recursive: true }) as string[]).filter((f) => f.endsWith('page.tsx'));
      for (const page of pages) expect(read(`app/${id}/${page}`), `${id}/${page}`).not.toContain('feature-flags');
    }
  });

  it('redirects a disabled module home and renders an enabled one', () => {
    const Layout = moduleLayout('topology');
    expect(Layout({ children: 'lesson' })).toBe('lesson');
    vi.stubEnv('NEXT_PUBLIC_TOPOLOGY_ENABLED', 'false');
    expect(() => Layout({ children: 'lesson' })).toThrow('NEXT_REDIRECT');
  });
});

describe('sitemap', () => {
  const paths = () => sitemap().map(({ url }) => new URL(url).pathname);
  const sectionPaths = (route: string, slugs: readonly string[]) => [route, ...slugs.map((s) => `${route}/${s}`)];

  it('covers the atlas homepages, every registered module and lesson, the atlas graph, the cube, and nothing else', () => {
    const expected = [
      ...ATLASES.map((atlas) => atlas.route),
      '/about',
      '/atlas',
      '/great-problems',
      ...MATH_MODULES.flatMap((m) => sectionPaths(`/${m.id}`, m.pages.map((p) => p.slug))),
      ...sectionPaths('/the-cube', THE_CUBE_PAGES.map((p) => p.slug)),
    ];
    expect(paths().sort()).toEqual(expected.sort());
  });

  it('lists only pages that exist', () => {
    for (const p of paths()) {
      const page = (dir: string) => fs.existsSync(path.join(root, 'app', dir, p, 'page.tsx'));
      expect(page('') || page(ATLAS_GROUP), p).toBe(true);
    }
  });

  it('drops a disabled module', () => {
    vi.stubEnv('NEXT_PUBLIC_SCHEMES_ENABLED', 'false');
    expect(paths().some((p) => p === '/schemes' || p.startsWith('/schemes/'))).toBe(false);
  });
});

describe('atlases', () => {
  it('gives every atlas a homepage and at least one module', () => {
    for (const atlas of ATLASES) {
      expect(fs.existsSync(path.join(root, 'app', ATLAS_GROUP, atlas.route, 'page.tsx')), atlas.id).toBe(true);
      expect(ids.some((id) => atlasOf(id) === atlas.id), atlas.id).toBe(true);
    }
  });

  it('keeps atlas routes clear of module routes', () => {
    for (const atlas of ATLASES) expect(ids, atlas.id).not.toContain(atlas.route.slice(1));
  });

  it('keeps the module registry out of the atlas list, which the client imports', () => {
    expect(read('lib/atlases.ts')).not.toMatch(/^import (?!type )[^;]*@\/lib\/modules/m);
  });
});

describe('atlas graph', () => {
  it('has a node for every module, with its lesson count', () => {
    const nodes = getAtlasNodes();
    expect(nodes.map((n) => n.id).sort()).toEqual([...ids].sort());
    for (const node of nodes) {
      expect(node.lessons, node.id).toBe(getModule(node.id).pages.length);
      expect(node.color, node.id).toBe(getModule(node.id).accentColor);
    }
  });

  it('only connects registered modules, without duplicates or self-loops', () => {
    const known = new Set<string>(ids);
    const keys = ATLAS_EDGES.map((e) => `${e.source}>${e.target}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const e of ATLAS_EDGES) {
      expect(known.has(e.source), e.source).toBe(true);
      expect(known.has(e.target), e.target).toBe(true);
      expect(e.source).not.toBe(e.target);
    }
  });

  it("matches each overview page's See also: links", () => {
    // Connections drawn on the atlas that the overview page does not link.
    const ATLAS_ONLY = new Set([
      'vector-calculus>diff-equations',
      'reinforcement-learning>optimization',
      'langlands-program>representation-theory',
    ]);
    for (const id of ids) {
      const source = read(`app/${id}/page.tsx`);
      const start = source.indexOf('See also:');
      const paragraph = start < 0 ? '' : source.slice(start, source.indexOf('</p>', start));
      const linked = [...paragraph.matchAll(/href="\/([a-z0-9-]+)"/g)].map((m) => m[1]).sort();
      const drawn = ATLAS_EDGES.filter((e) => e.source === id && !ATLAS_ONLY.has(`${e.source}>${e.target}`))
        .map((e) => e.target as string)
        .sort();
      expect(drawn, id).toEqual(linked);
    }
  });

  it('drops a disabled module', () => {
    vi.stubEnv('NEXT_PUBLIC_STRING_THEORY_ENABLED', 'false');
    expect(getAtlasNodes().some((n) => n.id === 'string-theory')).toBe(false);
  });
});
