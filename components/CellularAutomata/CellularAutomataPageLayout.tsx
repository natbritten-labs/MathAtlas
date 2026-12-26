'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { CellularAutomataIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { CELLULAR_AUTOMATA_PAGES } from '@/lib/cellular-automata-config';

const CONFIG: ModuleConfig = {
  name: 'Cellular Automata',
  route: '/cellular-automata',
  accentColor: 'amber',
  icon: <CellularAutomataIcon />,
};

const navigation = lessonNavigation(CELLULAR_AUTOMATA_PAGES);

export function CellularAutomataPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
