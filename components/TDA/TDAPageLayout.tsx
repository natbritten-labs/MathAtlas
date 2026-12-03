'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { TDAIcon } from '@/components/shared/ModuleIcons';
import {
  getTDAPageInfo,
  getPreviousTDAPage,
  getNextTDAPage,
} from '@/lib/tda-config';

/**
 * TDA module configuration for the shared layout
 */
const TDA_CONFIG: ModuleConfig = {
  name: 'Topological Data Analysis',
  route: '/tda',
  accentColor: 'cyan',
  icon: <TDAIcon />,
};

interface TDAPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for TDA lesson pages
 * Provides consistent navigation and styling across all TDA pages
 */
export function TDAPageLayout({ slug, children }: TDAPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={TDA_CONFIG}
      getPageInfo={getTDAPageInfo}
      getPreviousPage={getPreviousTDAPage}
      getNextPage={getNextTDAPage}
    >
      {children}
    </ModulePageLayout>
  );
}
