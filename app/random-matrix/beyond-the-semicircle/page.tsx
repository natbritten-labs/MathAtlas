'use client';

import { RandomMatrixPageLayout } from '@/components/RandomMatrix/RandomMatrixPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { MarchenkoPastur } from '@/components/RandomMatrix/BeyondSemicircle/MarchenkoPastur';
import { PCANoiseFloor } from '@/components/RandomMatrix/BeyondSemicircle/PCANoiseFloor';
import { CircularLaw } from '@/components/RandomMatrix/BeyondSemicircle/CircularLaw';
import { WhichEnsembleWhen } from '@/components/RandomMatrix/BeyondSemicircle/WhichEnsembleWhen';

export default function BeyondTheSemicirclePage() {
  return (
    <RandomMatrixPageLayout slug="beyond-the-semicircle">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          One Law Among Several
        </h2>
        <p className="text-foreground/80">
          The semicircle needs a symmetric matrix with independent entries.
          Build the matrix from data and you get a new law with real practical
          use; drop the symmetry and the eigenvalues leave the line.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Shape of Noise in a Covariance Matrix
        </h2>
        <p className="text-foreground/80 mb-4">
          Pure-noise data with p variables and n observations. Push the aspect
          ratio λ = p / n toward 1 and watch the eigenvalues spread out, even
          though the truth is 1 every time.
        </p>
        <MarchenkoPastur />
        <DeepDive title="One Law Among Several" accentColor="cyan">
          <p>
            The semicircle is what you get when the matrix is symmetric and its
            entries are independent. Both halves of that sentence are assumptions
            about the system being modelled, and changing either one changes the
            answer — into a different curve, or off the real line entirely.
          </p>
          <p>
            Two changes are worth making. Build the matrix out of{' '}
            <strong>data</strong> instead of positing it directly, as a covariance
            matrix, and the semicircle becomes the Marchenko–Pastur law — which
            turns out to be the single most practically useful thing in this
            module. Drop the <strong>symmetry</strong>, and the eigenvalues leave
            the real line and fill a disc.
          </p>
        </DeepDive>
        <DeepDive title="The Shape of Noise in a Covariance Matrix" accentColor="cyan">
          <p>
            Measure <em>p</em> quantities <em>n</em> times and compute how each
            pair covaries. If the quantities are genuinely independent, the truth
            you are trying to estimate is the identity matrix: every population
            eigenvalue exactly 1, no structure at all. What you actually get is a
            whole spread of eigenvalues, and the spread does not shrink to nothing
            unless observations outpace variables.
          </p>
          <p>
            <strong>Try it:</strong> Push the aspect ratio λ = p / n up toward 1
            and watch the lower edge (1 − √λ)² slide down to zero while the upper
            edge (1 + √λ)² climbs to 4. At λ = 1 — as many variables as
            observations — the smallest eigenvalues pile up against zero, and the
            sample covariance matrix stops being invertible. The mean eigenvalue
            stays pinned at 1 throughout, because the truth has not changed; only
            your ability to see it has.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Noise Floor of Principal Component Analysis
        </h2>
        <p className="text-foreground/80 mb-4">
          Leave λ at 0.5 and raise the signal strength h from zero. Nothing
          appears until h passes √λ ≈ 0.707; after that, the detected eigenvalue
          overstates the signal.
        </p>
        <PCANoiseFloor />
        <DeepDive title="The Noise Floor of Principal Component Analysis" accentColor="cyan">
          <p>
            Here is where that becomes a rule you can use. Principal component
            analysis hands you eigenvalues in decreasing order and invites you to
            keep the big ones. Marchenko–Pastur tells you exactly how big pure
            noise gets: <strong>(1 + √λ)²</strong>. An eigenvalue below that line
            is not evidence of anything.
          </p>
          <p>
            The sharper and less comfortable fact is the converse. Add a genuine
            signal — a real direction of extra variance in the population — and it
            does not gradually emerge from the bulk as it grows. It stays entirely
            invisible until it crosses a threshold, and only then does an
            eigenvalue detach.
          </p>
          <p>
            <strong>Try it:</strong> Leave λ at 0.5 and walk the signal strength
            up from zero. Nothing happens — not a little, nothing — until h
            passes √λ ≈ 0.707. A population spike of 1.6, which is a genuine 60%
            excess of variance in one direction, produced a mean top eigenvalue
            of 2.87 in the runs made for this page, against 2.83 for no signal at
            all and a noise edge of 2.914. Then keep going: at h = 1.5 the
            measured top was 3.325 against a predicted 3.333, and at h = 3 it was
            4.700 against 4.667.
          </p>
          <p>
            Two things are worth taking away from that. The first is that{' '}
            <strong>a component below the edge tells you nothing</strong>, however
            suggestive it looks. The second is that when a component finally does
            appear, the sample <strong>overstates</strong> it: the detached
            eigenvalue sits at (1 + h)(1 + λ/h), which is strictly larger than the
            population value 1 + h. At h = 1.5 and λ = 0.5 the population spike is
            2.5 and the sample reports about 3.33 — a third too large, from
            nothing but the aspect ratio.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Off the Real Line
        </h2>
        <p className="text-foreground/80 mb-4">
          Without symmetry the eigenvalues are complex. Collect a few matrices,
          then turn on the uniform-disc test and check the measured curve
          against the dashed parabola.
        </p>
        <CircularLaw />
        <DeepDive title="Off the Real Line" accentColor="cyan">
          <p>
            Symmetry is what forces eigenvalues to be real. Fill all n² entries
            independently — so that the influence of i on j has nothing to do with
            the influence of j on i — and the eigenvalues become complex numbers
            and spread out to fill the unit disc, uniformly.
          </p>
          <p>
            These are genuine eigenvalues of genuine matrices. Getting them
            required a real eigensolver for non-symmetric matrices, which is
            implemented in this module and checked against the identity
            Σλ<sup>k</sup> = trace(A<sup>k</sup>) and against known spectra — the
            alternative, scattering points drawn from the limiting law, would have
            been a drawing of the conclusion rather than evidence for it.
          </p>
          <p>
            <strong>Try it:</strong> Collect a few matrices, then turn on the
            uniform-disc test. Uniformity on a disc means the fraction of points
            within radius r is exactly r², so the measured curve should lie on
            the dashed parabola — which is a much sharper test than looking at
            the scatter and agreeing that it seems evenly spread. Over the 960
            eigenvalues measured for this page, 96.9% sat inside the unit circle,
            the median radius was 0.7032 against a predicted 0.7071, and the
            lower quartile 0.5134 against 0.5000.
          </p>
          <p>
            Notice that the eigenvalues reach out to radius about 1 rather than
            about 2. Nothing has been rescaled: the same entries, arranged
            symmetrically, would give a spectrum on [−2, 2]. Imposing symmetry
            doubles the reach, because it correlates each entry with its partner
            across the diagonal, and that correlation is worth a factor of two at
            the edge.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Which One, When
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick what kind of object your matrix is supposed to be and see which
          law applies.
        </p>
        <WhichEnsembleWhen />
        <DeepDive title="Which One, When" accentColor="cyan">
          <p>
            The choice between these is made by the structure of the problem, not
            by preference. The question to ask is what kind of object the matrix is
            supposed to be.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-cyan-50 to-sky-50 dark:from-cyan-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Sample covariance matrices of pure noise follow the Marchenko–Pastur law.</li>
          <li>In PCA, components below (1 + √λ)² are indistinguishable from noise.</li>
          <li>A real signal stays hidden below a threshold, then shows up overstated.</li>
          <li>Without symmetry, eigenvalues fill a disc in the complex plane.</li>
        </ul>
      </section>
    </RandomMatrixPageLayout>
  );
}
