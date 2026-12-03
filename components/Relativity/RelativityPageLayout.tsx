'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { RelativityIcon } from '@/components/shared/ModuleIcons';
import {
  getRelativityPageInfo,
  getPreviousRelativityPage,
  getNextRelativityPage,
} from '@/lib/relativity-config';

const RELATIVITY_CONFIG: ModuleConfig = {
  name: 'Relativity',
  route: '/relativity',
  accentColor: 'amber',
  icon: <RelativityIcon />,
};

interface RelativityPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function RelativityPageLayout({
  slug,
  children,
}: RelativityPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={RELATIVITY_CONFIG}
      getPageInfo={getRelativityPageInfo}
      getPreviousPage={getPreviousRelativityPage}
      getNextPage={getNextRelativityPage}
    >
      {children}
    </ModulePageLayout>
  );
}
