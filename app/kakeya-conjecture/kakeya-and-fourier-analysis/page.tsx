import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { HalfPlaneMultiplier } from '@/components/KakeyaConjecture/Fourier/HalfPlaneMultiplier';
import { FeffermanRectangles } from '@/components/KakeyaConjecture/Fourier/FeffermanRectangles';
import { WavePackets } from '@/components/KakeyaConjecture/Fourier/WavePackets';

export const metadata: Metadata = {
  title: 'Kakeya and Fourier Analysis | The Kakeya Conjecture | MathAtlas',
  description:
    'Apply the half-plane multiplier to a thin rectangle with an FFT, measure Fefferman’s Perron-tree rectangles exactly, and sum waves from caps of the circle into wave packets that travel along tubes.',
};

const LINK = 'text-module hover:underline';

export default function KakeyaAndFourierAnalysisPage() {
  return (
    <KakeyaConjecturePageLayout slug="kakeya-and-fourier-analysis">
      <PageHeader title="Kakeya and Fourier Analysis" theme="fuchsia">
        <p>
          Cut a function&rsquo;s Fourier transform off outside a disc and transform back. In L² the result is never larger than the function, by Plancherel&rsquo;s theorem. It was natural to hope for the same in Lᵖ for p near 2, until Charles Fefferman showed in 1971 that it fails for every p ≠ 2, in every dimension from 2
          up. His counterexample is built from a Besicovitch set. Since then, Kakeya sets have been at the centre of the hardest questions in harmonic analysis.
        </p>
        <p>
          The link runs through tubes. A thin rectangle is the place where a function with Fourier transform in a narrow sector can live, and a wave from a small
          cap of a circle travels along a tube. Questions about Fourier transforms on curved sets become questions about how tubes in many directions can overlap.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Half-Plane and a Thin Rectangle"
          theme="fuchsia"
          description={
            <p>
              The half-plane multiplier keeps the frequencies ξ with ξ·e &gt; 0 and discards the rest. Apply it to the indicator of a long thin rectangle, computed
              with a 256 × 256 FFT, and look at the translate of the rectangle along its long side.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <HalfPlaneMultiplier />
        </ClientOnly>
        <DeepDive title="Why the constant does not depend on the shape" accentColor="fuchsia">
          <p>
            Write the half-plane multiplier as ½(1 + sign(ξ·e)). The multiplier sign(ξ·e) acts only on the variable along e, as the Hilbert transform H does on the
            real line, with a factor −i. So on each line parallel to e the operator is ½(f + iHf). The Hilbert transform of the indicator of [0, ℓ] is (1/π) log
            |x/(x − ℓ)|, which on [ℓ, 2ℓ] is at least (log 2)/π. Every line parallel to the long side meets the rectangle in an interval of length ℓ, so on the
            translate the output has modulus at least log 2 / 2π ≈ 0.110, however long and thin the rectangle is. Moving the translate further, to between 3ℓ and
            4ℓ, still leaves at least log(4/3) / 2π.
          </p>
          <p>
            Turning the half-plane breaks this. The lines along which the multiplier acts then cross the rectangle at an angle, and once the angle exceeds about
            width/length they miss it from most of the translate. A rectangle in direction e needs the half-plane with normal e.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Fefferman’s Rectangles"
          theme="fuchsia"
          description={
            <p>
              In each triangle of a Perron tree, place a thin parallelogram R<sub>j</sub> along its axis, and reflect it through the triangle&rsquo;s apex to get
              R̃<sub>j</sub>. The R<sub>j</sub> pile into the tree&rsquo;s small area; their reflections do not overlap at all. Both unions are computed exactly.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <FeffermanRectangles />
        </ClientOnly>
        <DeepDive title="From the disc to half-planes, and the contradiction" accentColor="fuchsia">
          <p>
            <strong>From discs to half-planes.</strong> A half-plane is a limit of huge discs: translate a disc of radius r so that it touches the boundary line from
            inside, and let r grow. If the disc multiplier were bounded on Lᵖ(ℝ²), so would be every half-plane multiplier, with the same bound. A general fact
            about bounded operators on Lᵖ upgrades this to sequences: for any half-planes H<sub>j</sub> and functions f<sub>j</sub>,
          </p>
          <p className="text-center">‖(Σ |T<sub>H<sub>j</sub></sub> f<sub>j</sub>|²)<sup>1/2</sup>‖<sub>p</sub> ≤ C ‖(Σ |f<sub>j</sub>|²)<sup>1/2</sup>‖<sub>p</sub>.</p>
          <p>This reduction is known as Meyer&rsquo;s lemma.</p>
          <p>
            <strong>The contradiction.</strong> Take f<sub>j</sub> = χ<sub>R<sub>j</sub></sub> and H<sub>j</sub> the half-plane matched to the direction of R
            <sub>j</sub>. On R̃<sub>j</sub>, three lengths along, |T<sub>H<sub>j</sub></sub> f<sub>j</sub>| ≥ c = log(4/3) / 2π. Since the R̃<sub>j</sub> are
            disjoint, the left side to the power p is at least c<sup>p</sup> Σ |R̃<sub>j</sub>| = c<sup>p</sup> Σ |R<sub>j</sub>|. For p &lt; 2, Hölder&rsquo;s
            inequality on E = ∪R<sub>j</sub> bounds the right side to the power p by C<sup>p</sup> |E|<sup>1−p/2</sup> (Σ |R<sub>j</sub>|)<sup>p/2</sup>.
            Together:
          </p>
          <p className="text-center">(Σ |R<sub>j</sub>| / |∪R<sub>j</sub>|)<sup>1−p/2</sup> ≤ (C/c)<sup>p</sup>.</p>
          <p>
            The left side is the ratio in the demo, |∪R̃<sub>j</sub>| / |∪R<sub>j</sub>|, and Perron trees make it as large as we like. So no constant C exists,
            and the disc multiplier is unbounded on Lᵖ for p &lt; 2; for p &gt; 2 the same follows by duality. Fefferman&rsquo;s 1971 paper (Annals of
            Mathematics 94) carried this out in every dimension n ≥ 2. One consequence: the partial Fourier integrals of an Lᵖ function over balls of growing radius
            need not converge to it in Lᵖ when p ≠ 2.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Waves along Tubes"
          theme="fuchsia"
          description={
            <p>
              Put a function f on the unit circle and form Ef(x) = ∫ f(ξ) e<sup>2πi x·ξ</sup> dσ(ξ), a superposition of plane waves with frequencies on the circle.
              Choose caps of the circle, aim each one&rsquo;s wave packet, and watch the tubes appear.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <WavePackets />
        </ClientOnly>
        <DeepDive title="Restriction, Bochner–Riesz and local smoothing" accentColor="fuchsia">
          <p>
            Stein&rsquo;s <strong>restriction conjecture</strong> asks for which p the extension operator E is bounded from functions on a sphere (or a paraboloid)
            to Lᵖ(ℝⁿ). In the plane it was proved by Fefferman (1970) and Zygmund (1974); in ℝ³ and above no refereed proof exists. Bourgain showed in 1991 why it is a Kakeya
            problem: split the sphere into caps of radius R<sup>−1/2</sup>, and inside a ball of radius R each piece of Ef is a sum of wave packets living on tubes of
            width R<sup>1/2</sup> and length R, pointing in the directions normal to the caps. If the tubes from different caps could be packed into a small set,
            the packets could be made to pile up there, and Ef would be too large. So the restriction conjecture implies the Kakeya conjecture. The converse fails in
            this simple form, because Ef also depends on how the packets interfere, which the demo shows.
          </p>
          <p>
            The <strong>Bochner–Riesz conjecture</strong> replaces the sharp disc cut-off, which Fefferman showed is hopeless, by the smoothed multiplier (1 − |ξ|²)
            <sup>λ</sup> and asks for which λ and p it is bounded. In the plane Carleson and Sjölin proved it in 1972; in higher dimensions no refereed proof exists,
            and it too implies the Kakeya conjecture, by Fefferman&rsquo;s argument above. Tao showed in 1999 that it implies the restriction conjecture as well.
          </p>
          <p>
            A third, Sogge&rsquo;s <strong>local smoothing</strong> conjecture for the wave equation, sits above all of these: it implies Bochner–Riesz, and
            so restriction and Kakeya. Guth, Wang and Zhang proved it in 2 + 1 dimensions (Annals, 2020). On 26 October 2026 OpenAI announced a manuscript,
            &ldquo;Local smoothing for the Euclidean wave equation&rdquo;, with a Lean proof of the conjecture in every dimension, which would give Bochner–Riesz, restriction for the sphere and the Kakeya conjecture in
            all dimensions. As of 24 December 2026 the Lean proof has been <strong>re-checked independently</strong>, by the outside reviewer MathVet, and the paper has not been
            refereed. The status of each conjecture is kept in{' '}
            <Link href="/kakeya-conjecture/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            The half-plane multiplier sends a fixed fraction of a thin rectangle onto its translate along the long side, whatever the rectangle&rsquo;s proportions.
          </li>
          <li>
            In a Perron tree, rectangles in many directions overlap heavily while their translates are disjoint; the ratio of the two areas is unbounded. With
            Meyer&rsquo;s lemma this shows the disc multiplier is unbounded on Lᵖ for every p ≠ 2 (Fefferman, 1971).
          </li>
          <li>Waves from small caps of a circle travel along tubes, so Fourier restriction, Bochner–Riesz and local smoothing all imply the Kakeya conjecture.</li>
          <li>
            Restriction and Bochner–Riesz were proved in the plane in the 1970s. In higher dimensions they rest on a Lean proof of October 2026, re-checked independently and not yet refereed.
          </li>
        </ul>
        <p className="mt-3">
          See also:{' '}
          <Link href="/kakeya-conjecture/besicovitch-sets" className={LINK}>
            Besicovitch Sets
          </Link>
          ,{' '}
          <Link href="/kakeya-conjecture/tubes-and-the-maximal-function" className={LINK}>
            Tubes and the Maximal Function
          </Link>
          , and <ModuleLink href="/fourier">Fourier</ModuleLink>.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
