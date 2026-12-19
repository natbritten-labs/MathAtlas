import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { TransformStudio } from '@/components/Functions/MovingGraphs/TransformStudio';
import { InsideOut } from '@/components/Functions/MovingGraphs/InsideOut';
import { MatchTheGraph } from '@/components/Functions/MovingGraphs/MatchTheGraph';

export const metadata: Metadata = {
  title: 'Moving Graphs Around | Functions and Their Graphs | MathAtlas',
  description:
    'Shift, stretch and flip any graph with y = a·f(b(x − h)) + k. See why subtracting inside the brackets moves a graph right, and combine moves to match a target.',
};

export default function MovingGraphsPage() {
  return (
    <Lesson
      slug="moving-graphs-around"
      intro={
        <p>
          Once you know one parabola you know them all, because every other one is the same curve moved, stretched or flipped. The same goes for waves, exponentials and the rest.
          Four numbers control all of it. Two of them do what you would guess, and two seem to work backwards.
        </p>
      }
    >
      <DemoSection
        title="Four Numbers"
        lead="Choose a graph and change the four numbers. The grey curve is the original. Watch the green dot: it is where the yellow point of the original has gone."
        demo={<TransformStudio />}
        minHeight={820}
      >
        <Formula>y = a · f(b(x − h)) + k</Formula>
        <Result>The point (u, v) of y = f(x) moves to the point (u/b + h, av + k).</Result>
        <Prose>
          Numbers outside f act on the output, so they change heights, and they do it in the direction you would expect: add 3 and the graph goes up 3. Numbers inside act on
          the input, before f sees it, and they do the opposite: subtract 3 and the graph goes right 3; multiply by 2 and it becomes half as wide.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Why the Inside Goes the Wrong Way"
        lead="The top ruler is x, where you are standing. The bottom ruler is the number actually handed to f. Slide the yellow point and compare them."
        demo={<InsideOut />}
        minHeight={700}
      >
        <Prose>
          Think of a train timetable. If every train runs 3 hours late, then at 8 o’clock you see what should have happened at 5: the new timetable at time x is the old one at x − 3.
          Looking back 3 hours is the same as shifting the whole day 3 hours later.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Match the Target"
        lead="Carry the orange graph onto the cyan one, one move at a time. Some pairs of moves can be swapped without harm and some cannot, and the panel tells you which."
        demo={<MatchTheGraph />}
        minHeight={720}
      >
        <Deeper title="When does the order matter?">
          <p>
            A move up or down changes only heights, and a move left or right changes only positions across. Moves of different kinds never interfere, so they can be done in either
            order. Trouble comes from two moves of the same kind. Shift right 3 and then double the width, and the shift is doubled too: you end up 6 to the right. Double first and
            then shift, and it stays 3.
          </p>
          <p>
            Composing any number of these moves always gives another of the form a · f(b(x − h)) + k, and each can be undone by one more. A collection of moves with those
            properties is called a group: <ModuleLink href="/group-theory">Group Theory</ModuleLink> is about what follows from that alone. For turning and sliding shapes in the
            plane, see <ModuleLink href="/geometry/transformations">Geometry: Transformations</ModuleLink>.
          </p>
        </Deeper>
      </DemoSection>

      <Takeaways
        points={[
          'Adding outside, f(x) + k, moves the graph up k. Multiplying outside, a·f(x), stretches heights by a, and a negative a flips it upside down.',
          'Subtracting inside, f(x − h), moves the graph right by h, because the input has to be h larger to give the same result.',
          'Multiplying inside, f(bx), makes the graph b times narrower.',
          'A horizontal move and a vertical one can be done in either order. Two horizontal moves, or two vertical ones, may not.',
        ]}
        see={
          <>
            <LessonLink to="quadratics">Quadratics</LessonLink>, where every parabola is one moved copy of y = x²,{' '}
            <LessonLink to="composing-functions">Composing Functions</LessonLink>, and{' '}
            <LessonLink to="waves-and-periodic-functions">Waves and Periodic Functions</LessonLink>, where the four numbers have names of their own.
          </>
        }
      />
    </Lesson>
  );
}
