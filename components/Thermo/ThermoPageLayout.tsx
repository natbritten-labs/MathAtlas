'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ThermoIcon } from '@/components/shared/ModuleIcons';
import {
  getThermoPageInfo,
  getPreviousThermoPage,
  getNextThermoPage,
} from '@/lib/thermodynamics-config';

const THERMO_CONFIG: ModuleConfig = {
  name: 'Thermodynamics',
  route: '/thermodynamics',
  accentColor: 'rose',
  icon: <ThermoIcon />,
};

interface ThermoPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function ThermoPageLayout({ slug, children }: ThermoPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={THERMO_CONFIG}
      getPageInfo={getThermoPageInfo}
      getPreviousPage={getPreviousThermoPage}
      getNextPage={getNextThermoPage}
    >
      {/* Readouts here carry several digits and a unit: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal">{children}</div>
    </ModulePageLayout>
  );
}
