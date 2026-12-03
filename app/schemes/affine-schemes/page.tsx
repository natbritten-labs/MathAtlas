import type { Metadata } from 'next';
import { SchemesPageLayout } from '@/components/Schemes/SchemesPageLayout';
import { PageHeader, SummaryCard, SectionHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FatPointVisualizer } from '@/components/Schemes/AffineSchemes/FatPointVisualizer';

export const metadata: Metadata = {
  title: 'Affine Schemes | Schemes & Modern Algebraic Geometry | MathAtlas',
  description:
    'Explore affine schemes as locally ringed spaces, the equivalence with commutative rings, and nilpotent elements as infinitesimal data.',
};

export default function AffineSchemesPage() {
  return (
    <SchemesPageLayout slug="affine-schemes">
      <PageHeader title="Affine Schemes" theme="rose">
        <p>
          Every commutative ring is a geometric space, and every ring map is a map of spaces. Some of
          these spaces have a point that secretly remembers a tangent direction: a <strong>fat
          point</strong>.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Fat Point Visualizer"
          description={
            <p>
              Slide the point along the curve, or press Animate, then tick &ldquo;Show
              tangent&rdquo; to swap the ordinary point Spec(k) for the fat point
              Spec(k[&epsilon;]/(&epsilon;&sup2;)). Notice the fat point carries a tangent direction
              with it.
            </p>
          }
          theme="rose"
        />
        <FatPointVisualizer />
        <DeepDive title="The Ring&ndash;Scheme Dictionary" accentColor="rose">
          <p>
            An <strong>affine scheme</strong> is the triple (Spec(R),
            𝒪<sub>Spec(R)</sub>, R) — a topological space with a structure sheaf, built
            from a single commutative ring R. The remarkable theorem is that this construction
            gives an <strong>equivalence of categories</strong> between affine schemes and
            commutative rings (with arrows reversed). Every ring <em>is</em> a geometric space,
            and every morphism of rings <em>is</em> a geometric map. This is the heart of
            Grothendieck&apos;s revolution: algebra and geometry become two languages for the
            same mathematics.
          </p>
          <p>
            The functor Spec establishes a contravariant equivalence: ring homomorphisms
            R &rarr; S correspond to scheme morphisms Spec(S) &rarr; Spec(R). Surjections
            R ↠ R/I correspond to closed immersions V(I)
            ↪ Spec(R). Localizations R &rarr; R<sub>f</sub> correspond to
            open immersions D(f) ↪ Spec(R). The entire geometric structure —
            subschemes, intersections, fibers — is encoded in ring-theoretic operations.
          </p>
          <p>
            Global sections of the structure sheaf recover the ring:
            𝒪<sub>X</sub>(Spec(R)) = R. This means the ring R is both the input to the
            construction and the output of taking global functions. No information is lost
            in the passage from algebra to geometry and back.
          </p>
        </DeepDive>
        <DeepDive title="Nilpotents, Fat Points, and Infinitesimal Geometry" accentColor="rose">
          <p>
            A striking consequence is that affine schemes can carry <strong>nilpotent</strong>
            elements — things like &epsilon; with &epsilon;&sup2; = 0. The
            &quot;fat point&quot; Spec(k[&epsilon;]/(&epsilon;&sup2;)) has only one topological
            point but remembers a tangent direction. Classical varieties, which are always
            reduced (no nilpotents), cannot see this infinitesimal structure. Scheme theory
            can, and that extra information is essential for intersection theory, deformation
            theory, and moduli problems.
          </p>
          <p>
            Consider the ring k[&epsilon;]/(&epsilon;&sup2;). It has one prime ideal
            (&epsilon;), so Spec(k[&epsilon;]/(&epsilon;&sup2;)) is a single point — but it
            is <em>not</em> the same as Spec(k). The nilpotent element &epsilon; remembers a
            tangent vector. A map from this &quot;fat point&quot; into a scheme X is the same
            data as a point of X plus a tangent vector at that point. This is the scheme-theoretic
            definition of the tangent space.
          </p>
          <p>
            A scheme is <strong>reduced</strong> if its structure sheaf has no nilpotent
            sections — equivalently, if every stalk R<sub>𝔭</sub> has no nilpotents. The
            reduced scheme X<sub>red</sub> associated to X has the same topological space but
            &quot;kills&quot; all nilpotents. Classical varieties are always reduced, so scheme
            theory strictly generalizes the classical setting by allowing nilpotent (infinitesimal)
            structure.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Spec turns rings into affine schemes, reversing the direction of maps.</li>
          <li>The fat point Spec(k[&epsilon;]/(&epsilon;&sup2;)) is one point plus a tangent direction.</li>
          <li>Nilpotents record tangency and multiplicity that classical varieties miss.</li>
          <li>A reduced scheme has no nilpotents, like a classical variety.</li>
        </ul>
      </SummaryCard>
    </SchemesPageLayout>
  );
}
