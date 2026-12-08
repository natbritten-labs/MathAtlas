'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { AbcIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { ABC_PAGES } from '@/lib/abc-conjecture-config';

const CONFIG: ModuleConfig = {
  name: 'abc Conjecture',
  route: '/abc-conjecture',
  accentColor: 'violet',
  icon: <AbcIcon />,
};

const navigation = lessonNavigation(ABC_PAGES);

export function AbcConjecturePageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {/* Readouts here carry long numbers: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal [&_.truncate.font-mono]:break-all">{children}</div>
    </ModulePageLayout>
  );
}
