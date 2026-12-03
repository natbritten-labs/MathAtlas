'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { SetTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getSetTheoryPageInfo,
  getPreviousSetTheoryPage,
  getNextSetTheoryPage,
} from '@/lib/set-theory-config';

const SET_THEORY_CONFIG: ModuleConfig = {
  name: 'Set Theory',
  route: '/set-theory',
  accentColor: 'blue',
  icon: <SetTheoryIcon />,
};

interface SetTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Set Theory learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function SetTheoryPageLayout({ slug, children }: SetTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={SET_THEORY_CONFIG}
      getPageInfo={getSetTheoryPageInfo}
      getPreviousPage={getPreviousSetTheoryPage}
      getNextPage={getNextSetTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
