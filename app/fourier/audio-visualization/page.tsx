import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'Seeing Sound | Fourier | MathAtlas',
  description: 'Seeing Sound.',
};

// Placeholder while the lesson is rebuilt.
export default function AudioVisualizationPage() {
  return (
    <FourierPageLayout slug="audio-visualization">
      <PageHeader title="Seeing Sound" theme="purple">
        <p>Seeing Sound.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
