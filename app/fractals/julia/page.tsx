'use client';

import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { JuliaExplorer } from '@/components/Fractals/Julia/JuliaExplorer';

export default function JuliaPage() {
  return (
    <FractalsPageLayout slug="julia">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          A Family of Infinite Fractals
        </h2>
        <p className="text-foreground/80">
          Same formula as the Mandelbrot set, z² + c, but now c stays fixed. Every choice of c
          gives its own fractal, and the Mandelbrot set is the map of them all.
        </p>
      </section>

      {/* Main Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Explore Julia Sets
        </h2>
        <p className="text-foreground/80 mb-6">
          Click on the mini Mandelbrot set to choose c and watch its Julia set appear. Click near
          the boundary for the most intricate shapes, or press &quot;Animate c&quot; to watch
          them morph.
        </p>
        <JuliaExplorer />
        <DeepDive title="A Family of Infinite Fractals" accentColor="teal">
          <p>
            While the Mandelbrot set is a single object, <strong>Julia sets</strong>
            are an infinite family of fractals - one for each point in the complex
            plane. Each Julia set uses the same formula z² + c, but with c held
            constant while varying the starting point z.
          </p>
          <p>
            Named after French mathematician Gaston Julia, these sets reveal a deep
            connection: the Mandelbrot set is essentially a &quot;map&quot; of all possible
            Julia sets, showing which parameter c produces connected vs. disconnected
            Julia sets.
          </p>
        </DeepDive>
        <DeepDive title="The Mandelbrot-Julia Connection" accentColor="teal">
          <p>
            <strong>c Inside Mandelbrot:</strong> When c is inside the Mandelbrot set, the Julia
            set is
            <strong> connected</strong> - a single piece. The region it
            encloses, boundary included, is the &quot;filled Julia set.&quot;
          </p>
          <p>
            <strong>c Outside Mandelbrot:</strong> When c is outside the Mandelbrot set, the Julia
            set is
            <strong> totally disconnected</strong> - a &quot;Cantor dust&quot; of
            infinitely many separate points.
          </p>
          <p>
            Points on the boundary of the Mandelbrot set produce the most
            intricate Julia sets - try clicking near the boundary to see!
          </p>
        </DeepDive>
        <DeepDive title="Famous Julia Sets" accentColor="teal">
          <p>
            <strong>Douady Rabbit:</strong> c ≈ -0.123 + 0.745i. Named for French mathematician
            Adrien Douady, it has three &quot;ears&quot; meeting at points.
          </p>
          <p>
            <strong>Dendrite:</strong> c = i. A tree-like branching structure with no interior -
            just an infinitely complex boundary.
          </p>
          <p>
            <strong>Siegel Disk:</strong> c on certain irrational rotation boundaries. Contains
            smooth disks where iteration is rotation.
          </p>
        </DeepDive>
        <DeepDive title="Before Computers" accentColor="teal">
          <p>
            Gaston Julia studied these sets in 1918 - decades before computers!
            He proved remarkable theorems about their structure without ever
            seeing their visual beauty.
          </p>
          <p>
            It wasn&apos;t until the 1970s-80s that computers allowed mathematicians
            to visualize Julia sets and discover the Mandelbrot set as their
            &quot;parameter space.&quot; Benoit Mandelbrot used IBM computers to generate
            the first images.
          </p>
        </DeepDive>
      </section>
    </FractalsPageLayout>
  );
}
