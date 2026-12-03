'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ComplexAnalysisIcon } from '@/components/shared/ModuleIcons';
import {
  getComplexPageInfo,
  getPreviousComplexPage,
  getNextComplexPage,
} from '@/lib/complex-analysis-config';

const COMPLEX_ANALYSIS_CONFIG: ModuleConfig = {
  name: 'Complex Analysis',
  route: '/complex-analysis',
  accentColor: 'orange',
  icon: <ComplexAnalysisIcon />,
};

interface ComplexPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Complex Analysis learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function ComplexPageLayout({ slug, children }: ComplexPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={COMPLEX_ANALYSIS_CONFIG}
      getPageInfo={getComplexPageInfo}
      getPreviousPage={getPreviousComplexPage}
      getNextPage={getNextComplexPage}
    >
      {children}
    </ModulePageLayout>
  );
}
