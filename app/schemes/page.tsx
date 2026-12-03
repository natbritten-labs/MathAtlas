import Link from 'next/link';
import type { Metadata } from 'next';
import {
  SCHEMES_PAGES,
  getTotalSchemesDemos,
} from '@/lib/schemes-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SchemesIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Schemes & Modern Algebraic Geometry | MathAtlas',
  description:
    "Interactive exploration of schemes, sheaves, and modern algebraic geometry — Spec, Zariski topology, structure sheaves, affine and projective schemes, and sheaf cohomology.",
  keywords: [
    'schemes',
    'algebraic geometry',
    'sheaves',
    'spectrum',
    'zariski topology',
    'structure sheaf',
    'affine scheme',
    'projective scheme',
    'sheaf cohomology',
    'riemann roch',
    'grothendieck',
    'mathematics education',
  ],
  openGraph: {
    title: 'Schemes & Modern Algebraic Geometry - Interactive Learning',
    description:
      "Beyond varieties — schemes, sheaves, and the geometry hiding inside every ring.",
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Schemes & Modern Algebraic Geometry - Interactive Learning',
    description:
      "From Spec(Z) to Riemann-Roch — Grothendieck's revolution through interactive demonstrations.",
  },
};

export default function SchemesOverview() {
  const totalDemos = getTotalSchemesDemos();

  return (
    <ModuleOverviewLayout
      name="Schemes & Modern Algebraic Geometry"
      route="/schemes"
      accentColor="rose"
      icon={<SchemesIcon size={64} />}
      pages={SCHEMES_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Beyond varieties — discover how Grothendieck&apos;s schemes reveal geometric
        structure invisible to classical algebraic geometry through{' '}
        <strong>{totalDemos} interactive demonstrations</strong> covering Spec, sheaves,
        gluing, fiber products, and sheaf cohomology.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/algebraic-geometry" className="text-violet-600 dark:text-violet-400 hover:underline">
          Algebraic Geometry
        </Link>
        {' '}for classical varieties, elliptic curves, and the algebra–geometry dictionary.
      </p>
    </ModuleOverviewLayout>
  );
}
