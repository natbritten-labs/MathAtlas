'use client';

import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { EpicycleDrawingDemo } from '@/components/Fourier/Epicycles/EpicycleDrawingDemo';
import { DeepDive } from '@/components/shared/DeepDive';

export default function EpicyclesPage() {
  return (
    <FourierPageLayout slug="epicycles">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Magic of Rotating Circles
        </h2>
        <p className="text-foreground/80">
          Chain enough spinning circles together, tip to tail, and the last one can trace
          <em> any</em> closed curve you like, including one you draw yourself.
        </p>
      </section>

      {/* Main Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Draw Your Own Epicycles
        </h2>
        <p className="text-foreground/80 mb-6">
          Draw a closed shape on the canvas, or pick a preset, and watch the circles
          redraw it. Drag the Circles slider down to a handful, then back up, and see the
          detail come and go.
        </p>
        <EpicycleDrawingDemo initialPath="heart" />
        <DeepDive title="The Magic of Rotating Circles" accentColor="purple">
          <p>
            One of the most beautiful applications of Fourier analysis is the ability to
            recreate <em>any</em> closed curve using nothing but rotating circles. Each
            circle (or <strong>epicycle</strong>) rotates at a different frequency, and
            when you trace the tip of the final circle, the path draws your shape.
          </p>
          <p>
            This works because the complex Fourier series decomposes your drawing into
            circular motion: each term <code>c_n e^(inωt)</code> represents a circle
            rotating at frequency <code>n</code> with radius <code>|c_n|</code>.
          </p>
        </DeepDive>
        <DeepDive title="The Mathematics" accentColor="purple">
          <p>
            Given a closed path f(t) where t goes from 0 to 1, we compute the complex
            Fourier coefficients:
          </p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded p-4 font-mono text-sm overflow-x-auto">
            c<sub>n</sub> = ∫₀¹ f(t) e<sup>-2πint</sup> dt
          </div>
          <p>
            Each coefficient c<sub>n</sub> tells us about a circle rotating at frequency n:
          </p>
          <ul className="list-disc list-inside space-y-2">
            <li>
              <strong>|c<sub>n</sub>|</strong> (magnitude) = radius of the circle
            </li>
            <li>
              <strong>arg(c<sub>n</sub>)</strong> (phase) = initial angle
            </li>
            <li>
              <strong>n</strong> (frequency) = how fast the circle rotates
            </li>
          </ul>
        </DeepDive>
        <DeepDive title="Why Does This Work?" accentColor="purple">
          <p>
            The key insight is that circular motion is the most fundamental form of
            periodic motion. Any periodic function can be built from circular motions
            at different frequencies:
          </p>
          <p>
            <strong>Few Circles</strong>: Captures the general shape but misses fine
            details. Like a blurry photo.
          </p>
          <p>
            <strong>Many Circles</strong>: Captures sharp corners and fine details. More
            circles = higher resolution.
          </p>
        </DeepDive>
        <DeepDive title="Historical Connection" accentColor="purple">
          <p>
            The word &quot;epicycle&quot; comes from ancient astronomy. Greek astronomers like
            Ptolemy used epicycles (circles upon circles) to model planetary motion.
            While their geocentric model was wrong, the mathematics they developed is
            essentially the same as the complex Fourier series - any periodic motion
            can be decomposed into circular components!
          </p>
        </DeepDive>
      </section>
    </FourierPageLayout>
  );
}
