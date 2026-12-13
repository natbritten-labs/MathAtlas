import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'Epicycles | Fourier | MathAtlas',
  description: 'Epicycles.',
};

// Placeholder while the lesson is rebuilt.
export default function EpicyclesPage() {
  return (
    <FourierPageLayout slug="epicycles">
      <PageHeader title="Epicycles" theme="purple">
        <p>Epicycles.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
