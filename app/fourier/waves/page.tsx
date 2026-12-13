import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'Waves | Fourier | MathAtlas',
  description: 'Waves.',
};

// Placeholder while the lesson is rebuilt.
export default function WavesPage() {
  return (
    <FourierPageLayout slug="waves">
      <PageHeader title="Waves" theme="purple">
        <p>Waves.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
