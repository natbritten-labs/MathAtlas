'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { MinimalSurfacesIcon } from '@/components/shared/ModuleIcons';
import {
  getMinimalSurfacesPageInfo,
  getPreviousMinimalSurfacesPage,
  getNextMinimalSurfacesPage,
} from '@/lib/minimal-surfaces-config';

const MINIMAL_SURFACES_CONFIG: ModuleConfig = {
  name: 'Minimal Surfaces & Soap Films',
  route: '/minimal-surfaces',
  accentColor: 'cyan',
  icon: <MinimalSurfacesIcon />,
};

interface MinimalSurfacesPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Minimal Surfaces & Soap Films learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function MinimalSurfacesPageLayout({
  slug,
  children,
}: MinimalSurfacesPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={MINIMAL_SURFACES_CONFIG}
      getPageInfo={getMinimalSurfacesPageInfo}
      getPreviousPage={getPreviousMinimalSurfacesPage}
      getNextPage={getNextMinimalSurfacesPage}
    >
      {children}
    </ModulePageLayout>
  );
}
