import Link from 'next/link';
import type { Metadata } from 'next';
import {
  LOGIC_PAGES,
  getTotalLogicDemos,
} from '@/lib/logic-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { LogicIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Mathematical Logic | MathAtlas',
  description:
    'Interactive exploration of Mathematical Logic - propositional and predicate logic, natural deduction, semantic tableaux, soundness, completeness, and incompleteness.',
  keywords: [
    'mathematical logic',
    'propositional logic',
    'predicate logic',
    'truth tables',
    'natural deduction',
    'Godel',
    'incompleteness',
    'SAT solver',
    'mathematics education',
  ],
  openGraph: {
    title: 'Mathematical Logic - Interactive Learning',
    description:
      'Explore Mathematical Logic through interactive demonstrations featuring truth tables, proof trees, and SAT solvers.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mathematical Logic - Interactive Learning',
    description:
      'Master logic through stunning visualizations: truth tables, Karnaugh maps, and Godel numbering.',
  },
};

export default function LogicOverview() {
  const totalDemos = getTotalLogicDemos();

  return (
    <ModuleOverviewLayout
      name="Mathematical Logic"
      route="/logic"
      accentColor="blue"
      icon={<LogicIcon size={64} />}
      pages={LOGIC_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Explore the foundations of reasoning through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. From truth tables
        and proof trees to Godel&apos;s incompleteness theorem and SAT solving.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/set-theory" className="text-module hover:underline">
          Set Theory
        </Link>
        {' '}for the foundational structures formal logic reasons about,{' '}
        <Link href="/model-theory" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Model Theory
        </Link>
        {' '}for the semantic side of formal languages, and{' '}
        <Link href="/proof-techniques" className="text-teal-600 dark:text-teal-400 hover:underline">
          Proof Techniques
        </Link>
        {' '}for the deduction patterns in everyday math.
      </p>
    </ModuleOverviewLayout>
  );
}
