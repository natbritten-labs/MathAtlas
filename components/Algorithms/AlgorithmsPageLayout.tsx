'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { AlgorithmsIcon } from '@/components/shared/ModuleIcons';
import {
  getAlgorithmsPageInfo,
  getPreviousAlgorithmsPage,
  getNextAlgorithmsPage,
} from '@/lib/algorithms-config';

const ALGORITHMS_CONFIG: ModuleConfig = {
  name: 'Algorithms',
  route: '/algorithms',
  accentColor: 'indigo',
  icon: <AlgorithmsIcon />,
};

interface AlgorithmsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Algorithms learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function AlgorithmsPageLayout({ slug, children }: AlgorithmsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={ALGORITHMS_CONFIG}
      getPageInfo={getAlgorithmsPageInfo}
      getPreviousPage={getPreviousAlgorithmsPage}
      getNextPage={getNextAlgorithmsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
