import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  RINGS_AND_FIELDS_PAGES,
  getTotalRingsAndFieldsDemos,
} from '@/lib/rings-and-fields-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RingsAndFieldsRoom } from '@/components/RingsAndFields/Room/RingsAndFieldsRoom';
import { RingsAndFieldsIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('rings-and-fields'),
  description:
    'Do arithmetic in a finite field, factor polynomials and build quotient rings. See what changes when you identify elements modulo an ideal.',
  keywords: [
    'ring theory',
    'fields',
    'ideals',
    'quotient rings',
    'polynomial rings',
    'finite fields',
    'Galois fields',
    'abstract algebra',
    'mathematics education',
  ],
  ...moduleShareMetadata('rings-and-fields'),
};

export default function RingsAndFieldsOverview() {
  const totalDemos = getTotalRingsAndFieldsDemos();

  return (
    <ModuleOverviewLayout
      name="Rings &amp; Fields"
      route="/rings-and-fields"
      accentColor="emerald"
      icon={<RingsAndFieldsIcon size={64} />}
      pages={RINGS_AND_FIELDS_PAGES}
      room={<RingsAndFieldsRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/number-theory" className="text-amber-600 dark:text-amber-400 hover:underline">
          Number Theory
        </Link>
        {' '}for the rings of integers and their unique factorization,{' '}
        <Link href="/galois-theory" className="text-purple-600 dark:text-purple-400 hover:underline">
          Galois Theory
        </Link>
        {' '}for the field extensions and their automorphism groups,{' '}
        <ModuleLink href="/number-systems">Number Systems</ModuleLink> for the numbers that lose a rule at every step, and{' '}
        <Link href="/algebraic-geometry" className="text-violet-600 dark:text-violet-400 hover:underline">
          Algebraic Geometry
        </Link>
        {' '}for the geometric meaning of every commutative ring.
      </p>
    </ModuleOverviewLayout>
  );
}
