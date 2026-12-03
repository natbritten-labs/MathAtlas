import React from 'react';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import {
  ECONOMICS_ROUTE,
  economicsModuleRoute,
  getEconomicsModule,
  type EconomicsModuleId,
} from '@/lib/economics/atlas';
import { ECONOMICS_ICONS } from './EconomicsIcons';

/** Overview page for an Economics Atlas module: hero, intro and lesson grid */
export function EconomicsModuleOverview({
  moduleId,
  children,
}: {
  moduleId: EconomicsModuleId;
  /** Intro paragraphs and "See also" links */
  children: React.ReactNode;
}) {
  const econModule = getEconomicsModule(moduleId);
  const Icon = ECONOMICS_ICONS[moduleId];
  return (
    <ModuleOverviewLayout
      name={econModule.title}
      route={economicsModuleRoute(moduleId)}
      accentColor={econModule.accentColor}
      icon={<Icon size={64} />}
      pages={econModule.pages}
      home={{ href: ECONOMICS_ROUTE, label: 'Economics Atlas' }}
    >
      {children}
    </ModuleOverviewLayout>
  );
}
