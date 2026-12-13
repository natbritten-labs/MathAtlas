import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'Vibrating Strings and Drums | Fourier | MathAtlas',
  description: 'Vibrating Strings and Drums.',
};

// Placeholder while the lesson is rebuilt.
export default function VibratingStringsAndDrumsPage() {
  return (
    <FourierPageLayout slug="vibrating-strings-and-drums">
      <PageHeader title="Vibrating Strings and Drums" theme="purple">
        <p>Vibrating Strings and Drums.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
