import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WicksTheorem } from '@/components/QFT/ZeroDim/WicksTheorem';
import { SeriesAgainstExact } from '@/components/QFT/ZeroDim/SeriesAgainstExact';
import { Resummation } from '@/components/QFT/ZeroDim/Resummation';

export const metadata: Metadata = {
  title: 'A Field Theory in One Integral | Quantum Field Theory | MathAtlas',
  description:
    'Shrink spacetime to a single point and the path integral of φ⁴ theory becomes an ordinary integral. Generate its Feynman diagrams from Wick pairings and count their symmetry factors, watch the perturbation series diverge against the exact answer, and resum it with Padé and Borel methods.',
};

export default function AFieldTheoryInOneIntegralPage() {
  return (
    <QFTPageLayout slug="a-field-theory-in-one-integral">
      <PageHeader title="A Field Theory in One Integral" theme="violet">
        <p>
          Shrink the universe to a single point. The field is then one number x, and the path integral is an ordinary
          integral, Z(λ) = ∫ dx/√(2π) e<sup>−x²/2 − λx⁴/4!</sup>, that a computer can do to fourteen digits. Everything
          physicists do to a real field theory can be done to this one: draw its Feynman diagrams, sum its
          perturbation series, resum the series when it misbehaves. Here each of those is set beside the exact
          answer.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Wick’s Theorem"
          theme="violet"
          description={
            <p>
              Tap dots to join them in pairs, then choose a number of vertices and external legs and read the symmetry
              factor under each diagram. Switch on Connected only and see which series the remaining diagrams add up
              to.
            </p>
          }
        />
        <WicksTheorem />
        <DeepDive title="Diagrams Are Bookkeeping" accentColor="violet">
          <p>
            For a Gaussian weight, the average of a product of 2n copies of x is a sum over the ways to join the copies
            in pairs, each pair contributing ⟨x<sup>2</sup>⟩. Leon Isserlis proved this for Gaussian moments in 1918,
            and Gian Carlo Wick gave the operator version used in field theory in 1950. With ⟨x<sup>2</sup>⟩ = 1 the
            answer is just the number of pairings, (2n − 1)!! = 1, 3, 15, 105, …
          </p>
          <p>
            Now expand the interaction: e<sup>−λx⁴/4!</sup> = Σ (−λ/4!)<sup>V</sup> x<sup>4V</sup>/V!. The term of
            order V is a Gaussian average of 4V copies of x, so it is a sum over pairings of the legs of V vertices.
            Pairings that differ only by renaming the four legs of a vertex, or the vertices themselves, give the same
            picture. There are (4!)<sup>V</sup> V! such renamings, and that is exactly the denominator the expansion
            supplies, so a diagram that is produced by (4!)<sup>V</sup> V!/S pairings is left with a factor 1/S. The
            Feynman rules of this theory are therefore: −λ for each vertex, 1 for each line, and 1/S overall, where S,
            the symmetry factor, is the number of renamings that leave the diagram unchanged. The demo finds S by
            counting, not from a rule: the figure-eight has S = 8, and at second order 1/48 + 1/16 + 1/128 = 35/384.
          </p>
          <p>
            The diagrams in several pieces are products of smaller ones, and the sum of all diagrams is the
            exponential of the sum of connected ones. This is the linked-cluster theorem: log Z is the sum of
            connected vacuum diagrams only. In the same way, dividing by Z removes every piece not attached to an
            external leg, so ⟨x<sup>2</sup>⟩ = 1 − λ/2 + 2λ<sup>2</sup>/3 − … is a sum over connected diagrams with
            two legs.
          </p>
          <p>
            In a field theory in d dimensions each line becomes a propagator G(x − y) and each vertex is integrated
            over spacetime, which is where all the difficulty lives (See also: Propagators and Forces, and Infinities
            and Renormalisation). The combinatorics, though, is exactly what is on the screen. It also makes plain what
            an internal line is: one factor in one term of an expansion. Speaking of it as a “virtual particle” is a
            name for that factor, not a description of something that happens.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Series Against the Exact Answer"
          theme="violet"
          description={
            <p>
              Raise the order K and watch each new curve leave the exact one sooner. Then drag λ and find the order at
              which the error stops falling and starts to climb.
            </p>
          }
        />
        <SeriesAgainstExact />
        <DeepDive title="Why the Series Has to Diverge" accentColor="violet">
          <p>
            The coefficient of λ<sup>k</sup> in Z is (−1/24)<sup>k</sup> (4k − 1)!!/k!, which for large k grows like
            (2/3)<sup>k</sup> k!. However small λ is, the terms eventually grow: the ratio of one term to the one
            before is about 2kλ/3, so they shrink until k ≈ 3/(2λ) and grow after that. The smallest term, and with it
            the best accuracy the series can reach, is of order e<sup>−3/(2λ)</sup>. A series like this is called
            asymptotic: for fixed order it becomes exact as λ → 0, but for fixed λ it does not converge. The integral
            itself has a closed form, Z = √(3/(2πλ)) e<sup>3/(4λ)</sup> K<sub>1/4</sub>(3/(4λ)) with K a modified
            Bessel function, and nothing is wrong with it; only its expansion in powers of λ fails.
          </p>
          <p>
            Freeman Dyson gave the reason in 1952, for quantum electrodynamics. If the series in the fine-structure
            constant α converged for small positive α, it would converge for small negative α too, and so describe a
            world in which like charges attract. But in that world the vacuum is unstable: creating many pairs and
            separating the charges lowers the energy without limit. A function cannot be analytic at a point where
            the theory on one side does not exist. The last panel is the same argument for this integral: at negative
            λ the weight grows without bound and Z is infinite, so λ = 0 cannot sit inside a disc of convergence.
            Dyson’s argument is physical reasoning, not a theorem about QED; for this integral it is a proof.
          </p>
          <p>
            The factorial growth has a combinatorial source: the number of diagrams at order k grows like k!. Carl
            Bender and Tai Tsun Wu worked this out in detail for the anharmonic oscillator between 1969 and 1973, and
            Lev Lipatov showed in 1977 how to obtain the large-order behaviour of field theories from a saddle point
            of the action. The same number appears three times on this page for that reason: 3/(2λ) is the height of
            the barrier in the action at negative coupling, the order at which the series turns, and the exponent of
            its best error.
          </p>
          <p>
            None of this stops perturbation theory from being useful. In QED the terms would only begin to grow near
            order 1/α ≈ 137, and the most accurate calculations, of the electron’s magnetic moment, reach five loops.
            That is far on the safe side of the turning point, which is why the series agrees with experiment so well.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Resummation"
          theme="violet"
          description={
            <p>
              Slide N and compare four reconstructions of Z built from the same N coefficients. Then tilt λ under the
              map of the double well and watch its contour choose a side at the origin.
            </p>
          }
        />
        <Resummation />
        <DeepDive title="What a Divergent Series Still Knows" accentColor="violet">
          <p>
            Émile Borel’s method (1899) rests on the identity k! = ∫<sub>0</sub>
            <sup>∞</sup> e<sup>−t</sup> t<sup>k</sup> dt. Divide the k-th coefficient by k! to get the Borel transform
            B(t) = Σ c<sub>k</sub> t<sup>k</sup>/k!, which now has a finite radius of convergence, continue B to the
            whole positive axis, and define the sum as ∫<sub>0</sub>
            <sup>∞</sup> e<sup>−t</sup> B(λt) dt. For Z the transform is a hypergeometric function,{' '}
            <sub>2</sub>F<sub>1</sub>(¼, ¾; 1; −2t/3), whose only singularity is at t = −3/2, and the Borel sum is
            exactly the integral. In practice only finitely many coefficients are known, so the continuation is done
            with a Padé approximant, a ratio of polynomials matching the known terms; its poles line up along the cut
            of the true function, as the Borel plane shows. A Padé approximant applied directly to the series also
            converges here, more slowly.
          </p>
          <p>
            The double well shows what goes wrong when the signs do not alternate. Expanded about either of its
            minima, the integral with S = −x<sup>2</sup>/2 + λx<sup>4</sup>/4! has the same coefficients as Z with
            every sign positive (the demo’s library checks this as an identity between fractions). The Borel transform
            is then singular at t = +3/2, on the path of integration. Passing above or below gives two “lateral” sums
            that differ by an imaginary amount proportional to e<sup>−3/(2λ)</sup>. The steepest-descent picture
            explains it: for real λ the contour through a well runs into the saddle at x = 0, whose action is higher
            by 3/(2λ), and tilting λ either way makes the contour take half of that saddle’s own contour with one sign
            or the other. Both wells do the same, so together they differ from the integral along the real axis by
            one whole contour through the origin, counted with a sign that flips as λ crosses the real axis. That
            flip, a Stokes phenomenon, cancels the ambiguity of the wells’ series exactly, and the real integral is
            recovered.
          </p>
          <p>
            So the full answer is a sum over saddle points, each with a factor e<sup>−S</sup> and its own power series:
            a trans-series. The ambiguities of one series are fixed by the others, a structure Jean Écalle developed
            into the theory of resurgence in 1981. In field theory the extra saddle points are called instantons; the
            saddle at the origin here is the zero-dimensional version of one.
          </p>
          <p>
            What is established and what is not: for this integral everything above is proved. For field theories,
            Borel summability of the perturbation series is a theorem for φ<sup>4</sup> theory in two dimensions
            (Jean-Pierre Eckmann, Jacques Magnen and Roland Sénéor, 1975) and in three (Magnen and Sénéor, 1977). It
            is not expected to hold for QED or QCD, where instantons and a second source of factorial growth,
            renormalons, put singularities on the positive Borel axis. Whether resurgence then supplies the missing
            pieces in such theories, as it does in this toy and in many quantum-mechanical examples, is an active
            research programme.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            A Feynman diagram stands for a pile of Wick pairings that give the same term, and its symmetry factor
            counts the pile: (4!)<sup>V</sup> V!/S pairings each.
          </li>
          <li>
            The logarithm of Z is the sum of connected diagrams alone, and dividing by Z removes the vacuum bubbles.
          </li>
          <li>
            The perturbation series diverges for every λ; its best accuracy, about e<sup>−3/(2λ)</sup>, comes at order
            3/(2λ), and adding terms beyond that makes it worse.
          </li>
          <li>
            The divergent series still determines the function: Borel–Padé resummation recovers Z at couplings where
            the series is useless, and where it is ambiguous other saddle points settle the matter.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
