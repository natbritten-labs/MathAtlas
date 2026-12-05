'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { SocialChoiceIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { SOCIAL_CHOICE_PAGES } from '@/lib/social-choice-config';

const CONFIG: ModuleConfig = {
  name: 'Voting and Social Choice',
  route: '/social-choice',
  accentColor: 'indigo',
  icon: <SocialChoiceIcon />,
};

const navigation = lessonNavigation(SOCIAL_CHOICE_PAGES);

export function SocialChoicePageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
