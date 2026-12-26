'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FunctionalAnalysisIcon } from '@/components/shared/ModuleIcons';
import {
  getFunctionalAnalysisPageInfo,
  getPreviousFunctionalAnalysisPage,
  getNextFunctionalAnalysisPage,
} from '@/lib/functional-analysis-config';

const FUNCTIONAL_ANALYSIS_CONFIG: ModuleConfig = {
  name: 'Functional Analysis',
  route: '/functional-analysis',
  accentColor: 'fuchsia',
  icon: <FunctionalAnalysisIcon />,
};

interface FunctionalAnalysisPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function FunctionalAnalysisPageLayout({
  slug,
  children,
}: FunctionalAnalysisPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={FUNCTIONAL_ANALYSIS_CONFIG}
      getPageInfo={getFunctionalAnalysisPageInfo}
      getPreviousPage={getPreviousFunctionalAnalysisPage}
      getNextPage={getNextFunctionalAnalysisPage}
    >
      {children}
    </ModulePageLayout>
  );
}
