'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { CategoryTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getCategoryTheoryPageInfo,
  getPreviousCategoryTheoryPage,
  getNextCategoryTheoryPage,
} from '@/lib/category-theory-config';

const CATEGORY_THEORY_CONFIG: ModuleConfig = {
  name: 'Category Theory',
  route: '/category-theory',
  accentColor: 'indigo',
  icon: <CategoryTheoryIcon />,
};

interface CategoryTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Category Theory learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function CategoryTheoryPageLayout({ slug, children }: CategoryTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={CATEGORY_THEORY_CONFIG}
      getPageInfo={getCategoryTheoryPageInfo}
      getPreviousPage={getPreviousCategoryTheoryPage}
      getNextPage={getNextCategoryTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
