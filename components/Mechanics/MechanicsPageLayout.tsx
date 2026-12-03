'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { MechanicsIcon } from '@/components/shared/ModuleIcons';
import {
  getMechanicsPageInfo,
  getPreviousMechanicsPage,
  getNextMechanicsPage,
} from '@/lib/classical-mechanics-config';

const MECHANICS_CONFIG: ModuleConfig = {
  name: 'Classical Mechanics',
  route: '/classical-mechanics',
  accentColor: 'orange',
  icon: <MechanicsIcon />,
};

interface MechanicsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function MechanicsPageLayout({ slug, children }: MechanicsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={MECHANICS_CONFIG}
      getPageInfo={getMechanicsPageInfo}
      getPreviousPage={getPreviousMechanicsPage}
      getNextPage={getNextMechanicsPage}
    >
      {/* Readouts here carry several digits and a unit: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal">{children}</div>
    </ModulePageLayout>
  );
}
