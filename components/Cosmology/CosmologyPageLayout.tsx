'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { CosmologyIcon } from '@/components/shared/ModuleIcons';
import {
  getCosmologyPageInfo,
  getPreviousCosmologyPage,
  getNextCosmologyPage,
} from '@/lib/cosmology-config';

const COSMOLOGY_CONFIG: ModuleConfig = {
  name: 'Cosmology',
  route: '/cosmology',
  accentColor: 'cyan',
  icon: <CosmologyIcon />,
};

interface CosmologyPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function CosmologyPageLayout({
  slug,
  children,
}: CosmologyPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={COSMOLOGY_CONFIG}
      getPageInfo={getCosmologyPageInfo}
      getPreviousPage={getPreviousCosmologyPage}
      getNextPage={getNextCosmologyPage}
    >
      {children}
    </ModulePageLayout>
  );
}
