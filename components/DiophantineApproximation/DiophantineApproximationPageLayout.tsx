'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { DiophantineIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { DIOPHANTINE_PAGES } from '@/lib/diophantine-approximation-config';

const CONFIG: ModuleConfig = {
  name: 'Diophantine Approximation',
  route: '/diophantine-approximation',
  accentColor: 'teal',
  icon: <DiophantineIcon />,
};

const navigation = lessonNavigation(DIOPHANTINE_PAGES);

export function DiophantineApproximationPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {/* Readouts here carry long numbers: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal [&_.truncate.font-mono]:break-all">{children}</div>
    </ModulePageLayout>
  );
}
