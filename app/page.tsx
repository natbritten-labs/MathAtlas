import { SearchForm } from '@/components/search/SearchForm';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MathAtlasLogo } from '@/components/shared/MathAtlasLogo';
import ParticleBackgroundWrapper from '@/components/shared/ParticleBackgroundWrapper';
import { AmbientParticleField } from '@/components/shared/AmbientParticleField';
import { FeedbackLinks } from '@/components/shared/FeedbackDialog';
import { GitHubMark } from '@/components/shared/GitHubMark';
import { HomeAudioPlayer } from '@/components/shared/HomeAudioPlayer';
import { MODULE_ICONS } from '@/components/shared/ModuleIcons';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { MATH_MODULES, moduleRoute } from '@/lib/modules';
import { isModuleEnabled } from '@/lib/feature-flags';
import { SOURCE_URL } from '@/lib/site-url';

export const metadata: Metadata = {
  title: 'Interactive Math Learning | MathAtlas',
  description:
    'Learn advanced mathematics through interactive visualizations and hands-on exploration. Modules on Group Theory, Galois Theory, Complex Analysis, and more.',
  keywords: [
    'mathematics',
    'interactive learning',
    'group theory',
    'galois theory',
    'complex analysis',
    'abstract algebra',
    'educational platform',
    'math visualization',
  ],
  openGraph: {
    title: 'Interactive Math Learning',
    description:
      'Learn advanced mathematics through interactive visualizations and hands-on exploration.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Interactive Math Learning',
    description: 'Learn advanced mathematics through interactive visualizations',
  },
};

// Full class names, so Tailwind can see them.
const CARD_TEXT: Record<AccentColor, string> = {
  blue: 'text-blue-600 dark:text-blue-400',
  purple: 'text-purple-600 dark:text-purple-400',
  teal: 'text-teal-600 dark:text-teal-400',
  rose: 'text-rose-600 dark:text-rose-400',
  orange: 'text-orange-600 dark:text-orange-400',
  indigo: 'text-indigo-600 dark:text-indigo-400',
  amber: 'text-amber-600 dark:text-amber-400',
  cyan: 'text-cyan-600 dark:text-cyan-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  violet: 'text-violet-600 dark:text-violet-400',
  fuchsia: 'text-fuchsia-600 dark:text-fuchsia-400',
};

export default function HomePage() {
  const visibleModules = MATH_MODULES.filter((module) => isModuleEnabled(module.id));
  return (
    <div className="min-h-screen bg-background">
      {/* Hero: particle field and title, fading into the page */}
      <section className="relative flex min-h-[320px] h-[50vh] max-h-[480px] items-center justify-center overflow-hidden">
        <ParticleBackgroundWrapper />
        <a
          href={SOURCE_URL}
          aria-label="MathAtlas source on GitHub"
          title="Source on GitHub"
          className="absolute right-4 top-4 z-20 rounded-md p-2 text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <GitHubMark size={22} />
        </a>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,oklch(0.55_0.2_265/0.18),transparent_60%)]"
        />
        <div className="relative z-10 flex flex-col items-center px-4 text-center">
          <div data-particle-origin className="flex items-center gap-4">
            <MathAtlasLogo size={56} />
            <h1 className="text-5xl font-bold tracking-tight text-foreground sm:text-6xl">
              MathAtlas
            </h1>
          </div>
        </div>
        {/* Fade the particle field into the page so there is no seam */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />
      </section>

      {/* Sparse dots across the whole page, thinning out away from the title */}
      <AmbientParticleField />

      <HomeAudioPlayer />
      <div className="relative z-10 container mx-auto mb-8 max-w-3xl px-4"><SearchForm /></div>

      {/* Modules */}
      <section id="modules" className="relative z-10 container mx-auto max-w-6xl scroll-mt-8 px-4 pb-28">
        <div className="mb-6 flex items-center gap-4">
          <h2 className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
            Modules
          </h2>
          <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
        </div>
        <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3 animate-fade-in">
          {visibleModules.map((module) => {
            const Icon = MODULE_ICONS[module.id];
            const color = CARD_TEXT[module.accentColor];
            return (
              <Link
                key={module.id}
                href={moduleRoute(module.id)}
                title={module.description}
                className={`group relative aspect-square overflow-hidden flex flex-col items-center justify-center text-center bg-card rounded-xl border border-border hover:shadow-md transition-all duration-200 hover:scale-[1.03] hover:border-transparent hover:ring-2 hover:ring-current ${color}`}
              >
                <div className="mb-3 transition-transform duration-200 group-hover:scale-110">
                  <Icon size={32} />
                </div>
                <h3 className={`font-semibold text-sm leading-tight line-clamp-2 px-1 ${color}`}>
                  {module.title}
                </h3>
              </Link>
            );
          })}
        </div>
        <FeedbackLinks className="mt-12" />
      </section>
    </div>
  );
}
