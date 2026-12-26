import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { EcaBrowserDemo } from '@/components/TheoryOfComputation/TinyUniversalSystems/EcaBrowserDemo';
import { Rule110Demo } from '@/components/TheoryOfComputation/TinyUniversalSystems/Rule110Demo';
import { TagSystemsDemo } from '@/components/TheoryOfComputation/TinyUniversalSystems/TagSystemsDemo';

export const metadata: Metadata = {
  title: 'Tiny Universal Systems | Theory of Computation | MathAtlas',
  description:
    'All 256 elementary cellular automata, Rule 110’s ether and gliders found and measured live, tag systems and cyclic tag systems, and how little it takes to be Turing-complete, down to a card game.',
};

const LINK = 'text-module hover:underline';

export default function TinyUniversalSystemsPage() {
  return (
    <TheoryOfComputationPageLayout slug="tiny-universal-systems">
      <PageHeader title="Tiny Universal Systems" theme="teal">
        <p>
          A universal machine can run any program, and it does not take much to build one. A row of cells each looking at two neighbours, a queue that deletes from the front and
          appends to the back, a card game: each turns out to compute everything a Turing machine can. Since any of them could run a program that asks whether another program halts,
          questions about their long-term behaviour are undecidable too. This lesson runs the simplest of them.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="All 256 Elementary Cellular Automata"
          theme="teal"
          description={
            <p>
              A row of cells, each 0 or 1, all updated at once. A cell’s new value depends on itself and its two neighbours, so a rule is a table of eight cases, shown above the
              picture: tap a case to flip it. Time runs down the page.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <EcaBrowserDemo />
        </ClientOnly>
        <TheoremProof
          kind="Proposition"
          name="counting by symmetry"
          accent="teal"
          statement="Up to mirror image and swapping 0 with 1, the 256 elementary rules fall into 88 classes."
        >
          <p>
            The four symmetries (do nothing, mirror, complement, both) act on the 256 rules, and by Burnside’s lemma the number of classes is the average number of rules each
            symmetry fixes. Doing nothing fixes all 256. Mirroring swaps the cases 110 ↔ 011 and 100 ↔ 001 and fixes the other four, so a rule it fixes is free on 6 groups of cases:
            2⁶ = 64 rules. The complement pairs each case with its opposite (111 with 000, and so on) and requires the two outputs to differ: one free choice per pair, 2⁴ = 16 rules.
            Both together also pair the eight cases into four and require opposite outputs: 16 rules. So there are (256 + 64 + 16 + 16) / 4 = 88 classes.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Stephen Wolfram numbered these rules in 1983 and in 1984 sorted their behaviour into four rough classes: dying out, settling into repetition, looking random like Rule 30, and
          the complex, structured behaviour of Rule 110. For two-dimensional automata, including John Conway’s Game of Life (1970), which can also run any computation, see{' '}
          <ModuleLink href="/fractals/cellular-automata">Fractals: Cellular Automata</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Rule 110’s Gliders"
          theme="teal"
          description={
            <p>
              From almost any start, Rule 110 settles into a periodic background, the ether, crossed by gliders: small structures that keep their shape as they move. Pick a glider to
              run it on a ring of ether, or start from a random row. The ether filter fades the background and shows the gliders in yellow.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <Rule110Demo />
        </ClientOnly>
        <Theorem kind="Theorem" name="Cook 2004" accent="teal">
          Rule 110 is universal: for every Turing machine there is an initial row, periodic far out on both sides, whose evolution under Rule 110 simulates the machine.
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Matthew Cook proved this in the 1990s while working for Wolfram Research. Wolfram announced it in A New Kind of Science (2002), and Cook’s proof appeared as “Universality in
          elementary cellular automata” (Complex Systems 15, 2004). The proof is a chain of simulations: a Turing machine is simulated by a tag system (Minsky 1961; Cocke and Minsky
          1964), the tag system by a cyclic tag system, and the cyclic tag system by streams of gliders that collide in Rule 110. In 2006 Turlough Neary and Damien Woods showed the
          chain loses only polynomial time. The gliders shown here were found by the page’s own search over rings of ether; their periods and speeds match the catalogue of Genaro
          Martínez, Harold McIntosh and Juan Seck Tuoh Mora (“Gliders in Rule 110”, 2006).
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Tag Systems"
          theme="teal"
          description={
            <p>
              A tag system reads the first symbol of a word, appends that symbol’s rule to the end and deletes the first few symbols. The picture shows the word at each step, one row per
              step. A cyclic tag system has a list of productions used in turn: a leading 1 appends the current one, a leading 0 does not.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <TagSystemsDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Emil Post invented tag systems around 1920–21, hoping to show that every such system could be analysed, and was defeated by the first preset: delete three symbols, a → aa,
          b → bbab. Whether it halts or cycles from every start word is still open (Liesbeth De Mol, “Tag systems and Collatz-like functions”, 2008). Marvin Minsky proved in 1961
          that tag systems deleting two symbols are already universal. De Mol also found a tag system with three rules that computes the Collatz function; see{' '}
          <ModuleLink href="/collatz-conjecture/collatz-and-the-busy-beaver">Collatz and the Busy Beaver</ModuleLink>, and for John Conway’s FRACTRAN, a universal language made of
          fractions, <ModuleLink href="/collatz-conjecture/fractran-and-undecidability">FRACTRAN and Undecidability</ModuleLink>.
        </p>
        <DeepDive title="Accidentally Turing-complete" accentColor="teal">
          <p>
            Universality turns up in systems built for other purposes. Todd Veldhuizen showed in 2003 that C++ templates, meant for writing generic code, form a Turing-complete
            language evaluated by the compiler, so a compiler can be made to run for ever. Stephen Dolan showed in 2013 that the single x86 instruction mov is enough to compute
            anything (“mov is Turing-complete”).
          </p>
          <p>
            In 2019 Alex Churchill, Stella Biderman and Austin Herrick built a position in the card game Magic: The Gathering in which the cards on the table run a universal Turing
            machine, with every move forced, so that the first player wins exactly when the machine halts (“Magic: The Gathering is Turing complete”, arXiv:1904.09828). Their machine
            is Rogozhin’s small universal machine with two states and eighteen symbols, encoded in creature types. So deciding who wins a legal game of Magic is undecidable.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Elementary cellular automata are rows of cells with an eight-case rule: 256 rules, 88 up to symmetry.</li>
          <li>Rule 110 is universal (Cook 2004): its gliders, moving through the ether, can be arranged to simulate any Turing machine.</li>
          <li>Tag systems are universal too (Minsky 1961), yet Post’s own 3-tag system a → aa, b → bbab has resisted analysis for a century.</li>
          <li>Universality is cheap and often accidental, so undecidable questions hide in compilers, single instructions and card games.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/universal-machines" className={LINK}>
            Universal Machines
          </Link>{' '}
          for the smallest universal Turing machines,{' '}
          <Link href="/theory-of-computation/the-church-turing-thesis" className={LINK}>
            The Church–Turing Thesis
          </Link>{' '}
          for why all these models agree, <ModuleLink href="/fractals/cellular-automata">Fractals: Cellular Automata</ModuleLink> for the Game of Life, <ModuleLink href="/cellular-automata/building-a-computer">Building a Computer</ModuleLink> for rule 110 run by gliders in Life, and{' '}
          <ModuleLink href="/collatz-conjecture/fractran-and-undecidability">FRACTRAN and Undecidability</ModuleLink>.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
