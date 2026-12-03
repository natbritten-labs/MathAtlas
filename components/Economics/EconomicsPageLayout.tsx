'use client';

import React from 'react';
import { ModulePageLayout } from '@/components/shared/ModulePageLayout';
import {
  economicsLessonNavigation,
  economicsModuleRoute,
  getEconomicsModule,
  type EconomicsModuleId,
} from '@/lib/economics/atlas';
import { ECONOMICS_ICONS } from './EconomicsIcons';

interface EconomicsPageLayoutProps {
  moduleId: EconomicsModuleId;
  slug: string;
  children: React.ReactNode;
}

/** Lesson page layout for every Economics Atlas module */
export function EconomicsPageLayout({ moduleId, slug, children }: EconomicsPageLayoutProps) {
  const econModule = getEconomicsModule(moduleId);
  const Icon = ECONOMICS_ICONS[moduleId];
  const navigation = economicsLessonNavigation(moduleId);
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={{
        name: econModule.title,
        route: economicsModuleRoute(moduleId),
        accentColor: econModule.accentColor,
        icon: <Icon />,
      }}
      {...navigation}
    >
      {children}
    </ModulePageLayout>
  );
}
