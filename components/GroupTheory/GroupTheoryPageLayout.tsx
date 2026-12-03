'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { GroupTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getGroupTheoryPageInfo,
  getPreviousGroupTheoryPage,
  getNextGroupTheoryPage,
} from '@/lib/group-theory-config';

const GROUP_THEORY_CONFIG: ModuleConfig = {
  name: 'Group Theory',
  route: '/group-theory',
  accentColor: 'teal',
  icon: <GroupTheoryIcon />,
};

interface GroupTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function GroupTheoryPageLayout({
  slug,
  children,
}: GroupTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={GROUP_THEORY_CONFIG}
      getPageInfo={getGroupTheoryPageInfo}
      getPreviousPage={getPreviousGroupTheoryPage}
      getNextPage={getNextGroupTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
