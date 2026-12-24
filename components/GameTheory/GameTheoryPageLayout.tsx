'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { GameTheoryIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { GAME_THEORY_PAGES } from '@/lib/game-theory-config';

const CONFIG: ModuleConfig = {
  name: 'Game Theory',
  route: '/game-theory',
  accentColor: 'emerald',
  icon: <GameTheoryIcon />,
};

const navigation = lessonNavigation(GAME_THEORY_PAGES);

export function GameTheoryPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
