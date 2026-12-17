import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TruthTableCircuitDemo } from '@/components/HowComputersWork/DesigningCircuits/TruthTableCircuitDemo';
import { KarnaughDemo } from '@/components/HowComputersWork/DesigningCircuits/KarnaughDemo';
import { SevenSegmentDemo } from '@/components/HowComputersWork/DesigningCircuits/SevenSegmentDemo';

export const metadata: Metadata = {
  title: 'Designing Circuits | How Computers Work | MathAtlas',
  description:
    'Turn any truth table into a circuit with a sum of products, shrink it with a Karnaugh map whose groups form as you edit, and design the decoder that drives a seven-segment display.',
};

const LINK = 'text-module hover:underline';

export default function DesigningCircuitsPage() {
  return (
    <HowComputersWorkPageLayout slug="designing-circuits">
      <PageHeader title="Designing Circuits" theme="purple">
        <p>
          A designer usually starts from what a circuit should do, written as a truth table, and needs a circuit that does it. There is a recipe that always works, and there are
          ways to make its answer much smaller. Smaller matters: every gate costs chip area and power, and every gate on the longest path costs time.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="From a Table to a Circuit"
          theme="purple"
          description={
            <p>
              Tap the Y column to choose which rows output 1. The circuit is rebuilt from the table: one AND gate per 1 row, all feeding one OR. Flip the switches
              to walk through the rows.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <TruthTableCircuitDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="sum of products"
          accent="purple"
          statement={
            <>
              Every Boolean function of n inputs is the OR of one AND term for each row where it is 1. The term for a row contains every input, plain where the row has a 1 and
              negated where it has a 0.
            </>
          }
        >
          <p>
            The term for a row is 1 on that row and on no other: each of its n factors checks one input, and any other row differs from it in at least one input, which makes that
            factor 0. So the OR of the terms is 1 exactly on the rows that were chosen, which is the function. If no row is 1, the empty OR is the constant 0.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          This canonical sum of products, also called the disjunctive normal form, is the reason a circuit with NOT, AND and OR can compute anything, and with NAND alone (see{' '}
          <Link href="/how-computers-work/logic-gates" className={LINK}>
            Logic Gates
          </Link>
          ). It is also only two gates deep after the inverters, which makes it fast. But it can be large: a function of n inputs can need 2<sup>n−1</sup> terms of n inputs each.{' '}
          <ModuleLink href="/logic">Logic</ModuleLink> covers normal forms and the product-of-sums form, its mirror image.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Karnaugh Maps"
          theme="purple"
          description={
            <p>
              The same truth table laid out as a grid, with rows and columns ordered so that neighbouring cells differ in exactly one input. Tap cells to change them; the groups of
              the smallest sum of products are recomputed and drawn as you go.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <KarnaughDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The rule that does all the work is that two terms differing in one input merge into one term without it:
        </p>
        <TheoremProof kind="Rule" name="adjacency" accent="purple" statement={<>For any term X and input B, X·B + X·B̄ = X.</>}>
          <Formula>X·B + X·B̄ = X·(B + B̄) = X·1 = X.</Formula>
          <p>
            On a Karnaugh map, cells that differ in one input sit side by side, including across the edges, because the labels run 00, 01, 11, 10 and wrap round. Two neighbouring 1s
            make a group of 2 that loses one input, two neighbouring groups of 2 make a group of 4 that loses two, and so on: a group of 2<sup>k</sup> cells needs only n − k inputs.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Edward Veitch published the chart in 1952 and Maurice Karnaugh, at Bell Labs, reorganised it into the map in 1953. Groups are prime implicants: products that cannot be
          made any larger. A minimal sum of products uses as few of them as possible to cover every 1. Cells marked × are don’t-cares, rows that can never occur or whose output
          nobody reads; a group may include them or not, whichever makes the circuit smaller.
        </p>
        <DeepDive title="Beyond four inputs" accentColor="purple">
          <p>
            Maps work by eye up to four or five inputs. Past that, the method is done by program. Willard Quine (1952) and Edward McCluskey (1956) gave the tabular method this demo
            uses: merge pairs of terms that differ in one input, again and again, to list every prime implicant, then choose the fewest that cover all the 1s. The second step is a
            set-cover problem, and finding the smallest cover is NP-hard in general, so tools for large circuits use heuristics that find good covers quickly instead of best ones
            (see <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>).
          </p>
          <p>
            Two-level circuits are not the end of the story either. Real synthesis tools factor shared pieces out, trading a little depth for many fewer gates, and they map the
            result onto the cells a chip library offers, such as the compound gates in{' '}
            <Link href="/how-computers-work/switches-and-transistors" className={LINK}>
              Switches and Transistors
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Seven-Segment Decoder"
          theme="purple"
          description={
            <p>
              A digital display lights seven bars, a to g, to show a digit. The decoder behind it takes a four-bit number and computes seven outputs, one per segment. Pick a segment,
              edit its map, and see every digit the circuit draws.
            </p>
          }
        />
        <ClientOnly minHeight={820}>
          <SevenSegmentDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Each segment is a separate function of the same four inputs, so this is seven Karnaugh maps. Two things make the decoder cheaper than seven separate circuits. Inputs 10
          to 15 never arrive from a decimal counter, so those six cells are don’t-cares on every map, and the groups can grow into them. And segments can share: an AND term needed
          by two segments is built once and wired to both ORs. The price of the don’t-cares shows on the small displays for 10 to 15, which light whatever the minimised circuits
          happen to produce. Turn on A–F to define those inputs as hexadecimal digits instead, and watch the gate count rise.
        </p>
        <DeepDive title="Sharing between outputs" accentColor="purple">
          <p>
            Minimising each segment on its own, as here, is not quite the cheapest decoder. A term that is not a prime implicant for one segment can still be worth using if another
            segment needs exactly that term already: it costs one wire instead of one gate. Multi-output minimisers search for such shared terms, and can
            find decoders a few gates smaller than the separately minimised segments give. Turn on A–F in the demo to see how much this matters: with no don’t-cares, the separately minimised segments need more gates than the canonical form, whose sixteen full-row terms are each built once and shared by every segment that uses them. They still need fewer gate inputs, because every one of those sixteen terms is a four-input AND, and gate inputs are the better guide to transistors and wiring.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Every truth table becomes a circuit: one AND per row that outputs 1, all into one OR. This is the canonical sum of products.</li>
          <li>Terms that differ in one input merge: X·B + X·B̄ = X. A Karnaugh map puts such terms side by side, so merging is grouping neighbouring 1s, edges wrapping round.</li>
          <li>A group of 2<sup>k</sup> cells drops k inputs. Don’t-cares can join groups to make them bigger.</li>
          <li>A seven-segment decoder is seven functions of the same inputs. Don’t-cares let each segment’s groups grow, and a term two segments need is built once.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/logic">Logic</ModuleLink> for normal forms,{' '}
          <Link href="/how-computers-work/adding-with-gates" className={LINK}>
            Adding with Gates
          </Link>{' '}
          for a circuit where depth decides speed, and <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for why exact minimisation is hard.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
