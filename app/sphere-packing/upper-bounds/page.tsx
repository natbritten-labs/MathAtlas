'use client';

import { SpherePackingPageLayout } from '@/components/SpherePacking/SpherePackingPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SqueezePlay } from '@/components/SpherePacking/UpperBounds/SqueezePlay';
import { WhyTheConditionsWork } from '@/components/SpherePacking/UpperBounds/WhyTheConditionsWork';
import { MagicFunctionMachine } from '@/components/SpherePacking/UpperBounds/MagicFunctionMachine';
import { SharpInEightAndTwentyFour } from '@/components/SpherePacking/UpperBounds/SharpInEightAndTwentyFour';

export default function UpperBoundsPage() {
  return (
    <SpherePackingPageLayout slug="upper-bounds">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Two Kinds of Answer, and Only One of Them Is Easy
        </h2>
        <p className="text-foreground/80">
          Showing that spheres can fill 74% of space takes one stack of oranges. Showing
          that nothing fills more means ruling out every arrangement there is, and a single
          well-chosen function can do it.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Squeeze
        </h2>
        <p className="text-foreground/80 mb-4">
          Each dimension has a floor (the best packing built) and a ceiling (the best
          proof). Press <strong>Sweep 1 → 24</strong> and watch the band between them shut
          only in dimensions 1, 2, 3, 8 and 24.
        </p>
        <SqueezePlay />
        <DeepDive title="The Squeeze" accentColor="violet">
          <p>
            Suppose you want to know how densely spheres can fill space. There are
            two halves to that question and they are not remotely the same
            difficulty. To show that <strong>at least</strong> 74% of space can be
            filled, you build a stack of oranges and point at it — one arrangement,
            exhibited, done. To show that <strong>no more than</strong> 74% can be
            filled, you have to rule out every arrangement there is: every lattice,
            every periodic packing, every lopsided, aperiodic, deliberately
            perverse configuration of infinitely many spheres that anyone will ever
            think of, and all the ones nobody will.
          </p>
          <p>
            A lower bound is a construction. An upper bound is an argument about
            objects you have never seen. And the single most powerful such argument
            anyone has found is startlingly compact: exhibit one radial function
            with two sign conditions, and the whole infinite space of packings in
            that dimension collapses underneath it.
          </p>
          <p>
            Before any Fourier analysis, look at the scoreboard. For each
            dimension there is a floor — the densest packing anyone has built — and
            a ceiling — the smallest number anyone has proved impossible to beat.
            The true density is one specific number trapped between them, and in
            all but five dimensions nobody knows which. Dimension 13 is typical:
            somebody built a packing filling 3.20% of space, somebody else proved
            nothing fills more than 6.26%, and the honest answer to &ldquo;how dense
            is dimension 13?&rdquo; is a shrug spanning a factor of two.
          </p>
          <p>
            <strong>Try it:</strong> Press <strong>Sweep 1 → 24</strong> and watch
            the band. It is shut in dimensions 1, 2 and 3, blows open through the
            middle dimensions, slams shut at 8, opens again immediately, and
            closes once more at 24. The strip at the bottom is the same story on
            one axis: five columns flat on the floor, nineteen standing up.
            Dimension 3 hides a detail worth noticing — the bound that closed it
            was Hales&apos; exhaustive case analysis, not the method in this
            lesson, which stalls at ≈ 77.98% against a true 74.05%.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          One Function, Two Signs, Every Packing
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the Cohn&ndash;Elkies argument and watch the two sign conditions trap
          the density from both sides. Switch lattices: the density changes, but the ceiling
          never does.
        </p>
        <WhyTheConditionsWork />
        <DeepDive title="One Function, Two Signs, Every Packing" accentColor="violet">
          <p>
            In 2003, <strong>Henry Cohn and Noam Elkies</strong> published a
            theorem in the <em>Annals of Mathematics</em> that reads like a
            conjuring trick. Take any radial function f on n-dimensional space,
            not identically zero, and ask three things of it:
          </p>
          <ul className="text-foreground/80 mb-4 space-y-1 list-disc pl-6">
            <li>
              <strong>Condition ①</strong> — f(x) ≤ 0 whenever |x| ≥ r
            </li>
            <li>
              <strong>Condition ②</strong> — its Fourier transform satisfies
              f̂(y) ≥ 0 everywhere
            </li>
            <li>
              <strong>Positivity at the origin</strong> — f(0) &gt; 0 and f̂(0)
              &gt; 0
            </li>
          </ul>
          <p>
            Then no packing of spheres of radius r/2 anywhere in that dimension has
            density greater than vol(B<sub>r/2</sub>) · f(0) / f̂(0). One function,
            three lines of hypothesis, and an infinite family of arrangements is
            bounded — including all the irregular ones. The reason it works is
            Poisson summation, which turns a sum over a packing into a sum over
            frequencies, and the two sign conditions then attack the two sides of
            that identity from opposite directions.
          </p>
          <p>
            <strong>Try it:</strong> Step through the argument. The two totals in
            step 1 are computed separately — one over the lattice, one over its
            dual — and they agree to six decimal places, which is Poisson
            summation being true in front of you. Then watch condition ① knock
            every off-origin term negative, condition ② forbid a single negative
            term on the other side, and the two inequalities close on the
            covolume from both ends. Switch between the hexagonal, square and
            stretched lattices: the left-hand density changes every time and the
            right-hand ceiling never does.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Operate the Machine Yourself
        </h2>
        <p className="text-foreground/80 mb-4">
          Move the sliders to build a function. When both sign conditions light up green,
          the number underneath is a proven bound; push c₃ up until one turns red and the
          bound dies.
        </p>
        <MagicFunctionMachine />
        <DeepDive title="Operate the Machine Yourself" accentColor="violet">
          <p>
            The theorem says a good function certifies a good bound. It does not
            say how to find one, and that is the entire difficulty. Below is the
            method with the lid off. The sliders build f out of{' '}
            <strong>Laguerre functions</strong> — chosen because each one is an
            eigenfunction of the n-dimensional Fourier transform with eigenvalue
            (−1)<sup>k</sup>, so f̂ comes out exactly rather than by numerical
            integration. Move a slider and both curves respond at once; the two
            sign conditions light up green or red; and when both hold, the number
            underneath is a theorem.
          </p>
          <p>
            One structural fact falls out before you touch anything. For large
            radii the highest-order term dominates, and it fixes the sign of f&apos;s
            tail as well as f̂&apos;s. If the leading nonzero coefficient sits at an
            even index, the two conditions demand that the same number be ≤ 0 and
            ≥ 0 simultaneously — no tuning survives that. The{' '}
            <strong>leading term has to be an odd one</strong>, always.
          </p>
          <p>
            <strong>Try it:</strong> Start in dimension 8 with the two-term
            optimum and push c₃ up until f̂ dips below the axis — the certificate
            dies instantly, and the bound with it. Then zero out c₁ and watch the
            even-leading-term argument bite. The honest scorecard for the default
            function: it is about 10% above the truth in dimension 2, about 2×
            off in dimension 8, and off by a factor of ≈ 19.5 by dimension 24.
            Every one of those numbers is a valid theorem and a loose one.
          </p>
          <p>
            That looseness is the point of the rest of this lesson. Cohn and Elkies
            could compute far better functions than four sliders allow — with a few
            dozen terms and real optimisation their bounds were the best known in
            every dimension from 4 to 36, and they still essentially are. What they
            could not do was reach equality. Numerically, in dimensions 8 and 24,
            the optimum looked <em>exactly</em> like E₈ and the Leech lattice to
            thirty decimal places. The functions that would prove it stayed out of
            reach for thirteen years.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why 8 and 24 and Nowhere Else
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag <strong>Shells matched</strong> upward and count the constraints a perfect
          function must meet. Then switch to the dimension-3 tab, where the same method
          falls short.
        </p>
        <SharpInEightAndTwentyFour />
        <DeepDive title="Why 8 and 24 and Nowhere Else" accentColor="violet">
          <p>
            Ask what it would take for the bound to be not just true but{' '}
            <strong>exactly right</strong>. A chain of inequalities is tight only
            when every link is an equality, and tracing that back through Poisson
            summation produces a merciless demand: f must vanish at every distance
            that actually occurs between points of the lattice you are trying to
            certify. For E₈ that list is √2, √4, √6, √8, … forever. And because f
            is already required to be ≤ 0 out there, vanishing at an interior point
            means touching zero from below — a <strong>double root</strong> at
            every one of those radii, with f̂ doing the same thing from above.
          </p>
          <p>
            That is not a function you write down by guessing. In March 2016{' '}
            <strong>Maryna Viazovska</strong> constructed one explicitly for
            dimension 8, assembling it from <strong>modular forms</strong> whose
            quasi-periodicity in the upper half-plane becomes, after an integral
            transform, exactly the required pattern of zeros. Within a week she and{' '}
            <strong>Henry Cohn, Abhinav Kumar, Stephen D. Miller and Danylo
            Radchenko</strong> had done dimension 24. E₈ fills π⁴/384 ≈ 25.37% of
            eight-dimensional space and the Leech lattice fills π¹²/12! ≈ 0.193% of
            twenty-four-dimensional space, and both numbers have been optimal, not
            merely record-holding, ever since. Viazovska received the{' '}
            <strong>Fields Medal in 2022</strong>.
          </p>
          <p>
            <strong>Try it:</strong> Drag <strong>Shells matched</strong> upward
            and count the constraints piling on. Three shells of E₈ already pin
            9,120 vectors to exact equality; three shells of Leech pin over 415
            million. Switch to the dimension-3 tab for the sobering version: the
            same picture can be drawn for face-centred cubic, and it leads
            nowhere — numerically the method stalls well above the true density,
            and Cohn and Triantafillou proved in 2022 that it is not sharp in
            dimensions 12, 16, 20, 28 and 32.
          </p>
          <p>
            Nobody knows why 8 and 24 are the lucky dimensions, beyond the
            observation that they are where E₈ and Leech live — lattices so rigid
            and so symmetric that an inequality built for all packings happens to
            be exactly saturated by them. In every other dimension above three, the
            band you saw in the first demo is still open, and closing it will
            probably take an idea that does not exist yet.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A lower bound is one packing; an upper bound rules out every packing.</li>
          <li>Cohn and Elkies: one function with two sign conditions bounds every packing.</li>
          <li>For an exact bound, the function must graze zero at every lattice distance.</li>
          <li>Viazovska built such functions for 8 and 24 in 2016.</li>
        </ul>
      </section>
    </SpherePackingPageLayout>
  );
}
