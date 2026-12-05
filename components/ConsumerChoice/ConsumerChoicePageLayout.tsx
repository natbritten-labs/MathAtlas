'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ConsumerChoiceIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { CONSUMER_CHOICE_PAGES } from '@/lib/consumer-choice-config';

const CONFIG: ModuleConfig = {
  name: 'Consumer Choice',
  route: '/consumer-choice',
  accentColor: 'violet',
  icon: <ConsumerChoiceIcon />,
};

const navigation = lessonNavigation(CONSUMER_CHOICE_PAGES);

export function ConsumerChoicePageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
