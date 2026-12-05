'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { AuctionsAndMarketDesignIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { AUCTIONS_AND_MARKET_DESIGN_PAGES } from '@/lib/auctions-and-market-design-config';

const CONFIG: ModuleConfig = {
  name: 'Auctions and Market Design',
  route: '/auctions-and-market-design',
  accentColor: 'amber',
  icon: <AuctionsAndMarketDesignIcon />,
};

const navigation = lessonNavigation(AUCTIONS_AND_MARKET_DESIGN_PAGES);

export function AuctionsAndMarketDesignPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
