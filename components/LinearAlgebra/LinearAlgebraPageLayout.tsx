'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { LinearAlgebraIcon } from '@/components/shared/ModuleIcons';
import {
  getLinearAlgebraPageInfo,
  getPreviousLinearAlgebraPage,
  getNextLinearAlgebraPage,
} from '@/lib/linear-algebra-config';

const LINEAR_ALGEBRA_CONFIG: ModuleConfig = {
  name: 'Linear Algebra',
  route: '/linear-algebra',
  accentColor: 'indigo',
  icon: <LinearAlgebraIcon />,
};

interface LinearAlgebraPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Linear Algebra learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function LinearAlgebraPageLayout({ slug, children }: LinearAlgebraPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={LINEAR_ALGEBRA_CONFIG}
      getPageInfo={getLinearAlgebraPageInfo}
      getPreviousPage={getPreviousLinearAlgebraPage}
      getNextPage={getNextLinearAlgebraPage}
    >
      {children}
    </ModulePageLayout>
  );
}
