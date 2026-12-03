'use client';

import { SymmetryPageLayout } from '@/components/Symmetry/SymmetryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PenroseKiteDartDemo } from '@/components/Symmetry/PenroseTilings/PenroseKiteDartDemo';
import { PenroseRhombDemo } from '@/components/Symmetry/PenroseTilings/PenroseRhombDemo';
import { PenroseDiffractionDemo } from '@/components/Symmetry/PenroseTilings/PenroseDiffractionDemo';

export default function PenroseTilingsPage() {
  return (
    <SymmetryPageLayout slug="penrose-tilings">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Penrose Tilings
        </h2>
        <p className="text-foreground/80">
          Penrose tiles cover the whole plane without gaps, yet the pattern never repeats. They
          carry a 5-fold symmetry that no repeating tiling can have.
        </p>
      </section>

      {/* Demo 1 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Kite & Dart Tiling
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Inflate to split each kite and dart into smaller kites and darts, and Reset to start
          over. Watch finer detail appear while the 5-fold symmetry stays.
        </p>
        <PenroseKiteDartDemo />
        <DeepDive title="Penrose Tilings" accentColor="cyan">
          <p>
            In the 1970s, Roger Penrose discovered sets of tiles that can tile the plane but only
            {' '}<strong>non-periodically</strong> -- the pattern never exactly repeats, no matter how
            far you extend it. These <strong>Penrose tilings</strong> exhibit 5-fold rotational symmetry,
            which is impossible in any periodic tiling. They are the mathematical precursor to the
            discovery of physical quasicrystals, which won Dan Shechtman the 2011 Nobel Prize in Chemistry.
          </p>
          <p>
            The golden ratio &phi; = (1 + &radic;5) / 2 pervades every aspect of Penrose tilings: the ratio
            of tile areas, the frequency of each tile type, and the inflation factor are all powers of &phi;.
          </p>
        </DeepDive>
        <DeepDive title="Kite & Dart Tiling" accentColor="cyan">
          <p>
            The Penrose P2 tiling uses two shapes: a <strong>kite</strong> and a <strong>dart</strong>,
            both derived from the golden triangle. Press the inflate button to subdivide each tile into
            smaller kites and darts according to Penrose&apos;s substitution rules. Each inflation reveals
            finer structure while preserving the overall 5-fold symmetry.
          </p>
          <p>
            <strong>Key insight:</strong> The ratio of kites to darts in any sufficiently large patch
            converges to the golden ratio &phi; &asymp; 1.618. This is because the leading eigenvector
            of the substitution matrix has component ratio &phi; (its leading eigenvalue is
            &phi;&sup2; = &phi; + 1), making the golden ratio an unavoidable feature of the
            tiling&apos;s combinatorial structure.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Rhombus Tiling
        </h2>
        <p className="text-foreground/80 mb-4">
          Use Inflate and Deflate to change the scale, and toggle the matching arcs. The arcs are
          the edge rules that stop these two rhombi from tiling periodically.
        </p>
        <PenroseRhombDemo />
        <DeepDive title="Rhombus Tiling" accentColor="cyan">
          <p>
            The Penrose P3 tiling uses two rhombi: a <strong>thick rhombus</strong> (72° acute angle) and
            a <strong>thin rhombus</strong> (36° acute angle). Matching rules, shown as colored arcs on the
            tile edges, force the non-periodic arrangement. Without matching rules, the same shapes can
            tile periodically -- the rules are what make the magic happen.
          </p>
          <p>
            <strong>Key insight:</strong> The matching rules are essential. Without them, the thick and
            thin rhombi can tile the plane periodically. The rules force local configurations that are
            globally incompatible with periodicity -- a subtle and beautiful interplay between local
            constraints and global structure.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Diffraction Pattern
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust the k-range and press Recompute to see the tiling&apos;s diffraction pattern. Look
          for sharp peaks with 10-fold symmetry, which no periodic crystal can produce.
        </p>
        <PenroseDiffractionDemo />
        <DeepDive title="Diffraction Pattern" accentColor="cyan">
          <p>
            The Fourier transform of a Penrose tiling&apos;s vertex set reveals sharp diffraction peaks
            with 10-fold rotational symmetry -- exactly what Shechtman observed in his groundbreaking 1982
            experiment with rapidly cooled aluminum-manganese alloys. This &quot;forbidden&quot; symmetry in
            a diffraction pattern was the first evidence that quasicrystals exist in nature.
          </p>
          <p>
            <strong>Key insight:</strong> Sharp Bragg peaks in a diffraction pattern imply long-range
            order, but not necessarily periodicity. Penrose tilings have &quot;quasiperiodic&quot; order:
            they can be generated by projecting a higher-dimensional periodic lattice (a 5D cubic lattice)
            onto 2D. The 10-fold symmetry of the diffraction pattern reflects the symmetry of this
            higher-dimensional lattice.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-cyan-50 to-teal-50 dark:from-cyan-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Aperiodic tilings exist</strong> -- Penrose tiles cover the plane but never exactly repeat
          </li>
          <li>
            <strong>The golden ratio is everywhere</strong> -- tile ratios, areas, and inflation factors involve &phi;
          </li>
          <li>
            <strong>Matching rules force aperiodicity</strong> -- without them, the same shapes tile periodically
          </li>
          <li>
            <strong>Quasicrystals</strong> -- Shechtman found Penrose-like order in a real alloy in 1982
          </li>
        </ul>
      </section>
    </SymmetryPageLayout>
  );
}
