'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { RealAnalysisIcon } from '@/components/shared/ModuleIcons';
import {
  getRealAnalysisPageInfo,
  getPreviousRealAnalysisPage,
  getNextRealAnalysisPage,
} from '@/lib/real-analysis-config';

const REAL_ANALYSIS_CONFIG: ModuleConfig = {
  name: 'Real Analysis',
  route: '/real-analysis',
  accentColor: 'emerald',
  icon: <RealAnalysisIcon />,
};

interface RealAnalysisPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function RealAnalysisPageLayout({
  slug,
  children,
}: RealAnalysisPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={REAL_ANALYSIS_CONFIG}
      getPageInfo={getRealAnalysisPageInfo}
      getPreviousPage={getPreviousRealAnalysisPage}
      getNextPage={getNextRealAnalysisPage}
    >
      {children}
    </ModulePageLayout>
  );
}
