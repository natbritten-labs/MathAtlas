'use client';

import dynamic from 'next/dynamic';
import { StringTheoryPageLayout } from '@/components/StringTheory/StringTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SuperpartnerCarousel } from '@/components/StringTheory/Superstrings/SuperpartnerCarousel';
import { TachyonMassLadder } from '@/components/StringTheory/Superstrings/TachyonMassLadder';
const FiveTheoriesGallery = dynamic(() => import('@/components/StringTheory/Superstrings/FiveTheoriesGallery').then(m => m.FiveTheoriesGallery), { ssr: false });
const ChiralityLoop = dynamic(() => import('@/components/StringTheory/Superstrings/ChiralityLoop').then(m => m.ChiralityLoop), { ssr: false });

export default function SuperstringsPage() {
  return (
    <StringTheoryPageLayout slug="superstrings">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Bosonic String&apos;s Three Problems
        </h2>
        <p className="text-foreground/80">
          The first string theory needed 26 dimensions, had an unstable vacuum,
          and contained no matter. Supersymmetry fixed all three, and left
          behind five different theories.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Supersymmetry: Every Particle Gets a Partner
        </h2>
        <p className="text-foreground/80 mb-4">
          Flip the SUSY toggle and step through the carousel. Every partner sits
          exactly half a unit of spin away from its Standard Model particle.
        </p>
        <SuperpartnerCarousel />
        <DeepDive title="Supersymmetry: Every Particle Gets a Partner" accentColor="indigo">
          <p>
            The original bosonic string was a beautiful idea with three fatal
            flaws. It only works in <strong>26 dimensions</strong>. Its lowest
            vibration mode is a <strong>tachyon</strong> — a state with negative
            mass-squared, which means the vacuum itself is unstable, like a
            pencil balanced on its tip. And it contains{' '}
            <strong>no fermions</strong> at all: a world of forces with no
            matter to act on. The fix for all three came from the same idea —{' '}
            <strong>supersymmetry</strong> — and it left behind not one theory
            but five.
          </p>

          <p>
            <strong>Supersymmetry</strong> (SUSY) is a symmetry that pairs every
            boson with a fermion whose spin differs by one half, and vice versa.
            The electron gets a <strong>selectron</strong>, the photon a{' '}
            <strong>photino</strong>, the graviton a <strong>gravitino</strong>.
            On the string, imposing this symmetry adds fermionic vibrations to
            the bosonic ones — solving the &quot;no matter&quot; problem in one
            stroke.
          </p>
          <p>
            <strong>Try it:</strong> Flip the SUSY toggle to overlay the
            superpartner spectrum, then step through the carousel. Notice the
            pattern: every partner sits exactly half a unit of spin away from
            its Standard Model particle.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Killing the Tachyon
        </h2>
        <p className="text-foreground/80 mb-4">
          Click &quot;Apply supersymmetry&quot; and watch the tachyon rung get
          crossed out while the dimension count drops from 26 to 10.
        </p>
        <TachyonMassLadder />
        <DeepDive title="Killing the Tachyon" accentColor="indigo">
          <p>
            Supersymmetry does more than add fermions. The consistent
            supersymmetric spectrum (via the <strong>GSO projection</strong>)
            simply deletes the tachyonic ground state: the lowest rung of the
            mass ladder now sits at exactly zero, not below it. The vacuum is
            stable. As a bonus, the anomaly-cancellation arithmetic changes and
            the critical dimension drops from <strong>26 to 10</strong>.
          </p>
          <p>
            <strong>Try it:</strong> Click &quot;Apply supersymmetry&quot; and
            watch the superstring ladder assemble — with the pulsing red
            tachyon rung crossed out. The readout tracks the dimension count
            dropping from 26 to 10.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Five Consistent Theories
        </h2>
        <p className="text-foreground/80 mb-4">
          Click each vignette to read its fact card. Compare the arrows on the
          two Type II loops: both ways for IIA, one way for IIB.
        </p>
        <FiveTheoriesGallery />
        <DeepDive title="The Five Consistent Theories" accentColor="indigo">
          <p>
            When physicists worked out every way to build a consistent
            superstring, exactly five survived. <strong>Type I</strong>: open
            and closed unoriented strings with gauge group SO(32).{' '}
            <strong>Type IIA</strong>: closed strings, non-chiral —
            mirror-symmetric physics. <strong>Type IIB</strong>: closed strings,
            chiral — left and right are genuinely different, like our universe.
            And two <strong>heterotic</strong> theories, with gauge groups
            SO(32) and E&#8328;&times;E&#8328;. Five candidate &quot;theories of
            everything&quot; was four too many — by the early 1990s this
            embarrassment of riches was string theory&apos;s most awkward open
            problem.
          </p>
          <p>
            <strong>Try it:</strong> Click each vignette (or button) to read
            its fact card. Compare the arrows on the two Type II loops: IIA&apos;s
            point both ways around the string (non-chiral), IIB&apos;s all
            circulate the same way (chiral).
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Chirality &amp; the Heterotic Trick
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch the red and cyan waves pass through each other, then switch on
          the heterotic trick to see 16 extra dimensions appear as a lattice.
        </p>
        <ChiralityLoop />
        <DeepDive title="Chirality &amp; the Heterotic Trick" accentColor="indigo">
          <p>
            On a closed string, waves can circulate clockwise or
            counterclockwise — <strong>left-movers</strong> and{' '}
            <strong>right-movers</strong> — and the two families never mix.
            The heterotic theories exploit this with the boldest construction
            in string theory: use <strong>bosonic-string left-movers</strong>{' '}
            (which want 26 dimensions) alongside{' '}
            <strong>superstring right-movers</strong> (which want 10). The 16
            leftover dimensions are curled onto a special internal lattice, and
            consistency allows exactly two choices — the lattices of SO(32) and
            E&#8328;&times;E&#8328;.
          </p>
          <p>
            <strong>Try it:</strong> Watch the red and cyan waves pass through
            each other without interacting, then switch on the heterotic trick
            to see the left-movers become 26-dimensional and the 16 extra
            dimensions appear as a glowing lattice.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The bosonic string needs 26 dimensions, has a tachyon, and has no fermions.</li>
          <li>Supersymmetry pairs bosons with fermions, removes the tachyon, and drops the dimension to 10.</li>
          <li>Exactly five superstring theories are consistent: Type I, IIA, IIB, and two heterotic.</li>
          <li>The heterotic string is bosonic one way around the loop and super the other.</li>
        </ul>
      </section>
    </StringTheoryPageLayout>
  );
}
