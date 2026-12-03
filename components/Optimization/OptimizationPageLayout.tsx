'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { OptimizationIcon } from '@/components/shared/ModuleIcons';
import {
  getOptimizationPageInfo,
  getPreviousOptimizationPage,
  getNextOptimizationPage,
} from '@/lib/optimization-config';

const OPTIMIZATION_CONFIG: ModuleConfig = {
  name: 'Optimization & Convexity',
  route: '/optimization',
  accentColor: 'indigo',
  icon: <OptimizationIcon />,
};

interface OptimizationPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function OptimizationPageLayout({
  slug,
  children,
}: OptimizationPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={OPTIMIZATION_CONFIG}
      getPageInfo={getOptimizationPageInfo}
      getPreviousPage={getPreviousOptimizationPage}
      getNextPage={getNextOptimizationPage}
    >
      {children}
    </ModulePageLayout>
  );
}
