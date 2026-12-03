'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { StringTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getStringTheoryPageInfo,
  getPreviousStringTheoryPage,
  getNextStringTheoryPage,
} from '@/lib/string-theory-config';

const STRING_THEORY_CONFIG: ModuleConfig = {
  name: 'String Theory',
  route: '/string-theory',
  accentColor: 'indigo',
  icon: <StringTheoryIcon />,
};

interface StringTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function StringTheoryPageLayout({
  slug,
  children,
}: StringTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={STRING_THEORY_CONFIG}
      getPageInfo={getStringTheoryPageInfo}
      getPreviousPage={getPreviousStringTheoryPage}
      getNextPage={getNextStringTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
