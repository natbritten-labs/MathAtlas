'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { LogicIcon } from '@/components/shared/ModuleIcons';
import {
  getLogicPageInfo,
  getPreviousLogicPage,
  getNextLogicPage,
} from '@/lib/logic-config';

const LOGIC_CONFIG: ModuleConfig = {
  name: 'Mathematical Logic',
  route: '/logic',
  accentColor: 'blue',
  icon: <LogicIcon />,
};

interface LogicPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function LogicPageLayout({
  slug,
  children,
}: LogicPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={LOGIC_CONFIG}
      getPageInfo={getLogicPageInfo}
      getPreviousPage={getPreviousLogicPage}
      getNextPage={getNextLogicPage}
    >
      {children}
    </ModulePageLayout>
  );
}
