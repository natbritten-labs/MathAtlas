'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { CollatzConjectureIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { COLLATZ_CONJECTURE_PAGES } from '@/lib/collatz-conjecture-config';

const CONFIG: ModuleConfig = {
  name: 'The Collatz Conjecture',
  route: '/collatz-conjecture',
  accentColor: 'blue',
  icon: <CollatzConjectureIcon />,
};

const navigation = lessonNavigation(COLLATZ_CONJECTURE_PAGES);

export function CollatzConjecturePageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
