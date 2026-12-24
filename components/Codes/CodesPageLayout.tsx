'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ErrorCorrectingCodesIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { ERROR_CORRECTING_CODES_PAGES } from '@/lib/error-correcting-codes-config';

const CONFIG: ModuleConfig = {
  name: 'Error-Correcting Codes',
  route: '/error-correcting-codes',
  accentColor: 'blue',
  icon: <ErrorCorrectingCodesIcon />,
};

const navigation = lessonNavigation(ERROR_CORRECTING_CODES_PAGES);

export function CodesPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
