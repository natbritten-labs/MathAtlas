'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { CombinatoricsIcon } from '@/components/shared/ModuleIcons';
import {
  getCombinatoricsPageInfo,
  getPreviousCombinatoricsPage,
  getNextCombinatoricsPage,
} from '@/lib/combinatorics-config';

const COMBINATORICS_CONFIG: ModuleConfig = {
  name: 'Combinatorics & Counting',
  route: '/combinatorics',
  accentColor: 'orange',
  icon: <CombinatoricsIcon />,
};

interface CombinatoricsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function CombinatoricsPageLayout({
  slug,
  children,
}: CombinatoricsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={COMBINATORICS_CONFIG}
      getPageInfo={getCombinatoricsPageInfo}
      getPreviousPage={getPreviousCombinatoricsPage}
      getNextPage={getNextCombinatoricsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
