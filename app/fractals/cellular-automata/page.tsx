import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { GameOfLife } from '@/components/Fractals/CellularAutomata/GameOfLife';
import { PascalAndRules } from '@/components/Fractals/CellularAutomata/PascalAndRules';
import { DamageSpreading } from '@/components/Fractals/CellularAutomata/DamageSpreading';

export default function CellularAutomataPage() {
  return (
    <FractalsPageLayout slug="cellular-automata">
      <PageHeader title="Cellular Automata" theme="teal">
        <p>
          Fill a sheet of squared paper with live and dead cells. Every cell looks at its neighbours and all of them change at once. Nobody is in charge, and the rule fits on a postcard. Out of it come gliders, guns, fractals and chaos.
        </p>
      </PageHeader>

      <DemoSection title="The Game of Life" try="Run the gun, try the other patterns, then draw your own." demo={<GameOfLife />} minHeight={950}>
        <Prose>
          John Conway chose the rule in 1970 after long trial with counters on a board. A live cell with two or three live neighbours lives on. A dead cell with exactly three comes to life. All others are dead in the next generation. He wanted it to be hard to foresee, and he offered 50 dollars for a pattern that grows for ever or a proof that there is
          none. Bill Gosper’s gun won the prize that year.
        </Prose>
        <DeepDive title="What is known by now" accentColor="teal">
          <p>
            Life can be made to compute anything that a computer can. How that works is shown in <ModuleLink href="/theory-of-computation/tiny-universal-systems">Tiny Universal Systems</ModuleLink>. One consequence is that no method can decide for every pattern whether it will die out.
          </p>
          <p>
            A question open since the 1970s was closed in 2023. For every whole number n there is a pattern that repeats after exactly n generations and no sooner. The last two periods missing were 19 and 41, found by a group of seven people working on ideas shared across the community.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Fractal in Pascal’s Triangle" try="Divide by 3, then 5, then 6. Then choose another rule." demo={<PascalAndRules />} minHeight={900}>
        <Prose>
          Each entry of Pascal’s triangle is the sum of the two above it. Colour the ones that are not divisible by some number. In the second picture there is one row of cells at a time, and each row is made from the row above. A cell and its two neighbours can look eight ways, so a rule is a list of eight answers, and there are 256 rules. In Rule 90 a
          cell is live when exactly one of its two neighbours was.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Rule 90 draws Pascal’s triangle"
          statement={<>Started from one live cell, Rule 90 is live exactly at the odd entries of Pascal’s triangle. The first 2<sup>k</sup> rows of the triangle hold 3<sup>k</sup> odd entries.</>}
        >
          <p>
            “Exactly one of two is odd” is the same as “their sum is odd”. So Rule 90 adds the two neighbours and keeps the remainder after dividing by 2, which is how Pascal’s triangle grows when only odd and even are recorded. Both start from a single 1.
          </p>
          <p>
            For the count, work with remainders by 2. Row n lists the coefficients of (1 + x)<sup>n</sup>. Now (1 + x)² = 1 + 2x + x², which leaves 1 + x². Squaring again and again, (1 + x)<sup>N</sup> leaves 1 + x<sup>N</sup> when N = 2<sup>k</sup>. So row N is a 1 at each end with zeros
            between, and from there two separate copies of the first N rows grow side by side and do not meet before row 2N. The first 2N rows therefore hold three copies of the first N rows: the top one and these two. One row holds one odd entry, so 2<sup>k</sup> rows hold 3<sup>k</sup>.
          </p>
        </TheoremProof>
        <Prose>
          Three copies at half the size is Sierpiński’s recipe, with <LessonLink slug="measuring-roughness">dimension</LessonLink> log 3 / log 2, about 1.585. Since (3/4)<sup>k</sup> goes to 0, almost all entries of Pascal’s triangle are even.
        </Prose>
      </DemoSection>

      <DemoSection title="How Far Does One Cell Reach?" try="Compare the six examples, then drag through the rules." demo={<DamageSpreading />} minHeight={860}>
        <Prose>
          Two rows that differ in one cell are run side by side, and the differences are marked. In the 1980s Stephen Wolfram sorted these rules by what they do from random starts: some settle, some repeat, some look random, and a few, such as Rule 110, do something in between, with moving structures on a regular ground.
        </Prose>
        <Prose>
          The spreading of a small change is the same test as for the <LessonLink slug="lorenz">Lorenz attractor</LessonLink>. Here there are no tiny differences, since a cell is on or off. What grows is the number of cells affected, and it can grow by at most one on each side per step.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A cellular automaton changes all cells at once by one local rule.</li>
          <li>Life holds still patterns, oscillators, moving ones and guns, and it can carry out any computation.</li>
          <li>Rule 90 from one cell is Pascal’s triangle with only odd and even recorded, and that is Sierpiński’s triangle.</li>
          <li>Rules differ in what happens to one changed cell: it is forgotten, it stays put, it moves along, or it spreads.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/cellular-automata">Cellular Automata</ModuleLink> for a whole module about them, <LessonLink slug="fractal-geometry">Fractal Geometry</LessonLink> for the same triangle cut out by hand, <ModuleLink href="/emergent-economies/segregation">Segregation</ModuleLink> for neighbours that move house, and <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for Pascal’s
          triangle itself.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
