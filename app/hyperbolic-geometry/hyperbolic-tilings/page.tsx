'use client';

import { HyperbolicGeometryPageLayout } from '@/components/HyperbolicGeometry/HyperbolicGeometryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { RegularTilingGenerator } from '@/components/HyperbolicGeometry/HyperbolicTilings/RegularTilingGenerator';
import { TilingDualityExplorer } from '@/components/HyperbolicGeometry/HyperbolicTilings/TilingDualityExplorer';
import { FundamentalDomainBuilder } from '@/components/HyperbolicGeometry/HyperbolicTilings/FundamentalDomainBuilder';
import { AnimatedTilingMorphing } from '@/components/HyperbolicGeometry/HyperbolicTilings/AnimatedTilingMorphing';

export default function HyperbolicTilingsPage() {
  return (
    <HyperbolicGeometryPageLayout slug="hyperbolic-tilings">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Infinite Patterns in Finite Space
        </h2>
        <p className="text-foreground/80 mb-4">
          A flat floor can be tiled by regular shapes in only three ways. The
          hyperbolic plane allows infinitely many, each packing endless tiles into a
          single disk.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Regular Tiling Generator
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide p and q to rebuild the tiling live, from the gentle {'{'}5,4{'}'} to
          the dense {'{'}12,3{'}'}. Switch color modes to see reflection depth,
          alternating faces, or a rainbow.
        </p>
        <RegularTilingGenerator />
        <DeepDive title="Infinite Patterns in Finite Space" accentColor="indigo">
          <p>
            A regular tiling {'{'}p,q{'}'} fills a surface with regular p-gons, q meeting
            at every vertex. In Euclidean geometry only three work: triangles, squares,
            and hexagons. Hyperbolic geometry shatters that limitation &mdash; infinitely
            many {'{'}p,q{'}'} tilings exist whenever 1/p + 1/q &lt; 1/2. These tilings
            pack an infinite number of tiles into the Poincare disk, shrinking toward the
            boundary in a mesmerizing fractal cascade.
          </p>
        </DeepDive>
        <DeepDive title="Regular Tiling Generator" accentColor="indigo">
          <p>
            A GPU-accelerated renderer for arbitrary {'{'}p,q{'}'} hyperbolic tilings.
            The fragment shader iteratively reflects each pixel into the fundamental
            domain of the tiling, coloring by reflection count. Adjust p and q to explore
            the full landscape of regular tilings &mdash; from the gentle {'{'}5,4{'}'} to
            the wildly dense {'{'}12,3{'}'}.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Tiling Duality Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle between the original tiling, its dual, or both overlaid. Joining the
          centers of neighboring tiles turns {'{'}p,q{'}'} into {'{'}q,p{'}'}.
        </p>
        <TilingDualityExplorer />
        <DeepDive title="Tiling Duality Explorer" accentColor="indigo">
          <p>
            Every tiling {'{'}p,q{'}'} has a dual tiling {'{'}q,p{'}'}, formed by
            connecting the centers of adjacent tiles. The dual of a pentagon tiling with
            four at each vertex is a square tiling with five at each vertex. Toggle
            between the original, the dual, or both overlaid to see this beautiful
            correspondence.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Fundamental Domain Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a color and paint inside the triangle, then watch reflections copy
          your design across the whole disk. Use Clear to start over.
        </p>
        <FundamentalDomainBuilder />
        <DeepDive title="Fundamental Domain Builder" accentColor="indigo">
          <p>
            Every tile in a regular tiling is a copy of a single <em>fundamental
            domain</em> &mdash; a triangle with angles &pi;/p, &pi;/q, and &pi;/2. Paint
            a design inside this triangle, and watch hyperbolic reflections propagate it
            across the entire disk, creating your own Escher-style tessellation.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Animated Tiling Morphing
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a morph mode and press Morph. Watch {'{'}4,5{'}'} melt into its dual
          {' '}{'{'}5,4{'}'}, or a flat {'{'}4,4{'}'} tiling turn hyperbolic as q passes 4.
        </p>
        <AnimatedTilingMorphing />
        <DeepDive title="Animated Tiling Morphing" accentColor="indigo">
          <p>
            What happens between two tilings? By smoothly interpolating the Schlafli
            parameters, the tiling continuously deforms. Watch {'{'}4,5{'}'} morph into
            its dual {'{'}5,4{'}'}, or see a near-Euclidean {'{'}4,4{'}'} tiling cross
            over into hyperbolic territory as q increases past 4.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Hyperbolic geometry has infinitely many regular tilings; flat geometry has three.</li>
          <li>{'{'}p,q{'}'} means p-gons with q meeting at each vertex.</li>
          <li>Every tiling {'{'}p,q{'}'} has a dual {'{'}q,p{'}'}.</li>
          <li>One triangle, reflected over and over, builds the whole tiling.</li>
        </ul>
      </section>
    </HyperbolicGeometryPageLayout>
  );
}
