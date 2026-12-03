'use client';

import Link from 'next/link';
import { RandomMatrixPageLayout } from '@/components/RandomMatrix/RandomMatrixPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { MatrixToSpectrum } from '@/components/RandomMatrix/Spectrum/MatrixToSpectrum';
import { SemicircleEmergence } from '@/components/RandomMatrix/Spectrum/SemicircleEmergence';
import { EntryDistributionLab } from '@/components/RandomMatrix/Spectrum/EntryDistributionLab';
import { WhyASemicircle } from '@/components/RandomMatrix/Spectrum/WhyASemicircle';

export default function SpectrumPage() {
  return (
    <RandomMatrixPageLayout slug="spectrum">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          A Matrix Full of Nothing in Particular
        </h2>
        <p className="text-foreground/80">
          Fill a large symmetric matrix with random numbers and ask for its
          eigenvalues. You put in pure noise, and out comes a semicircle &mdash;
          every time.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Matrix, and Its Eigenvalues
        </h2>
        <p className="text-foreground/80 mb-4">
          An 8×8 random symmetric matrix and its eight eigenvalues. Re-roll a
          dozen times: any single spectrum jumps around, but the pile they land
          in stops moving after about twenty rolls.
        </p>
        <MatrixToSpectrum />
        <DeepDive title="A Matrix Full of Nothing in Particular" accentColor="cyan">
          <p>
            Take a large square grid and fill every cell with a random number.
            Copy the upper half onto the lower half so the matrix is symmetric —
            that is the only structure you are allowed to impose, and it is there
            for one reason: symmetric matrices have real eigenvalues, so the
            answers will lie on a line where you can look at them. Now ask for
            those eigenvalues.
          </p>
          <p>
            There is no reason to expect anything. You put in noise; the
            eigenvalues are a horrible tangled function of every entry at once;
            the sensible prediction is a mess. What comes out instead is{' '}
            <strong>a semicircle</strong>. The eigenvalues fill the interval
            [−2, 2] with density √(4 − x²)/2π and they do it every time, to a
            precision that improves as the matrix grows.
          </p>
          <p>
            Eugene Wigner found this in the 1950s while trying to predict the
            energy levels of uranium, and it is the first surprise of a subject
            made entirely of surprises. The second one is that the noise you
            started with barely matters, and the third is that even this smooth
            curve is hiding something: look closely at how the eigenvalues sit
            inside it and{' '}
            <Link
              href="/random-matrix/repulsion"
              className="text-module hover:underline"
            >
              they are pushing each other apart
            </Link>
            .
          </p>
        </DeepDive>
        <DeepDive title="The Matrix, and Its Eigenvalues" accentColor="cyan">
          <p>
            Start small enough to read. Here is an actual 8×8 symmetric matrix
            with every entry visible, and underneath it the eight numbers that
            come out of diagonalising it. Nothing is being averaged and nothing is
            hidden: those eigenvalues belong to that matrix. Their sum is its
            trace, which you can check by eye against the diagonal.
          </p>
          <p>
            <strong>Try it:</strong> Re-roll a dozen times and watch two
            different things happen at once. Any single spectrum jumps around
            wildly — eight numbers cannot look like a curve — but the pile they
            land in stops moving after about twenty rolls. The shape is a
            property of the process, not of any one matrix.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Turn N Up
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag N slowly from 10 to 800 and watch the bars settle onto the gold
          semicircle. Then hold N at 60 and pool 25 matrices: the curve appears
          just as cleanly.
        </p>
        <SemicircleEmergence />
        <DeepDive title="Turn N Up" accentColor="cyan">
          <p>
            Eight eigenvalues are noise. Eight hundred are a curve. Nothing
            changes along the way except the size of the matrix — same
            distribution for the entries, same 1/√N scaling, same histogram, no
            fitting of any kind. The gold line is √(4 − x²)/2π drawn from the
            formula, and by N = 400 the bars are sitting on it.
          </p>
          <p>
            <strong>Try it:</strong> Drag the slider slowly from 10 to 800 and
            watch the L1 readout fall from above 1 to under 0.04. Then hold N at
            60 and pool 25 matrices instead: the curve appears just as cleanly.
            Size and repetition buy you the same thing, which is the first hint
            that the semicircle is a law of averages rather than a property of
            large matrices specifically.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          It Barely Matters What You Put In
        </h2>
        <p className="text-foreground/80 mb-4">
          Cycle through Gaussian, ±1 and uniform entries and watch the readouts
          stay put. Then switch to Cauchy and press <em>Fit axis to data</em>:
          the spectrum comes apart.
        </p>
        <EntryDistributionLab />
        <DeepDive title="It Barely Matters What You Put In" accentColor="cyan">
          <p>
            The obvious guess is that the semicircle is a fact about Gaussians —
            bell curves in, something bell-shaped out. It is not. Replace every
            entry with a coin flip, so the matrix contains nothing but +1 and −1
            and there is not a continuous quantity anywhere in it, and the
            eigenvalues form the same semicircle. Use a flat distribution instead
            and the same thing happens. All that is required is that the entries
            be independent, have mean zero, and have <em>a variance at all</em>.
          </p>
          <p>
            That last condition is not decoration. Cauchy-distributed entries look
            harmless — most draws are small — but the tails are heavy enough that
            the variance is infinite, and there is nothing left to normalise by.
            The spectrum does not settle into a wider semicircle or a different
            curve; it comes apart. At N = 120 only about 16% of the eigenvalues
            are anywhere near [−2, 2] and the largest is typically in the
            hundreds — and both numbers get worse as N grows rather than better,
            which is the signature of a limit that does not exist rather than one
            you have not reached yet.
          </p>
          <p>
            <strong>Try it:</strong> Cycle through Gaussian, ±1 and uniform
            with 40 matrices pooled and watch the four readouts refuse to
            change. Then switch to Cauchy and press{' '}
            <em>Fit axis to data</em>: the semicircle collapses to a spike at
            the origin because the axis has had to stretch to the hundreds.
            Raise N and the spike gets narrower — the failure compounds.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why a Semicircle and Not Something Else
        </h2>
        <p className="text-foreground/80 mb-4">
          Eigenvalues act like charges on a wire, held by a well and pushing
          each other apart. Switch off either force to see what breaks, then
          overlay a real matrix.
        </p>
        <WhyASemicircle />
        <DeepDive title="Why a Semicircle and Not Something Else" accentColor="cyan">
          <p>
            Here is a picture that gets the answer right, though it is a picture
            rather than a proof. For the Gaussian ensembles the joint probability
            density of the eigenvalues can be written down exactly, and it reads
            as the Boltzmann weight of a physical system: N unit charges confined
            to a line, each pulled toward the origin by a quadratic well and each
            pushed away from every other by a logarithmic repulsion. The
            eigenvalues are the charges. The semicircle is where they come to
            rest.
          </p>
          <p>
            The gap between that and a proof is worth naming. The exact statement
            is about the density of a random configuration; replacing it with the
            single most likely configuration, and then with a smooth continuous
            density, are both approximations that happen to be excellent. And
            nothing in this argument mentions coin flips or uniform entries at
            all — that the same answer holds for those is{' '}
            <Link
              href="/random-matrix/universality"
              className="text-module hover:underline"
            >
              universality
            </Link>
            , a genuinely harder theorem. What the gas picture does give you is a
            reason the answer is a semicircle rather than a bell curve, an
            intuition for why the support has hard edges, and a prediction precise
            enough to check.
          </p>
          <p>
            <strong>Try it:</strong> Switch off the repulsion and every charge
            slides into the origin; switch off the well and they run off the
            screen. Neither force is optional and neither is doing the job
            alone. Then turn both back on and overlay a real matrix of the same
            size: the eigenvalues sit around the resting positions, jittering,
            never far off.
          </p>
        </DeepDive>
        <DeepDive title="What the Curve Does Not Tell You" accentColor="cyan">
          <p>
            The semicircle is a statement about where eigenvalues are, in bulk. It
            says nothing about how any two of them get along, and that turns out
            to be where the subject actually lives. The same law governs the
            largest eigenvalue only up to the edge, where a{' '}
            <Link
              href="/random-matrix/tracy-widom"
              className="text-module hover:underline"
            >
              different distribution entirely
            </Link>{' '}
            takes over; and the fine structure inside the bulk — the spacing
            between neighbours — is a law so rigid that it turns up in{' '}
            <Link
              href="/random-matrix/riemannium"
              className="text-module hover:underline"
            >
              the zeros of the Riemann zeta function
            </Link>{' '}
            for reasons nobody can explain. See also{' '}
            <Link
              href="/linear-algebra"
              className="text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Linear Algebra
            </Link>{' '}
            for what an eigenvalue is doing in the first place, and{' '}
            <Link
              href="/probability"
              className="text-amber-600 dark:text-amber-400 hover:underline"
            >
              Probability
            </Link>{' '}
            for the central limit theorem this law quietly stands beside.
          </p>
        </DeepDive>
      </section>

      <p className="text-foreground/80 mb-12">
        See also:{' '}
        <Link
          href="/linear-algebra"
          className="text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          Linear Algebra
        </Link>{' '}
        and{' '}
        <Link
          href="/probability"
          className="text-amber-600 dark:text-amber-400 hover:underline"
        >
          Probability
        </Link>
        .
      </p>

      <section className="bg-gradient-to-r from-cyan-50 to-sky-50 dark:from-cyan-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A large random symmetric matrix has eigenvalues filling a semicircle on [−2, 2].</li>
          <li>Bigger matrices, or more of them pooled, sharpen the same curve.</li>
          <li>Gaussian, coin-flip and uniform entries give the same semicircle; infinite variance breaks it.</li>
          <li>Charges in a well, repelling each other, come to rest on the semicircle.</li>
        </ul>
      </section>
    </RandomMatrixPageLayout>
  );
}
