'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { AlgebraicTopologyIcon } from '@/components/shared/ModuleIcons';
import {
  getAlgebraicTopologyPageInfo,
  getPreviousAlgebraicTopologyPage,
  getNextAlgebraicTopologyPage,
} from '@/lib/algebraic-topology-config';

const ALGEBRAIC_TOPOLOGY_CONFIG: ModuleConfig = {
  name: 'Algebraic Topology',
  route: '/algebraic-topology',
  accentColor: 'rose',
  icon: <AlgebraicTopologyIcon />,
};

interface AlgebraicTopologyPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Algebraic Topology learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function AlgebraicTopologyPageLayout({ slug, children }: AlgebraicTopologyPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={ALGEBRAIC_TOPOLOGY_CONFIG}
      getPageInfo={getAlgebraicTopologyPageInfo}
      getPreviousPage={getPreviousAlgebraicTopologyPage}
      getNextPage={getNextAlgebraicTopologyPage}
    >
      {children}
    </ModulePageLayout>
  );
}
