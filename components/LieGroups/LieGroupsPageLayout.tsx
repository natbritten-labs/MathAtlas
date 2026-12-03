'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { LieGroupsIcon } from '@/components/shared/ModuleIcons';
import {
  getLieGroupsPageInfo,
  getPreviousLieGroupsPage,
  getNextLieGroupsPage,
} from '@/lib/lie-groups-config';

const LIE_GROUPS_CONFIG: ModuleConfig = {
  name: 'Lie Groups & Lie Algebras',
  route: '/lie-groups',
  accentColor: 'rose',
  icon: <LieGroupsIcon />,
};

interface LieGroupsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function LieGroupsPageLayout({
  slug,
  children,
}: LieGroupsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={LIE_GROUPS_CONFIG}
      getPageInfo={getLieGroupsPageInfo}
      getPreviousPage={getPreviousLieGroupsPage}
      getNextPage={getNextLieGroupsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
