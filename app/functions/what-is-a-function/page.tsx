import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { FourViews } from '@/components/Functions/WhatIsAFunction/FourViews';
import { HiddenRule } from '@/components/Functions/WhatIsAFunction/HiddenRule';
import { VerticalLine } from '@/components/Functions/WhatIsAFunction/VerticalLine';
import { DomainAndRange } from '@/components/Functions/WhatIsAFunction/DomainAndRange';

export const metadata: Metadata = {
  title: 'What Is a Function? | Functions and Their Graphs | MathAtlas',
  description:
    'A function gives exactly one output for each input. See a rule as a machine, a table and a graph at once, crack a hidden rule, try the vertical line test on your own drawing, and find a formula’s domain and range.',
};

export default function WhatIsAFunctionPage() {
  return (
    <Lesson
      slug="what-is-a-function"
      intro={
        <p>
          A function is a rule that takes an input and gives back exactly one output. The price of a parcel depends on its weight. The time a kettle takes depends on how
          much water is in it. In each case one number settles another. This lesson shows the same rule in four forms, and what a rule has to do to count as a function.
        </p>
      }
    >
      <DemoSection
        title="One Rule, Four Views"
        lead="Type a rule and slide the yellow input. The machine, the table and the graph are three ways of showing what the formula does, and they always agree."
        demo={<FourViews />}
        minHeight={760}
      >
        <Formula>f(x) = x² − 2, &nbsp; so &nbsp; f(3) = 3² − 2 = 7</Formula>
        <Prose>
          The letter f names the rule, and x stands for whatever goes in. The brackets in f(3) do not mean multiplication: f(3) is read “f of 3” and means the output when the
          input is 3. The graph of f is every point (x, f(x)), with the input measured across and the output measured up.
        </Prose>
        <Result kind="Definition">A function from one set of things to another gives each thing in the first set exactly one partner in the second.</Result>
      </DemoSection>

      <DemoSection
        title="The Sealed Machine"
        lead="This machine follows a rule you cannot see. Feed in numbers, watch what comes out, and type the rule you think it is using. Your guess is drawn in orange over its green points."
        demo={<HiddenRule />}
        minHeight={640}
      >
        <Prose>
          Working backwards from outputs to a rule is how many scientific laws were found, and it has a catch: endless different rules pass through any few points. Agreement on
          more points makes a rule more believable, but points alone never prove it. <LessonLink to="finding-the-formula">Finding the Formula</LessonLink> faces the same
          problem with real measurements.
        </Prose>
      </DemoSection>

      <DemoSection
        title="When It Is Not a Function"
        lead="Slide a vertical line across a curve. Every point it touches shares the same input. If it ever touches two, that input has two outputs, and the curve is not the graph of a function."
        demo={<VerticalLine />}
      >
        <Prose>
          Two inputs may share an output: squaring sends both 3 and −3 to 9, and that is allowed. One input with two outputs is not. A circle fails, which is why no single
          formula y = … can draw one: you need one function for the top half and another for the bottom.
        </Prose>
      </DemoSection>

      <DemoSection
        title="What Goes In, What Comes Out"
        lead="Some inputs break a rule. You cannot divide by zero, and no real number squares to give a negative. The yellow bar marks the inputs that work, called the domain; the green bar marks the outputs, called the range."
        demo={<DomainAndRange />}
      >
        <Deeper title="Where the idea came from">
          <p>
            The word <em>function</em> entered mathematics with Leibniz in the 1670s, for quantities attached to a curve, such as its slope. In 1748 Leonhard Euler’s{' '}
            <em>Introductio in analysin infinitorum</em> put functions at the centre of the subject, and described one as an “analytic expression”: a formula. The notation
            f(x) is Euler’s too, from the 1730s.
          </p>
          <p>
            Arguments about vibrating strings and, later, Fourier’s work on heat showed that formulas were too narrow. In 1837 Peter Gustav Lejeune Dirichlet described a
            continuous function as any y that takes a definite value for each x, with no need for one law to hold throughout. The modern definition drops numbers as well: the
            inputs and outputs can be anything at all. <ModuleLink href="/set-theory/relations-and-functions">Set Theory: Relations and Functions</ModuleLink> takes that
            view.
          </p>
        </Deeper>
      </DemoSection>

      <Takeaways
        points={[
          'A function gives exactly one output for each input it accepts.',
          'A formula, a machine, a table and a graph are four views of the same rule; the point (x, f(x)) links them.',
          'A curve is the graph of a function when no vertical line meets it more than once.',
          'The domain is the set of inputs that work, and the range is the set of outputs that can come out.',
        ]}
        see={
          <>
            <LessonLink to="reading-graphs">Reading Graphs</LessonLink> for what a graph can tell you, <LessonLink to="inverse-functions">Inverse Functions</LessonLink> for
            running a rule backwards, and <ModuleLink href="/set-theory">Set Theory</ModuleLink> for functions that have nothing to do with numbers.
          </>
        }
      />
    </Lesson>
  );
}
