'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { HowLanguageModelsWorkIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { HOW_LANGUAGE_MODELS_WORK_PAGES } from '@/lib/how-language-models-work-config';

const CONFIG: ModuleConfig = {
  name: 'How Language Models Work',
  route: '/how-language-models-work',
  accentColor: 'blue',
  icon: <HowLanguageModelsWorkIcon />,
};

const navigation = lessonNavigation(HOW_LANGUAGE_MODELS_WORK_PAGES);

export function LanguageModelsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
      <p className="mt-10 text-xs text-muted-foreground">The models on this page run in your browser. Anything you type into a demo is processed on your device and never sent anywhere.</p>
    </ModulePageLayout>
  );
}
