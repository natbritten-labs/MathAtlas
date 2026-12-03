'use client';

import Link from 'next/link';
import { RamseyTheoryPageLayout } from '@/components/RamseyTheory/RamseyTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClebschPartition } from '@/components/RamseyTheory/MoreColours/ClebschPartition';
import { FieldConstruction } from '@/components/RamseyTheory/MoreColours/FieldConstruction';
import { TriangleHunt } from '@/components/RamseyTheory/MoreColours/TriangleHunt';
import { MulticolourLadder } from '@/components/RamseyTheory/MoreColours/MulticolourLadder';

export default function MoreColoursPage() {
  return (
    <RamseyTheoryPageLayout slug="more-colours">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Six Becomes Seventeen
        </h2>
        <p className="text-foreground/80">
          With two colours a triangle is forced at six vertices. Add a third colour and
          the threshold jumps to seventeen.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          One Hundred and Twenty Edges, Three Ways
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch two colours off and look at what is left: every vertex has five edges and
          still no triangle. Then try the grid layout.
        </p>
        <ClebschPartition />
        <DeepDive title="One Hundred and Twenty Edges, Three Ways" accentColor="rose">
          <p>
            Two colours force a monochromatic triangle at six vertices. Add a third
            colour and the threshold does not creep up to seven or eight — it goes
            to <strong>seventeen</strong>. Sixteen vertices can be three-coloured
            with no triangle in any single colour; seventeen cannot, no matter what
            you try.
          </p>
          <p>
            That number is written R(3,3,3), and Robert Greenwood and Andrew
            Gleason determined it in 1955. It remains the only non-trivial
            multicolour triangle Ramsey number anybody has ever pinned down. Seventy
            years of computing power later, the four-colour version is still known
            only to lie somewhere between 51 and 62.
          </p>
          <p>
            Here is the witness. Sixteen vertices, 120 edges, split into three
            classes of exactly 40 — and not one of those classes contains a
            triangle. Each class is 5-regular, and all three are the same graph:
            the <strong>Clebsch graph</strong>, an exceptional object that turns up
            repeatedly in extremal combinatorics and is doing all the work here.
          </p>
          <p>
            <strong>Try it:</strong> Switch two colours off and look at what is
            left. Every vertex has exactly five edges, the graph looks
            unremarkable, and yet no three of those vertices are mutually joined.
            Then switch to the grid layout, where the vertices sit at the sixteen
            four-bit patterns and the arithmetic behind the arrangement starts to
            show through.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Colouring Is a Calculation
        </h2>
        <p className="text-foreground/80 mb-4">
          Walk the five steps from the polynomial x⁴ + x + 1 to the colouring. On the last
          step, click cells in the difference table to see which coset decides each edge.
        </p>
        <FieldConstruction />
        <DeepDive title="The Colouring Is a Calculation" accentColor="rose">
          <p>
            Nobody found that partition by searching. It falls out of the field
            with sixteen elements. GF(16) has fifteen nonzero elements under
            multiplication, fifteen factors as three times five, and a cyclic group
            of order fifteen has exactly one subgroup of order five. That subgroup
            has three cosets, the cosets have five elements each, and{' '}
            <strong>the three cosets are the three colours</strong>.
          </p>
          <p>
            <strong>Try it:</strong> Walk the five steps. The only input is the
            polynomial x⁴ + x + 1; everything after that — the generator, the
            subgroup, the cosets, the colouring — is forced. On the last step,
            click cells in the difference table to see which coset decides each
            edge.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Now Add One More Person
        </h2>
        <p className="text-foreground/80 mb-4">
          Colour the sixteen spokes to a seventeenth vertex however you like, then press
          Find the best possible. The best any colouring can do is five triangles.
        </p>
        <TriangleHunt />
        <DeepDive title="Now Add One More Person" accentColor="rose">
          <p>
            Sixteen works. The whole content of R(3,3,3) = 17 is that seventeen
            does not — and since the sixteen-vertex colouring above is one of
            only two that work (up to symmetry), the honest test is to keep it and try to
            attach a seventeenth vertex without damage. You get sixteen new edges
            and complete freedom over their colours.
          </p>
          <p>
            <strong>Try it:</strong> Colour the sixteen spokes however you like,
            then press <em>Find the best possible</em>. The search covers every
            one of the 3¹⁶ assignments and the answer is five monochromatic
            triangles. Not one. Five. The seventeenth vertex has nowhere to go.
          </p>
          <p>
            The reason is two short observations stacked together. Sixteen spokes
            into three colours puts at least six spokes in one colour — pigeonhole.
            And the largest collection of vertices with no edge between them inside
            a single Clebsch graph has five members, so any six of them contain an
            edge of that colour. That edge and the new vertex close a triangle. The
            argument needs no computer, and the computer agrees.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          And Then the Trail Goes Cold
        </h2>
        <p className="text-foreground/80 mb-4">
          Move along the columns. The scale is logarithmic, so the shaded bars of
          uncertainty are wider than they look.
        </p>
        <MulticolourLadder />
        <DeepDive title="And Then the Trail Goes Cold" accentColor="rose">
          <p>
            Three colours were settled in 1955. Four have never been settled, nor
            five, nor any number after that. The classical ceiling ⌊e·k!⌋ + 1 sits
            exactly on the answer at k = 3, giving 17 on the nose — and then it
            drifts, permitting 66 at four colours when the truth is at most 62, and
            1,958 at six colours when the best construction reaches only 537.
          </p>
          <p>
            <strong>Try it:</strong> Move along the columns. The scale is
            logarithmic, so the shaded bars are not as small as they look — the
            six-colour bar spans a factor of more than three, and that is the
            best anyone can say.
          </p>
        </DeepDive>
        <DeepDive title="Why This Matters Later" accentColor="rose">
          <p>
            The three-colour case is where the multicolour problem shows both its
            faces at once. From below, a construction can be exquisite and
            arithmetic and still only reach sixteen vertices. From above, a bound
            as crude as a greedy neighbourhood count can be exactly right. Those two
            things pull apart immediately afterwards, and how far apart they get is
            the subject of{' '}
            <Link
              href="/ramsey-theory/many-colours"
              className="text-module hover:underline"
            >
              Many Colours
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-orange-50 dark:from-rose-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>R(3,3,3) = 17, settled in 1955, is the only known multicolour triangle number.</li>
          <li>The 16-vertex witness splits into three Clebsch graphs, built from the field with 16 elements.</li>
          <li>A seventeenth vertex always closes at least five single-colour triangles.</li>
          <li>Four colours is still open: somewhere between 51 and 62.</li>
        </ul>
      </section>
    </RamseyTheoryPageLayout>
  );
}
