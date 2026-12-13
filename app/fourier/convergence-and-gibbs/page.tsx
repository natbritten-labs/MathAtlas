import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'Convergence and the Gibbs Phenomenon | Fourier | MathAtlas',
  description: 'Convergence and the Gibbs Phenomenon.',
};

// Placeholder while the lesson is rebuilt.
export default function ConvergenceAndGibbsPage() {
  return (
    <FourierPageLayout slug="convergence-and-gibbs">
      <PageHeader title="Convergence and the Gibbs Phenomenon" theme="purple">
        <p>Convergence and the Gibbs Phenomenon.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
