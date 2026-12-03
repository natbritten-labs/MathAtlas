'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { InformationTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getInformationTheoryPageInfo,
  getPreviousInformationTheoryPage,
  getNextInformationTheoryPage,
} from '@/lib/information-theory-config';

const INFORMATION_THEORY_CONFIG: ModuleConfig = {
  name: 'Information Theory',
  route: '/information-theory',
  accentColor: 'amber',
  icon: <InformationTheoryIcon />,
};

interface InformationTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function InformationTheoryPageLayout({
  slug,
  children,
}: InformationTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={INFORMATION_THEORY_CONFIG}
      getPageInfo={getInformationTheoryPageInfo}
      getPreviousPage={getPreviousInformationTheoryPage}
      getNextPage={getNextInformationTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
