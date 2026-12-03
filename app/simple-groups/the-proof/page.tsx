'use client';

import { SimpleGroupsPageLayout } from '@/components/SimpleGroups/SimpleGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SimpleGroupsPeriodicTable } from '@/components/SimpleGroups/SimpleGroupsPeriodicTable';

export default function TheProofPage() {
  return (
    <SimpleGroupsPageLayout slug="the-proof">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">The Enormous Theorem</h2>
        <p className="text-foreground/80">
          Every finite simple group is cyclic of prime order, alternating, of Lie type, or one of 26 sporadic groups.
          The statement fits on one table. Its proof fills roughly 10,000 pages by more than 100 mathematicians, and its
          last gap was not closed until 2004.
        </p>
      </section>

      {/* Demo: the periodic table */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">A Periodic Table of Finite Simple Groups</h2>
        <p className="text-foreground/80 mb-4">
          Each column is a family, with its smallest members underneath; the 26 sporadic groups sit below. Tap a family
          or a group for its order formula, exact orders, Dynkin diagram and history. Drag the year back to watch the
          table empty out to Galois in 1832.
        </p>
        <SimpleGroupsPeriodicTable />
        <DeepDive title="Reading the Table" accentColor="amber">
          <p>
            The first two columns are the easy families: the cyclic groups Z/pZ, which are the only abelian simple
            groups, and the alternating groups Aₙ for n ≥ 5. The next sixteen columns are the groups of{' '}
            <strong>Lie type</strong>, each labelled by a Dynkin diagram and a finite field with q elements. Nine are
            untwisted, one for each connected Dynkin diagram (Aₙ, Bₙ, Cₙ, Dₙ, G₂, F₄, E₆, E₇, E₈). Seven more come from twisting by a symmetry of the diagram: ²Aₙ, ²Dₙ, ²E₆ and ³D₄ use ordinary
            symmetries, while the Suzuki and Ree groups ²B₂, ²G₂ and ²F₄ use a stranger one that swaps long and short
            roots and only exists in characteristic 2 or 3.
          </p>
          <p>
            The smallest members under each column are computed, not typed in: the demo evaluates the order formula for
            small ranks and fields, discards the eight small cases that are not simple (such as PSL(2, 2) ≅ S₃ and
            Sz(2), of order 20), and sorts. Some groups appear twice, because small members of different families
            coincide: A₅ ≅ A₁(4) ≅ A₁(5), A₆ ≅ A₁(9), A₈ ≅ A₃(2), and B₂(3) ≅ ²A₃(2). Equal orders do not always mean
            equal groups, though: A₂(4) and A₃(2) both have 20,160 elements and are not isomorphic.
          </p>
          <p>
            One group sits awkwardly. ²F₄(2) is not simple, but its subgroup of index 2, the <strong>Tits group</strong>{' '}
            ²F₄(2)′ of order 17,971,200, is. Some authors list it with the Ree groups, as here, and some count it as a
            27th sporadic group.
          </p>
        </DeepDive>
        <DeepDive title="Gorenstein&apos;s Program" accentColor="amber">
          <p>
            Look at the timeline under the table: all 21 sporadic groups found after Mathieu&apos;s five appear between
            1965, just after the first dashed line, and 1976. The opening was the <strong>Feit–Thompson theorem</strong> (1963): every group of odd order
            is solvable, so every non-abelian simple group has even order and contains <strong>involutions</strong>,
            elements of order 2. Its proof took 255 pages of the <em>Pacific Journal of Mathematics</em>.
          </p>
          <p>
            Involutions were the handle. Brauer and Fowler had shown in 1955 that only finitely many simple groups have
            an involution with a given centralizer, so a simple group can be pinned down by the centralizers of its
            involutions. In the early 1970s <strong>Daniel Gorenstein</strong> laid out a programme, in 16 steps, for
            running this idea through every case, split by the 2-rank of the group. Its tools included signalizer
            functors, Thompson&apos;s classification of N-groups, the theory of components, and Brauer&apos;s modular
            characters. Several sporadic groups, among them Janko&apos;s, Lyons&apos;s and O&apos;Nan&apos;s, turned
            up as unexpected answers to exactly these centralizer problems.
          </p>
        </DeepDive>
        <DeepDive title="1983, the Quasithin Gap, and the Second Proof" accentColor="amber">
          <p>
            Gorenstein announced the classification complete in 1983, the second dashed line. But the{' '}
            <strong>quasithin</strong> case had never been fully written up: Geoffrey Mason&apos;s manuscript was never
            published and had gaps. Michael Aschbacher and Stephen Smith finally closed it in 2004 with two volumes of
            about 1,200 pages, the last dashed line. Drag the year slider to 1990 and the table is full while the
            caption says the proof still has a gap: that was the real state of affairs for two decades.
          </p>
          <p>
            The &quot;10,000 pages&quot; are spread over several hundred journal articles by more than 100 authors,
            written over three decades with different notation, so no one person has checked them all. Since the 1980s
            Gorenstein, Richard Lyons and Ronald Solomon have been writing a <strong>second-generation proof</strong>, a
            single coherent series planned at twelve volumes; Lyons and Solomon continued after Gorenstein&apos;s death
            in 1992, and most volumes are now in print. Even so, the theorem explains <em>which</em> groups exist, not{' '}
            <em>why</em> the sporadic ones do.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Two easy families, sixteen families of Lie type and 26 sporadic groups: that is every finite simple group.</li>
          <li>Feit–Thompson (1963) guaranteed involutions, and Gorenstein&apos;s programme classified groups by them.</li>
          <li>Announced complete in 1983, the proof was only finished in 2004.</li>
        </ul>
      </section>
    </SimpleGroupsPageLayout>
  );
}
