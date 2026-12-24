import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config.mjs';

const root = path.resolve(__dirname, '../..');

describe('retired Game Theory addresses', () => {
  it('lessons and embeds redirect permanently to pages that exist', async () => {
    const rules = ((await nextConfig.redirects?.()) ?? []).filter((r) => /^\/(embed\/)?game-theory(\/|--)/.test(r.source));
    expect(rules.map((r) => r.source).sort()).toEqual([
      '/embed/game-theory--auctions--auction-simulator',
      '/embed/game-theory--matching--gale-shapley-demo',
      '/embed/game-theory--nash-equilibrium--payoff-matrix-builder',
      '/game-theory/auctions',
      '/game-theory/matching',
    ]);
    for (const rule of rules) {
      expect('permanent' in rule && rule.permanent, rule.source).toBe(true);
      const [, embed] = rule.destination.split('/embed/');
      const lesson = embed ? embed.split('--').slice(0, 2).join('/') : rule.destination.slice(1);
      const file = path.join(root, 'app', lesson, 'page.tsx');
      expect(fs.existsSync(file), rule.destination).toBe(true);
      if (embed) {
        const demo = embed.split('--')[2].split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
        expect(fs.readFileSync(file, 'utf8'), rule.destination).toContain(demo);
      }
    }
  });
});
