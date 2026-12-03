import type { Metadata } from 'next';
import { SchemesPageLayout } from '@/components/Schemes/SchemesPageLayout';
import { PageHeader, SummaryCard, SectionHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FiberVisualizer } from '@/components/Schemes/MorphismsFibers/FiberVisualizer';
import { PrimeSplitting } from '@/components/Schemes/MorphismsFibers/PrimeSplitting';

export const metadata: Metadata = {
  title: 'Morphisms & Fiber Products | Schemes & Modern Algebraic Geometry | MathAtlas',
  description:
    'Understand morphisms of schemes, fiber products, base change, and scheme-theoretic fibers.',
};

export default function MorphismsFiberProductsPage() {
  return (
    <SchemesPageLayout slug="morphisms-fiber-products">
      <PageHeader title="Morphisms &amp; Fiber Products" theme="rose">
        <p>
          A morphism of schemes is a map of spaces that also pulls back functions. Its fibers can be
          fatter than plain preimages: they remember where points collide.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Fibers of a Morphism"
          description={
            <p>
              Drag the base point y, or press Animate, to move along the base of the parabola y =
              x&sup2;. Watch the fiber go from two points, to a single fat point at y = 0, to a fibre with no real points at all.
            </p>
          }
          theme="rose"
        />
        <FiberVisualizer />
        <DeepDive title="Morphisms, Pullback and Fat Fibres" accentColor="rose">
          <p>
            A <strong>morphism of schemes</strong> f: X &rarr; Y is a continuous map together with
            a pullback of functions f<sup>#</sup>: 𝒪<sub>Y</sub> &rarr;
            f<sub>*</sub>𝒪<sub>X</sub>, and the pullback must respect vanishing: on stalks,
            functions that vanish at f(x) pull back to functions that vanish at x. For affine
            schemes, a morphism Spec(S) &rarr; Spec(R) is exactly a ring map R &rarr; S, with the
            direction reversed.
          </p>
          <p>
            The demo is the projection of the parabola to the y-axis, which comes from the ring map
            k[y] &rarr; k[x, y]/(y &minus; x&sup2;) &cong; k[x] sending y to x&sup2;. The fibre over a
            point y = c is not just a set of preimages but a scheme, Spec k[x]/(x&sup2; &minus; c).
            For c &gt; 0 it is two reduced points, &plusmn;&radic;c. For c &lt; 0 the real picture
            shows nothing, yet over ℝ the fibre is Spec ℝ[x]/(x&sup2; &minus; c) &cong; Spec
            ℂ: not empty but a single point with a bigger residue field, and over ℂ it
            splits back into two. At c = 0 it is Spec
            k[x]/(x&sup2;), the fat point: the two preimages have collided, and the nilpotent x
            remembers that they did. Counted with this multiplicity, every fibre has degree 2, and
            that constancy is what makes the family flat.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Primes Split in ℤ[i]"
          theme="rose"
          description={
            <p>
              The same picture over the integers. Spec ℤ[i] lies over Spec ℤ, and each prime has a
              fibre: two points, one bigger point, or a fat point. Click a prime, switch rings, and
              push the bound up to watch the proportions settle.
            </p>
          }
        />
        <PrimeSplitting />
        <DeepDive title="Fibres Are Fibre Products" accentColor="rose">
          <p>
            The <strong>fibre product</strong> X &times;<sub>S</sub> Y is the universal scheme mapping
            to X and Y compatibly over S, and for affine schemes it is the tensor product:
            Spec(A) &times;<sub>Spec R</sub> Spec(B) = Spec(A &otimes;<sub>R</sub> B). The fibre of
            f: X &rarr; S over a point s is the fibre product with that point, X &times;<sub>S</sub>{' '}
            Spec k(s). This is <strong>base change</strong>: pulling X back along the inclusion of a
            point.
          </p>
          <p>
            For Spec ℤ[i] &rarr; Spec ℤ, the fibre over (p) is Spec(ℤ[x]/(x&sup2; + 1)
            &otimes;<sub>ℤ</sub> 𝔽<sub>p</sub>) = Spec 𝔽<sub>p</sub>[x]/(x&sup2; + 1), so the whole
            picture comes from factoring x&sup2; + 1 mod p. If &minus;1 is a square mod p, which
            happens for p &equiv; 1 mod 4, it factors into two linear pieces and the fibre is two
            points: p <strong>splits</strong>, and indeed p = a&sup2; + b&sup2; = (a + bi)(a &minus; bi),
            Fermat&rsquo;s two-squares theorem. For p &equiv; 3 mod 4 it stays irreducible and the
            fibre is one point with residue field 𝔽<sub>p&sup2;</sub>: p is <strong>inert</strong>.
            Over 2, x&sup2; + 1 = (x + 1)&sup2;, and the fibre is a fat point exactly like the
            parabola&rsquo;s at c = 0: 2 <strong>ramifies</strong>, 2 = &minus;i(1 + i)&sup2;.
          </p>
          <p>
            Other rings behave the same way with different rules: ℤ[&radic;2] splits p &equiv;
            &plusmn;1 mod 8, ℤ[&omega;] splits p &equiv; 1 mod 3, and ℤ[&#8731;2] can split into
            three points, one point and a bigger one, or stay whole. The proportions are governed by{' '}
            <strong>Chebotarev&rsquo;s density theorem</strong>: each pattern occurs with frequency
            equal to the share of the Galois group it corresponds to. For the quadratic rings that
            is one half split and one half inert. For ℤ[&#8731;2], whose Galois closure has group
            S<sub>3</sub>, it is one sixth, one half and one third, and the tally converges to
            those numbers as you raise the bound.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A morphism is a continuous map plus a compatible pullback of functions.</li>
          <li>Scheme-theoretic fibers can be fat, recording tangency and multiplicity.</li>
          <li>For affine schemes, the fiber product is the tensor product of rings.</li>
          <li>The fibre of Spec ℤ[i] over p is Spec 𝔽<sub>p</sub>[x]/(x² + 1): split, inert or ramified.</li>
        </ul>
      </SummaryCard>
    </SchemesPageLayout>
  );
}
