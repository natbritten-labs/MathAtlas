'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { RandomMatrixIcon } from '@/components/shared/ModuleIcons';
import {
  getRandomMatrixPageInfo,
  getPreviousRandomMatrixPage,
  getNextRandomMatrixPage,
} from '@/lib/random-matrix-config';

const RANDOM_MATRIX_CONFIG: ModuleConfig = {
  name: 'Random Matrices',
  route: '/random-matrix',
  accentColor: 'cyan',
  icon: <RandomMatrixIcon />,
};

interface RandomMatrixPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function RandomMatrixPageLayout({
  slug,
  children,
}: RandomMatrixPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={RANDOM_MATRIX_CONFIG}
      getPageInfo={getRandomMatrixPageInfo}
      getPreviousPage={getPreviousRandomMatrixPage}
      getNextPage={getNextRandomMatrixPage}
    >
      {children}
    </ModulePageLayout>
  );
}
