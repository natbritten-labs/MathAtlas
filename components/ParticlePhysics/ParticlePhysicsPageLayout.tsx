'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ParticlePhysicsIcon } from '@/components/shared/ModuleIcons';
import {
  getPageInfo,
  getPreviousPage,
  getNextPage,
} from '@/lib/particle-physics-config';

const PARTICLE_PHYSICS_CONFIG: ModuleConfig = {
  name: 'Particle Physics & Standard Model',
  route: '/particle-physics',
  accentColor: 'rose',
  icon: <ParticlePhysicsIcon />,
};

interface ParticlePhysicsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function ParticlePhysicsPageLayout({
  slug,
  children,
}: ParticlePhysicsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={PARTICLE_PHYSICS_CONFIG}
      getPageInfo={getPageInfo}
      getPreviousPage={getPreviousPage}
      getNextPage={getNextPage}
    >
      {children}
    </ModulePageLayout>
  );
}
