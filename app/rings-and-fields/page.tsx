import Link from 'next/link';
import type { Metadata } from 'next';
import {
  RINGS_AND_FIELDS_PAGES,
  getTotalRingsAndFieldsDemos,
} from '@/lib/rings-and-fields-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RingsAndFieldsIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Rings & Fields | MathAtlas',
  description:
    'Interactive exploration of Rings and Fields - ring axioms, ideals, quotient rings, polynomial rings, finite fields, unique factorization, and applications.',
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
  openGraph: {
    title: 'Rings & Fields - Interactive Learning',
    description:
      'Explore Rings and Fields through interactive demonstrations featuring arithmetic tables, ideal lattices, and finite field construction.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rings & Fields - Interactive Learning',
    description:
      'Master Ring Theory through stunning visualizations: ideal lattices, Gaussian integers, and RSA cryptography.',
  },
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
    >
      <p className="text-lg text-foreground/80">
        Explore the algebra of rings and fields through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. From ring axioms
        and ideals to finite field construction, unique factorization, and
        real-world applications in cryptography and coding theory.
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
        {' '}for the field extensions and their automorphism groups, and{' '}
        <Link href="/algebraic-geometry" className="text-violet-600 dark:text-violet-400 hover:underline">
          Algebraic Geometry
        </Link>
        {' '}for the geometric meaning of every commutative ring.
      </p>
    </ModuleOverviewLayout>
  );
}
