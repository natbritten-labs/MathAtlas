'use client';

import { TDAPageLayout } from '@/components/TDA/TDAPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { BarcodeGenerator } from '@/components/TDA/Barcodes/BarcodeGenerator';
import { PersistenceDiagramPlot } from '@/components/TDA/Barcodes/PersistenceDiagramPlot';

export default function BarcodesDiagramsPage() {
  return (
    <TDAPageLayout slug="barcodes-diagrams">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Visualizing Persistence
        </h2>
        <p className="text-foreground/80">
          Persistent homology produces a list of birth-death pairs. Two pictures make that list
          readable at a glance: <strong>barcodes</strong> and <strong>persistence
          diagrams</strong>, the topological fingerprint of a dataset.
        </p>
      </section>

      {/* Demo: Barcode */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Persistence Barcode
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a shape and read its bars: each runs from a feature&apos;s birth to its death. Long
          bars are real features, short bars are noise, and bars that reach the right edge never
          die. Filter by H₀ or H₁ to compare.
        </p>
        <BarcodeGenerator />
        <DeepDive title="Visualizing Persistence" accentColor="cyan">
          <p>
            The output of persistent homology is a collection of birth-death pairs. Two
            standard visualizations make this data interpretable: <strong>barcodes</strong> and
            <strong>persistence diagrams</strong>. Both encode the same information but
            highlight different aspects.
          </p>
          <p>
            These visualizations are the &quot;fingerprint&quot; of a dataset&apos;s topology — they capture
            the multi-scale structure in a way that can be compared, analyzed, and even used
            as features for machine learning.
          </p>
        </DeepDive>
      </section>

      {/* Demo: Persistence Diagram */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Persistence Diagram
        </h2>
        <p className="text-foreground/80 mb-4">
          The same features as points (birth, death). Look at how far each point sits above the
          diagonal: points hugging it are noise, and points far above it are significant.
        </p>
        <PersistenceDiagramPlot />
        <DeepDive title="Barcodes vs Diagrams" accentColor="cyan">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-module font-medium mb-2">
                Barcodes
              </h4>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc ml-4">
                <li>Easy to see at which scale features exist</li>
                <li>Natural for time-series/filtration view</li>
                <li>Length directly shows persistence</li>
                <li>Can get cluttered with many features</li>
              </ul>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-purple-600 dark:text-purple-400 font-medium mb-2">
                Diagrams
              </h4>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc ml-4">
                <li>Compact representation for many features</li>
                <li>Easy to see persistence (distance from diagonal)</li>
                <li>Natural for stability theorems</li>
                <li>Can define distances between diagrams</li>
              </ul>
            </div>
          </div>
        </DeepDive>
        <DeepDive title="The Diagonal and Noise" accentColor="cyan">
          <p>
            Each point (b, d) represents a feature born at time b and dying at time d.
            Points near the diagonal have low persistence (noise); points far from the diagonal
            are significant. The diagonal line is birth = death (features that exist for zero time).
          </p>
          <p>
            In the persistence diagram, the diagonal line d = b represents features with
            zero persistence — they&apos;re born and immediately die. While no actual features
            lie exactly on the diagonal, points <em>near</em> the diagonal have very short
            lifespans and are typically considered noise.
          </p>
          <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm">
            <div className="text-amber-400">
              persistence = d - b = vertical distance from diagonal
            </div>
          </div>
          <p>
            The <strong>persistence threshold</strong> is a common way to filter noise:
            only keep features with persistence above some threshold. Features above the
            threshold are considered &quot;topological signal&quot;; those below are noise from
            sampling or measurement error.
          </p>
        </DeepDive>
        <DeepDive title="Stability Theorem" accentColor="cyan">
          <p>
            One of the most important properties of persistent homology is <strong>stability</strong>:
            small changes in the input lead to small changes in the output. Formally, if two
            functions f and g differ by at most ε, their persistence diagrams differ by at most ε
            in the bottleneck distance.
          </p>
          <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm">
            <div className="text-cyan-400">
              d<sub>B</sub>(Dgm(f), Dgm(g)) ≤ ||f - g||<sub>∞</sub>
            </div>
            <div className="text-gray-500 text-xs mt-2">
              Bottleneck distance ≤ L∞ distance between functions
            </div>
          </div>
          <p>
            This means persistent homology is robust to noise and sampling variations —
            critical for real-world data analysis applications.
          </p>
        </DeepDive>
        <DeepDive title="Comparing Diagrams" accentColor="cyan">
          <p>
            To compare two persistence diagrams, we need a notion of distance. The two
            standard choices are:
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-module font-medium mb-2">
                Bottleneck Distance (d<sub>B</sub>)
              </h4>
              <p className="text-sm text-muted-foreground">
                Find the best matching between points in the two diagrams (points can also
                match to the diagonal). The bottleneck distance is the maximum distance
                between matched points.
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-purple-600 dark:text-purple-400 font-medium mb-2">
                Wasserstein Distance (W<sub>p</sub>)
              </h4>
              <p className="text-sm text-muted-foreground">
                Like bottleneck, but uses the p-th power of distances summed over all
                matched pairs. More sensitive to overall distribution of features.
              </p>
            </div>
          </div>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-cyan-50 to-teal-50 dark:from-cyan-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Barcodes</strong> — horizontal bars showing [birth, death] intervals</li>
          <li><strong>Persistence diagrams</strong> — (birth, death) points; distance from diagonal = persistence</li>
          <li><strong>Stability theorem</strong> — small input changes → small diagram changes</li>
          <li><strong>Bottleneck/Wasserstein</strong> — distances between diagrams</li>
        </ul>
      </section>
    </TDAPageLayout>
  );
}
