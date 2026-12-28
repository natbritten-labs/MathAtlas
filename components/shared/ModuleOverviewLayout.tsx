import React from 'react';
import Link from 'next/link';
import { Home } from 'lucide-react';
import ParticleBackgroundWrapper from './ParticleBackgroundWrapper';
import { JsonLd } from './JsonLd';
import { LessonGrid } from './LessonGrid';
import type { AccentColor } from './ModulePageLayout';
import { atlasOf, atlasTitle, getAtlas } from '@/lib/atlases';
import { isModuleId } from '@/lib/modules';
import { moduleStructuredData } from '@/lib/share/structured-data';

interface ModuleOverviewLayoutProps {
  name: string;
  /** The module's route, "/<id>"; it also picks the module's structured data */
  route: string;
  accentColor: AccentColor;
  icon: React.ReactNode;
  pages: React.ComponentProps<typeof LessonGrid>['pages'];
  /** Intro paragraphs and "See also" links, shown between the hero and the lesson grid */
  children: React.ReactNode;
  /** Where the back link goes; by default, the homepage of the module's atlas */
  home?: { href: string; label: string };
  /** A full-screen exhibit to open the module with, in place of the hero. It brings its own h1. */
  room?: React.ReactNode;
}

/**
 * Shared layout for module overview pages: a hero that echoes the homepage
 * (particle field, glow, fade into the page) in the module's accent, then the
 * intro and the lesson grid
 */
export function ModuleOverviewLayout({
  name,
  route,
  accentColor,
  icon,
  pages,
  children,
  home: homeLink,
  room,
}: ModuleOverviewLayoutProps) {
  const moduleId = route.slice(1);
  const atlas = isModuleId(moduleId) ? atlasOf(moduleId) : 'math';
  const home = homeLink ?? { href: getAtlas(atlas).route, label: atlasTitle(atlas) };
  const homeLinkElement = (
    <Link
      href={home.href}
      className="absolute top-5 left-4 z-20 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-module sm:left-6"
    >
      <Home className="size-4" />
      {home.label}
    </Link>
  );
  return (
    <div data-accent={accentColor} className="min-h-screen bg-background">
      {isModuleId(moduleId) && <JsonLd data={moduleStructuredData(moduleId)} />}
      {room ? (
        <section className="relative">
          {room}
          {homeLinkElement}
        </section>
      ) : (
        // Hero: accent-tinted particle field, module icon and title
        <section className="relative flex h-[40vh] min-h-[280px] max-h-[400px] items-center justify-center overflow-hidden">
          <ParticleBackgroundWrapper accent />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,color-mix(in_oklch,var(--module-accent)_18%,transparent),transparent_60%)]"
          />
          {homeLinkElement}
          <div className="relative z-10 flex flex-col items-center gap-4 px-4 text-center">
            <div className="rounded-2xl border bg-card/60 p-4 shadow-[0_0_40px_color-mix(in_oklch,var(--module-accent)_35%,transparent)] backdrop-blur-sm">
              {icon}
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-balance text-module md:text-5xl">
              {name}
            </h1>
          </div>
          {/* Fade the particle field into the page so there is no seam */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent" />
        </section>
      )}

      <div id="lessons" className={`container mx-auto max-w-4xl px-4 pb-12 ${room ? 'pt-16' : ''}`}>
        <div className="mx-auto mb-12 max-w-2xl text-center">{children}</div>
        <LessonGrid route={route} pages={pages} />
      </div>
    </div>
  );
}
