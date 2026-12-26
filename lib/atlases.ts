import type { ModuleId } from '@/lib/modules';

/**
 * The four atlases: MathAtlas at the root, and sister atlases for physics,
 * computer science and economics. Every module belongs to exactly one.
 *
 * This file is imported by the homepage hero, a client component, so it must
 * not import the module registry itself (only its types): that would pull
 * every module's lesson list into the client bundle.
 */

const ATLAS_IDS = ['math', 'physics', 'computer-science', 'economics'] as const;
export type AtlasId = (typeof ATLAS_IDS)[number];

export interface Atlas {
  id: AtlasId;
  /** The word before "Atlas" in the title. */
  name: string;
  /** The homepage route. */
  route: string;
  /** Title-word and globe colour (a Tailwind 400 shade, as hex for canvas drawing). */
  color: string;
  /** Particle hue in degrees, or null for MathAtlas's rainbow. */
  hue: number | null;
  /** Search and link-preview description. */
  description: string;
}

export const ATLASES: readonly Atlas[] = [
  {
    id: 'math',
    name: 'Math',
    route: '/',
    color: '#818cf8',
    hue: null,
    description:
      'Learn mathematics by playing with it. Interactive demos and narrated lessons, from calculus and group theory to the Riemann hypothesis.',
  },
  {
    id: 'physics',
    name: 'Physics',
    route: '/physics',
    color: '#22d3ee',
    hue: 190,
    description:
      'Physics you can play with. Interactive simulations and narrated lessons, from classical mechanics and thermodynamics to relativity and quantum field theory.',
  },
  {
    id: 'computer-science',
    name: 'Computer Science',
    route: '/computer-science',
    color: '#34d399',
    hue: 155,
    description:
      'Computer science you can run. Interactive demos and narrated lessons on algorithms, complexity, cryptography, quantum computing and machine learning.',
  },
  {
    id: 'economics',
    name: 'Economics',
    route: '/economics',
    color: '#fbbf24',
    hue: 42,
    description:
      'Economics you can experiment with. Live markets, auctions, cycles and bubbles, with narrated lessons from supply and demand to economic growth.',
  },
];

export function getAtlas(id: AtlasId): Atlas {
  return ATLASES.find((atlas) => atlas.id === id)!;
}

/** The atlas whose homepage is at this path, if any. */
export function atlasForPath(pathname: string): Atlas | undefined {
  return ATLASES.find((atlas) => atlas.route === pathname);
}

/** "MathAtlas", "Physics Atlas", …: the sister atlases are two words. */
export function atlasTitle(id: AtlasId): string {
  return id === 'math' ? 'MathAtlas' : `${getAtlas(id).name} Atlas`;
}

/** Modules outside MathAtlas. Every other module is a math module. */
const SISTER_MODULES: Partial<Record<ModuleId, Exclude<AtlasId, 'math'>>> = {
  'black-holes': 'physics',
  'classical-mechanics': 'physics',
  cosmology: 'physics',
  electromagnetism: 'physics',
  fluids: 'physics',
  'loop-quantum-gravity': 'physics',
  'particle-physics': 'physics',
  'quantum-field-theory': 'physics',
  'quantum-mechanics': 'physics',
  relativity: 'physics',
  'string-theory': 'physics',
  thermodynamics: 'physics',
  'waves-and-optics': 'physics',

  algorithms: 'computer-science',
  'computational-complexity': 'computer-science',
  cryptography: 'computer-science',
  'data-structures': 'computer-science',
  'error-correcting-codes': 'computer-science',
  'fast-multiplication': 'computer-science',
  'how-computers-work': 'computer-science',
  'how-language-models-work': 'computer-science',
  'information-theory': 'computer-science',
  'machine-learning': 'computer-science',
  optimization: 'computer-science',
  'p-versus-np': 'computer-science',
  'proof-assistants': 'computer-science',
  'cellular-automata': 'computer-science',
  quantum: 'computer-science',
  'reinforcement-learning': 'computer-science',
  'theory-of-computation': 'computer-science',

  'auctions-and-market-design': 'economics',
  'bubbles-and-panics': 'economics',
  'consumer-choice': 'economics',
  'cycles-and-chaos': 'economics',
  'economic-geography': 'economics',
  'economic-growth': 'economics',
  'emergent-economies': 'economics',
  finance: 'economics',
  'firms-and-markets': 'economics',
  'lemons-and-signals': 'economics',
  macroeconomics: 'economics',
  'social-choice': 'economics',
  'supply-and-demand': 'economics',
};

export function atlasOf(moduleId: ModuleId): AtlasId {
  return SISTER_MODULES[moduleId] ?? 'math';
}
