'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import {
  getTheCubePageInfo,
  getPreviousTheCubePage,
  getNextTheCubePage,
} from '@/lib/the-cube-config';

const THE_CUBE_CONFIG: ModuleConfig = {
  name: 'The Cube',
  route: '/the-cube',
  accentColor: 'blue',
};

interface TheCubePageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function TheCubePageLayout({ slug, children }: TheCubePageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={THE_CUBE_CONFIG}
      getPageInfo={getTheCubePageInfo}
      getPreviousPage={getPreviousTheCubePage}
      getNextPage={getNextTheCubePage}
    >
      {children}
    </ModulePageLayout>
  );
}
