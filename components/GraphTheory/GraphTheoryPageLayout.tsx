'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { GraphTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getGraphTheoryPageInfo,
  getPreviousGraphTheoryPage,
  getNextGraphTheoryPage,
} from '@/lib/graph-theory-config';

const GRAPH_THEORY_CONFIG: ModuleConfig = {
  name: 'Graph Theory',
  route: '/graph-theory',
  accentColor: 'teal',
  icon: <GraphTheoryIcon />,
};

interface GraphTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Graph Theory learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function GraphTheoryPageLayout({ slug, children }: GraphTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={GRAPH_THEORY_CONFIG}
      getPageInfo={getGraphTheoryPageInfo}
      getPreviousPage={getPreviousGraphTheoryPage}
      getNextPage={getNextGraphTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
