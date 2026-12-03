'use client';

import dynamic from 'next/dynamic';
import { HyperbolicGeometryPageLayout } from '@/components/HyperbolicGeometry/HyperbolicGeometryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const HyperboloidModel3D = dynamic(() => import('@/components/HyperbolicGeometry/HyperboloidAndKlein/HyperboloidModel3D').then(m => m.HyperboloidModel3D), { ssr: false });
import { KleinDiskExplorer } from '@/components/HyperbolicGeometry/HyperboloidAndKlein/KleinDiskExplorer';
import { ModelConversionCalculator } from '@/components/HyperbolicGeometry/HyperboloidAndKlein/ModelConversionCalculator';
const MinkowskiConnectionDemo = dynamic(() => import('@/components/HyperbolicGeometry/HyperboloidAndKlein/MinkowskiConnectionDemo').then(m => m.MinkowskiConnectionDemo), { ssr: false });

export default function HyperboloidAndKleinPage() {
  return (
    <HyperbolicGeometryPageLayout slug="hyperboloid-and-klein">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Beyond the Disk: 3D and Projective Models
        </h2>
        <p className="text-foreground/80 mb-4">
          Two more pictures of the same plane: a curved surface in 3D, where motions
          are the boosts of special relativity, and a disk where every geodesic is a
          straight chord.
        </p>
      </section>

      {/* Demo 1: Hyperboloid Model 3D */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Hyperboloid Surface
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag to orbit the hyperboloid. Each glowing line is a geodesic, and each
          one lies in a plane through the origin.
        </p>
        <HyperboloidModel3D />
        <DeepDive title="Beyond the Disk: 3D and Projective Models" accentColor="indigo">
          <p>
            The Poincare disk and upper half-plane are conformal models &mdash; they
            preserve angles but distort distances. Two other models offer complementary
            advantages. The <strong>hyperboloid model</strong> embeds the hyperbolic
            plane as a surface in 3D Minkowski space, making isometries manifest as
            Lorentz transformations. The <strong>Klein disk model</strong> (also called
            the Beltrami&ndash;Klein model) is a projective model: geodesics appear as
            straight chords of the disk, but angles are distorted.
          </p>
          <p>
            Together these models reveal the deep connection between hyperbolic
            geometry and special relativity. The hyperboloid x&sup2; + y&sup2; &minus;
            t&sup2; = &minus;1 is the locus of unit timelike vectors in Minkowski
            space, and a Lorentz boost &mdash; the relativistic change of
            reference frame &mdash; acts as a hyperbolic translation on this surface.
          </p>
        </DeepDive>
        <DeepDive title="The Hyperboloid Surface" accentColor="indigo">
          <p>
            The upper sheet of the two-sheeted hyperboloid x&sup2; + y&sup2; &minus;
            t&sup2; = &minus;1 carries the hyperbolic metric inherited from Minkowski
            space. Geodesics on this surface are the intersections of planes through the
            origin with the hyperboloid itself. Rotate the view to see how the surface
            curves away from the vertex at (0, 0, 1).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Klein Disk Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Klein Disk &harr; Poincare Disk
        </h2>
        <p className="text-foreground/80 mb-4">
          Click two points in the Klein disk (left) to draw a straight chord, and
          watch the matching arc appear in the Poincare disk (right).
        </p>
        <KleinDiskExplorer />
        <DeepDive title="Klein Disk &harr; Poincare Disk" accentColor="indigo">
          <p>
            In the Klein disk, geodesics are ordinary straight chords &mdash; no arcs
            needed. But this simplicity comes at a cost: angles are distorted. Click two
            points in the Klein disk (left) to draw a geodesic chord, and see the
            corresponding circular arc appear simultaneously in the Poincare disk
            (right).
          </p>
          <p>
            <strong>Key insight:</strong> The Klein model is projective (geodesics
            are straight lines) but not conformal (angles are distorted). The
            Poincare model is conformal (angles are preserved) but not projective
            (geodesics are curved arcs). No single model can be both.
          </p>
          <p>
            <strong>Klein disk model</strong> &mdash; A projective model where
            geodesics are straight chords, but angles are distorted; obtained by
            central projection from the hyperboloid
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Model Conversion Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Four-Model Conversion Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the point in the Poincare disk quadrant and watch its coordinates
          update in all four models at once.
        </p>
        <ModelConversionCalculator />
        <DeepDive title="Four-Model Conversion Calculator" accentColor="indigo">
          <p>
            All four models &mdash; Poincare disk, upper half-plane, Klein disk, and
            hyperboloid &mdash; describe the same hyperbolic plane. Drag the point in
            the Poincare disk quadrant and watch the corresponding coordinates update
            in real time across all four representations, together with the conversion
            formulas.
          </p>
          <p>
            <strong>Model equivalence</strong> &mdash; All four models (Poincare,
            half-plane, Klein, hyperboloid) describe the same geometry; conversion
            formulas are explicit algebraic maps
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Minkowski Connection */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Lorentz Boosts as Hyperbolic Translations
        </h2>
        <p className="text-foreground/80 mb-4">
          Move the rapidity slider to boost along the x-axis. The marked points flow
          along geodesics, but the surface itself never changes.
        </p>
        <MinkowskiConnectionDemo />
        <DeepDive title="Lorentz Boosts as Hyperbolic Translations" accentColor="indigo">
          <p>
            A Lorentz boost in special relativity is a hyperbolic rotation in Minkowski
            space. On the hyperboloid, this corresponds to a hyperbolic translation
            &mdash; points slide along the surface, but the surface itself is
            invariant. Use the rapidity slider to apply a boost along the x-axis and
            watch the marked points flow along geodesics.
          </p>
          <p>
            <strong>Physics connection:</strong> The rapidity parameter is the
            hyperbolic angle of the boost. Velocities add via the hyperbolic tangent
            of rapidities, giving the relativistic velocity addition formula
            directly from hyperbolic geometry.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The hyperboloid x&sup2; + y&sup2; &minus; t&sup2; = &minus;1 sits in Minkowski space.</li>
          <li>The Klein disk draws geodesics as straight chords but distorts angles.</li>
          <li>All four models describe the same geometry.</li>
          <li>Lorentz boosts are hyperbolic translations of the hyperboloid.</li>
        </ul>
      </section>
    </HyperbolicGeometryPageLayout>
  );
}
