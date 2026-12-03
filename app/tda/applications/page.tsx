'use client';

import { TDAPageLayout } from '@/components/TDA/TDAPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';

export default function ApplicationsPage() {
  return (
    <TDAPageLayout slug="applications">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          TDA in the Real World
        </h2>
        <p className="text-foreground/80">
          Drug pockets in proteins, cell cycles in gene data, channels in porous crystals: shape
          matters across science. Open a drawer to see how persistent homology finds it.
        </p>
      </section>

      <section className="mb-12 space-y-4">
        <DeepDive title="TDA in the Real World" accentColor="cyan">
          <p>
            Topological Data Analysis has found applications across science, engineering, and
            medicine. The key insight is that <strong>shape matters</strong> — and TDA provides
            rigorous tools to quantify shape in high-dimensional data where our geometric
            intuition fails.
          </p>
          <p>
            This page explores how persistent homology is used in protein structure analysis,
            single-cell genomics, materials science, time series analysis, and image processing.
          </p>
        </DeepDive>
        <DeepDive title="Protein Structure Analysis" accentColor="cyan">
          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
            <h4 className="text-emerald-600 dark:text-emerald-400 font-medium mb-2">
              Detecting Binding Pockets and Cavities
            </h4>
            <p className="mb-4">
              Proteins fold into complex 3D structures with pockets and cavities that
              determine their function. Drug molecules bind to these pockets, so identifying
              and characterizing them is crucial for drug design.
            </p>
            <ul className="text-sm text-muted-foreground space-y-2 list-disc ml-4">
              <li>Build alpha complex from atom coordinates</li>
              <li>Compute H₂ (voids) to find enclosed cavities</li>
              <li>Persistence indicates cavity size and stability</li>
              <li>Compare cavities across protein conformations</li>
            </ul>
          </div>
          <p>
            TDA has been used to predict protein-ligand binding sites, classify protein
            families, and analyze conformational changes. The key advantage is that
            topological features are robust to small deformations and don&apos;t require
            manual feature engineering.
          </p>
        </DeepDive>
        <DeepDive title="Single-Cell RNA Sequencing" accentColor="cyan">
          <div className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-lg p-6">
            <h4 className="text-violet-600 dark:text-violet-400 font-medium mb-2">
              Understanding Cell Populations
            </h4>
            <p className="mb-4">
              scRNA-seq data lives in ~20,000-dimensional gene expression space. Each cell
              is a point in this space, and cells cluster by type. But cell types often form
              continuous trajectories (differentiation) rather than discrete clusters.
            </p>
            <ul className="text-sm text-muted-foreground space-y-2 list-disc ml-4">
              <li>H₀ reveals distinct cell populations</li>
              <li>H₁ detects circular differentiation paths (e.g., cell cycle)</li>
              <li>Mapper algorithm visualizes branching trajectories</li>
              <li>Robust to dropout noise in sparse scRNA-seq data</li>
            </ul>
          </div>
          <p>
            Tools like <strong>Mapper</strong> and persistent homology have revealed
            unexpected structure in cell populations, including circular paths corresponding
            to cell cycle and branching differentiation trajectories.
          </p>
        </DeepDive>
        <DeepDive title="Materials Science" accentColor="cyan">
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
            <h4 className="text-amber-600 dark:text-amber-400 font-medium mb-2">
              Porous Materials and Zeolites
            </h4>
            <p className="mb-4">
              Porous materials like zeolites have complex internal structure with channels
              and cavities. The size and connectivity of these pores determine the
              material&apos;s properties (filtration, catalysis, gas storage).
            </p>
            <ul className="text-sm text-muted-foreground space-y-2 list-disc ml-4">
              <li>H₁ detects channels through the material</li>
              <li>H₂ detects enclosed cavities</li>
              <li>Persistence measures pore size distribution</li>
              <li>Compare materials by topological fingerprints</li>
            </ul>
          </div>
          <p>
            TDA has been used to screen millions of hypothetical materials, predict
            properties like gas adsorption capacity, and classify crystal structures.
          </p>
        </DeepDive>
        <DeepDive title="Time Series Analysis" accentColor="cyan">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg p-6">
            <h4 className="text-blue-600 dark:text-blue-400 font-medium mb-2">
              Takens Embedding and Recurrence
            </h4>
            <p className="mb-4">
              A 1D time series can be embedded into higher dimensions using delay coordinates:
              x(t) → (x(t), x(t+τ), x(t+2τ), ...). This <strong>Takens embedding</strong>
              reconstructs the attractor geometry, which TDA can then analyze.
            </p>
            <ul className="text-sm text-muted-foreground space-y-2 list-disc ml-4">
              <li>H₁ detects periodic/quasi-periodic behavior (loops)</li>
              <li>Chaotic attractors have rich topological structure</li>
              <li>Persistence landscapes enable statistical tests</li>
              <li>Applications: financial data, EEG, climate, sensor data</li>
            </ul>
          </div>
          <p>
            TDA on time series has been used for anomaly detection in manufacturing,
            classifying cardiac arrhythmias, and predicting financial crashes.
          </p>
        </DeepDive>
        <DeepDive title="Image Analysis" accentColor="cyan">
          <div className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
            <h4 className="text-rose-600 dark:text-rose-400 font-medium mb-2">
              Texture and Shape Features
            </h4>
            <p className="mb-4">
              Images can be viewed as functions (pixel intensity) on a grid, and TDA can
              extract topological features from the sublevel sets. These features capture
              texture and shape information not easily accessible to standard methods.
            </p>
            <ul className="text-sm text-muted-foreground space-y-2 list-disc ml-4">
              <li>Sublevel set filtration on grayscale images</li>
              <li>H₀ counts connected bright/dark regions</li>
              <li>H₁ detects holes in regions (texture)</li>
              <li>Cubical complexes for efficient computation</li>
            </ul>
          </div>
          <p>
            Applications include tumor detection in medical imaging, texture classification,
            and shape analysis in computer vision.
          </p>
        </DeepDive>
        <DeepDive title="TDA + Machine Learning" accentColor="cyan">
          <p>
            Persistent homology produces a persistence diagram, but how do you feed this
            into a machine learning pipeline? Several approaches have been developed:
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-module font-medium mb-2">
                Persistence Landscapes
              </h4>
              <p className="text-sm text-muted-foreground">
                Convert diagram to a sequence of functions that can be averaged, compared
                with L² distance, and used as features.
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-purple-600 dark:text-purple-400 font-medium mb-2">
                Persistence Images
              </h4>
              <p className="text-sm text-muted-foreground">
                Discretize the diagram as a weighted sum of Gaussians, producing a
                fixed-size vector suitable for any ML model.
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-pink-600 dark:text-pink-400 font-medium mb-2">
                PersLay / Deep Learning
              </h4>
              <p className="text-sm text-muted-foreground">
                Neural network layers that operate directly on persistence diagrams,
                learning task-specific representations.
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-amber-600 dark:text-amber-400 font-medium mb-2">
                Kernel Methods
              </h4>
              <p className="text-sm text-muted-foreground">
                Define kernels (similarity functions) between persistence diagrams
                for use with SVMs and kernel regression.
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
          <li><strong>Protein analysis</strong> — detect binding pockets and cavities (H₂)</li>
          <li><strong>Single-cell genomics</strong> — find cell trajectories and cycles</li>
          <li><strong>Time series</strong> — Takens embedding + TDA for dynamics</li>
          <li><strong>ML integration</strong> — landscapes, images, kernels, deep learning</li>
        </ul>
      </section>
    </TDAPageLayout>
  );
}
