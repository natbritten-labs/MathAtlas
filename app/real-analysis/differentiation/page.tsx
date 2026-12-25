import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { DerivativeDefinition } from '@/components/RealAnalysis/Differentiation/DerivativeDefinition';
import { MeanValueTheorem } from '@/components/RealAnalysis/Differentiation/MeanValueTheorem';
import { DifferentiabilityContinuity } from '@/components/RealAnalysis/Differentiation/DifferentiabilityContinuity';

export default function DifferentiationPage() {
  return (
    <RealAnalysisPageLayout slug="differentiation">
      <Opening title="The Derivative Under a Microscope">
        Zoom in on a circle and it turns into a straight line. That is all that a derivative is: the slope you see when the bending has become too small to notice. The surprise is what this simple idea does not promise.
      </Opening>

      <Part
        title="Zoom Until It Is Straight"
        intro={<>Zoom in on the amber point, with the same scale in both directions. Then go past the sixteenth digit, where ordinary computer arithmetic breaks into steps.</>}
        demo={<DerivativeDefinition />}
        minHeight={1000}
      >
        <Fact kind="Definition" name="derivative">
          f′(a) = lim<sub>h→0</sub> (f(a + h) − f(a))/h, if this limit exists.
        </Fact>
        <Prose>In the language of the microscope: f(a + h) = f(a) + f′(a) h + an error that is tiny compared with h. The green curve is computed with as many digits as the depth requires. A graph drawn with ordinary numbers would tell you at 10<sup>17</sup> that every function is a staircase.</Prose>
      </Part>

      <Part
        title="Slide the Chord"
        intro={<>Join two points of the curve by a line, then move that line without turning it. Just before it leaves the curve, it touches it.</>}
        demo={<MeanValueTheorem />}
        minHeight={950}
      >
        <Proved kind="Theorem" name="mean value theorem" statement={<>If f is continuous from a to b and has a derivative at every point between them, then f′(c) = (f(b) − f(a))/(b − a) for some c between a and b.</>}>
          <p>Let g(x) be the height of the curve above its chord. Then g is 0 at both ends. If g is 0 everywhere, any c will do. Otherwise g has a greatest or a least value different from 0, and takes it at some point c strictly between the ends.</p>
          <p>Say it is the greatest. For small h &gt; 0 the quotient (g(c + h) − g(c))/h is not positive, and (g(c − h) − g(c))/(−h) is not negative. Both tend to g′(c), so g′(c) = 0. That says that the slope of f at c is the slope of the chord.</p>
        </Proved>
        <Prose>This is how knowledge about slopes becomes knowledge about values. If the derivative is 0 everywhere on an interval, every chord is level, and so the function is constant. If your average speed on a road was 90, then at some moment your speedometer showed 90.</Prose>
      </Part>

      <Part
        title="A Derivative That Cannot Settle"
        intro={<>Both pictures are of one function and its slope near 0. Move p across 1 and then across 2.</>}
        demo={<DifferentiabilityContinuity />}
        minHeight={1000}
      >
        <Fact name="Jean Gaston Darboux, 1875">If a function has a derivative everywhere on an interval, the derivative takes every value between any two of its values, even if it is not continuous.</Fact>
        <Drawer title="Why a derivative can’t jump">
          <p>Say f′(a) &lt; m &lt; f′(b). Look at g(x) = f(x) − mx. It goes down as it leaves a, and it comes up to b from below. So its least value on the interval is taken neither at a nor at b, but at some c in between. There g′(c) = 0, which means f′(c) = m.</p>
          <p>So no derivative looks like a step, which is at −1 up to some point and at 1 after it. If a derivative is not continuous somewhere, it must swing there without settling, just as the second picture shows for p = 2.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>A function has a derivative at a point if its graph straightens out under unlimited magnification.</>,
          <>A chord always has a parallel tangent between its ends, if there are tangents everywhere.</>,
          <>A derivative need not be continuous, but it never skips a value.</>,
        ]}
      >
        <LessonLink slug="monsters">Monsters</LessonLink> for curves that never straighten, <ModuleLink href="/differential-calculus/the-derivative">The Derivative</ModuleLink> for calculating with it, and <ModuleLink href="/differential-calculus/approximation">Approximation</ModuleLink> for the line as a stand-in for the curve.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
