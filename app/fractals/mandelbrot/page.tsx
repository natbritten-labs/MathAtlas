'use client';

import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { MandelbrotExplorer } from '@/components/Fractals/Mandelbrot/MandelbrotExplorer';

export default function MandelbrotPage() {
  return (
    <FractalsPageLayout slug="mandelbrot">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Infinite Complexity from z² + c
        </h2>
        <p className="text-foreground/80">
          Square a number, add a constant, repeat. That one rule draws the Mandelbrot set, and its
          edge never runs out of detail, however far you zoom.
        </p>
      </section>

      {/* Main Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Explore the Mandelbrot Set
        </h2>
        <p className="text-foreground/80 mb-6">
          Drag to pan and scroll to zoom into the boundary, or use the &quot;Famous Locations&quot;
          buttons to jump to the best spots. Look for tiny copies of the whole set.
        </p>
        <MandelbrotExplorer />
        <DeepDive title="Infinite Complexity from z² + c" accentColor="teal">
          <p>
            The <strong>Mandelbrot set</strong> is perhaps the most famous mathematical
            object in the world. Despite being defined by the simplest possible iteration
            - just squaring and adding - it contains infinite complexity at every scale.
          </p>
          <p>
            Zoom in anywhere on the boundary, and you&apos;ll discover new patterns,
            spirals, and even tiny copies of the whole set nested infinitely deep.
          </p>
          <p>
            This GPU-accelerated explorer renders the Mandelbrot set in real-time.
          </p>
        </DeepDive>
        <DeepDive title="The Mathematics" accentColor="teal">
          <p>
            For each point <code>c</code> in the complex plane, we iterate:
          </p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded p-4 font-mono text-lg text-center">
            z<sub>n+1</sub> = z<sub>n</sub>² + c
          </div>
          <p>
            Starting with z<sub>0</sub> = 0. The Mandelbrot set is all points c
            where this sequence <strong>stays bounded</strong> (doesn&apos;t escape
            to infinity).
          </p>
          <p>
            <strong>Inside the Set (Black):</strong> Points where the iteration never escapes. The
            sequence stays bounded forever, oscillating or converging.
          </p>
          <p>
            <strong>Outside the Set (Colored):</strong> Points where the iteration escapes to
            infinity. Color indicates how quickly it escapes - smooth coloring creates the
            beautiful gradients.
          </p>
        </DeepDive>
        <DeepDive title="Self-Similarity and Mini Mandelbrots" accentColor="teal">
          <p>
            One of the most remarkable features is <strong>self-similarity</strong>.
            Zoom into the boundary and you&apos;ll find:
          </p>
          <ul className="list-disc list-inside space-y-2">
            <li>
              <strong>Mini Mandelbrots:</strong> Tiny copies of the entire set,
              connected by intricate filaments
            </li>
            <li>
              <strong>Spirals:</strong> Logarithmic spirals appearing everywhere
            </li>
            <li>
              <strong>Seahorses and Elephants:</strong> Named regions with
              distinctive patterns
            </li>
            <li>
              <strong>Infinite detail:</strong> No matter how deep you zoom, there&apos;s
              always more structure
            </li>
          </ul>
        </DeepDive>
        <DeepDive title="Why Is Such a Simple Formula So Complex?" accentColor="teal">
          <p>
            The Mandelbrot set lies at the boundary between order and chaos. Points
            just inside behave very differently from points just outside - this
            sensitive dependence creates the intricate boundary.
          </p>
          <p>
            The boundary has <strong>infinite length</strong> but encloses
            <strong> finite area</strong>. Its fractal dimension is exactly 2,
            meaning it&apos;s &quot;as complicated as possible&quot; while still being
            a 1D curve. This makes it a truly remarkable mathematical object.
          </p>
        </DeepDive>
      </section>
    </FractalsPageLayout>
  );
}
