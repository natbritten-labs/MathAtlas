import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { KnotTheoryIcon } from '@/components/shared/ModuleIcons';
import { KNOT_THEORY_PAGES } from '@/lib/knot-theory-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Knot Theory | MathAtlas',
  description:
    'Knots you can grab and pull in 3D, with every invariant computed live from the knot on screen: diagrams and PD codes, Reidemeister moves, the KnotInfo table to 12 crossings, colourings, linking numbers, Seifert surfaces, the Alexander, Jones and HOMFLY-PT polynomials, braids, knot groups, unknotting, slice knots, hyperbolic knots, knots in nature and where the subject stands.',
  keywords: [
    'knot theory',
    'knot invariants',
    'trefoil knot',
    'figure-eight knot',
    'knot diagram',
    'PD code',
    'Dowker–Thistlethwaite code',
    'Reidemeister moves',
    'knot table',
    'KnotInfo',
    'tricolourability',
    'Fox colouring',
    'knot determinant',
    'linking number',
    'Gauss linking integral',
    'Seifert surface',
    'Seifert matrix',
    'knot signature',
    'Alexander polynomial',
    'Conway polynomial',
    'Jones polynomial',
    'Kauffman bracket',
    'HOMFLY-PT polynomial',
    'torus knots',
    'braid group',
    'knot group',
    'Wirtinger presentation',
    'unknotting number',
    'slice knots',
    'Conway knot',
    'hyperbolic knots',
    'Whitehead double',
    'DNA knots',
    'knotted proteins',
  ],
  ...moduleShareMetadata('knot-theory'),
};

export default function KnotTheoryOverview() {
  return (
    <ModuleOverviewLayout name="Knot Theory" route="/knot-theory" accentColor="cyan" icon={<KnotTheoryIcon size={64} />} pages={KNOT_THEORY_PAGES}>
      <p className="text-lg text-foreground/80">
        Tie a knot in a piece of string and glue the ends together. However you push and pull it, you cannot undo it without cutting. Knot theory asks how to
        tell one such loop from another, and the answers run from Gauss’s notebooks and Kelvin’s vortex atoms to Jones’s polynomial, Witten’s quantum field theory
        and problems that are still open. Here every knot is a real curve in space that you can grab, pull and let relax, and every invariant is computed from
        the knot on screen, across <strong>{demoCount(getModule('knot-theory'))} interactive demonstrations</strong>: diagrams and codes, Reidemeister moves, the
        KnotInfo table of prime knots to 12 crossings, colourings, linking numbers, Seifert surfaces, the Alexander, Jones and HOMFLY-PT polynomials, braids,
        knot groups, unknotting, slice and hyperbolic knots, knots in DNA, proteins and water, and a dated status board.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/topology">Topology</ModuleLink> for deformation, surfaces and the fundamental group in general,{' '}
        <ModuleLink href="/algebraic-topology">Algebraic Topology</ModuleLink> for fundamental groups and covering spaces,{' '}
        <ModuleLink href="/poincare-conjecture">Poincaré Conjecture</ModuleLink> for the figure-eight knot complement built from ideal tetrahedra,{' '}
        <ModuleLink href="/hyperbolic-geometry">Hyperbolic Geometry</ModuleLink> for the geometry most knot complements carry,{' '}
        <ModuleLink href="/hopf-fibration">Hopf Fibration</ModuleLink> for linked circles filling space,{' '}
        <ModuleLink href="/group-theory">Group Theory</ModuleLink> for the groups knots are told apart with,{' '}
        <ModuleLink href="/quantum-field-theory">Quantum Field Theory</ModuleLink> for Witten’s physics of the Jones polynomial, and{' '}
        <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for the planar graphs hidden in every diagram.
      </p>
    </ModuleOverviewLayout>
  );
}
