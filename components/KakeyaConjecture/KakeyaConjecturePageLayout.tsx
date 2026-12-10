'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { KakeyaIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { KAKEYA_CONJECTURE_PAGES } from '@/lib/kakeya-conjecture-config';

const CONFIG: ModuleConfig = {
  name: 'The Kakeya Conjecture',
  route: '/kakeya-conjecture',
  accentColor: 'fuchsia',
  icon: <KakeyaIcon />,
};

const navigation = lessonNavigation(KAKEYA_CONJECTURE_PAGES);

export function KakeyaConjecturePageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
