import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { RideTheCurve } from '@/components/RealAnalysis/SpaceFilling/RideTheCurve';
import { PassingTwice } from '@/components/RealAnalysis/SpaceFilling/PassingTwice';
import { TwoShadows } from '@/components/RealAnalysis/SpaceFilling/TwoShadows';
import { FillTheCube } from '@/components/RealAnalysis/SpaceFilling/FillTheCube';

export default function SpaceFillingCurvesPage() {
  return (
    <RealAnalysisPageLayout slug="space-filling-curves">
      <Opening title="Space-Filling Curves">
        A line has length and no width. Everyone knows that. In 1890 Giuseppe Peano described a line, drawn in one go from start to finish, that passes through every single point of a square.
      </Opening>

      <Part
        title="Ride Along"
        intro={<>You are the amber dot, travelling on a curve that fills the square. Go deeper and deeper, and look around you.</>}
        demo={<RideTheCurve />}
        minHeight={1000}
      >
        <Fact name="Giuseppe Peano, 1890">There is a continuous function from the interval [0, 1] onto the square [0, 1] × [0, 1].</Fact>
        <Drawer title="Why the limit is a curve, and why it misses nothing">
          <p>Cut the time into 4 equal parts and the square into 4 equal squares, and give each part of the time one of the squares. Do the same with each of them, and again, and so on. Hilbert’s trick is the order: squares that follow each other in time always share a side.</p>
          <p>A moment t lies in one part of the time at every level. The squares that belong to these parts lie one inside another and shrink to one point. That point is f(t).</p>
          <p>It is continuous: if two moments differ by less than 1/4<sup>n</sup>, they are in the same or in neighbouring parts of level n, so their points lie in two squares of side 1/2<sup>n</sup> that touch. And it misses nothing, because every point lies in one square at every level, and those squares belong to parts of the time that shrink to one moment.</p>
        </Drawer>
      </Part>

      <Part
        title="It Has to Come Back"
        intro={<>Drag the ring to a point of the grid. The coloured stretches show every time at which the curve comes by.</>}
        demo={<PassingTwice />}
        minHeight={950}
      >
        <Proved kind="Theorem" name="Eugen Netto, 1879" statement={<>A continuous curve that fills the square passes some point more than once.</>}>
          <p>Suppose it passed every point exactly once. A continuous one-to-one map of a closed interval onto the square has a continuous inverse. So the interval and the square would have the same shape as far as continuity can tell.</p>
          <p>Now take the middle point out of the interval. It falls into two separate pieces. Take one point out of the square: what is left is still in one piece, since you can walk around the hole. That is a contradiction.</p>
        </Proved>
        <Prose>Georg Cantor had shown that a line and a square have <ModuleLink href="/set-theory">equally many points</ModuleLink>. Netto’s theorem says that no pairing of these points can be continuous. Peano’s curve gives up the pairing and keeps the continuity.</Prose>
      </Part>

      <Part
        title="Two Rough Shadows"
        intro={<>Record only how far across the traveller is, and then only how far up. Each record is an ordinary graph. Zoom in on it.</>}
        demo={<TwoShadows />}
        minHeight={950}
      >
        <Prose>In a quarter of the time the curve covers a quarter of the area, a square with half the side. That is why a stretch by 4 in time goes with a stretch by 2 in height. A step of h in time can move you by about √h, and √h/h grows without bound as h shrinks. No slope can survive that. These are <LessonLink slug="monsters">monsters</LessonLink> with a purpose.</Prose>
      </Part>

      <Part
        title="And a Cube"
        intro={<>The same idea works in space. The thread goes through all the small cubes, one after another, always to a neighbour.</>}
        demo={<FillTheCube />}
        minHeight={900}
      >
        <Prose>Curves like these are in daily use. If you number the squares of a grid in the order of Hilbert’s curve, places with close numbers are close to each other. Databases sort maps in this way, so that what lies together in the world mostly lies together in storage. The converse fails here and there: neighbours in the square can be far apart in time.</Prose>
      </Part>

      <Closing
        points={[
          <>A continuous curve can pass through every point of a square, or of a cube.</>,
          <>It can’t do so without passing some points more than once.</>,
          <>Its coordinates are continuous functions without a derivative anywhere.</>,
        ]}
      >
        <LessonLink slug="function-sequences">Sequences of Functions</LessonLink> for the uniform limit behind the curve, <ModuleLink href="/fractals/measuring-roughness">Measuring Roughness</ModuleLink> for shapes between line and square, and <ModuleLink href="/topology/basics">Topology</ModuleLink> for what continuity can and can’t tell apart.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
