import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import ParticleBackgroundWrapper from '@/components/shared/ParticleBackgroundWrapper';
import { FeedbackLinks } from '@/components/shared/FeedbackDialog';
import { EconomicsAtlasIcon, ECONOMICS_ICONS } from '@/components/Economics/EconomicsIcons';
import { ECONOMICS_MODULES, economicsModuleRoute, totalDemos } from '@/lib/economics/atlas';

export const metadata: Metadata = {
  title: 'Economics Atlas',
  description:
    'Learn economics through interactive visualizations and audio guides: supply and demand, consumer choice, and how firms compete.',
};

export default function EconomicsAtlasHome() {
  return (
    <div data-accent="amber" className="min-h-screen bg-background">
      <section className="relative flex h-[40vh] min-h-[280px] max-h-[420px] items-center justify-center overflow-hidden">
        <ParticleBackgroundWrapper accent />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,color-mix(in_oklch,var(--module-accent)_18%,transparent),transparent_60%)]"
        />
        <div className="relative z-10 flex flex-col items-center gap-3 px-4 text-center">
          <div className="flex items-center gap-4">
            <EconomicsAtlasIcon size={56} />
            <h1 className="text-5xl font-bold tracking-tight text-foreground sm:text-6xl">Economics Atlas</h1>
          </div>
          <span className="rounded-full border border-module/40 px-3 py-0.5 text-xs font-medium uppercase tracking-widest text-module">
            Experimental
          </span>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent" />
      </section>

      <section className="container mx-auto max-w-5xl px-4 pb-28">
        <div className="mb-6 flex items-center gap-4">
          <h2 className="text-sm font-medium uppercase tracking-widest text-muted-foreground">Modules</h2>
          <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
        </div>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 animate-fade-in">
          {ECONOMICS_MODULES.map((econModule) => {
            const Icon = ECONOMICS_ICONS[econModule.id];
            return (
              <li key={econModule.id} data-accent={econModule.accentColor} className="flex">
                <Link
                  href={economicsModuleRoute(econModule.id)}
                  className="group flex w-full flex-col rounded-xl border bg-card p-6 text-card-foreground shadow-sm outline-none transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <Icon size={48} className="mb-4 transition-transform duration-200 group-hover:scale-110" />
                  <h3 className="mb-1.5 font-semibold text-module">{econModule.title}</h3>
                  <p className="mb-4 text-sm leading-snug text-muted-foreground">{econModule.description}</p>
                  <div className="mt-auto flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                    <span>
                      {econModule.pages.length} lessons · {totalDemos(econModule)} demos
                    </span>
                    <ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100 group-hover:text-module" />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
        <FeedbackLinks className="mt-12" />
      </section>
    </div>
  );
}
