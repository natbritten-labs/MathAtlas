import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { StatusBoard } from '@/components/KakeyaConjecture/WhereItStands/StatusBoard';
import { BoundsChart } from '@/components/KakeyaConjecture/WhereItStands/BoundsChart';
import { ImplicationWeb } from '@/components/KakeyaConjecture/WhereItStands/ImplicationWeb';

export const metadata: Metadata = {
  title: 'Where It Stands | The Kakeya Conjecture | MathAtlas',
  description:
    'A dated status board for the Kakeya problem in December 2026: proved in ℝ² and ℝ³, the best proved bounds in higher dimensions, unverified 2026 claims, finite fields, and the Fourier-analytic conjectures that imply Kakeya.',
};

const LINK = 'text-module hover:underline';

export default function WhereItStandsPage() {
  return (
    <KakeyaConjecturePageLayout slug="where-it-stands">
      <PageHeader title="Where It Stands" theme="fuchsia">
        <p>
          The Kakeya set conjecture is proved in the plane (Davies, 1971) and in three dimensions (Wang and Zahl, 2025). From dimension four on it is open, and so is
          the stronger maximal function conjecture from dimension three on. In the autumn of 2026 three manuscripts from OpenAI claimed much more; none has been
          refereed or independently checked. This board records where each question stands <strong>as of December 2026</strong>, with its source and date. Emerald
          marks what is proved, <strong>violet</strong> what is open or unverified, and orange published records.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Board"
          theme="fuchsia"
          description={<p>Filter by status or by area. Hollow violet marks open problems; half-filled violet marks claims awaiting verification.</p>}
        />
        <ClientOnly minHeight={1100}>
          <StatusBoard />
        </ClientOnly>
        <DeepDive title="The 2026 claims" accentColor="fuchsia">
          <p>
            OpenAI&rsquo;s public openai/math repository, opened on 6 October 2026, holds two Kakeya manuscripts dated September 2026: &ldquo;The Kakeya
            maximal conjecture in three dimensions&rdquo; (23 September, 97 pages) and &ldquo;Every Four-Dimensional Kakeya Set Has Full Hausdorff
            Dimension&rdquo; (24 September, 175 pages). No Lean proof was released for the four-dimensional paper (google-deepmind/formal-conjectures issue 6910,
            7 October 2026), and no refereeing or independent check of either has been reported.
          </p>
          <p>
            On 26 October 2026 OpenAI announced a 59-page manuscript dated 25 October 2026, &ldquo;Local smoothing for the Euclidean wave equation&rdquo;,
            claiming Sogge&rsquo;s local smoothing conjecture in every spatial dimension n ≥ 2. Its abstract also claims the Bochner–Riesz conjecture, the
            Kakeya and Nikodym maximal conjectures, and so full dimension for Kakeya sets in every ℝⁿ. A Lean formalisation targeting these statements was released
            with it. As of December 2026 neither the paper nor the formalisation has been refereed or independently checked, so all three claims are recorded as
            unverified, and the status of the problems they address is unchanged here.
          </p>
          <p>
            Hong Wang received the Fields Medal at the International Congress of Mathematicians in Philadelphia in July 2026, cited for work including the Kakeya
            conjecture in three dimensions. Her earlier prizes include the Salem and Ostrowski prizes (2025) and the Clay Research Award and New Horizons Prize (2026).
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Best Proved Bounds in ℝⁿ"
          theme="fuchsia"
          description={
            <p>
              The best proved lower bounds for the dimension of Kakeya sets in dimensions 2 to 12, computed from the formulas in the papers, against the conjectured
              value n.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <BoundsChart />
        </ClientOnly>
        <DeepDive title="Where the formulas come from" accentColor="fuchsia">
          <p>
            Wolff’s hairbrush (1995) gives (n + 2)/2 in every dimension, the bound behind{' '}
            <Link href="/kakeya-conjecture/hairbrushes-and-arithmetic" className={LINK}>
              Hairbrushes and Arithmetic
            </Link>
            . Bourgain’s arithmetic approach (1999) gives Minkowski dimension at least 13n/25 + 12/25, and Katz and Tao (1999) improved this to Hausdorff dimension
            6n/11 + 5/11 and Minkowski dimension (4n + 3)/7. All of these grow like a constant times n, with constants between 1/2 and 4/7, so the gap to n grows
            with the dimension. Katz and Tao’s 2002 paper improved the constant for large n, and polynomial partitioning (Guth and Zahl, Hickman, Rogers and Zhang,
            Zahl) gave further gains in particular dimensions; those are not plotted.
          </p>
          <p>
            In ℝ⁴ the Katz–Zahl “planebrush” (arXiv February 2019, corrected October 2025; Rev. Mat. Iberoam. 2021) gives Hausdorff dimension at least 3.059. For
            the maximal function in ℝ⁴ the record is dimension 3.054, from Borges, Chan, Chen, Liu, Xi and Zhan (arXiv, November 2025). In ℝ³
            the record climbed from Drury’s 2 (1983) through Bourgain’s 7/3 and Wolff’s 5/2 to 5/2 plus tiny constants, before Wang and Zahl reached 3; see{' '}
            <Link href="/kakeya-conjecture/three-dimensions" className={LINK}>
              Three Dimensions
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Implies What"
          theme="fuchsia"
          description={
            <p>
              The Kakeya conjecture sits below several conjectures in Fourier analysis. Assume one and see everything it implies, computed by following the arrows.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <ImplicationWeb />
        </ClientOnly>
        <DeepDive title="Why the arrows point this way" accentColor="fuchsia">
          <p>
            Fefferman’s 1971 proof that the ball multiplier is unbounded uses Besicovitch sets: rectangles arranged like a Perron tree defeat any Lᵖ bound for p ≠ 2.
            The same construction shows that Bochner–Riesz bounds, if true, force Kakeya sets to be large. Bourgain observed in 1991 that the restriction conjecture
            implies the Kakeya set conjecture: waves from small caps of the sphere travel along tubes, and a restriction estimate controls how much those tubes can
            overlap. Tao showed in 1999 that Bochner–Riesz implies restriction, and local smoothing for the wave equation implies Bochner–Riesz. The arrows from the Kakeya set conjecture lead to weaker statements:
            Minkowski dimension is never smaller than Hausdorff dimension, and the Nikodym conjecture follows from Kakeya. See{' '}
            <Link href="/kakeya-conjecture/kakeya-and-fourier-analysis" className={LINK}>
              Kakeya and Fourier Analysis
            </Link>
            .
          </p>
          <p>
            No arrow back from Kakeya to restriction is known, so a proof of Kakeya in all dimensions would not by itself settle restriction. That is why the
            October 2026 local smoothing claim, if it survives checking, would matter well beyond Kakeya.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Proved: Kakeya sets have full dimension in ℝ² (Davies 1971) and ℝ³ (Wang and Zahl 2025); the maximal function is controlled in ℝ² (Córdoba 1977).</li>
          <li>Open: the maximal function conjecture in ℝ³, and both conjectures from ℝ⁴ on, where the best proved set bound is 3.059 (Katz and Zahl).</li>
          <li>Unverified: OpenAI’s claims of the maximal conjecture in ℝ³ and full dimension in ℝ⁴ (September 2026), and of local smoothing in all dimensions (October 2026).</li>
          <li>Settled over finite fields: Dvir (2008), with the sharp constant from Bukh and Chao (2021).</li>
          <li>Restriction, Bochner–Riesz and local smoothing each imply the Kakeya set conjecture, and all are open for n ≥ 3.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/kakeya-conjecture/three-dimensions" className={LINK}>
            Three Dimensions
          </Link>
          ,{' '}
          <Link href="/kakeya-conjecture/kakeya-over-finite-fields" className={LINK}>
            Kakeya over Finite Fields
          </Link>{' '}
          and{' '}
          <Link href="/kakeya-conjecture/kakeya-and-fourier-analysis" className={LINK}>
            Kakeya and Fourier Analysis
          </Link>{' '}
          in this module, and <ModuleLink href="/fourier">Fourier</ModuleLink> for the analysis behind the arrows.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
