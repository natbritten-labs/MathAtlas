'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { DataStructuresIcon } from '@/components/shared/ModuleIcons';
import { dataStructuresNavigation } from '@/lib/data-structures-config';

const CONFIG: ModuleConfig = {
  name: 'Data Structures',
  route: '/data-structures',
  accentColor: 'cyan',
  icon: <DataStructuresIcon />,
};

/** Layout wrapper for Data Structures lessons: navigation, progress and the module accent. */
export function DataStructuresPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...dataStructuresNavigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
