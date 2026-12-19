import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { UndoTheChain } from '@/components/Functions/Inverses/UndoTheChain';
import { MirrorInverse } from '@/components/Functions/Inverses/MirrorInverse';
import { SolveByHalving } from '@/components/Functions/Inverses/SolveByHalving';

export const metadata: Metadata = {
  title: 'Inverse Functions | Functions and Their Graphs | MathAtlas',
  description:
    'Undo a chain of steps in reverse, mirror a graph in the line y = x, cut down a domain until an inverse exists, and solve equations with nothing but halving.',
};

export default function InversePage() {
  return (
    <Lesson
      slug="inverse-functions"
      intro={
        <p>
          A thermometer says 68 °F: what is that in Celsius? A population doubled: how long did it take? Questions like these know the output and want the input. Answering them means
          running a function backwards, which is sometimes easy, sometimes hard and sometimes impossible.
        </p>
      }
    >
      <DemoSection
        title="Undoing a Chain"
        lead="Build a chain of steps. The way back undoes each one, starting with the last."
        demo={<UndoTheChain />}
        minHeight={600}
      >
        <Prose>You take off your shoes before your socks, for the same reason. Most steps can be undone. Squaring is the awkward one: try the second example with a start below 5.</Prose>
      </DemoSection>

      <DemoSection
        title="The Mirror"
        lead="Running a function backwards swaps inputs and outputs, so every point (a, b) becomes (b, a). On a graph that is a reflection in the line y = x."
        demo={<MirrorInverse />}
        minHeight={820}
      >
        <Result>A function has an inverse exactly when no two inputs share an output. The inverse is written f⁻¹, and f⁻¹(f(x)) = x.</Result>
        <Deeper title="Two traps in the notation">
          <p>
            f⁻¹(x) means the inverse function, not 1/f(x). For f(x) = 2x the inverse is x/2, while one over f is 1/(2x). The raised −1 is borrowed from powers because undoing plays
            the same part for functions that dividing plays for numbers.
          </p>
          <p>
            And √x is defined as the positive root, because a function may give only one output. That is a choice, the same choice you make by dragging the left end of the domain to
            0. <ModuleLink href="/set-theory">Set Theory</ModuleLink> treats one-to-one functions between sets of any kind, including infinite ones.
          </p>
        </Deeper>
      </DemoSection>

      <DemoSection
        title="Solving by Halving"
        lead="No algebra undoes x to the power x. A computer can still find where it equals 5, by guessing the middle and keeping the half that contains the answer."
        demo={<SolveByHalving />}
        minHeight={780}
      >
        <Prose>
          The method asks only that the graph has no breaks. If it starts below the target and ends above it, it must cross somewhere in between. That fact has a name, the
          intermediate value theorem, and <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> proves it.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'To undo a chain, undo each step, last one first.',
          'The graph of the inverse is the mirror image of the graph in the line y = x.',
          'A function that takes the same value twice has no inverse, but cutting down its domain can give it one.',
          'An equation f(x) = y can be solved by halving whenever f has no breaks and its ends lie on either side of y.',
        ]}
        see={
          <>
            <LessonLink to="logarithms">Logarithms</LessonLink>, the inverse of exponential growth, and <LessonLink to="composing-functions">Composing Functions</LessonLink>.
          </>
        }
      />
    </Lesson>
  );
}
