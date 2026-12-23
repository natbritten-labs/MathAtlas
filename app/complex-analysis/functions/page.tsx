import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem } from '@/components/ProofTechniques/shared/Proof';
import { ReadAPortrait } from '@/components/ComplexAnalysis/Portraits/ReadAPortrait';
import { PortraitStudio } from '@/components/ComplexAnalysis/Portraits/PortraitStudio';
import { CountTheTurns } from '@/components/ComplexAnalysis/Portraits/CountTheTurns';
import { DragTheRoots } from '@/components/ComplexAnalysis/Portraits/DragTheRoots';

export const metadata: Metadata = {
  title: 'Reading a Phase Portrait | Complex Analysis | MathAtlas',
  description: 'Type any complex function and see it in colour. Learn to spot zeros and poles, count their orders by the colours round them, and drag the roots of a polynomial.',
};

export default function FunctionsPage() {
  return (
    <ComplexPageLayout slug="functions">
      <Intro title="Reading a Phase Portrait">
        The graph of a function from numbers to numbers is a curve on paper. A complex function takes a point of one plane to a point of another, and its graph would need four dimensions. So paint it instead: give each point z a colour that says which way f(z) points.
      </Intro>

      <Part
        title="One Point, One Arrow, One Colour"
        intro="The first picture is the function, the second the plane its values live in, with a colour for each direction. Drag z and watch the arrow f(z). The colour under z is always the colour the arrow points to."
        demo={<ReadAPortrait />}
        minHeight={860}
      >
        <Prose>
          Dark points are zeros, where the arrow shrinks to nothing. White points are poles, where it grows without limit. In between, brightness changes only slightly with length. The colours carry the information.
        </Prose>
      </Part>

      <Part
        title="Type Your Own"
        intro="Any formula in z will do. The picture is recomputed as you type, and the zeros and poles in the window are found and marked with their orders. Zoom in on one and see what it looks like close up."
        demo={<PortraitStudio />}
        minHeight={1020}
      >
        <Prose>
          The contour lines join points where f(z) has the same length, one line for each doubling, or the same direction. For an analytic function the two families cross at right angles. <LessonLink to="analytic">The Complex Derivative</LessonLink> says why.
        </Prose>
        <DeepDive title="What the colours leave out, and why it matters little" accentColor="orange">
          <p>
            A phase portrait throws away |f(z)| and keeps only its direction. For most functions of two variables that would lose half of everything. For an analytic function on a connected region it loses almost nothing: two such functions with the same colours everywhere differ only by a positive constant factor. Their quotient
            would be an analytic function whose values are all positive real numbers, and such a function has to be constant.
          </p>
          <p>
            Colouring by direction became common once computers could do it. Elias Wegert’s book <em>Visual Complex Functions</em> (2012) develops the theory of analytic functions from these pictures. The blue–yellow scheme here is for readers who find red and green hard to tell apart.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="Count the Colours"
        intro="Walk round a point on a small circle and watch the colour underfoot. Some points send you through the whole wheel once, some twice, some backwards. Move the circle to 0, to 1 and to −1."
        demo={<CountTheTurns />}
        minHeight={960}
      >
        <Theorem accent="orange" kind="Rule for reading">
          Round a zero of order n every colour appears n times, in the order of the wheel. Round a pole of order n every colour appears n times, in the reverse order.
        </Theorem>
        <Prose>
          The reason is short. Near a zero of order n at a, f(z) is close to c(z − a)ⁿ, and raising to the n-th power multiplies angles by n. Near a pole the exponent is −n. On a larger loop the counts add up, which is the subject of <LessonLink to="counting-zeros">Counting Zeros</LessonLink>.
        </Prose>
      </Part>

      <Part
        title="Move the Zeros and Poles"
        intro="A polynomial is settled, up to a constant, by where its zeros are. Drag them about, let two collide, and in the fraction drop a zero on a pole."
        demo={<DragTheRoots />}
        minHeight={940}
      >
        <Prose>
          Zeros and poles behave like charges of opposite sign. They can merge and cancel, and from far away only their total can be seen.
        </Prose>
      </Part>

      <Takeaways
        points={[
          'A phase portrait colours each z by the direction of f(z).',
          'Zeros and poles are the points where all the colours meet. The number of times each colour arrives is the order, and the direction in which they run tells zeros from poles.',
          'For analytic functions the colours alone determine the function up to a positive factor.',
          'A polynomial of degree n looks like zⁿ from far away.',
        ]}
      >
        <LessonLink to="many-valued-functions">Functions with Many Values</LessonLink> for portraits with a tear in them, <LessonLink to="singularities">Singularities</LessonLink>, and <ModuleLink href="/fractals">Fractals</ModuleLink> for what happens when a polynomial is applied over and over.
      </Takeaways>
    </ComplexPageLayout>
  );
}
