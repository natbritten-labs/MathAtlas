import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FreyCurveExplorer } from '@/components/AbcConjecture/Frey/FreyCurveExplorer';
import { SzpiroScatter } from '@/components/AbcConjecture/Frey/SzpiroScatter';
import { BadPrimesByCounting } from '@/components/AbcConjecture/Frey/BadPrimesByCounting';

export const metadata: Metadata = {
  title: 'Szpiro and the Frey Curve | abc Conjecture | MathAtlas',
  description:
    'Every abc triple gives an elliptic curve y² = x(x − a)(x + b) with discriminant 16(abc)² and conductor close to rad(abc). Compute the minimal discriminant and the conductor by Tate’s algorithm, plot Szpiro ratios for every hit and record triple, and find the bad primes by counting points.',
};

const LINK = 'text-module hover:underline';

export default function SzpiroAndTheFreyCurvePage() {
  return (
    <AbcConjecturePageLayout slug="szpiro-and-the-frey-curve">
      <PageHeader title="Szpiro and the Frey Curve" theme="violet">
        <p>
          In the 1970s Yves Hellegouarch, and in the mid-1980s Gerhard Frey, attached an elliptic curve to a solution of a + b = c: y² = x(x − a)(x + b). Its discriminant is
          16(abc)², built from the whole of a, b and c, while its conductor, which records the primes where the curve breaks, is built from rad(abc). So a triple
          with a small radical gives a curve whose discriminant is huge compared with its conductor. Lucien Szpiro had conjectured around 1981 that this cannot go
          too far, and for Frey curves his conjecture is the abc conjecture in disguise.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Curve of a Triple"
          theme="violet"
          description={
            <p>
              Pick a triple or type your own a and b. See the curve, its discriminant, and the conductor computed prime by prime with Tate’s algorithm, beside
              rad(abc).
            </p>
          }
        />
        <FreyCurveExplorer />
        <DeepDive title="Discriminant, conductor and Tate’s algorithm" accentColor="violet">
          <p>
            <strong>The discriminant.</strong> For y² = (x − e₁)(x − e₂)(x − e₃) the discriminant is 16 times the product of the squared differences of the roots. The
            roots here are 0, a and −b, whose differences are a, b and a + b = c, so Δ = 16(abc)². A prime divides Δ exactly when it divides 2abc, and these are the
            primes where the reduction of the curve modulo p is singular.
          </p>
          <p>
            <strong>The conductor.</strong> At an odd prime p dividing abc, exactly one of a, b, c is divisible by p, since they are coprime. Then two of the three
            roots meet modulo p and the third stays apart: the reduced curve has a node, which is multiplicative reduction, and p enters the conductor to the first
            power only. That is why the conductor N is rad(abc) apart from the power of 2. At 2 anything can happen: Frey and Serre noticed that when a ≡ −1 mod 4
            and 32 divides b, a change of variables makes the curve semistable at 2 as well, and then N = rad(abc) exactly.
          </p>
          <p>
            <strong>Tate’s algorithm</strong> (John Tate, 1975) finds the type of bad reduction at a prime by a sequence of tests, changing coordinates as it goes,
            until it reaches one of Kodaira’s types I<sub>n</sub>, II, III, IV, I<sub>n</sub>*, IV*, III* or II*, or finds that the model was not minimal and divides it
            down. The exponent of p in the conductor drops out at the end, and agrees with Ogg’s formula f = v(Δ<sub>min</sub>) + 1 − m, where m counts the
            components of the special fibre. The demo runs the whole algorithm at 2 and 3 in exact arithmetic; at larger primes the type can be read from the
            valuations of c₄, c₆ and Δ. For conductors and bad reduction in general, see{' '}
            <Link href="/birch-swinnerton-dyer/local-pieces" className={LINK}>
              The Local Pieces
            </Link>{' '}
            in the Birch and Swinnerton-Dyer module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Szpiro’s Ratio"
          theme="violet"
          description={
            <p>
              For every hit up to a bound, and every record triple, compute log|Δ<sub>min</sub>| / log N and plot it against the quality. Point at a dot to name its
              triple.
            </p>
          }
        />
        <SzpiroScatter />
        <DeepDive title="Szpiro’s conjecture and why it is abc" accentColor="violet">
          <p>
            <strong>The statement.</strong> Szpiro’s conjecture says that for every ε &gt; 0 there is a constant C<sub>ε</sub> with |Δ<sub>min</sub>| ≤ C<sub>ε</sub> ·
            N<sup>6+ε</sup> for every elliptic curve over ℚ, where Δ<sub>min</sub> is the minimal discriminant and N the conductor. The ratio σ = log|Δ<sub>min</sub>| /
            log N is the Szpiro ratio, and the conjecture says it exceeds 6 + ε only finitely often.
          </p>
          <p>
            <strong>From Szpiro to abc.</strong> For a Frey curve, |Δ<sub>min</sub>| is (abc)² divided by at most 2<sup>8</sup>, and N is rad(abc) times a bounded power of
            2. Since abc &gt; c, Szpiro gives c² &lt; (abc)² ≪ rad(abc)<sup>6+ε</sup>, that is c ≪ rad(abc)<sup>3+ε</sup>: a weak form of abc with exponent 3 in
            place of 1. Joseph Oesterlé (1988) showed that a modified Szpiro conjecture, with max(|c₄|³, c₆²) in place of |Δ|, is equivalent to the full abc
            conjecture, and that abc implies Szpiro.
          </p>
          <p>
            <strong>From abc to Szpiro.</strong> Every elliptic curve over ℚ can be written with c₄³ − c₆² = 1728Δ. That is an equation of the shape a + b = c, after
            removing common factors, and abc applied to it bounds |Δ| by a power of the conductor. The data show the relation directly: σ is roughly 2·log(abc) /
            log rad(abc), which lies between 2q and 6q, so a curve with σ well above 6 needs a triple of high quality.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Finding the Bad Primes by Counting"
          theme="violet"
          description={
            <p>
              Count the points of the curve modulo every odd prime up to a limit. At most primes the count wanders within Hasse’s bound; at the primes of abc the
              curve has a node and a<sub>p</sub> is +1 or −1.
            </p>
          }
        />
        <BadPrimesByCounting />
        <DeepDive title="Why the Frey curve proved Fermat" accentColor="violet">
          <p>
            Frey’s idea in the mid-1980s was to apply the curve to a supposed solution of Fermat’s equation, a = x<sup>p</sup>, b = y<sup>p</sup>, c = z<sup>p</sup>. Then
            Δ = 16(xyz)<sup>2p</sup> is a perfect p-th power apart from a bounded part, while the conductor is only rad(xyz) times a power of 2. Jean-Pierre Serre
            formulated what was needed, and Ken Ribet proved it in 1986: the curve’s mod-p Galois representation would come from a modular form of level 2, and
            there are none. So the curve cannot be modular. Andrew Wiles, with Richard Taylor, proved in 1994 that semistable elliptic curves are modular, and the
            supposed solution cannot exist.
          </p>
          <p>
            The same curve, used with abc in place of modularity, gives Fermat for all large exponents at once, and abc would also bound how unusual any Frey curve
            can be. See{' '}
            <Link href="/abc-conjecture/fermat-from-abc" className={LINK}>
              Fermat from abc
            </Link>{' '}
            for that argument, and{' '}
            <Link href="/langlands-program/modularity" className={LINK}>
              Modularity
            </Link>{' '}
            in the Langlands Program module for Wiles’s proof.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>The Frey curve y² = x(x − a)(x + b) of a triple has discriminant 16(abc)² and conductor rad(abc) up to a power of 2.</li>
          <li>Every odd prime of abc gives a node, multiplicative reduction, so it divides the conductor exactly once.</li>
          <li>Szpiro’s conjecture, |Δmin| ≪ N<sup>6+ε</sup>, applied to Frey curves gives abc with exponent 3; a modified form is equivalent to abc (Oesterlé, 1988).</li>
          <li>The Szpiro ratio of a Frey curve lies roughly between 2q and 6q, so curves with large ratios come from triples of high quality.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/quality-and-hits" className={LINK}>
            Quality and Hits
          </Link>{' '}
          for the triples themselves,{' '}
          <Link href="/abc-conjecture/fermat-from-abc" className={LINK}>
            Fermat from abc
          </Link>
          , and the Birch and Swinnerton-Dyer module’s{' '}
          <Link href="/birch-swinnerton-dyer/local-pieces" className={LINK}>
            The Local Pieces
          </Link>{' '}
          for reduction types and Tamagawa numbers.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
