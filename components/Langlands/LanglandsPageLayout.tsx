'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { LanglandsProgramIcon } from '@/components/shared/ModuleIcons';
import {
  getLanglandsPageInfo,
  getPreviousLanglandsPage,
  getNextLanglandsPage,
} from '@/lib/langlands-program-config';

const LANGLANDS_CONFIG: ModuleConfig = {
  name: 'The Langlands Program',
  route: '/langlands-program',
  accentColor: 'violet',
  icon: <LanglandsProgramIcon />,
};

interface LanglandsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function LanglandsPageLayout({ slug, children }: LanglandsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={LANGLANDS_CONFIG}
      getPageInfo={getLanglandsPageInfo}
      getPreviousPage={getPreviousLanglandsPage}
      getNextPage={getNextLanglandsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
