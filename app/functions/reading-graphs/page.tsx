import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { WalkStory } from '@/components/Functions/ReadingGraphs/WalkStory';
import { FillTheVessel } from '@/components/Functions/ReadingGraphs/FillTheVessel';
import { GraphReader } from '@/components/Functions/ReadingGraphs/GraphReader';
import { MisleadingAxes } from '@/components/Functions/ReadingGraphs/MisleadingAxes';

export const metadata: Metadata = {
  title: 'Reading Graphs | Functions and Their Graphs | MathAtlas',
  description:
    'A graph tells a story if you know how to read it. Reshape a walk, fill a flask with water, find the zeros, peaks and average rates of any formula, and see how a chart’s axes can exaggerate.',
};

export default function ReadingGraphsPage() {
  return (
    <Lesson
      slug="reading-graphs"
      intro={
        <p>
          A graph packs a whole history into one picture. Its height says how much; its steepness says how fast. Most mistakes in reading one come from mixing those two up, or
          from not checking what the axes say. This lesson practises both.
        </p>
      }
    >
      <DemoSection
        title="A Walk in a Line"
        lead="The graph shows how far a walker is from home. Drag the points to change the walk, read the story it tells, then press Walk it and watch it happen on the path below."
        demo={<WalkStory />}
        minHeight={720}
      >
        <Prose>
          The line is not a picture of a hill. Up means farther away, down means coming back, level means standing still, and steeper means faster. The walker is farthest from home at
          the highest point and moving fastest at the steepest one, and those are usually different moments.
        </Prose>
      </DemoSection>

      <DemoSection
        title="What Shape Is the Glass?"
        lead="Water runs into a vessel at a steady rate. How does the depth change? Pick a shape or drag its walls, and compare the vessel with its graph."
        demo={<FillTheVessel />}
        minHeight={700}
      >
        <Prose>
          The volume of water goes up at a constant rate whatever the shape. The depth does not: the same cupful spreads thinly across a wide part and stands tall in a narrow one.
          So you can read the vessel off the graph, steep stretch by steep stretch, without ever seeing the glass.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Zeros, Peaks and Rates"
        lead="Type any formula. Its zeros, peaks and troughs are found and marked. Drag the two yellow points to measure how fast it climbs, on average, between them."
        demo={<GraphReader />}
        minHeight={720}
      >
        <Formula>average rate of change from a to b = (f(b) − f(a)) / (b − a)</Formula>
        <Result>The average rate of change is the slope of the straight line through two points of the graph.</Result>
        <Prose>
          Slide the two points together and the average rate settles on the steepness of the curve at a single place. That limit is the derivative, the subject of{' '}
          <ModuleLink href="/differential-calculus/rates-of-change">Differential Calculus: Rates of Change</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection
        title="The Same Numbers, Drawn Honestly or Not"
        lead="These are real measurements of carbon dioxide in the air. Move the bottom of the vertical axis up from zero and see what it does to the impression, while the numbers stay the same."
        demo={<MisleadingAxes />}
        minHeight={740}
      >
        <Deeper title="When is it fair to cut an axis?">
          <p>
            Edward Tufte proposed the “lie factor” in <em>The Visual Display of Quantitative Information</em> (1983): the size of an effect as drawn, divided by its size in the
            data. A bar chart that starts anywhere but zero nearly always has a large one, because readers compare the lengths of the bars.
          </p>
          <p>
            That does not mean every chart must start at zero. A chart of a patient’s temperature that began at zero would hide a fever. Line charts are read for
            their shape, so they may zoom in, provided the axis is labelled. It helps to ask two questions of any chart: where does the vertical axis start, and what was
            left out to the left of the first year?
          </p>
        </Deeper>
      </DemoSection>

      <Takeaways
        points={[
          'Height on a graph is an amount; steepness is a rate. A quantity can be large and falling, or small and rising fast.',
          'Zeros are where the graph meets the horizontal axis; peaks and troughs are where it turns.',
          'The average rate of change between two points is the rise divided by the run.',
          'Check where the axes start before judging how big a change is, above all with bars.',
        ]}
        see={
          <>
            <LessonLink to="straight-lines">Straight Lines</LessonLink> for graphs whose rate never changes, <LessonLink to="log-scales">Log Scales</LessonLink> for axes that measure
            ratios, and <ModuleLink href="/statistics/looking-at-data">Statistics: Looking at Data</ModuleLink>.
          </>
        }
      />
    </Lesson>
  );
}
