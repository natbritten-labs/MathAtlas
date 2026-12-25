import React from 'react';
import Link from 'next/link';
import { LINK } from '@/components/ColoringPlane/shared/Part';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';

export { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';

/** A link in running text to another lesson of this module. */
export function LessonLink({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <Link href={`/real-analysis/${slug}`} className={LINK}>
      {children}
    </Link>
  );
}

export function Proved(props: Omit<React.ComponentProps<typeof TheoremProof>, 'accent'>) {
  return <TheoremProof {...props} accent="emerald" />;
}
