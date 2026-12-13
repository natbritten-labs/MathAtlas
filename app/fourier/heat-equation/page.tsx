import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'The Heat Equation | Fourier | MathAtlas',
  description: 'The Heat Equation.',
};

// Placeholder while the lesson is rebuilt.
export default function HeatEquationPage() {
  return (
    <FourierPageLayout slug="heat-equation">
      <PageHeader title="The Heat Equation" theme="purple">
        <p>The Heat Equation.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
