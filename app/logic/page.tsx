import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  LOGIC_PAGES,
  getTotalLogicDemos,
} from '@/lib/logic-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { LogicIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('logic'),
  description:
    'Build truth tables, change the scope of a quantifier and follow a proof by natural deduction. Explore the limits of formal reasoning.',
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
  ...moduleShareMetadata('logic'),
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
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/set-theory">
          Set Theory
        </ModuleLink>
        {' '}for the foundational structures formal logic reasons about,{' '}
        <Link href="/model-theory" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Model Theory
        </Link>
        {' '}for the semantic side of formal languages, and{' '}
        <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink>
        {' '}for the deduction patterns in everyday math.
      </p>
    </ModuleOverviewLayout>
  );
}
