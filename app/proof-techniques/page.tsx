import Link from 'next/link';
import type { Metadata } from 'next';
import {
  PROOF_TECHNIQUES_PAGES,
  getTotalProofTechniquesDemos,
} from '@/lib/proof-techniques-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ProofTechniquesIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Proof Techniques | MathAtlas',
  description:
    'Master fundamental proof techniques in mathematics through interactive demonstrations. Start with the Pigeonhole Principle and discover the power of counting arguments.',
  keywords: [
    'proof techniques',
    'pigeonhole principle',
    'mathematical proofs',
    'counting arguments',
    'discrete mathematics',
    'mathematics education',
  ],
  openGraph: {
    title: 'Proof Techniques - Interactive Learning',
    description:
      'Master proof techniques through interactive demonstrations. From the Pigeonhole Principle to advanced arguments.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Proof Techniques - Interactive Learning',
    description:
      'Learn mathematical proof techniques through interactive visualization and hands-on exploration.',
  },
};

export default function ProofTechniquesOverview() {
  const totalDemos = getTotalProofTechniquesDemos();

  return (
    <ModuleOverviewLayout
      name="Proof Techniques"
      route="/proof-techniques"
      accentColor="teal"
      icon={<ProofTechniquesIcon size={64} />}
      pages={PROOF_TECHNIQUES_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Master mathematical proof through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/logic" className="text-blue-600 dark:text-blue-400 hover:underline">
          Logic
        </Link>
        {' '}for the formal validity behind every accepted argument,{' '}
        <Link href="/set-theory" className="text-blue-600 dark:text-blue-400 hover:underline">
          Set Theory
        </Link>
        {' '}for structural induction and well-founded recursion, and{' '}
        <Link href="/real-analysis" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Real Analysis
        </Link>
        {' '}for the rigorous epsilon-delta proofs that define the field.
      </p>
    </ModuleOverviewLayout>
  );
}
