'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ModelTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getModelTheoryPageInfo,
  getPreviousModelTheoryPage,
  getNextModelTheoryPage,
} from '@/lib/model-theory-config';

const MODEL_THEORY_CONFIG: ModuleConfig = {
  name: 'Model Theory',
  route: '/model-theory',
  accentColor: 'emerald',
  icon: <ModelTheoryIcon />,
};

interface ModelTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function ModelTheoryPageLayout({ slug, children }: ModelTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={MODEL_THEORY_CONFIG}
      getPageInfo={getModelTheoryPageInfo}
      getPreviousPage={getPreviousModelTheoryPage}
      getNextPage={getNextModelTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
