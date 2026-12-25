import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import nextConfig from '@/next.config.mjs';
import { identify } from '@/scripts/lesson-demos.cjs';
import { RELATIVITY_PAGES } from '@/lib/relativity-config';

const page = (slug: string) => readFileSync(`app/relativity/${slug}/page.tsx`, 'utf8');

const OLD_EMBEDS = `
relativity--black-holes--gravitational-lensing-shader
relativity--black-holes--event-horizon-visualizer
relativity--black-holes--penrose-diagram-bh
relativity--black-holes--kerr-ergosphere
relativity--black-holes--hawking-radiation-demo
relativity--cosmology--friedmann-explorer
relativity--cosmology--cosmic-redshift
relativity--cosmology--universe-geometry
relativity--cosmology--observable-universe
relativity--curved-spacetime--spacetime-curvature-mesh
relativity--curved-spacetime--metric-tensor-visualizer
relativity--curved-spacetime--parallel-transport-curved
relativity--curved-spacetime--riemann-curvature-demo
relativity--curved-spacetime--embedding-diagram
relativity--einstein-equations--stress-energy-visualizer
relativity--einstein-equations--gps-relativity-correction
relativity--einstein-equations--grav-time-dilation-map
relativity--einstein-equations--shapiro-time-delay
relativity--equivalence-principle--einsteins-elevator
relativity--equivalence-principle--gravitational-redshift
relativity--equivalence-principle--falling-light-beam
relativity--equivalence-principle--pound-rebka-experiment
relativity--geodesics--schwarzschild-orbit-sim
relativity--geodesics--geodesic-equation-stepper
relativity--geodesics--effective-potential-diagram
relativity--geodesics--geodesic-types
relativity--gravitational-waves--grav-wave-visualizer
relativity--gravitational-waves--polarization-modes
relativity--gravitational-waves--ligo-detector-sim
relativity--gravitational-waves--inspiral-chirp-signal
relativity--lorentz--minkowski-diagram-builder
relativity--lorentz--length-contraction-demo
relativity--lorentz--simultaneity-breakdown
relativity--lorentz--lorentz-factor-explorer
relativity--spacetime-diagrams--light-cone-explorer
relativity--spacetime-diagrams--twin-paradox-simulator
relativity--spacetime-diagrams--worldline-composer
relativity--spacetime-diagrams--penrose-diagram-flat
relativity--speed-of-light--light-clock-demo
relativity--speed-of-light--velocity-addition
relativity--speed-of-light--spacetime-interval-calc
relativity--speed-of-light--muon-decay-demo
`.trim().split('\n');

/** Every demo id mounted by a lesson page, worked out as the embed loader does. */
function mounted(id: string) {
  const [subject, slug] = id.split('--');
  const file = `app/${subject}/${slug}/page.tsx`;
  if (!existsSync(file)) return [];
  return (identify(file, readFileSync(file, 'utf8')) as { id: string }[]).map((d) => d.id);
}

describe('links from before the rebuild', () => {
  it('still open: every old embed is mounted, or redirects to one that is', async () => {
    const redirects = await nextConfig.redirects!();
    for (const id of OLD_EMBEDS) {
      const to = redirects.find((r) => r.source === `/embed/${id}`)?.destination.replace('/embed/', '') ?? id;
      expect(mounted(to), id).toContain(to);
    }
    expect(redirects.find((r) => r.source === '/relativity/black-holes')?.destination).toBe('/black-holes');
  });
});

describe('relativity lessons', () => {
  it('has a page, a layout and a narration for every lesson and nothing else', () => {
    const slugs = RELATIVITY_PAGES.map((p) => p.slug).sort();
    const folders = readdirSync('app/relativity', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    expect(folders).toEqual(slugs);
    expect(readdirSync('narrations/relativity').sort()).toEqual(slugs.map((s) => `${s}.txt`));
    for (const s of slugs) expect(existsSync(`app/relativity/${s}/layout.tsx`)).toBe(true);
  });
  it.each(RELATIVITY_PAGES)('$slug mounts the demos it advertises', ({ slug, demoCount }) => {
    const source = page(slug);
    expect((source.match(/demo=\{</g) ?? []).length).toBe(demoCount);
    expect((source.match(/<DeepDive /g) ?? []).length).toBeLessThanOrEqual(3);
    expect(source).toMatch(/<(Formula|TheoremProof)/);
  });
  it.each(RELATIVITY_PAGES)('$slug has a narration of the right length', ({ slug }) => {
    const words = readFileSync(`narrations/relativity/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
  });
  it.each(RELATIVITY_PAGES)('$slug links only to lessons that exist', ({ slug }) => {
    for (const [, to] of page(slug).matchAll(/href="\/relativity\/([a-z-]+)"/g)) expect(RELATIVITY_PAGES.map((p) => p.slug)).toContain(to);
  });
});
