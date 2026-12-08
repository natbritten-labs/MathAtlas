'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { TwinPrimesIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { TWIN_PRIMES_PAGES } from '@/lib/twin-primes-config';

const CONFIG: ModuleConfig = {
  name: 'Twin Primes',
  route: '/twin-primes',
  accentColor: 'purple',
  icon: <TwinPrimesIcon />,
};

const navigation = lessonNavigation(TWIN_PRIMES_PAGES);

export function TwinPrimesPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {/* Readouts here carry long numbers: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal [&_.truncate.font-mono]:break-all">{children}</div>
    </ModulePageLayout>
  );
}
