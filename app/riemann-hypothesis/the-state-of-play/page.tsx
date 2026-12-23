import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheMapOfTheStrip } from '@/components/Riemann/StateOfPlay/TheMapOfTheStrip';
import { HowManyOnTheLine } from '@/components/Riemann/StateOfPlay/HowManyOnTheLine';
import { LinesOfAttack } from '@/components/Riemann/StateOfPlay/LinesOfAttack';

export const metadata: Metadata = {
  title: 'What Is Actually Known | Riemann Hypothesis | MathAtlas',
  description:
    'The Riemann hypothesis was proved on 20 November 2026 by a machine-checked proof, certified the next day. Map what 160 years of earlier methods had reached, measure how far that was from the theorem, and see what a formal proof settles and what happens next.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheStateOfPlayPage() {
  return (
    <RiemannPageLayout slug="the-state-of-play">
      <PageHeader title="What Is Actually Known" theme="fuchsia">
        <p>
          The Riemann hypothesis was proved on 20 November 2026, by a proof checked by computer, and certified the
          next day. This lesson draws the map of what earlier methods had reached before the proof, measures how
          far that was from the theorem, and sets out what the proof settles and what happens next.
        </p>
        <p className="mt-2 text-sm font-medium">
          The statements about what happens next are dated 23 December 2026 and sourced.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Map of the Strip"
          theme="fuchsia"
          description={
            <p>
              This is the strip as earlier methods left it. Drag the map upwards through the heights and watch the
              teal zero-free region: then switch to the zoom
              on the right-hand edge, the only view in which it can be seen. In the lower chart, slide σ to read
              how many zeros each density estimate still allows to its right.
            </p>
          }
        />
        <TheMapOfTheStrip />
        <DeepDive title="Zero-Free Regions, Density and the Lindelöf Hypothesis" accentColor="fuchsia">
          <p>
            Before 2026, three kinds of statement had been proved about where zeros cannot be. The first is a region with none
            at all. Hadamard and de la Vallée Poussin showed in 1896 that there are no zeros on the line σ = 1,
            which is equivalent to the prime number theorem, and de la Vallée Poussin widened this in 1899 to a
            region
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            σ &gt; 1 − 1/(R ln t)
          </p>
          <p>
            for a constant R. Vinogradov and Korobov, independently in 1958, proved the region
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            σ &gt; 1 − 1/(c (ln t)<sup>2/3</sup> (ln ln t)<sup>1/3</sup>)
          </p>
          <p>
            which is wider for very large t, and whose shape was never improved. The work since has been on the
            constants: R = 5.69693 (Kadiri, 2005), 5.558691 (Mossinghoff, Trudgian and Yang, 2024) and 4.896 in a
            2026 preprint of Bellotti, Trudgian and Yang; c = 57.54 (Ford, 2002) and 54.004 (Bellotti). With these
            values the second region overtakes the first only near t = 10<sup>5,506</sup>, as the demo computes.
            At height 10<sup>12</sup> that region is about 0.007 wide, against the full 0.5 of the theorem. These
            regions mattered because their width set the proved error term in the prime number theorem. See also:{' '}
            <Link href="/riemann-hypothesis/what-the-hypothesis-says" className={LINK}>
              What the Hypothesis Says
            </Link>
            .
          </p>
          <p>
            The second kind says that zeros far from the line are rare. Write N(σ, T) for the number of zeros with
            real part at least σ and height at most T. A zero-density estimate is a bound N(σ, T) ≤ T
            <sup>A(σ)(1 − σ) + o(1)</sup>. Ingham (1940) proved A(σ) ≤ 3/(2 − σ) and Huxley (1972) A(σ) ≤ 3/(3σ −
            1); the two curves cross at σ = ¾, where A = 12/5, and that crossing was the bottleneck for 52 years.
            Larry Guth and James Maynard broke it with A(σ) ≤ 15/(3 + 5σ), posted in 2024 and published in the
            Annals of Mathematics in 2026, which lowers the worst case to 30/13. A worst-case exponent A gives the
            expected number of primes in every interval [x, x + x<sup>θ</sup>] with θ &gt; 1 − 1/A: 7/12 before,
            17/30 after, and ½ from the density hypothesis A = 2 or from the Riemann hypothesis, which is where
            the exponent stands now. Bohr and Landau had
            shown in 1914 that for any δ &gt; 0 all but a vanishing proportion of zeros lie within δ of the line.
            “Almost all” in these statements is about proportions. It permits infinitely many exceptions and says
            nothing about any single zero.
          </p>
          <p>
            The third kind bounds the size of ζ on the line. The Lindelöf hypothesis says |ζ(½ + it)| grows more
            slowly than any power of t; it follows from the Riemann hypothesis and implies the density hypothesis,
            so both are theorems since November 2026. What direct methods proved is |ζ(½ + it)| ≤ t
            <sup>μ + ε</sup> with μ = 1/4 from the functional equation alone, μ = 1/6 by Weyl’s method (Hardy and
            Littlewood, 1921), and μ = 13/84 ≈ 0.1548 by Jean Bourgain (2017), the last record of its kind. A
            century of work moved the exponent from 0.1667 to 0.1548.
          </p>
          <p>
            In October 2026 OpenAI released two machine-generated preprints claiming a “quasi-Riemann hypothesis”:
            no zeros with σ &gt; 7/8 in one, with a Lean formalisation, and σ &gt; 11/12 in a shorter one. Quanta
            reported that month that experts largely agreed the argument was correct. Weeks later the question
            was overtaken: the violet layer on the map shows that half-plane, and the proof of November 2026, by
            which nothing lies off the line at all.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Many on the Line"
          theme="fuchsia"
          description={
            <p>
              Press Play to step through a century of results on the share of zeros proved to be exactly on the
              line, ending with the proof. Below, change the height T and the length of the pieces to watch the oldest method certify
              some zeros and miss the rest.
            </p>
          }
        />
        <HowManyOnTheLine />
        <DeepDive title="Mollifiers, and the Way Around Them" accentColor="fuchsia">
          <p>
            Hardy’s proof of 1914 and its refinement with Littlewood in 1921 detect zeros through sign changes of
            Z(t), the real function whose zeros are the zeros of ζ on the line. The difficulty is that |Z| is
            occasionally very large, and those rare large values dominate the integrals, so that only pieces of
            fixed length can be handled and the count comes out as a constant times T. See also:{' '}
            <Link href="/riemann-hypothesis/the-critical-line" className={LINK}>
              Hunting Zeros on the Critical Line
            </Link>
            , for Z(t).
          </p>
          <p>
            Selberg’s idea in 1942 was to tame the large values first. Multiply ζ by a mollifier, a short
            Dirichlet polynomial
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            M(s) = ∑<sub>n ≤ T<sup>θ</sup></sub> μ(n) P(ln n / ln T<sup>θ</sup>) n<sup>−s</sup>
          </p>
          <p>
            built to imitate 1/ζ(s), so that ζ·M stays close to 1 on average and its sign changes can be counted
            on pieces as short as the spacing of the zeros. That gave a positive proportion. Levinson’s method of
            1974 counts instead the zeros of a combination of ζ and ζ′ to the left of the line, again mollified,
            and gave more than a third. Every improvement up to 2020 came from the mollifier: its length θ, where
            Levinson could take θ = ½ and Conrey, using estimates for sums of Kloosterman sums, reached 4/7 and
            two fifths of the zeros in 1989; and its shape, in the work of Bui, Conrey and Young, of Feng, and of
            Pratt, Robles, Zaharescu and Zeindler, who reached five twelfths. David Farmer observed that if
            mollifiers of every length could be used, the method would give 100%. The length is the bottleneck,
            and it moved very little in thirty years. Brian Conrey’s survey in the Notices of the American
            Mathematical Society (2003) is the standard account.
          </p>
          <p>
            The jump to two thirds in August 2026 did not come from a longer mollifier. Montgomery had shown in
            1973 that, given the hypothesis, his partial knowledge of the pair correlation of zeros forces at
            least two thirds of them to be simple. The August argument, found by an AI system and written up by
            Levent Alpöge and Ralph Furman, removed the assumption with an inequality for a finite piece of
            Weil’s Hermitian form, and concluded that more than 67.25% of the zeros are simple and on the line.
            Youness Lamzouri gave a second proof weeks later. See also:{' '}
            <Link href="/riemann-hypothesis/a-spectrum-without-an-operator" className={LINK}>
              A Spectrum Without an Operator
            </Link>
            , for the pair correlation.
          </p>
          <p>
            None of this was a road to the hypothesis, and the people who built it said so. A density-one theorem
            would still have allowed infinitely many zeros off the line, and each such zero would have added a
            term to the explicit formula that grows faster than √x. Three months after the two-thirds result,
            the proof placed every zero on the line by a different route.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Proof Nobody Has Read Yet"
          theme="fuchsia"
          description={
            <p>
              The hypothesis is proved. Open the rows of the status board to see what that rests on and what
              happens next, and read down the list of L-functions the proofs cover. Then suppose a link in the chain of trust had failed and read what would follow, and
              compare the older lines of attack with the scoreboard.
            </p>
          }
        />
        <LinesOfAttack />
        <DeepDive title="What Has Happened, and What Comes Next" accentColor="fuchsia">
          <p>
            On 20 November 2026 Levent Alpöge released a proof of the Riemann hypothesis written in Lean, a
            language in which every step of a proof is checked by a program: about 17 million lines, depending
            only on the community library Mathlib, and produced, in Alpöge’s words, “working with Claude”, an AI
            system made by Anthropic, where Alpöge works. The next day the Lean FRO and the Mathlib Initiative
            stated jointly that the theorem proved is Mathlib’s own statement of the hypothesis and that the proof
            passes Lean’s kernel and several independent checkers. Independent re-runs by Andrew Sutherland and by
            Michael Rubinstein report the same. That settles it: the Riemann hypothesis is a theorem. The library
            also proves the corresponding statement for every Dirichlet L-function, and the re-runs cover that too;
            the joint statement itself names only ζ. This proof, and those of December described below, are
            machine-checked and independently re-checked, and not yet refereed. See also:{' '}
            <Link href="/riemann-hypothesis/the-family" className={LINK}>
              A Family of Zeta Functions
            </Link>
            .
          </p>
          <p>
            What comes next is not a doubt about the theorem. Alpöge’s four-page note is a sketch and a timeline, and
            says they intend to write the argument properly. Others have begun to: by 23 December 2026 there was a
            complete written account for Dirichlet L-functions by Baiying Liu, an exposition by William Banks and a
            guide in progress by Michael Rubinstein. None had been refereed. The Clay Mathematics Institute, which
            named the hypothesis one of its seven Millennium Prize Problems in 2000, had not ruled on the prize. Its
            statement of 23 December calls the announcement “a moment of enormous historic significance” and expects
            the journey to human understanding to be “arduous”. Its rules ask for publication in a refereed outlet, a
            wait of at least two years and general acceptance by mathematicians, and the Institute neither takes
            submissions nor responds to requests to recognise a solution. The rules also say that a counterexample
            would not have won automatically: it would have been judged the same way, with only a small prize
            foreseen if the problem survived in a corrected form.
          </p>
          <p>
            The larger families followed in December. On 12 December OpenAI released a paper and a Lean proof, by a
            different method, for the Dedekind zeta function of every number field and for finite-order Hecke and
            Artin L-functions. As one case it proves the hypothesis for ζ again. Alpöge and a colleague who has not
            been named, working with Claude, have a separate Lean proof for Dedekind zeta functions, announced on 7
            December. On 19 December OpenAI added the L-functions of elliptic curves over ℚ. For the L-functions of
            automorphic forms in general, the grand Riemann hypothesis, the question is open.
          </p>
          <p>
            The idea is known in outline. The note describes the argument as a descendant of Stepanov’s
            elementary proof of the hypothesis for curves over finite fields, with chains of theta lifts supplying
            what multiplicity supplies there, and Terence Tao’s first impression was that it appears to use the
            full power of modern work on the Langlands programme and arithmetic geometry. That places it on the
            geometric road, and it fits the one thing everyone agreed a proof had to do: use the Euler product in
            an essential way, since functions with the same functional equation and no product have zeros off
            the line. The written accounts now describe how the parts fit together, but on 23 December
            2026 Quanta still called it a proof that mathematicians are “struggling to understand”, and this lesson
            does not try to explain it. See also:{' '}
            <Link href="/riemann-hypothesis/where-it-is-true" className={LINK}>
              Where the Hypothesis Is a Theorem
            </Link>
            .
          </p>
          <p>
            Why does it matter beyond primes? Hundreds of theorems had been proved on the assumption of the
            hypothesis or of its generalisations, from the size of gaps between primes to the running time of
            primality tests and the class numbers of number fields. Those that needed only the hypothesis for ζ
            are now unconditional. Those that need a generalised hypothesis depend on which one. Miller’s
            primality test and Littlewood’s bounds on class numbers need it for Dirichlet L-functions, which the
            November library covers. Hooley’s theorem on primitive roots needs it for Dedekind zeta functions, which
            have had Lean proofs since December. Every L-function of the Langlands programme carries a hypothesis of
            the same form, and a theorem that needs it in general is still conditional. The earlier
            claims in the demo are there for one reason. Each depended on specialists reading an argument, and
            none survived that. The proof of 2026 passed a different check, by Lean’s kernel: it relies on that
            kernel and on Mathlib’s definitions meaning what they should, and it supplies nothing a reading
            supplies: no explanation, no method to reuse. Turning a certificate
            into understanding is the work now starting. See also:{' '}
            <Link href="/langlands-program/l-functions" className={LINK}>
              L-functions
            </Link>{' '}
            in the Langlands Program module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            The Riemann hypothesis is a theorem. It was proved on 20 November 2026 by a machine-checked proof,
            released by Levent Alpöge working with the AI system Claude, and certified the next day by the Lean
            FRO and the Mathlib Initiative.
          </li>
          <li>
            Before the proof, every zero up to height 3 × 10<sup>12</sup> had been verified to be on the line,
            while the proved zero-free region there was about 0.007 wide out of the full 0.5.
          </li>
          <li>
            Earlier methods proved zeros off the line rare (Guth and Maynard’s exponent 30/13) and put more than
            two thirds on it, yet no result of that kind could exclude infinitely many exceptions.
          </li>
          <li>
            A kernel check establishes that the formal statement follows from the axioms, and gives no
            explanation of why.
          </li>
          <li>
            The hypothesis is also proved for Dirichlet L-functions, in the same library, and since December 2026 it
            has Lean proofs for Dedekind zeta functions, for finite-order Hecke and Artin L-functions and for
            elliptic curves over ℚ. For automorphic L-functions in general it is open.
          </li>
          <li>
            What comes next, as of 23 December 2026: refereeing, a shared understanding of the argument, and the Clay
            Mathematics Institute’s decision on the prize.
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
