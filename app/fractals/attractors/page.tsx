'use client';

import dynamic from 'next/dynamic';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const AttractorGallery = dynamic(() => import('@/components/Fractals/Attractors/AttractorGallery').then(m => m.AttractorGallery), { ssr: false });
import { Attractor2DGallery } from '@/components/Fractals/Attractors/Attractor2DGallery';

export default function AttractorsPage() {
  return (
    <FractalsPageLayout slug="attractors">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Strange Attractors: Order in Chaos
        </h2>
        <p className="text-foreground/80">
          A chaotic system never repeats itself, yet it keeps returning to the same shape. These
          shapes are strange attractors, and each one comes from a few simple equations.
        </p>
      </section>

      {/* 3D Attractor Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          3D Strange Attractors
        </h2>
        <p className="text-foreground/80 mb-6">
          Pick an attractor and watch a particle trace its path. Drag to rotate and scroll to
          zoom: the path loops forever without repeating or escaping.
        </p>
        <AttractorGallery />
        <DeepDive title="Strange Attractors: Order in Chaos" accentColor="teal">
          <p>
            A <strong>strange attractor</strong> is the geometric shape that a chaotic
            system traces out over time. Despite being unpredictable moment-to-moment,
            the system is drawn irresistibly to this fractal structure - never
            repeating, but never escaping.
          </p>
          <p>
            Each attractor shown here arises from just 3 simple equations. From these
            minimal rules emerge infinitely complex, beautiful structures - the
            fingerprints of chaos itself.
          </p>
          <p>
            These attractors arise from systems of three coupled differential equations.
            A particle following these equations traces out endlessly complex paths.
          </p>
        </DeepDive>
        <DeepDive title="What Makes Them Strange?" accentColor="teal">
          <p>
            <strong>Fractal Dimension:</strong> Strange attractors have non-integer dimensions.
            The Lorenz attractor has dimension ~2.06 - more than a surface but less than a solid.
          </p>
          <p>
            <strong>Sensitive Dependence:</strong> Nearby trajectories diverge exponentially.
            This is the butterfly effect - tiny differences lead to completely different paths.
          </p>
          <p>
            <strong>Dense Orbits:</strong> A typical trajectory comes arbitrarily close to every
            point on the attractor. The whole structure is that orbit&apos;s closure.
          </p>
        </DeepDive>
      </section>

      {/* 2D Attractor Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          2D Iterated Map Attractors
        </h2>
        <p className="text-foreground/80 mb-6">
          Choose a map, then nudge its parameters or randomize them. Each point jumps to a new
          position, and millions of jumps build up the density pattern.
        </p>
        <Attractor2DGallery />
        <DeepDive title="2D Iterated Map Attractors" accentColor="teal">
          <p>
            These attractors come from discrete maps rather than differential equations.
            Each point maps to a new position, creating intricate density patterns
            over millions of iterations.
          </p>
        </DeepDive>
        <DeepDive title="Notable Attractors" accentColor="teal">
          <p>
            <strong>Lorenz (1963):</strong> The butterfly that started chaos theory. Edward Lorenz
            discovered it while modeling weather convection. Its two wings represent two
            weather modes.
          </p>
          <p>
            <strong>Rössler (1976):</strong> Otto Rössler designed this as the simplest possible
            3D chaotic system. It has a single spiral that occasionally jumps to a higher loop.
          </p>
          <p>
            <strong>Clifford and De Jong Attractors:</strong> These 2D attractors use sine and
            cosine functions to create flowing, organic patterns. Every choice of parameters
            yields a unique artwork.
          </p>
        </DeepDive>
        <DeepDive title="Where Strange Attractors Appear" accentColor="teal">
          <p>
            <strong>Weather:</strong> Atmospheric dynamics exhibit strange attractors, explaining
            why long-term weather prediction is fundamentally limited.
          </p>
          <p>
            <strong>Heart Rhythms:</strong> The healthy heart shows chaotic variability. Too much
            regularity can actually indicate heart disease.
          </p>
          <p>
            <strong>Economics:</strong> Financial markets display chaotic behavior, with small
            events potentially triggering large market movements.
          </p>
          <p>
            <strong>Neural Activity:</strong> Brain dynamics may operate at the edge of chaos,
            balancing stability with the flexibility needed for thought.
          </p>
        </DeepDive>
      </section>
    </FractalsPageLayout>
  );
}
