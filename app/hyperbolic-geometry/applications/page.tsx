'use client';

import { HyperbolicGeometryPageLayout } from '@/components/HyperbolicGeometry/HyperbolicGeometryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { HyperbolicNetworkEmbedding } from '@/components/HyperbolicGeometry/Applications/HyperbolicNetworkEmbedding';
import { NatureHyperbolicGallery } from '@/components/HyperbolicGeometry/Applications/NatureHyperbolicGallery';
import { HyperbolicVRFlythrough } from '@/components/HyperbolicGeometry/Applications/HyperbolicVRFlythrough';
import { RelativityBridge } from '@/components/HyperbolicGeometry/Applications/RelativityBridge';

export default function ApplicationsPage() {
  return (
    <HyperbolicGeometryPageLayout slug="applications">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Real-World Applications of Hyperbolic Geometry
        </h2>
        <p className="text-foreground/80 mb-4">
          Hyperbolic geometry turns up in network maps, coral reefs, and Einstein&apos;s
          relativity. Here are four places to see it at work.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hyperbolic Network Embedding
        </h2>
        <p className="text-foreground/80 mb-4">
          Compare the two layouts of the same tree. The hyperbolic one keeps every
          node visible; the Euclidean one crushes the leaves into a dense band.
        </p>
        <HyperbolicNetworkEmbedding />
        <DeepDive title="Real-World Applications of Hyperbolic Geometry" accentColor="indigo">
          <p>
            Far from a mathematical curiosity, hyperbolic geometry appears throughout
            science and technology. Hierarchical networks &mdash; the internet, social
            graphs, biological phylogenies &mdash; embed naturally in hyperbolic space
            because its exponential area growth matches exponential branching.
            Nature builds hyperbolic surfaces in coral reefs, lettuce leaves, and sea
            slugs. Einstein&apos;s special relativity uses the Klein model for
            velocity addition. And immersive VR flythroughs of tessellated H<sup>3</sup>{' '}
            turn abstract math into visceral experience.
          </p>
        </DeepDive>
        <DeepDive title="Hyperbolic Network Embedding" accentColor="indigo">
          <p>
            A binary tree of depth 4 is embedded in the Poincare disk using a radial
            layout where each deeper level is placed closer to the boundary. Edges
            are drawn as geodesic arcs. Compare with the Euclidean layout on the
            right, where the same tree becomes crowded and overlapping &mdash;
            hyperbolic space naturally has room for exponentially many nodes.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hyperbolic Geometry in Nature
        </h2>
        <p className="text-foreground/80 mb-4">
          Browse the cards for coral, leaves, and sea slugs, and look for the
          ruffled edge each one shares.
        </p>
        <NatureHyperbolicGallery />
        <DeepDive title="Hyperbolic Geometry in Nature" accentColor="indigo">
          <p>
            Organisms across the tree of life have independently discovered
            hyperbolic geometry. Coral reefs maximize surface area with ruffled
            forms, leaf edges curl into saddle shapes, and sea slugs sport elegant
            hyperbolic frills. Each card below describes an example and visualizes
            the characteristic ruffled edge.
          </p>
          <p>
            <strong>Nature&apos;s ruffles</strong> &mdash; Coral, lettuce, and sea
            slugs build hyperbolic surfaces to maximize surface area in limited
            volume
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hyperbolic VR Flythrough
        </h2>
        <p className="text-foreground/80 mb-4">
          Click the viewport, then fly with W/S, strafe with A/D, and drag the mouse
          to look around. The corridor ahead seems to go on forever.
        </p>
        <HyperbolicVRFlythrough />
        <DeepDive title="Hyperbolic VR Flythrough" accentColor="indigo">
          <p>
            Fly through a tessellated region of hyperbolic 3-space (H<sup>3</sup>)
            using WASD keys and mouse drag. A raymarching fragment shader traces
            geodesics through the hyperboloid model, rendering the cell structure in
            real time. The exponential volume growth of H<sup>3</sup> means the
            corridor ahead seems to stretch on forever.
          </p>
          <p>
            Adjust the speed slider to navigate faster or slower.
          </p>
          <p>
            <strong>Immersive exploration</strong> &mdash; Raymarching through
            H<sup>3</sup> reveals an infinite, self-similar corridor structure
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Relativity Bridge
        </h2>
        <p className="text-foreground/80 mb-4">
          Click inside the disk to set a first velocity, then click again for a
          second. However fast they are, their sum stays inside the disk, below the
          speed of light.
        </p>
        <RelativityBridge />
        <DeepDive title="The Relativity Bridge" accentColor="indigo">
          <p>
            Einstein&apos;s velocity addition formula is hyperbolic geometry in
            disguise. In the Klein disk model, a velocity v corresponds to a point
            at distance |v|/c from the center. Composing two velocities is a
            hyperbolic translation, and the result always stays inside the disk
            (|v| &lt; c). Rapidity &mdash; the hyperbolic angle &mdash; is additive,
            while velocity is not.
          </p>
          <p>
            <strong>Relativity</strong> &mdash; The Klein disk model is the
            velocity space of special relativity, with rapidity as the hyperbolic
            distance
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Hierarchies fit hyperbolic space because both grow exponentially.</li>
          <li>Coral, lettuce, and sea slugs ruffle to pack in more surface.</li>
          <li>In H<sup>3</sup>, the corridor ahead seems to go on forever.</li>
          <li>The Klein disk is the velocity space of special relativity.</li>
        </ul>
      </section>
    </HyperbolicGeometryPageLayout>
  );
}
