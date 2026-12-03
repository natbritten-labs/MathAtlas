'use client';

import dynamic from 'next/dynamic';
import { StringTheoryPageLayout } from '@/components/StringTheory/StringTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { KKTower } from '@/components/StringTheory/ExtraDimensions/KKTower';

const GardenHoseZoom = dynamic(
  () => import('@/components/StringTheory/ExtraDimensions/GardenHoseZoom').then(m => m.GardenHoseZoom),
  { ssr: false },
);
const WindingModes = dynamic(
  () => import('@/components/StringTheory/ExtraDimensions/WindingModes').then(m => m.WindingModes),
  { ssr: false },
);
const DimensionCounter = dynamic(
  () => import('@/components/StringTheory/ExtraDimensions/DimensionCounter').then(m => m.DimensionCounter),
  { ssr: false },
);

export default function ExtraDimensionsPage() {
  return (
    <StringTheoryPageLayout slug="extra-dimensions">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          More Room Than Meets the Eye
        </h2>
        <p className="text-foreground/80">
          String theory needs ten dimensions, and we see four. The rest can hide
          if they are curled up small enough, like the thickness of a garden
          hose seen from far away.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Garden Hose
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the zoom slider, or hit Auto-zoom, and watch the line become a
          tube with an ant walking around it. The badge shows how many
          dimensions you&apos;d see.
        </p>
        <GardenHoseZoom />
        <DeepDive title="The Garden Hose" accentColor="indigo">
          <p>
            In the 1920s, Kaluza and Klein noticed something astonishing: gravity
            in five dimensions, with one dimension curled into a tiny circle,
            looks from the outside like gravity <em>plus electromagnetism</em> in
            four. String theory revives this <strong>Kaluza&ndash;Klein</strong>{' '}
            idea and then raises the stakes: quantum consistency doesn&apos;t just
            permit extra dimensions — it <strong>demands</strong> them. The
            bosonic string requires 26 spacetime dimensions; the superstring
            requires exactly 10.
          </p>

          <p>
            How could a whole dimension hide? Think of a <strong>garden
            hose</strong> seen from across a field: it looks like a
            one-dimensional line. Walk up close and the second dimension appears —
            an ant on the hose can walk <em>around</em> it, not just along it. A{' '}
            <strong>compactified</strong> dimension is exactly this: a tiny circle
            attached to every point of ordinary space, invisible to any probe too
            coarse to resolve it.
          </p>
          <p>
            <strong>Try it:</strong> Start zoomed out — the hose is a line. Drag
            the zoom slider (or hit Auto-zoom) and watch the circular dimension
            resolve, complete with an ant exploring it. The badge tracks what an
            observer at your distance would conclude about the hose&apos;s
            dimensionality.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Kaluza&ndash;Klein Tower
        </h2>
        <p className="text-foreground/80 mb-4">
          Shrink R and watch the tower of masses stretch upward. Step through
          mode numbers to see the wave wrap the circle n times.
        </p>
        <KKTower />
        <DeepDive title="The Kaluza&ndash;Klein Tower" accentColor="indigo">
          <p>
            A quantum field on a circle must come back to itself after one full
            trip, so its momentum around the circle is quantized: p = n/R. Seen
            from the large dimensions, each mode n behaves as an independent
            particle of mass <strong>m&#8345; = n/R</strong> — an evenly spaced
            ladder called the <strong>KK tower</strong>. A small radius pushes the
            whole tower to high mass, which is precisely why hidden dimensions
            stay hidden from low-energy experiments.
          </p>
          <p>
            <strong>Try it:</strong> Shrink R and watch the tower stretch —
            the n = 1 state becomes enormously heavy. Step through mode numbers
            to see the wave wrap the circle with n full wavelengths; n = 0 is
            the constant mode, the only one that survives at low energy.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Winding: What Only Strings Can Do
        </h2>
        <p className="text-foreground/80 mb-4">
          Step the winding number up and watch the string coil around the
          cylinder. Then slide R: winding mass and momentum mass trade places.
        </p>
        <WindingModes />
        <DeepDive title="Winding: What Only Strings Can Do" accentColor="indigo">
          <p>
            Point particles can circulate around a compact circle, but only a
            closed string can <strong>wrap</strong> it. The winding number w
            counts how many times the loop encircles the compact dimension, and
            the stretched string&apos;s tension contributes mass proportional to{' '}
            <strong>wR</strong>. Winding and momentum modes behave oppositely as R
            changes — a purely stringy fact that leads to T-duality, where physics
            at radius R equals physics at radius 1/R.
          </p>
          <p>
            <strong>Try it:</strong> Step the winding number up and watch the
            string coil around the cylinder. Then slide R: winding mass grows
            with R while momentum mass shrinks — the two bars in the readout
            trade places. Try w = 0 to see an ordinary unwrapped loop.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Ten Dimensions?
        </h2>
        <p className="text-foreground/80 mb-4">
          Shrink the compact size toward zero and the big grid looks unchanged.
          Toggle between circle and torus to add a second hidden direction.
        </p>
        <DimensionCounter />
        <DeepDive title="Why Ten Dimensions?" accentColor="indigo">
          <p>
            The dimension of spacetime is not a free choice in string theory.
            Quantizing the string in the wrong dimension breaks Lorentz symmetry —
            a quantum <strong>anomaly</strong> — and the cancellation works out
            only in <strong>26 dimensions</strong> for the bosonic string and{' '}
            <strong>10 for the superstring</strong>. So spacetime is modeled as a
            product: four large dimensions times a tiny six-dimensional compact
            space, R<sup>1,3</sup> &times; K&#8326;, with a copy of K&#8326; sitting
            at every point of the space we see.
          </p>
          <p>
            <strong>Try it:</strong> Shrink the compact size toward zero — the
            large-dimension grid looks completely unchanged, yet every point
            still carries its hidden space. Toggle between circle and torus to
            add a second curled direction; the real superstring curls up six.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A tiny circle at every point of space can hide a whole dimension.</li>
          <li>Momentum around the circle shows up as a tower of particles with mass n/R.</li>
          <li>Only strings can wind around a hidden circle, gaining mass that grows with R.</li>
          <li>Consistency fixes 26 dimensions for the bosonic string and 10 for the superstring.</li>
        </ul>
      </section>
    </StringTheoryPageLayout>
  );
}
