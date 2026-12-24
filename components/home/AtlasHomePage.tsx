import Link from 'next/link';
import { SearchForm } from '@/components/search/SearchForm';
import { FeedbackLinks } from '@/components/shared/FeedbackDialog';
import { HomeAudioPlayer } from '@/components/shared/HomeAudioPlayer';
import { JsonLd } from '@/components/shared/JsonLd';
import { MODULE_ICONS } from '@/components/shared/ModuleIcons';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { atlasOf, type AtlasId } from '@/lib/atlases';
import { isModuleEnabled } from '@/lib/feature-flags';
import { MATH_MODULES, moduleRoute } from '@/lib/modules';
import { atlasStructuredData, siteStructuredData } from '@/lib/share/structured-data';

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

/** Everything below the shared hero on an atlas homepage: search and the atlas's modules. */
export function AtlasHomePage({ atlas }: { atlas: AtlasId }) {
  const modules = MATH_MODULES.filter((module) => isModuleEnabled(module.id) && atlasOf(module.id) === atlas);
  const ids = modules.map((module) => module.id);
  return (
    <>
      <JsonLd data={atlas === 'math' ? siteStructuredData(ids) : atlasStructuredData(atlas, ids)} />
      {atlas === 'math' && <HomeAudioPlayer />}
      <div className="relative z-10 container mx-auto mb-8 max-w-3xl px-4">
        <SearchForm />
      </div>

      <section id="modules" className="relative z-10 container mx-auto max-w-6xl scroll-mt-8 px-4 pb-28">
        <div className="mb-6 flex items-center gap-4">
          <h2 className="text-sm font-medium uppercase tracking-widest text-muted-foreground">Modules</h2>
          <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
        </div>
        <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3 animate-fade-in">
          {modules.map((module) => {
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
                <h3 className={`font-semibold text-sm leading-tight line-clamp-2 px-1 ${color}`}>{module.title}</h3>
              </Link>
            );
          })}
        </div>
        {atlas === 'math' && (
          <p className="mt-12 text-center text-sm">
            <Link
              href="/great-problems"
              className="inline-block py-3 text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              Which famous problems have been solved?
            </Link>
          </p>
        )}
        <FeedbackLinks className={atlas === 'math' ? 'mt-4' : 'mt-12'} />
      </section>
    </>
  );
}
