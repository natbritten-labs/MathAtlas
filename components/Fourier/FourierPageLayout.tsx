'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FourierIcon } from '@/components/shared/ModuleIcons';
import {
  getFourierPageInfo,
  getPreviousFourierPage,
  getNextFourierPage,
} from '@/lib/fourier-config';

const FOURIER_CONFIG: ModuleConfig = {
  name: 'Fourier Analysis',
  route: '/fourier',
  accentColor: 'purple',
  icon: <FourierIcon />,
};

interface FourierPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Fourier Analysis learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function FourierPageLayout({
  slug,
  children,
}: FourierPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={FOURIER_CONFIG}
      getPageInfo={getFourierPageInfo}
      getPreviousPage={getPreviousFourierPage}
      getNextPage={getNextFourierPage}
    >
      {children}
    </ModulePageLayout>
  );
}
