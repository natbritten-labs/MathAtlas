import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'The Uncertainty Principle | Fourier | MathAtlas',
  description: 'The Uncertainty Principle.',
};

// Placeholder while the lesson is rebuilt.
export default function UncertaintyPrinciplePage() {
  return (
    <FourierPageLayout slug="uncertainty-principle">
      <PageHeader title="The Uncertainty Principle" theme="purple">
        <p>The Uncertainty Principle.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
