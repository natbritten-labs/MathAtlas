import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'Complex Exponentials | Fourier | MathAtlas',
  description: 'Complex Exponentials.',
};

// Placeholder while the lesson is rebuilt.
export default function ComplexExponentialsPage() {
  return (
    <FourierPageLayout slug="complex-exponentials">
      <PageHeader title="Complex Exponentials" theme="purple">
        <p>Complex Exponentials.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
