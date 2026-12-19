import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { TwoPointLine } from '@/components/Functions/StraightLines/TwoPointLine';
import { CrossingPrices } from '@/components/Functions/StraightLines/CrossingPrices';
import { LineByHand } from '@/components/Functions/StraightLines/LineByHand';

export const metadata: Metadata = {
  title: 'Straight Lines | Functions and Their Graphs | MathAtlas',
  description:
    'Slope and intercept, proportion, and where two lines meet. Drag two points to set a line, compare two hire plans, and lay a line through James Forbes’s 1857 boiling-point data.',
};

export default function StraightLinesPage() {
  return (
    <Lesson
      slug="straight-lines"
      intro={
        <p>
          A straight line is what you get when equal steps in produce equal steps out. Every extra hour costs the same; every extra kilometre burns the same fuel. Two numbers are
          enough to describe one: where it starts and how steeply it climbs.
        </p>
      }
    >
      <DemoSection
        title="Two Points Make a Line"
        lead="Drag the two yellow points. The grey triangle shows how far the line goes up for how far it goes across, and that ratio, the slope, is the same wherever on the line you measure it."
        demo={<TwoPointLine />}
        minHeight={720}
      >
        <Formula>y = mx + c, &nbsp; slope m = rise / run, &nbsp; intercept c = value at x = 0</Formula>
        <Result>Through any two points with different x there is exactly one line y = mx + c.</Result>
        <Prose>
          When c is zero the line passes through the origin and y is proportional to x: twice the input gives twice the output. Most lines are not proportions. A taxi with a
          starting charge costs less than twice as much for twice the distance.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Which Is Cheaper?"
        lead="Two bike-hire plans: one charges less to start, the other less per hour. Change the prices and see where the lines cross."
        demo={<CrossingPrices />}
        minHeight={740}
      >
        <Prose>
          At the crossing point both formulas give the same cost, so solving 3x + 4 = x + 15 finds it: take x from both sides, take 4 from both sides, and 2x = 11 gives x = 5.5.
          Two lines in a plane cross once, run parallel, or coincide. <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> asks the same question with any number of
          lines, planes and dimensions.
        </Prose>
      </DemoSection>

      <DemoSection
        title="A Line Through Real Measurements"
        lead="Water boils at a lower temperature up a mountain. In the 1840s and 50s James Forbes boiled water around the Alps and Scotland, hoping to measure height with a thermometer instead of a fragile barometer. Lay a line through his readings."
        demo={<LineByHand />}
        minHeight={760}
      >
        <Deeper title="Why squares, and why the bend matters">
          <p>
            Real points never sit exactly on a line, so “best” needs a definition. The usual one, published by Adrien-Marie Legendre in 1805 and also claimed by Carl Friedrich
            Gauss, is the line that makes the total area of the squares smallest. Squaring treats misses above and below alike and punishes one large miss more than several small
            ones. It also has a unique answer that can be calculated directly.
          </p>
          <p>
            The slight bend in Forbes’s points is not an error. The pressure at which water boils grows by a nearly constant percentage per degree, not a constant amount, so
            over a wider range the curve would climb ever faster. The logarithm of the pressure makes a much straighter graph, and it goes up with height in step too, which is why Forbes could give a simple rule: about 546 feet for each degree.{' '}
            <LessonLink to="log-scales">Log Scales</LessonLink> shows how that works. <ModuleLink href="/statistics/regression">Statistics: Regression</ModuleLink> goes further
            with fitted lines and how far to trust them.
          </p>
        </Deeper>
      </DemoSection>

      <Takeaways
        points={[
          'A linear function changes by the same amount for every equal step in its input.',
          'In y = mx + c, the slope m is the change per step and the intercept c is the value at x = 0.',
          'If c = 0 the two quantities are proportional; otherwise doubling one does not double the other.',
          'Two lines with different slopes cross exactly once; lines with equal slopes never cross unless they are the same line.',
        ]}
        see={
          <>
            <LessonLink to="finding-the-formula">Finding the Formula</LessonLink> for what to do when a line will not fit, and{' '}
            <ModuleLink href="/geometry/coordinates-and-vectors">Geometry: Coordinates and Vectors</ModuleLink>.
          </>
        }
      />
    </Lesson>
  );
}
