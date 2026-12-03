'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { GeometricFlowsIcon } from '@/components/shared/ModuleIcons';
import {
  getGeometricFlowsPageInfo,
  getPreviousGeometricFlowsPage,
  getNextGeometricFlowsPage,
} from '@/lib/geometric-flows-config';

const GEOMETRIC_FLOWS_CONFIG: ModuleConfig = {
  name: 'Geometric Flows',
  route: '/geometric-flows',
  accentColor: 'orange',
  icon: <GeometricFlowsIcon />,
};

interface GeometricFlowsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Geometric Flows learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function GeometricFlowsPageLayout({
  slug,
  children,
}: GeometricFlowsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={GEOMETRIC_FLOWS_CONFIG}
      getPageInfo={getGeometricFlowsPageInfo}
      getPreviousPage={getPreviousGeometricFlowsPage}
      getNextPage={getNextGeometricFlowsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
