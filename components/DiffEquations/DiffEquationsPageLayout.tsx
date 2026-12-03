'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { DiffEquationsIcon } from '@/components/shared/ModuleIcons';
import {
  getDiffEquationsPageInfo,
  getPreviousDiffEquationsPage,
  getNextDiffEquationsPage,
} from '@/lib/diff-equations-config';

const DIFF_EQUATIONS_CONFIG: ModuleConfig = {
  name: 'Differential Equations',
  route: '/diff-equations',
  accentColor: 'cyan',
  icon: <DiffEquationsIcon />,
};

interface DiffEquationsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function DiffEquationsPageLayout({
  slug,
  children,
}: DiffEquationsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={DIFF_EQUATIONS_CONFIG}
      getPageInfo={getDiffEquationsPageInfo}
      getPreviousPage={getPreviousDiffEquationsPage}
      getNextPage={getNextDiffEquationsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
