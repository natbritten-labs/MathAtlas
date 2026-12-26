'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ChaosIcon } from '@/components/shared/ModuleIcons';
import {
  getChaosPageInfo,
  getPreviousChaosPage,
  getNextChaosPage,
} from '@/lib/chaos-config';

const CHAOS_CONFIG: ModuleConfig = {
  name: 'Chaos',
  route: '/chaos',
  accentColor: 'fuchsia',
  icon: <ChaosIcon />,
};

interface ChaosPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function ChaosPageLayout({
  slug,
  children,
}: ChaosPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={CHAOS_CONFIG}
      getPageInfo={getChaosPageInfo}
      getPreviousPage={getPreviousChaosPage}
      getNextPage={getNextChaosPage}
    >
      {children}
    </ModulePageLayout>
  );
}
