'use client';

import React from 'react';
import Link from 'next/link';
import { RandomMatrixPageLayout } from '@/components/RandomMatrix/RandomMatrixPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { TooHardToSolve } from '@/components/RandomMatrix/WignersNuclei/TooHardToSolve';
import { ResonanceLadder } from '@/components/RandomMatrix/WignersNuclei/ResonanceLadder';
import { SpacingsMatchTheory } from '@/components/RandomMatrix/WignersNuclei/SpacingsMatchTheory';
import { WhyRandomWorks } from '@/components/RandomMatrix/WignersNuclei/WhyRandomWorks';

export default function WignersNucleiPage() {
  return (
    <RandomMatrixPageLayout slug="wigners-nuclei">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          A Problem Nobody Could Solve
        </h2>
        <p className="text-foreground/80">
          In the 1950s nobody could compute the energy levels of a heavy
          nucleus. Eugene Wigner replaced the unknown physics with a random
          matrix &mdash; and it predicted the pattern of the levels.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          How Hopeless, Exactly
        </h2>
        <p className="text-foreground/80 mb-4">
          Start with N = 20 states and A = 8 nucleons, then walk the sliders up
          and watch the cost of solving the nucleus directly run past the age of
          the universe.
        </p>
        <TooHardToSolve />
        <DeepDive title="A Problem Nobody Could Solve" accentColor="cyan">
          <p>
            In the 1950s, physicists could fire slow neutrons at a heavy nucleus and
            measure, one by one, the energies at which it absorbed them. Each of
            those <strong>resonances</strong> is an excited state of a nucleus with
            a couple of hundred nucleons in it, and the experiments produced them by
            the dozen — long, precise lists of numbers that theory could not touch.
          </p>
          <p>
            The reason theory could not touch them is worth being blunt about.
            Predicting a resonance energy means finding an eigenvalue of the
            nucleus&rsquo;s Hamiltonian, and that Hamiltonian is a matrix on a space
            whose dimension counts the ways two hundred fermions can be arranged
            among their available states. That number is astronomical. Worse, even
            with unlimited computing you would still need the matrix entries, and
            the force between nucleons was — and to a useful precision still is —
            not known well enough to write them down.
          </p>
          <p>
            Wigner&rsquo;s response was to stop. Not to approximate the Hamiltonian
            better, but to give up on it entirely and ask a different question:{' '}
            <strong>if I knew nothing about this matrix except its symmetry, what
            could I still predict?</strong>
          </p>
        </DeepDive>
        <DeepDive title="How Hopeless, Exactly" accentColor="cyan">
          <p>
            It is worth getting a feel for the size of the thing, because the usual
            word — &ldquo;intractable&rdquo; — undersells it. Put A nucleons into N
            available single-particle states. They are fermions, so no two share a
            state, and the number of arrangements is the binomial coefficient
            C(N, A). Sixteen particles among forty-four states already gives about
            4×10<sup>11</sup> states; twenty-four among sixty gives 3.6×10<sup>16</sup>.
          </p>
          <p>
            <strong>Try it:</strong> Start with a small shell — say N = 20 and
            A = 8, which is 125,970 states and diagonalises in about two
            milliseconds — and then walk the sliders up. By N = 60, A = 24 the
            dense diagonalisation needs about 4.7×10<sup>49</sup> operations,
            which on a machine doing a billion billion of them a second is roughly
            10<sup>14</sup> times the present age of the universe. The count peaks
            at half filling, which is where heavy nuclei live.
          </p>
          <p>
            Modern nuclear structure theory does far better than dense
            diagonalisation, and the numbers above are a counting model rather than
            a description of anyone&rsquo;s actual calculation. But the shape of the
            curve is the point, and no amount of cleverness with sparse solvers
            repeals it: the state space of a heavy nucleus grows faster than any
            hardware ever will.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Which One Is the Nucleus?
        </h2>
        <p className="text-foreground/80 mb-4">
          One ladder of levels repels, the other is independent. Guess which is
          the nucleus, reveal, then run a few more pairs and compare the
          statistics underneath.
        </p>
        <ResonanceLadder />
        <DeepDive title="The Move" accentColor="cyan">
          <p>
            Here is the idea, and it is genuinely strange the first time you meet
            it. Replace the nuclear Hamiltonian — the real one, with all its
            unknown matrix elements — with a matrix whose entries are{' '}
            <strong>random numbers</strong>. Not as an approximation to the true
            Hamiltonian; nobody claims the nucleus has random matrix elements. The
            claim is statistical: a nucleus is one draw from an ensemble of
            plausible complicated systems, and if a property is shared by almost all
            members of that ensemble, the nucleus will have it too.
          </p>
          <p>
            That reframing changes what counts as a prediction. You give up on{' '}
            <em>where</em> the levels are — no theory of this kind will ever tell
            you the energy of the fourth resonance in a particular isotope. What you
            get in exchange is a prediction about the <em>pattern</em> the levels
            make: how often two of them sit close together, how the gaps are
            distributed. And that prediction is sharp, because the ensemble is
            concentrated: almost every member looks the same in this respect.
          </p>
          <p>
            The nuclear Hamiltonian is real symmetric, because the nuclear force
            respects time-reversal symmetry. That fixes the class:{' '}
            <Link
              href="/random-matrix/threefold-way"
              className="text-module hover:underline"
            >
              β = 1
            </Link>
            . Wigner wrote down the resulting spacing distribution and presented it
            at a conference on neutron physics held in Gatlinburg, Tennessee, in
            1956. It fits on a line:
          </p>
          <p className="text-center font-mono text-module mb-4">
            p(s) = (π/2) s e<sup>−πs²/4</sup>
          </p>
          <p>
            One formula, no adjustable parameters, no nuclear physics in it
            anywhere. Before looking at whether it works, look at what it is
            predicting — and see whether you can tell the two hypotheses apart by
            eye.
          </p>
        </DeepDive>
        <DeepDive title="Which One Is the Nucleus?" accentColor="cyan">
          <p>
            Two ladders of energy levels below, both drawn at the same average
            density. In one, the levels repel; in the other they are dropped
            independently. Before Wigner, the reasonable default would have been the
            independent one — a complicated system, a great many unrelated states,
            so surely the levels fall where they fall.
          </p>
          <p>
            <strong>Try it:</strong> Guess, reveal, then run a few more pairs. The
            statistics under each ladder make the difference concrete: in 44 gaps,
            the independent sequence typically has three or four times as many
            near-collisions and a conspicuously larger biggest gap. The repelling
            ladder is not <em>regular</em> — it is irregular in a very specific,
            measurable way.
          </p>
          <p>
            Both sequences on that diagram are simulated, and deliberately so. The
            point being made is about what the two hypotheses look like, and a
            simulated ladder makes it without dressing invented numbers up as
            measurements.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Curve, and What It Is Evidence For
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch the two distances as the sample fills in: the gap to
          Wigner&rsquo;s curve keeps falling, while the gap to Poisson stays at
          0.55.
        </p>
        <SpacingsMatchTheory />
        <DeepDive title="The Curve, and What It Is Evidence For" accentColor="cyan">
          <p>
            Sample a large number of spacings from real symmetric random matrices
            and they fall onto Wigner&rsquo;s curve — the L1 distance between the
            histogram and the surmise drops to about 0.025 with 34,000 spacings,
            while the distance to Poisson sits at 0.55 and stays there no matter how
            much data you collect.
          </p>
          <p>
            <strong>Try it:</strong> Watch the two numbers as the sample fills in.
            The distance to the β = 1 curve falls — roughly 0.11 at a thousand
            spacings, 0.038 at twelve thousand, 0.025 at thirty-four thousand —
            while the distance to Poisson holds at 0.55 throughout. A law that is
            merely undersampled improves with data; a law that is wrong does not.
          </p>
          <p>
            Be careful about what that establishes. Everything in the demo above
            came out of a random matrix, so what it demonstrates is{' '}
            <strong>self-consistency</strong>: the theory does what the theory says
            it does. The empirical claim is separate, and it is this. Measured
            neutron resonance spacings in heavy nuclei follow the same curve.
            Individual isotopes give sequences too short to be decisive on their
            own, so the compelling test came from pooling resonances from many
            different nuclei into a single body of data — the so-called{' '}
            <strong>nuclear data ensemble</strong>, assembled in the early 1980s
            from over a thousand measured levels. Analysed together, they follow the
            β = 1 prediction and are decisively inconsistent with independent
            levels. That is an experimental result, cited here rather than
            reproduced.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Throwing Away the Physics Works
        </h2>
        <p className="text-foreground/80 mb-4">
          Change the size, redraw the matrix, or look at a different slice of
          the spectrum: the answer barely moves. Then click β = 2 or β = 4 and
          watch it jump.
        </p>
        <WhyRandomWorks />
        <DeepDive title="Why Throwing Away the Physics Works" accentColor="cyan">
          <p>
            The obvious objection is that this should not work. A nucleus is not
            random. It has a definite Hamiltonian, definite forces, definite
            structure — and a random matrix knows none of it. So why does the
            answer come out right?
          </p>
          <p>
            Because complication itself is a kind of averaging. When a system is
            intricate enough that its eigenstates involve every degree of freedom at
            once, the specific values of the matrix elements stop leaving a
            fingerprint on the local statistics. What survives is only the
            constraints that no amount of complication can wash out — and the
            constraints are the symmetries. Below, three knobs change details and
            one knob changes symmetry. Only one of them moves the answer.
          </p>
          <p>
            <strong>Try it:</strong> Change the matrix size by a factor of eight,
            redraw the matrix, look at a narrow slice of the spectrum or almost
            all of it. The distance to the β = 1 curve stays between about 0.04
            and 0.06 throughout — noise. Then click β = 2 and watch it leap to
            about 0.21, and β = 4 to about 0.50. That is the whole thesis in one
            number.
          </p>
          <p>
            Once stated that way the idea stops being about nuclei at all. Nothing
            in it mentions the nuclear force, or fermions, or energy. It says: for a
            sufficiently complicated self-adjoint operator, the local spacing
            statistics depend on the symmetry class and on nothing else. If that is
            true, the same curve should turn up in every complicated system with the
            same symmetry — in a chaotic billiard, in a disordered conductor, and,
            as it eventually turned out, in the{' '}
            <Link
              href="/random-matrix/riemannium"
              className="text-module hover:underline"
            >
              zeros of the Riemann zeta function
            </Link>
            , which have nothing whatsoever to do with physics.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-cyan-50 to-sky-50 dark:from-cyan-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A heavy nucleus has far too many states to solve directly.</li>
          <li>Wigner treated it as a typical random matrix with the right symmetry.</li>
          <li>That gives up where the levels are, and predicts how they are spaced.</li>
          <li>Only symmetry changes the spacing law; details do not.</li>
        </ul>
      </section>
    </RandomMatrixPageLayout>
  );
}
