'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDemoTarget } from './DemoShare';
import { RelatedLessons } from './RelatedLessons';
import { AudioPlayer } from './AudioPlayer';
import { NarrationTranscript } from './NarrationTranscript';
import { FeedbackLinks } from './FeedbackDialog';
import { getAudioPath } from '@/lib/audio-config';
import { isDemoInteraction, trackLessonEvent, type LessonRef } from '@/lib/analytics';
import { isAudioNarrationEnabled } from '@/lib/feature-flags';
import { useKeyboardNavigation } from '@/hooks/useKeyboardNavigation';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { MathText } from './MathText';
import { ShareLessonButton } from './ShareLessonButton';
import { plainText } from '@/lib/share/plain-text';

/**
 * Generic page info interface that matches the structure used by all module configs
 */
interface PageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

/**
 * Module-specific configuration for colors and routing
 */
export interface ModuleConfig {
  name: string;           // Display name: "Topology", "Graph Theory", etc.
  route: string;          // URL route: "/topology", "/graph-theory", etc.
  accentColor: AccentColor;
  icon?: React.ReactNode; // Module icon shown beside the name in the nav
}

/**
 * Supported accent colors for module themes
 * Each module has one consistent color throughout
 */
export type AccentColor = 'blue' | 'purple' | 'teal' | 'rose' | 'orange' | 'indigo' | 'amber' | 'cyan' | 'emerald' | 'violet' | 'fuchsia';

interface ModulePageLayoutProps {
  slug: string;
  children: React.ReactNode;
  moduleConfig: ModuleConfig;
  getPageInfo: (slug: string) => PageInfo | null | undefined;
  getPreviousPage: (slug: string) => PageInfo | null | undefined;
  getNextPage: (slug: string) => PageInfo | null | undefined;
}

/**
 * Shared layout wrapper for module learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function ModulePageLayout({
  slug,
  children,
  moduleConfig,
  getPageInfo,
  getPreviousPage,
  getNextPage,
}: ModulePageLayoutProps) {
  const pageInfo = getPageInfo(slug);
  const previousPage = getPreviousPage(slug);
  const nextPage = getNextPage(slug);

  const previousHref = previousPage ? `${moduleConfig.route}/${previousPage.slug}` : null;
  const nextHref = nextPage ? `${moduleConfig.route}/${nextPage.slug}` : null;
  useKeyboardNavigation(previousHref, nextHref);

  const [hasAudio, setHasAudio] = useState(false);
  const audioEnabled = isAudioNarrationEnabled();
  const audioPath = getAudioPath(moduleConfig.route, slug);

  useEffect(() => {
    if (!audioEnabled) return;
    let cancelled = false;
    fetch(audioPath, { method: 'HEAD' })
      .then((res) => {
        if (!cancelled && res.ok) setHasAudio(true);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [audioPath, audioEnabled]);

  const showPlayer = audioEnabled && hasAudio;

  const demoTarget = useDemoTarget();
  const lessonRef: LessonRef = { module: moduleConfig.route.replace(/^\//, ''), lesson: slug };
  const onDemoInteraction = useDemoInteractionTracking(lessonRef);

  if (!pageInfo) {
    return (
      <div data-accent={moduleConfig.accentColor} className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">
            Page Not Found
          </h1>
          <Link href={moduleConfig.route} className="text-module hover:underline">
            Return to {moduleConfig.name} Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div data-accent={moduleConfig.accentColor} className="min-h-screen overflow-x-clip bg-background">
      {/* Compact Navigation */}
      <nav className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        {/* Accent hairline along the bottom edge */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-module/60 to-transparent"
        />
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="flex items-center justify-between h-12">
            {/* Back to module */}
            <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground hover:text-module">
              <Link href={moduleConfig.route}>
                <ChevronLeft />
                {moduleConfig.icon && (
                  <span aria-hidden className="flex [&>svg]:size-5">{moduleConfig.icon}</span>
                )}
                <span className="hidden sm:inline">{moduleConfig.name}</span>
              </Link>
            </Button>

            <div className="flex items-center gap-1">
              <ShareLessonButton lesson={lessonRef} title={plainText(pageInfo.title)} />
              {/* Previous/Next */}
              <PageStep direction="previous" href={previousHref} title={previousPage?.title} />
              <PageStep direction="next" href={nextHref} title={nextPage?.title} />
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className={`container mx-auto px-4 py-10 max-w-4xl ${showPlayer ? 'pb-28' : ''}`}>
        {/* Page Title */}
        <header className="relative mb-10">
          {/* Soft accent glow behind the title */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-x-16 -top-16 -bottom-8 bg-[radial-gradient(ellipse_50%_60%_at_20%_50%,color-mix(in_oklch,var(--module-accent)_14%,transparent),transparent_70%)]"
          />
          <h1 className="relative text-3xl font-bold tracking-tight mb-2 text-module text-balance">
            <MathText>{pageInfo.title}</MathText>
          </h1>
          <p className="relative text-muted-foreground text-pretty">
            <MathText>{pageInfo.description}</MathText>
          </p>
          {/* The transcript link keeps its line while the audio check runs, so the lesson does not jump down when it appears. */}
          {audioEnabled && (
            <div className={showPlayer ? undefined : 'invisible'}>
              <NarrationTranscript moduleRoute={moduleConfig.route} slug={slug} />
            </div>
          )}
        </header>

        <div
          className="space-y-12"
          data-lesson-content
          ref={demoTarget}
          onPointerDownCapture={onDemoInteraction}
          onKeyDownCapture={onDemoInteraction}
        >
          {children}
        </div>

        <RelatedLessons />

        <FeedbackLinks
          className="mt-16 border-t pt-6"
          lead="Spot a mistake or have an idea?"
          context={`${moduleConfig.name} › ${pageInfo.title}`}
        />
      </div>

      {showPlayer && (
        <AudioPlayer
          src={audioPath}
          title={pageInfo.title}
          storageKey={`${moduleConfig.route}/${slug}`}
          accentColor={moduleConfig.accentColor}
          onFirstPlay={() => trackLessonEvent('Narration Play', lessonRef)}
          onComplete={() => trackLessonEvent('Narration Complete', lessonRef)}
        />
      )}
    </div>
  );
}

/**
 * Records one "Demo Interaction" per lesson visit, the first time someone
 * clicks, drags or keys into a demo control. Tab alone only moves focus.
 */
function useDemoInteractionTracking({ module, lesson }: LessonRef) {
  const tracked = useRef(false);

  useEffect(() => {
    tracked.current = false;
  }, [module, lesson]);

  return useCallback(
    (event: React.PointerEvent | React.KeyboardEvent) => {
      if (tracked.current) return;
      if ('key' in event && (event.key === 'Tab' || event.key === 'Shift')) return;
      if (!isDemoInteraction(event.target)) return;
      tracked.current = true;
      trackLessonEvent('Demo Interaction', { module, lesson });
    },
    [module, lesson],
  );
}

function PageStep({
  direction,
  href,
  title,
}: {
  direction: 'previous' | 'next';
  href: string | null;
  title?: string;
}) {
  const Icon = direction === 'previous' ? ChevronLeft : ChevronRight;
  if (!href || !title) {
    return (
      <Button variant="ghost" size="icon-sm" disabled aria-hidden tabIndex={-1}>
        <Icon />
      </Button>
    );
  }
  const label = `${direction === 'previous' ? 'Previous' : 'Next'}: ${title}`;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button asChild variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-module">
          <Link href={href} aria-label={label}>
            <Icon />
          </Link>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
