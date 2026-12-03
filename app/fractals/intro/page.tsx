'use client';

import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';

export default function IntroPage() {
  return (
    <FractalsPageLayout slug="intro">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          What Are Fractals?
        </h2>
        <p className="text-foreground/80">
          Fractals look similar at every scale: zoom in and you find copies of the whole, with
          detail that never runs out. Coastlines, ferns, and clouds are full of them.
        </p>
        <DeepDive title="What Are Fractals?" accentColor="teal">
          <p>
            <strong>Fractals</strong> are mathematical objects with a peculiar property:
            they look similar at every scale. Zoom in on a fractal, and you&apos;ll see
            patterns that resemble the whole - a property called <strong>self-similarity</strong>.
          </p>
          <p>
            Unlike smooth geometric shapes like circles and squares, fractals have
            infinitely complex boundaries. The closer you look, the more detail you
            see - detail that never stops, no matter how far you zoom.
          </p>
        </DeepDive>
        <DeepDive title="Self-Similarity in Nature" accentColor="teal">
          <p>
            <strong>Coastlines:</strong> Zoom into a coastline and you see smaller bays within bays
            within bays. The total length depends on your ruler size!
          </p>
          <p>
            <strong>Trees &amp; Ferns:</strong> A branch looks like a small tree. A fern
            frond&apos;s leaflet looks like a tiny fern. Nature uses fractal branching for
            efficiency.
          </p>
          <p>
            <strong>Clouds &amp; Mountains:</strong> Clouds have bumps on bumps on bumps. Mountain
            ranges contain smaller ranges. Fractal geometry captures their rough complexity.
          </p>
        </DeepDive>
        <DeepDive title="Fractal Dimension: Between the Lines" accentColor="teal">
          <p>
            A line is 1-dimensional. A plane is 2-dimensional. But what about the
            coastline of Britain? It&apos;s more than a line (it winds and curves) but
            less than a plane (it doesn&apos;t fill area). Its dimension is about 1.25.
          </p>
          <p>
            <strong>The Coastline Paradox.</strong> How long is the coast of Britain? It depends
            on your ruler:
          </p>
          <ul className="list-disc list-inside space-y-1 text-sm">
            <li>With a 100km ruler: ~2,800 km</li>
            <li>With a 50km ruler: ~3,400 km</li>
            <li>With a 1m ruler: tens of thousands of km</li>
            <li>As ruler → 0: length → infinity!</li>
          </ul>
          <p>
            This is why we need <strong>fractal dimension</strong> - it measures how
            the &quot;amount&quot; of a shape scales with zoom level. It can be any number,
            not just integers!
          </p>
        </DeepDive>
        <DeepDive title="The Connection to Chaos" accentColor="teal">
          <p>
            Fractals and chaos are deeply connected. Chaotic systems often produce
            fractal structures:
          </p>
          <p>
            <strong>Strange Attractors:</strong> The Lorenz attractor has fractal dimension ~2.06.
            Chaotic systems are drawn to these fractal shapes in their phase space.
          </p>
          <p>
            <strong>Fractal Basin Boundaries:</strong> The boundary between different behaviors
            is often fractal. This is why tiny changes can lead to completely different outcomes.
          </p>
        </DeepDive>
        <DeepDive title="What You'll Explore" accentColor="teal">
          <ul className="space-y-2">
            <li>
              <strong>Mandelbrot & Julia Sets</strong> - GPU-accelerated infinite zoom
              into mathematical beauty
            </li>
            <li>
              <strong>Lorenz Attractor</strong> - 3D visualization of the butterfly
              that started chaos theory
            </li>
            <li>
              <strong>Bifurcation Diagrams</strong> - Watch order descend into chaos
              as parameters change
            </li>
            <li>
              <strong>Cellular Automata</strong> - Simple rules creating lifelike
              complexity
            </li>
            <li>
              <strong>Classic Fractals</strong> - Sierpinski, Koch, and friends
            </li>
          </ul>
        </DeepDive>
      </section>

      {/* Key Concepts */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Concepts in This Module
        </h2>
        <div className="space-y-3">
          <div className="flex gap-3">
            <span className="text-emerald-500 font-bold">1.</span>
            <p className="text-foreground/80">
              <strong>Iteration</strong> - Simple rules applied repeatedly create
              infinite complexity
            </p>
          </div>
          <div className="flex gap-3">
            <span className="text-emerald-500 font-bold">2.</span>
            <p className="text-foreground/80">
              <strong>Self-similarity</strong> - Parts resemble the whole at
              different scales
            </p>
          </div>
          <div className="flex gap-3">
            <span className="text-emerald-500 font-bold">3.</span>
            <p className="text-foreground/80">
              <strong>Sensitive dependence</strong> - Tiny changes lead to vastly
              different outcomes
            </p>
          </div>
          <div className="flex gap-3">
            <span className="text-emerald-500 font-bold">4.</span>
            <p className="text-foreground/80">
              <strong>Emergence</strong> - Complex behavior arises from simple rules
            </p>
          </div>
        </div>
      </section>
    </FractalsPageLayout>
  );
}
