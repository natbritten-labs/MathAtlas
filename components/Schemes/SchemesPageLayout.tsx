'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { SchemesIcon } from '@/components/shared/ModuleIcons';
import {
  getSchemesPageInfo,
  getPreviousSchemesPage,
  getNextSchemesPage,
} from '@/lib/schemes-config';

const SCHEMES_CONFIG: ModuleConfig = {
  name: 'Schemes & Modern Algebraic Geometry',
  route: '/schemes',
  accentColor: 'rose',
  icon: <SchemesIcon />,
};

interface SchemesPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function SchemesPageLayout({ slug, children }: SchemesPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={SCHEMES_CONFIG}
      getPageInfo={getSchemesPageInfo}
      getPreviousPage={getPreviousSchemesPage}
      getNextPage={getNextSchemesPage}
    >
      {children}
    </ModulePageLayout>
  );
}
