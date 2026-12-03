'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { VectorCalculusIcon } from '@/components/shared/ModuleIcons';
import {
  getVectorCalculusPageInfo,
  getPreviousVectorCalculusPage,
  getNextVectorCalculusPage,
} from '@/lib/vector-calculus-config';

const VECTOR_CALCULUS_CONFIG: ModuleConfig = {
  name: 'Vector Calculus',
  route: '/vector-calculus',
  accentColor: 'purple',
  icon: <VectorCalculusIcon />,
};

interface VectorCalculusPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function VectorCalculusPageLayout({ slug, children }: VectorCalculusPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={VECTOR_CALCULUS_CONFIG}
      getPageInfo={getVectorCalculusPageInfo}
      getPreviousPage={getPreviousVectorCalculusPage}
      getNextPage={getNextVectorCalculusPage}
    >
      {children}
    </ModulePageLayout>
  );
}
