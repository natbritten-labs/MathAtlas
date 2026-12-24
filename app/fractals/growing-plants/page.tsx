import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { RuleEditor } from '@/components/Fractals/Growth/RuleEditor';
import { Garden } from '@/components/Fractals/Growth/Garden';
import { FillTheSquare } from '@/components/Fractals/Growth/FillTheSquare';

export default function GrowingPlantsPage() {
  return (
    <FractalsPageLayout slug="growing-plants">
      <PageHeader title="Growing Plants" theme="teal">
        <p>
          In 1968 the biologist Aristid Lindenmayer wanted to describe how a thread of algae grows. He wrote the thread as a word, one letter for each cell, and growth as a rule that rewrites every letter at once. Draw the words, and out come weeds, snowflakes and curves that fill a square.
        </p>
      </PageHeader>

      <DemoSection title="Write the Rule" try="Pick an example, change one letter of its rule and see what grows." demo={<RuleEditor />} minHeight={1150}>
        <Prose>
          Every round replaces each letter by the word its rule gives. Letters without a rule stay as they are. After the last round an imaginary turtle reads the word from beginning to end: F is a step forward, + and − are turns, and a pair of brackets is a
          side trip.
        </Prose>
        <Prose>
          The length of the word grows by a roughly constant factor each round. That is why a rule of one line can describe a bush, and also why this demo has to refuse some requests: a few rounds more, and the word would not fit in memory.
        </Prose>
        <DeepDive title="Lindenmayer’s algae" accentColor="teal">
          <p>
            His first example has two kinds of cell. A mature cell A divides into a mature and a young one, A → AB, and a young cell grows up, B → A. Starting from A, the words are A, AB, ABA, ABAAB, ABAABABA. Their lengths are 1, 2, 3, 5, 8.
          </p>
          <p>
            Each word is the last one followed by the one before it, so the lengths are the Fibonacci numbers. The word for round n is the word of round n − 1 rewritten; since round 2 is round 1 followed by round 0, rewriting both sides over and over
            gives the same pattern for every later round.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="No Two Alike" try="Turn chance down to nothing, then slowly up again." demo={<Garden />} minHeight={720}>
        <Prose>
          Exact self-similarity is what gives a computer drawing away. Real plants meet wind, shade and insects. A small random error in every turn is enough to make a crowd of individuals out of one rule, and film and game studios fill their forests with
          methods of this kind.
        </Prose>
        <Prose>
          This is a description of form. It does not say that a plant contains the rule, or why it grows that way. Real growth depends on hormones, light and sap, and models that include them build on the same bracketed words.
        </Prose>
      </DemoSection>

      <DemoSection title="A Line That Fills a Square" try="Add rounds, then slide the marked stretch along the line." demo={<FillTheSquare />} minHeight={900}>
        <Prose>
          Giuseppe Peano shocked his colleagues in 1890 with a curve that passes through every point of a square. David Hilbert drew a simpler one the next year. It is also a rewriting rule, one of the examples in the editor above. Each round divides every small square
          into four and leads the line through them.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Peano 1890, Hilbert 1891"
          statement="There is a continuous curve that passes through every point of a square."
        >
          <p>
            Divide the time from 0 to 1 into 4ⁿ equal parts, and the square into 4ⁿ small squares in the order in which round n visits them. The parts of round n + 1 lie inside those of round n, and so do the squares. A moment t therefore belongs to a
            nested chain of squares whose sides 1/2ⁿ shrink to 0, and such a chain closes in on exactly one point. Call it h(t). If t is the end of one part and the start of the next, both chains lead to the same point, because consecutive squares share an edge.
          </p>
          <p>
            <em>Continuous:</em> two moments less than 1/4ⁿ apart lie in the same part or in neighbouring parts, so their points are at most √5/2ⁿ apart. <em>Every point:</em> any point of the square lies in a nested chain of small squares. The matching parts of time close in on
            a moment t with h(t) equal to that point.
          </p>
        </TheoremProof>
        <Prose>
          What you see at any round is an ordinary line of finite length that misses most of the square. Only the limit fills it, and the limit runs through some points more than once. No continuous curve can visit every point of a square exactly once. The finite rounds are useful too: storing the squares of a map in this
          order keeps places that are close together on the ground close together in a database, most of the time.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>An L-system rewrites every letter of a word at once, and a turtle draws the result.</li>
          <li>Brackets make branches. Without them the drawing is one unbroken line.</li>
          <li>A little chance in the turns makes many different plants from one rule.</li>
          <li>The limit of Hilbert’s rounds is a continuous curve through every point of a square.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="the-chaos-game">The Chaos Game</LessonLink> for the fern made by four maps, <LessonLink slug="fractal-geometry">Fractal Geometry</LessonLink> for the paper-folding dragon, and{' '}
          <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink> for grammars that rewrite one symbol at a time.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
