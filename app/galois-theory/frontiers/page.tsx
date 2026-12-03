'use client';

import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { InverseGaloisExplorer } from '@/components/GaloisTheory/Frontiers/InverseGaloisExplorer';
import { PAdicNumberVisualizer } from '@/components/GaloisTheory/Frontiers/PAdicNumberVisualizer';
import { AbsoluteGaloisPreview } from '@/components/GaloisTheory/Frontiers/AbsoluteGaloisPreview';

export default function FrontiersPage() {
  return (
    <GaloisTheoryPageLayout slug="frontiers">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Inverse Galois &amp; Frontiers
        </h2>
        <p className="text-foreground/80">
          Which groups can be the Galois group of some polynomial? Nobody knows in general. Here are
          three doors into the research that grew out of Galois&apos;s ideas.
        </p>
      </section>

      {/* Demo 1 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Inverse Galois Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a group in the catalog to see a polynomial that realizes it and its subgroup
          lattice.
        </p>
        <InverseGaloisExplorer />
        <DeepDive title="Inverse Galois Explorer" accentColor="purple">
          <p>
          The classical theory raises as many questions as it answers. The <strong>inverse Galois
          problem</strong> asks: given a finite group G, is there a polynomial over Q whose Galois
          group is G? This question remains open in full generality. Meanwhile, the <strong>absolute
          Galois group</strong> Gal(Q-bar/Q) — the symmetry group of all algebraic numbers — is
          one of the most mysterious and important objects in modern mathematics.
          </p>
          <p>
          For many finite groups, explicit polynomials over Q are known whose Galois groups realize
          that group. Browse a catalog of small groups — cyclic, dihedral, symmetric, alternating --
          and see their realizing polynomials and subgroup lattices.
          </p>
          <p>
            <strong>Key insight:</strong> Every symmetric group S<sub>n</sub> appears as Gal(f/Q) for some
            polynomial f (in fact, the &quot;generic&quot; degree-n polynomial has Galois group S<sub>n</sub>).
            Every abelian group appears by the Kronecker-Weber theorem. But for many non-abelian
            groups — including some simple groups — finding explicit realizing polynomials is an
            active area of research.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          p-adic Number Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a prime and a depth, then click a disc to zoom into it. Notice the same pattern of p
          smaller discs repeats at every level.
        </p>
        <PAdicNumberVisualizer />
        <DeepDive title="p-adic Number Visualizer" accentColor="purple">
          <p>
          The <strong>p-adic numbers</strong> Q<sub>p</sub> complete the rationals with respect to a metric
          where &quot;close&quot; means &quot;divisible by a high power of p.&quot; The p-adic
          integers Z<sub>p</sub> form a fractal-like nested structure: p residue classes, each subdivided
          into p sub-classes, infinitely deep. This perspective is central to modern Galois theory.
          </p>
          <p>
            <strong>Key insight:</strong> In the p-adic metric, 1 and 1 + p<sup>10</sup> are very close
            (they agree mod p<sup>10</sup>), while 1 and 2 might be far apart. This &quot;ultrametric&quot;
            topology gives Z<sub>p</sub> a totally disconnected, self-similar structure. Local-global
            principles connect p-adic solutions to rational solutions, making p-adic fields
            indispensable in modern number theory.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Absolute Galois Group
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Zoom In to add finite Galois groups one level at a time, and Zoom Out to remove
          them. Watch the groups grow quickly in size and complexity.
        </p>
        <AbsoluteGaloisPreview />
        <DeepDive title="The Absolute Galois Group" accentColor="purple">
          <p>
          The <strong>absolute Galois group</strong> Gal(Q-bar/Q) is the projective limit of all
          finite Galois groups over Q. It is a profinite group of uncountable cardinality, yet it
          encodes all the arithmetic of the rationals. Click to zoom through successive approximations
          and watch the structure grow in complexity.
          </p>
          <p>
            <strong>Key insight:</strong> Every finite quotient of Gal(Q-bar/Q) is the Galois
            group of some finite extension of Q. The full group is obtained as the limit of all
            these finite groups, connected by surjective maps. Understanding Gal(Q-bar/Q) is
            one of the deepest goals of algebraic number theory — Grothendieck called it
            &quot;the most remarkable mathematical object known.&quot;
          </p>
          <p>
            <strong>Active research</strong> — Galois theory connects to the Langlands program, etale cohomology, and arithmetic geometry
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Inverse Galois problem</strong> — solved for many groups, open in general</li>
          <li><strong>p-adic numbers</strong> — another completion of Q, with fractal structure</li>
          <li><strong>Absolute Galois group</strong> — Gal(Q-bar/Q) encodes the arithmetic of Q</li>
          <li><strong>Active research</strong> — Galois theory still drives modern number theory</li>
        </ul>
      </section>
    </GaloisTheoryPageLayout>
  );
}
