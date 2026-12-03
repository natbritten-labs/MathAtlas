'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { StatisticsIcon } from '@/components/shared/ModuleIcons';
import {
  getStatisticsPageInfo,
  getPreviousStatisticsPage,
  getNextStatisticsPage,
} from '@/lib/statistics-config';

const STATISTICS_CONFIG: ModuleConfig = {
  name: 'Statistics',
  route: '/statistics',
  accentColor: 'teal',
  icon: <StatisticsIcon />,
};

interface StatisticsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function StatisticsPageLayout({ slug, children }: StatisticsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={STATISTICS_CONFIG}
      getPageInfo={getStatisticsPageInfo}
      getPreviousPage={getPreviousStatisticsPage}
      getNextPage={getNextStatisticsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
