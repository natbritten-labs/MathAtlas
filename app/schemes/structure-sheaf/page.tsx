import type { Metadata } from 'next';
import { SchemesPageLayout } from '@/components/Schemes/SchemesPageLayout';
import { PageHeader, SummaryCard, SectionHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SheafGluingVisualizer } from '@/components/Schemes/StructureSheaf/SheafGluingVisualizer';

export const metadata: Metadata = {
  title: 'Sheaves & the Structure Sheaf | Schemes & Modern Algebraic Geometry | MathAtlas',
  description:
    'Learn how sheaves encode locally compatible data and how the structure sheaf O_X captures regular functions on a scheme.',
};

export default function StructureSheafPage() {
  return (
    <SchemesPageLayout slug="structure-sheaf">
      <PageHeader title="Sheaves &amp; the Structure Sheaf" theme="rose">
        <p>
          A <strong>sheaf</strong> keeps track of data on every open set, so that local pieces that
          agree on overlaps glue into one global piece. On Spec(R), the <strong>structure
          sheaf</strong> turns the ring into functions on the space.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Sheaf Gluing"
          description={
            <p>
              Use the sliders to reshape the sections on U<sub>1</sub>, U<sub>2</sub> and
              U<sub>3</sub>, or press the compatible and incompatible buttons. Only when every
              overlap matches do the pieces glue into one global section.
            </p>
          }
          theme="rose"
        />
        <SheafGluingVisualizer />
        <DeepDive title="Presheaves, Sheaves, and Sheafification" accentColor="rose">
          <p>
            A <strong>sheaf</strong> is a tool for organizing local data that can be glued
            together consistently. Think of it this way: if you know a function on each piece
            of a cover, and the functions agree on overlaps, there should be a unique global
            function matching them all. This &quot;local-to-global&quot; principle — formalized
            by the <strong>locality</strong> and <strong>gluing</strong> axioms — is what
            distinguishes a sheaf from a mere presheaf.
          </p>
          <p>
            A <strong>presheaf</strong> ℱ on a topological space X assigns a set (or
            ring, module, etc.) ℱ(U) to each open set U, together with restriction maps
            ℱ(U) &rarr; ℱ(V) whenever V &sube; U. A presheaf becomes a
            <strong>sheaf</strong> when it satisfies two axioms: <em>locality</em> (if a section
            restricts to zero on every piece of a cover, it is zero) and <em>gluing</em> (if
            sections on overlapping pieces agree, they glue to a global section).
          </p>
          <p>
            Not every presheaf is a sheaf, but every presheaf has a canonical
            <strong> sheafification</strong> — the &quot;closest&quot; sheaf that agrees with
            the presheaf on stalks. Sheafification adds exactly the missing glued sections.
            This process is analogous to completing a metric space: you don&apos;t change the
            local picture, but you ensure global consistency.
          </p>
        </DeepDive>
        <DeepDive title="The Structure Sheaf and Local Rings" accentColor="rose">
          <p>
            The <strong>structure sheaf</strong> 𝒪<sub>X</sub> on Spec(R) assigns to each
            basic open set D(f) the localization R<sub>f</sub> — the ring obtained by formally
            inverting f. This is the algebraic analog of &quot;regular functions that are allowed
            to have f in the denominator.&quot; The stalk at a prime 𝔭 is the local ring
            R<sub>𝔭</sub>, giving an infinitesimal picture of the geometry at that point.
            Together, the topological space and the structure sheaf form a <em>locally ringed
            space</em> — the foundation of scheme theory.
          </p>
          <p>
            On X = Spec(R), the structure sheaf 𝒪<sub>X</sub> is defined by
            𝒪<sub>X</sub>(D(f)) = R<sub>f</sub>. For a general open set U, sections
            of 𝒪<sub>X</sub>(U) are functions that locally look like fractions a/f
            with f not vanishing. The key computation is the <strong>stalk</strong> at a prime
            𝔭: the direct limit over all open neighborhoods of 𝔭 gives
            𝒪<sub>X,𝔭</sub> = R<sub>𝔭</sub>, the localization of R at 𝔭.
          </p>
          <p>
            The local ring R<sub>𝔭</sub> has a unique maximal ideal 𝔭R<sub>𝔭</sub>,
            and its residue field is the &quot;value&quot; of a function at the point 𝔭.
            This is why we call (Spec(R), 𝒪<sub>X</sub>) a <strong>locally ringed
            space</strong> — the stalk at every point is a local ring. The local ring captures
            infinitesimal information: its dimension tells you the local dimension, and its
            regularity tells you whether the point is smooth.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A sheaf glues local data that agrees on overlaps into unique global data.</li>
          <li>The structure sheaf assigns the localization R<sub>f</sub> to each basic open D(f).</li>
          <li>The stalk at a prime 𝔭 is the local ring R<sub>𝔭</sub>.</li>
          <li>Sheafification adds the missing glued sections without changing stalks.</li>
        </ul>
      </SummaryCard>
    </SchemesPageLayout>
  );
}
