import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'Filtering | Fourier | MathAtlas',
  description: 'Filtering.',
};

// Placeholder while the lesson is rebuilt.
export default function FilteringPage() {
  return (
    <FourierPageLayout slug="filtering">
      <PageHeader title="Filtering" theme="purple">
        <p>Filtering.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
