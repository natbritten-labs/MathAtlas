import type { ModuleId } from '@/lib/modules';

export const embeds = {
  'winding-number-and-zeros': {
    title: 'Winding number and zeros',
    module: 'riemann-hypothesis',
    lesson: 'counting-zeros',
  },
  'sampling-distributions': {
    title: 'Sampling distributions',
    module: 'statistics',
    lesson: 'samples-and-populations',
  },
  'polynomial-winding': { title: 'Polynomial winding', module: 'topology', lesson: 'winding-numbers' },
  'binomial-and-poisson-distributions': {
    title: 'Binomial and Poisson distributions',
    module: 'probability',
    lesson: 'distributions',
  },
  'count-the-windings': {
    title: 'Count the windings',
    module: 'poincare-conjecture',
    lesson: 'the-fundamental-group',
  },
  'heat-equation-simulation': { title: 'Heat equation simulation', module: 'fourier', lesson: 'heat-equation' },
  'complex-exponentials': { title: 'Complex exponentials', module: 'fourier', lesson: 'complex-exponentials' },
  'renormalization-group': {
    title: 'Renormalization group',
    module: 'quantum-field-theory',
    lesson: 'the-renormalisation-group',
  },
  'running-couplings': {
    title: 'Running couplings',
    module: 'quantum-field-theory',
    lesson: 'the-renormalisation-group',
  },
  'fourier-projection': { title: 'Fourier projection', module: 'linear-algebra', lesson: 'beyond-arrows' },
  'pendulum-phase-portrait': {
    title: 'Pendulum phase portrait',
    module: 'waves-and-optics',
    lesson: 'oscillations',
  },
  'coupled-pendulums': { title: 'Coupled pendulums', module: 'waves-and-optics', lesson: 'coupled-oscillators' },
  'pythagorean-identities': {
    title: 'Pythagorean identities',
    module: 'geometry',
    lesson: 'trigonometric-identities',
  },
  'polar-integration': { title: 'Polar integration', module: 'vector-calculus', lesson: 'multiple-integrals' },
  'directional-derivative': {
    title: 'Directional derivative',
    module: 'vector-calculus',
    lesson: 'partial-derivatives',
  },
  'riemann-sums': {
    title: 'Riemann sums',
    module: 'integral-calculus',
    lesson: 'area-and-the-fundamental-theorem',
  },
  'integration-by-parts': {
    title: 'Integration by parts',
    module: 'integral-calculus',
    lesson: 'techniques-of-integration',
  },
  'hasse-diagrams': { title: 'Hasse diagrams', module: 'set-theory', lesson: 'orders' },
  'collatz-fractal': { title: 'Collatz fractal', module: 'collatz-conjecture', lesson: 'beyond-the-integers' },
} satisfies Record<string, { title: string; module: ModuleId; lesson: string }>;
export type EmbedId = keyof typeof embeds;

export function isEmbedId(id: string): id is EmbedId {
  return Object.hasOwn(embeds, id);
}

// Generated IDs come from the lesson source. The server separately checks
// membership in the generated catalogue before allowing any model to load.
export function embedInfo(id: string) {
  if (isEmbedId(id)) return embeds[id];
  const [subject, lesson, slug] = id.split('--');
  const title = slug
    .replaceAll('-', ' ')
    .replace(/^./, (c) => c.toUpperCase())
    .replace(/ demo$/, '');
  return { module: subject, lesson, title };
}

export function embedPath(id: string, theme: string, controls: boolean, hash: string) {
  const params = new URLSearchParams({ theme, controls: controls ? '1' : '0' });
  return '/embed/' + id + '?' + params + hash;
}

export function embedCode(id: string, url: string, controls: boolean) {
  const src = url.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  return `<iframe title="MathAtlas · ${embedInfo(id).title}" src="${src}" width="100%" height="${controls ? 640 : 460}" style="border:0;display:block" loading="lazy" referrerpolicy="origin" allowfullscreen></iframe>`;
}
