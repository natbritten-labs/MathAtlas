'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { NumberTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getNumberTheoryPageInfo,
  getPreviousNumberTheoryPage,
  getNextNumberTheoryPage,
} from '@/lib/number-theory-config';

const NUMBER_THEORY_CONFIG: ModuleConfig = {
  name: 'Number Theory',
  route: '/number-theory',
  accentColor: 'amber',
  icon: <NumberTheoryIcon />,
};

interface NumberTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Number Theory learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function NumberTheoryPageLayout({ slug, children }: NumberTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={NUMBER_THEORY_CONFIG}
      getPageInfo={getNumberTheoryPageInfo}
      getPreviousPage={getPreviousNumberTheoryPage}
      getNextPage={getNextNumberTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
