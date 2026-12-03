'use client';

import dynamic from 'next/dynamic';
import { HyperbolicGeometryPageLayout } from '@/components/HyperbolicGeometry/HyperbolicGeometryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const PseudosphereVisualizer = dynamic(() => import('@/components/HyperbolicGeometry/HyperbolicSurfaces/PseudosphereVisualizer').then(m => m.PseudosphereVisualizer), { ssr: false });
import { FundamentalPolygonGluer } from '@/components/HyperbolicGeometry/HyperbolicSurfaces/FundamentalPolygonGluer';
import { HyperbolicCrochetSim } from '@/components/HyperbolicGeometry/HyperbolicSurfaces/HyperbolicCrochetSim';
import { GaussBonnetHyperbolic } from '@/components/HyperbolicGeometry/HyperbolicSurfaces/GaussBonnetHyperbolic';

export default function HyperbolicSurfacesPage() {
  return (
    <HyperbolicGeometryPageLayout slug="hyperbolic-surfaces">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Physical Surfaces with Constant Negative Curvature
        </h2>
        <p className="text-foreground/80 mb-4">
          Hyperbolic geometry is something you can hold. It curves like a saddle at
          every point, and you can find it in a trumpet-shaped surface, a crocheted
          ruffle, or a lettuce leaf.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Pseudosphere Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag to rotate the pseudosphere (blue, K = &minus;1) and the sphere (red,
          K = +1). The trumpet widens exponentially, while the sphere closes in on
          itself.
        </p>
        <PseudosphereVisualizer />
        <DeepDive title="Physical Surfaces with Constant Negative Curvature" accentColor="indigo">
          <p>
            A surface has <em>constant negative Gaussian curvature</em> K = &minus;1 if,
            at every point, the surface curves in opposite directions &mdash; like a
            saddle or a Pringles chip. The pseudosphere, obtained by revolving a
            tractrix around its asymptote, is the most famous example: every square
            centimeter of it carries the same intrinsic curvature as the hyperbolic
            plane.
          </p>
          <p>
            These surfaces show that hyperbolic geometry is not merely abstract. You
            can hold it in your hands, crochet it with yarn, or find it ruffling the
            edges of lettuce leaves. This page explores the pseudosphere, the
            Gauss&ndash;Bonnet theorem on hyperbolic polygons, surface topology via
            fundamental polygon gluings, and the surprisingly practical art of
            hyperbolic crochet.
          </p>
        </DeepDive>
        <DeepDive title="Pseudosphere Visualizer" accentColor="indigo">
          <p>
            The pseudosphere is the surface of revolution of a tractrix. Unlike a
            sphere (K = +1), its Gaussian curvature is everywhere K = &minus;1. Drag
            to orbit and compare it side-by-side with a sphere. Both surfaces are
            colored by their curvature: the pseudosphere is uniformly blue (negative)
            while the sphere is uniformly red (positive).
          </p>
          <p>
            Notice how the
            pseudosphere&apos;s trumpet shape widens exponentially &mdash; a
            hallmark of negative curvature. The sphere, by contrast, closes in on
            itself.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Fundamental Polygon Gluer
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle each edge pair of the octagon to see which sides get glued. Glue
          them all and you get a two-holed torus.
        </p>
        <FundamentalPolygonGluer />
        <DeepDive title="Fundamental Polygon Gluer" accentColor="indigo">
          <p>
            A closed hyperbolic surface of genus g can be constructed by taking a
            regular 4g-gon in the Poincare disk and gluing opposite edges. For
            genus 2 this means a regular octagon. Toggle each edge pair to see how
            the identification works &mdash; the result is a two-holed torus carrying
            a hyperbolic metric.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hyperbolic Crochet Simulator
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the growth factor above 1.0 and watch the rings ruffle. The more
          stitches each row adds, the wilder the ruffles.
        </p>
        <HyperbolicCrochetSim />
        <DeepDive title="Hyperbolic Crochet Simulator" accentColor="indigo">
          <p>
            Mathematician Daina Taimina showed that hyperbolic surfaces can be
            physically constructed by crocheting with a constant growth ratio: every
            row has more stitches than the previous one. When the growth factor
            equals 1 the fabric is flat. Above 1 the excess material forces ruffles
            &mdash; the physical signature of negative curvature.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gauss&ndash;Bonnet on Hyperbolic Polygons
        </h2>
        <p className="text-foreground/80 mb-4">
          Click inside the disk to add polygon vertices. Watch the angle sum and area
          update: the area is always exactly what the angles fall short by.
        </p>
        <GaussBonnetHyperbolic />
        <DeepDive title="Gauss&ndash;Bonnet on Hyperbolic Polygons" accentColor="indigo">
          <p>
            The Gauss&ndash;Bonnet theorem states that for a hyperbolic polygon with
            n sides and interior angles &alpha;<sub>1</sub>, &hellip;,
            &alpha;<sub>n</sub>, the area equals &pi;(n &minus; 2) &minus;
            (&alpha;<sub>1</sub> + &hellip; + &alpha;<sub>n</sub>). Click inside the
            disk to create polygon vertices and watch the angle sum, area, and
            Gauss&ndash;Bonnet verification update in real time.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The pseudosphere has curvature K = &minus;1 at every point.</li>
          <li>Gluing opposite edges of a regular 4g-gon gives a genus-g surface.</li>
          <li>Crochet with a growth ratio above 1 and the fabric ruffles.</li>
          <li>A polygon&apos;s area is &pi;(n &minus; 2) minus its angle sum.</li>
        </ul>
      </section>
    </HyperbolicGeometryPageLayout>
  );
}
