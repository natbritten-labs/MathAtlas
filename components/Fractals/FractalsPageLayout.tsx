'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FractalsIcon } from '@/components/shared/ModuleIcons';
import {
  getFractalsPageInfo,
  getPreviousFractalsPage,
  getNextFractalsPage,
} from '@/lib/fractals-config';

const FRACTALS_CONFIG: ModuleConfig = {
  name: 'Fractals & Chaos',
  route: '/fractals',
  accentColor: 'teal',
  icon: <FractalsIcon />,
};

interface FractalsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Fractals & Chaos Theory learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function FractalsPageLayout({
  slug,
  children,
}: FractalsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={FRACTALS_CONFIG}
      getPageInfo={getFractalsPageInfo}
      getPreviousPage={getPreviousFractalsPage}
      getNextPage={getNextFractalsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
