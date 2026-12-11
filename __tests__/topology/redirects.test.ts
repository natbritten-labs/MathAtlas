import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config.mjs';
import { TOPOLOGY_PAGES } from '@/lib/topology-config';

const root = path.resolve(__dirname, '../..');

/** The four knot lessons Topology used to hold, now covered by the Knot Theory module. */
const RETIRED = ['knot-basics', 'basic-invariants', 'polynomial-invariants', 'advanced-topics'];

describe('retired Topology lessons', () => {
  it('redirect permanently to a Knot Theory lesson that exists', async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    for (const slug of RETIRED) {
      const rule = redirects.find((r) => r.source === `/topology/${slug}`);
      if (!rule || !('permanent' in rule)) throw new Error(`No permanent redirect for /topology/${slug}`);
      expect(rule.permanent, slug).toBe(true);
      expect(rule.destination, slug).toMatch(/^\/knot-theory\/[a-z0-9-]+$/);
      expect(fs.existsSync(path.join(root, 'app', rule.destination, 'page.tsx')), rule.destination).toBe(true);
    }
  });

  it('are gone from the module, and no page links to them', () => {
    const slugs = TOPOLOGY_PAGES.map((p) => p.slug);
    for (const slug of RETIRED) {
      expect(slugs).not.toContain(slug);
      expect(fs.existsSync(path.join(root, 'app/topology', slug)), slug).toBe(false);
    }
    const linked: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(tsx?|mdx?)$/.test(entry.name)) {
          const text = fs.readFileSync(full, 'utf8');
          for (const slug of RETIRED) if (text.includes(`/topology/${slug}`)) linked.push(`${full}: ${slug}`);
        }
      }
    };
    walk(path.join(root, 'app'));
    walk(path.join(root, 'components'));
    expect(linked).toEqual([]);
  });

  it('keep the four lessons other modules link to', () => {
    const slugs = TOPOLOGY_PAGES.map((p) => p.slug);
    for (const slug of ['basics', 'surfaces', 'fundamental-group', 'applications']) expect(slugs).toContain(slug);
  });
});
