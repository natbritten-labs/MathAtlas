'use client';

import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PersistentHomologyPipeline } from '@/components/AlgebraicTopology/Applications/PersistentHomologyPipeline';
import { TopologicalFeatureDetector } from '@/components/AlgebraicTopology/Applications/TopologicalFeatureDetector';
import { AlgebraicTopologyTimeline } from '@/components/AlgebraicTopology/Applications/AlgebraicTopologyTimeline';

export default function ApplicationsPage() {
  return (
    <AlgebraicTopologyPageLayout slug="applications">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          From Pure Theory to Real-World Impact
        </h2>
        <p className="text-foreground/80">
          The algebra that classifies surfaces now finds the shape of data. Sweep a scale across
          point clouds and images to see which holes last, then trace the field from Euler to
          today.
        </p>
      </section>

      {/* Demo 1: Persistent Homology Pipeline */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Persistent Homology Pipeline
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a point cloud, then drag the &epsilon; slider or press Sweep &epsilon; to grow
          balls around the points and build the complex. Long bars in the barcode are real
          features; short bars are noise.
        </p>
        <PersistentHomologyPipeline />
        <DeepDive title="Persistent Homology Pipeline" accentColor="rose">
          <p>
            Algebraic topology has escaped the ivory tower. <strong>Persistent
            homology</strong> applies the machinery of chain complexes and boundary operators
            to real-world data &mdash; detecting clusters, loops, and voids in point clouds,
            images, and sensor networks. The same algebra that classifies surfaces now
            classifies the shape of data.
          </p>
          <p>
            This lesson shows the full pipeline from data to topological invariants, then
            steps back to survey the grand arc of algebraic topology from Euler to the present.
          </p>
          <p>
            Watch the complete pipeline: start with a point cloud, grow balls around each
            point (controlled by &epsilon;), build the Vietoris-Rips complex, and track which
            topological features (components, loops) persist across scales. Long bars in the
            barcode represent genuine features; short bars are noise.
          </p>
          <p>
            <strong>Key insight:</strong> Persistent homology turns a continuous parameter
            (&epsilon;) into a discrete algebraic summary (the barcode). Features that
            persist over a wide range of &epsilon; are topologically significant &mdash;
            this is the stability theorem in action.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Topological Feature Detector */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Topological Feature Detection in Images
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick an image and drag the threshold slider through the gray levels. Watch holes
          appear and vanish: the letter &ldquo;A&rdquo; has one, &ldquo;B&rdquo; has two.
        </p>
        <TopologicalFeatureDetector />
        <DeepDive title="Topological Feature Detection in Images" accentColor="rose">
          <p>
            Apply sublevel set filtration to images. As the threshold sweeps through gray
            levels, topological features appear and disappear. The letter &ldquo;A&rdquo; has
            one hole (H₁ = 1); &ldquo;B&rdquo; has two (H₁ = 2). Topology detects
            these features regardless of font, size, or distortion.
          </p>
          <p>
            <strong>Key insight:</strong> Topology provides features that are invariant
            under continuous deformation. This makes topological descriptors robust to
            noise, rotation, and scaling &mdash; unlike pixel-based features.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Timeline */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Grand Arc: Euler to TDA
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any milestone to read its story, from Euler&apos;s bridges to Perelman&apos;s
          proof.
        </p>
        <AlgebraicTopologyTimeline />
        <DeepDive title="The Grand Arc: Euler to TDA" accentColor="rose">
          <p>
            From Euler&apos;s bridges to Perelman&apos;s proof, algebraic topology has grown
            from a geometric curiosity into one of mathematics&apos; most powerful frameworks.
          </p>
          <p>
            <strong>Key insight:</strong> Emmy Noether&apos;s 1925 insight &mdash; that
            homology should be understood as <em>groups</em>, not just numbers &mdash;
            transformed the entire field. Every concept in this module flows from that
            algebraic perspective.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Persistent homology tracks features across scales: long bars are signal, short bars noise.</li>
          <li>Topological data analysis applies these tools to point clouds, images, and sensor networks.</li>
          <li>Stability: small changes in the data make only small changes in the barcode.</li>
          <li>From Euler&apos;s bridges to machine learning, the field keeps finding new uses.</li>
        </ul>
      </section>
    </AlgebraicTopologyPageLayout>
  );
}
