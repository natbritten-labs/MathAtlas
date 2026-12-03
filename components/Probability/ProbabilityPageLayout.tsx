'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ProbabilityIcon } from '@/components/shared/ModuleIcons';
import {
  getProbabilityPageInfo,
  getPreviousProbabilityPage,
  getNextProbabilityPage,
} from '@/lib/probability-config';

const PROBABILITY_CONFIG: ModuleConfig = {
  name: 'Probability',
  route: '/probability',
  accentColor: 'amber',
  icon: <ProbabilityIcon />,
};

interface ProbabilityPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function ProbabilityPageLayout({
  slug,
  children,
}: ProbabilityPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={PROBABILITY_CONFIG}
      getPageInfo={getProbabilityPageInfo}
      getPreviousPage={getPreviousProbabilityPage}
      getNextPage={getNextProbabilityPage}
    >
      {children}
    </ModulePageLayout>
  );
}
