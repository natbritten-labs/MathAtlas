'use client';

import dynamic from 'next/dynamic';
import { StringTheoryPageLayout } from '@/components/StringTheory/StringTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const QuinticExplorer = dynamic(() => import('@/components/StringTheory/CalabiYau/QuinticExplorer').then(m => m.QuinticExplorer), { ssr: false });
const CompactifiedSpacetime = dynamic(() => import('@/components/StringTheory/CalabiYau/CompactifiedSpacetime').then(m => m.CompactifiedSpacetime), { ssr: false });
const ModuliExplorer = dynamic(() => import('@/components/StringTheory/CalabiYau/ModuliExplorer').then(m => m.ModuliExplorer), { ssr: false });
const MirrorSymmetryDemo = dynamic(() => import('@/components/StringTheory/CalabiYau/MirrorSymmetryDemo').then(m => m.MirrorSymmetryDemo), { ssr: false });
import { GenerationsExplorer } from '@/components/StringTheory/CalabiYau/GenerationsExplorer';

export default function CalabiYauPage() {
  return (
    <StringTheoryPageLayout slug="calabi-yau">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Shape of the Hidden Dimensions
        </h2>
        <p className="text-foreground/80">
          If six dimensions are curled up, their shape matters: it decides which
          particles and forces we see. The leading candidates are
          Calabi&ndash;Yau manifolds.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          A Slice of the Quintic
        </h2>
        <p className="text-foreground/80 mb-4">
          Set n = 5 for the quintic slice and drag the projection angle to
          rotate it through 4D. Try n = 2 and n = 8, or turn on auto-rotate.
        </p>
        <QuinticExplorer />
        <DeepDive title="A Slice of the Quintic" accentColor="indigo">
          <p>
            Superstring theory demands ten dimensions, but we only see four. The
            other six must curl up into a space too small to detect — and not just
            any space. For the compactified theory to preserve some{' '}
            <strong>supersymmetry</strong>, the six hidden dimensions must form a{' '}
            <strong>Ricci-flat Kähler manifold</strong>. Eugenio Calabi conjectured
            in 1954 that such spaces exist in abundance; Shing-Tung Yau proved it
            in 1977, earning a Fields Medal. These <strong>Calabi–Yau
            manifolds</strong> are the leading candidates for the shape of the
            hidden dimensions — and their geometry dictates the particle physics
            we observe.
          </p>
          <p>
            The classic example is the <strong>quintic hypersurface</strong>: the
            set of points in the complex projective space CP⁴ satisfying a
            degree-five polynomial equation. It is a six-dimensional space that no
            one can picture directly — but a famous trick lets us see a genuine
            slice of it.
          </p>

          <p>
            Following Andrew Hanson&apos;s classic visualization, we plot the 2D
            cross-section <strong>z₁&#8319; + z₂&#8319; = 1</strong> in C², then
            project it from four real dimensions down to three. The surface is
            covered by n×n <strong>patches</strong>, indexed by a pair of phases
            (k₁, k₂) — each patch here gets its own color. The{' '}
            <strong>projection angle</strong> chooses how the 4D surface is
            rotated into your 3D view: as it sweeps, the shape appears to morph,
            but it is always the same object. Remember: this is a 2D cross-section
            of the 6D manifold, not the manifold itself.
          </p>
          <p>
            <strong>Try it:</strong> Set n = 5 for the quintic cross-section, then
            drag the projection angle by hand to rotate the surface through 4D.
            Lower n to 2 to see a much simpler surface, then step up to 8 and
            watch the patchwork bloom to 64 pieces. Turn on auto-rotate, sit
            back, and let it shimmer.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          A Calabi–Yau at Every Point
        </h2>
        <p className="text-foreground/80 mb-4">
          Start with the slider at zero, a plain lattice of dots, and push it
          right. Every point unfolds into its own tiny Calabi&ndash;Yau.
        </p>
        <CompactifiedSpacetime />
        <DeepDive title="A Calabi–Yau at Every Point" accentColor="indigo">
          <p>
            Compactification means that <strong>every point of our 4D
            spacetime</strong> carries an entire copy of the six hidden
            dimensions, curled up at roughly the <strong>Planck length</strong> —
            about 10⁻³⁵ meters. From any achievable distance the extra dimensions
            are utterly invisible: spacetime looks like a smooth grid of
            featureless points. Only at absurd magnification would each point
            resolve into its own tiny Calabi–Yau.
          </p>
          <p>
            <strong>Try it:</strong> Start with the slider at zero — just a
            lattice of dots. Slowly push it right and watch every point of
            spacetime unfold into a spinning Calabi–Yau shape. This is the
            central image of compactification: one hidden world at every point
            of ours.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Moduli: Shape Determines Physics
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the deformation ε and watch the couplings drift while χ stays
          fixed. Then change the degree n and watch the generation count jump.
          The readout is schematic.
        </p>
        <ModuliExplorer />
        <DeepDive title="Moduli: Shape Determines Physics" accentColor="indigo">
          <p>
            Here is why the choice of Calabi–Yau matters: the geometry of the
            hidden dimensions <strong>determines the low-energy physics</strong>.
            Vibration patterns of strings wrapped through the manifold become the
            particles and forces of our 4D world. Continuous deformations of the
            shape — called <strong>moduli</strong> — shift masses and coupling
            constants, while discrete topological data fixes coarser features
            like the number of particle generations, via |χ|/2 where χ is the{' '}
            <strong>Euler characteristic</strong>.
          </p>
          <p>
            <strong>Try it:</strong> Slide the deformation ε back and forth: the
            surface flexes and the couplings drift, but χ never budges — moduli
            are continuous, topology is not. Now change the degree n: that is a
            genuine change of topology, and the generation count jumps. Note
            the readout is schematic, and only n = 5 is the true Calabi–Yau
            case in this family.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Mirror Symmetry
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Swap mirror pair and compare the two shapes and their Hodge
          numbers. They look nothing alike, yet give strings identical physics.
        </p>
        <MirrorSymmetryDemo />
        <DeepDive title="Mirror Symmetry" accentColor="indigo">
          <p>
            One of string theory&apos;s strangest gifts to mathematics:{' '}
            <strong>mirror symmetry</strong>. Calabi–Yau manifolds come in pairs
            whose Hodge numbers are exchanged, (h¹¹, h²¹) ↔ (h²¹, h¹¹) — the
            quintic with (1, 101) is paired with a mirror partner carrying
            (101, 1). Geometrically the two are wildly different, yet strings
            cannot tell them apart: compactifying on either yields{' '}
            <strong>identical physics</strong>. Physicists used the easy side of
            the mirror to solve counting problems in geometry that had stumped
            mathematicians for a century.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hodge Numbers, χ, and Three Generations
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover each cell of the Hodge diamond to see what it counts, then
          switch to the 3-generation manifold and watch |χ|/2 land on three.
        </p>
        <GenerationsExplorer />
        <DeepDive title="Hodge Numbers, χ, and Three Generations" accentColor="indigo">
          <p>
            The <strong>Hodge diamond</strong> is the topological fingerprint of a
            Calabi–Yau threefold. Two entries do all the work: <strong>h¹¹</strong>{' '}
            counts ways to resize the manifold and <strong>h²¹</strong> counts ways
            to reshape it. Their difference gives the Euler characteristic,
            χ = 2(h¹¹ − h²¹), and in heterotic string theory the number of{' '}
            <strong>particle generations</strong> is |χ|/2. For the quintic,
            χ = 2(1 − 101) = −200, predicting 100 generations — nature has three.
            That mismatch launched a decades-long hunt for manifolds with χ = ±6.
          </p>
          <p>
            <strong>Try it:</strong> Hover every cell of the diamond — each
            number has a story, from the lone holomorphic 3-form at the corners
            to the zeros forced by the Calabi–Yau condition. Then switch to the
            3-generation manifold and watch |χ|/2 land exactly on three.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Supersymmetry requires the six hidden dimensions to form a Calabi&ndash;Yau manifold.</li>
          <li>The hidden shape sets the physics: moduli shift masses, topology fixes coarse features.</li>
          <li>Generations = |χ|/2; the quintic predicts 100, and nature has three.</li>
          <li>Mirror pairs swap their Hodge numbers yet give identical physics.</li>
        </ul>
      </section>
    </StringTheoryPageLayout>
  );
}
