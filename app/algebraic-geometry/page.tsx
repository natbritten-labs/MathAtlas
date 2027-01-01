import type { Metadata } from 'next';
import { AlgebraicGeometryRoom } from '@/components/AlgebraicGeometry/Room/AlgebraicGeometryRoom';
import { AlgebraicGeometryIcon } from '@/components/shared/ModuleIcons';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ALGEBRAIC_GEOMETRY_PAGES } from '@/lib/algebraic-geometry-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('algebraic-geometry'),
  description:
    'Type an equation and explore its shape: curves, surfaces, Bézout’s theorem, blow-ups, elliptic curves, Gröbner bases and the 27 lines on a cubic surface.',
  keywords: [
    'algebraic geometry',
    'algebraic varieties',
    'algebraic curve plotter',
    'implicit surface viewer',
    'projective space',
    'Bézout’s theorem',
    'intersection multiplicity',
    'Pascal’s hexagon theorem',
    'rational parametrisation',
    'Gröbner basis',
    'Buchberger’s algorithm',
    'Nullstellensatz',
    'ideals and varieties',
    'blow-up of a singularity',
    'link of a singularity',
    'elliptic curves',
    'Cayley–Bacharach theorem',
    'genus of a curve',
    'Riemann surface',
    'Riemann–Hurwitz formula',
    'moduli space',
    '27 lines on a cubic surface',
    'Barth sextic',
    'Weil conjectures',
    'Nagata conjecture',
    'Jacobian conjecture',
    'minimal model program',
  ],
  ...moduleShareMetadata('algebraic-geometry'),
};

export default function AlgebraicGeometryOverview() {
  return (
    <ModuleOverviewLayout
      name="Algebraic Geometry"
      route="/algebraic-geometry"
      accentColor="violet"
      icon={<AlgebraicGeometryIcon size={64} />}
      pages={ALGEBRAIC_GEOMETRY_PAGES}
      room={<AlgebraicGeometryRoom />}
    >
      <p className="text-lg text-foreground/80">
        Write down a polynomial, and the points where it is zero form a shape. Algebraic geometry asks what the equation knows about that shape, and what the shape knows about the equation. The answers are cleanest when you also count the points you can’t see: the complex ones, and those at infinity. In <strong>{demoCount(getModule('algebraic-geometry'))} interactive demonstrations</strong> you can type equations of your own and see them drawn and counted with exact arithmetic, take a sharp point apart, prove a theorem by machine, and bend a cubic surface with its 27 straight lines.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also:{' '}
        <ModuleLink href="/beautiful-varieties">Beautiful Varieties</ModuleLink> for a gallery of famous curves and surfaces,{' '}
        <ModuleLink href="/rings-and-fields">Rings &amp; Fields</ModuleLink> for the algebra of polynomials,{' '}
        <ModuleLink href="/schemes">Schemes</ModuleLink> for the language of the subject today,{' '}
        <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for functions with many values,{' '}
        <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink> for curves and surfaces studied with calculus,{' '}
        <ModuleLink href="/category-theory">Category Theory</ModuleLink> for the point of view that arrows matter most,{' '}
        <ModuleLink href="/hodge-conjecture">Hodge Conjecture</ModuleLink> for the most famous open question about varieties, and{' '}
        <ModuleLink href="/birch-swinnerton-dyer">Birch and Swinnerton-Dyer</ModuleLink> for the points with fractions for coordinates.
      </p>
    </ModuleOverviewLayout>
  );
}
