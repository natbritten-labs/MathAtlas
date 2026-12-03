'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { GameTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getGameTheoryPageInfo,
  getPreviousGameTheoryPage,
  getNextGameTheoryPage,
} from '@/lib/game-theory-config';

const MODULE_CONFIG: ModuleConfig = {
  name: 'Game Theory',
  route: '/game-theory',
  accentColor: 'emerald',
  icon: <GameTheoryIcon />,
};

interface GameTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function GameTheoryPageLayout({ slug, children }: GameTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={MODULE_CONFIG}
      getPageInfo={getGameTheoryPageInfo}
      getPreviousPage={getPreviousGameTheoryPage}
      getNextPage={getNextGameTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
