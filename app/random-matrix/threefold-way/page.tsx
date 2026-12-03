'use client';

import React from 'react';
import { RandomMatrixPageLayout } from '@/components/RandomMatrix/RandomMatrixPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ThreeEnsembles } from '@/components/RandomMatrix/ThreefoldWay/ThreeEnsembles';
import { RepulsionExponent } from '@/components/RandomMatrix/ThreefoldWay/RepulsionExponent';
import { ExactTwoByTwo } from '@/components/RandomMatrix/ThreefoldWay/ExactTwoByTwo';
import { BetaDial } from '@/components/RandomMatrix/ThreefoldWay/BetaDial';

export default function ThreefoldWayPage() {
  return (
    <RandomMatrixPageLayout slug="threefold-way">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Three, and Only Three
        </h2>
        <p className="text-foreground/80">
          Eigenvalues repel, but how hard? There are exactly three answers,
          labelled β = 1, 2 and 4, and which one you get is decided by symmetry.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Three Curves
        </h2>
        <p className="text-foreground/80 mb-4">
          Sample each β in turn and watch which curve the histogram lands on.
          The data names the class it came from.
        </p>
        <ThreeEnsembles />
        <DeepDive title="Three, and Only Three" accentColor="cyan">
          <p>
            Eigenvalues push each other apart. The natural next question is: by how
            much? And the answer turns out not to be a matter of degree. There are{' '}
            <strong>exactly three classical ensembles</strong>, labelled by a single
            number β that takes the values 1, 2 and 4 and nothing else — no 1.5, no
            3, no continuum. The gap distribution near zero behaves like s<sup>β</sup>,
            so the three classes repel like s, like s² and like s⁴, and a spectrum
            tells you which one it belongs to.
          </p>
          <p>
            What decides the class is not the size of the matrix or the size of its
            entries. It is symmetry, and specifically what happens when you run time
            backwards. A quantum system with time-reversal symmetry and integer spin
            can always be written with a <strong>real symmetric</strong> Hamiltonian:
            that is β = 1. Break time-reversal symmetry — put the system in a
            magnetic field, say — and reality is no longer available, so the
            Hamiltonian is <strong>complex Hermitian</strong>: β = 2. Keep
            time-reversal symmetry but give the particles half-integer spin and the
            natural entries become <strong>quaternions</strong>: β = 4.
          </p>
          <p>
            This is Dyson&rsquo;s classification, written down in the early 1960s in
            a paper titled <em>The Threefold Way</em>. It says something stronger
            than &ldquo;here are three interesting ensembles&rdquo;. It says that
            once you demand that a family of Hamiltonians be closed under a symmetry
            group, these three are all there is.
          </p>
        </DeepDive>
        <DeepDive title="The Three Curves" accentColor="cyan">
          <p>
            Put the three spacing laws on one axis, together with the Poisson curve
            that describes points scattered independently with no repulsion at all,
            and the ordering is immediate. Poisson peaks at zero: for independent
            points, the most likely gap is no gap. The three ensembles all vanish at
            zero, and the higher β, the harder they vanish — the hump shifts right,
            from 0.798 at β = 1 to 0.886 at β = 2 to 0.940 at β = 4, and it narrows,
            from variance 0.273 to 0.178 to 0.104 against Poisson&rsquo;s 1.
          </p>
          <p>
            <strong>Try it:</strong> Sample each β in turn and watch the winning
            distance. At β = 1 the histogram lands on the β = 1 curve at a
            distance around 0.05 while the β = 2 curve sits at about 0.25; at β = 2
            the two swap. The data does not merely say &ldquo;something repels
            here&rdquo; — it names which of the three classes it came from.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Three Slopes on a Log Plot
        </h2>
        <p className="text-foreground/80 mb-4">
          On log axes each repulsion law is a straight line whose slope is β.
          Slide the fit window down to tiny gaps and read 1, 2 and 4.
        </p>
        <RepulsionExponent />
        <DeepDive title="Three Slopes on a Log Plot" accentColor="cyan">
          <p>
            The clean way to see an exponent is to take logarithms, because a power
            law becomes a straight line whose gradient is the power. Plot the three
            spacing densities on log axes, look at the small-gap end, and you get
            three lines of visibly different steepness.
          </p>
          <p>
            <strong>Try it:</strong> The gradients on screen are fitted by least
            squares to the curves as drawn, not hard-coded. Put the fit window at
            10<sup>−4</sup> ≤ s ≤ 10<sup>−3</sup> and they read 1.000, 2.000 and
            4.000. Slide it up to 0.1 ≤ s ≤ 1 and they sag to 0.74, 1.57 and 3.24
            — honest arithmetic, not a broken law: out there the exponential
            factor dominates and the density is no longer a pure power.
          </p>
          <p>
            The practical consequence is a very sharp suppression of near
            collisions. The chance that two adjacent levels sit closer than a tenth
            of the mean spacing is <strong>9.52% for independent points</strong>, but
            only <strong>0.78% at β = 1</strong>, <strong>0.107% at β = 2</strong> and{' '}
            <strong>0.0023% at β = 4</strong>. Going from β = 1 to β = 4 makes such a
            near-collision about 340 times rarer; against independent points it is
            rarer by a factor of about 4,000.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Where the Exponent Comes From
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through all four stages for each class. The number of conditions
          for a collision goes 2, 3, 5 and the exponent goes 1, 2, 4.
        </p>
        <ExactTwoByTwo />
        <DeepDive title="Where the Exponent Comes From" accentColor="cyan">
          <p>
            None of this needs to be taken on trust. For 2×2 matrices you can derive
            the whole thing by counting, and the counting is short. A degeneracy is
            a coincidence, and the question is how many things have to coincide.
            Real symmetric matrices need two, complex Hermitian ones three,
            quaternionic ones five — and each extra condition costs one more power
            of s.
          </p>
          <p>
            <strong>Try it:</strong> Step through all four stages for each class
            and watch the two numbers at the bottom move together: the
            codimension goes 2, 3, 5 and the exponent goes 1, 2, 4. The fitted
            exponent of P(gap &lt; s) beneath the histogram is measured from
            120,000 sampled matrices and comes out at the codimension, not at β.
            The exponent is one less because differentiating a power drops it by
            one.
          </p>
          <p>
            The pattern to hold on to is <strong>codimension = β + 1</strong>. The
            degeneracy conditions are one for the diagonal difference plus one for
            each real component of the off-diagonal entry, and it is that count of
            off-diagonal components — 1 for a real number, 2 for a complex one, 4
            for a quaternion — that <em>is</em> β. The three ensembles are three
            number systems, and the reason there are three is that the reals, the
            complexes and the quaternions are the only finite-dimensional
            associative division algebras over the reals — Frobenius&rsquo;s theorem.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Between the Three
        </h2>
        <p className="text-foreground/80 mb-4">
          Turn the dial to β = 3 and compare with the two nearest classical
          curves. The data sits between them, where no symmetry class lives.
        </p>
        <BetaDial />
        <DeepDive title="Between the Three" accentColor="cyan">
          <p>
            Once β is written down as a number rather than a symmetry, it is hard
            not to ask what happens at β = 3. For a long time the answer was that
            the question was meaningless: there is no third division algebra, so
            there is no matrix to write down. Then it turned out there is. A random
            tridiagonal matrix with normal entries on the diagonal and chi entries
            below it has exactly the eigenvalue density of the β-ensemble — and the
            chi distribution takes its degrees of freedom as a real number, not an
            integer.
          </p>
          <p>
            <strong>Try it:</strong> Set β = 3 and check the two nearest classical
            curves. The data is not close to either; it lies between them, exactly
            where the classification says nothing lives. The distribution is
            perfectly well defined — it simply is not the spacing law of any
            symmetry class.
          </p>
          <p>
            So there are two different statements tangled together, and it is worth
            keeping them apart. <strong>Mathematically</strong>, β is a continuous
            knob controlling how hard eigenvalues repel, and every positive value
            gives a genuine ensemble. <strong>Physically</strong>, only three values
            arise, because only three kinds of self-adjoint matrix are compatible
            with the way time reversal can act on a quantum system. The threefold
            way is a statement about physics that happens to be visible in a graph.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-cyan-50 to-sky-50 dark:from-cyan-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>One number, β = 1, 2 or 4, labels the class; small gaps vanish like s<sup>β</sup>.</li>
          <li>Time-reversal symmetry and spin decide which class a system is in.</li>
          <li>A collision needs β + 1 conditions at once, which sets the exponent.</li>
          <li>Other values of β exist mathematically but no symmetry class produces them.</li>
        </ul>
      </section>
    </RandomMatrixPageLayout>
  );
}
