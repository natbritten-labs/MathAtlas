import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { RatioRuler } from '@/components/Functions/LogScales/RatioRuler';
import { PaperChooser } from '@/components/Functions/LogScales/PaperChooser';
import { PowerLawLab } from '@/components/Functions/LogScales/PowerLawLab';

export const metadata: Metadata = {
  title: 'Log Scales | Functions and Their Graphs | MathAtlas',
  description:
    'Decibels, pH, earthquake magnitudes and octaves are rulers for ratios. Find the graph paper that straightens a curve, and the power laws hidden in planets, animals and earthquakes.',
};

export default function LogScalesPage() {
  return (
    <Lesson
      slug="log-scales"
      intro={
        <p>
          The loudest sound you can bear is about ten million million times as intense as the faintest you can hear. No ordinary ruler has room for both. So for sound, and for acids, earthquakes
          and musical notes, people use a different kind of ruler, on which equal steps mean equal multiplications.
        </p>
      }
    >
      <DemoSection
        title="Rulers for Ratios"
        lead="Choose a scale and drag the two marks. The distance between them stands for a ratio, shown in green."
        demo={<RatioRuler />}
        minHeight={620}
      >
        <Prose>
          It helps to remember what a step is worth: 10 decibels is ten times the intensity, 1 unit of pH is ten times the acidity, 1 octave is twice the frequency. Zero on such a scale
          does not mean none. It means equal to the reference amount, and quieter sounds than the reference have negative decibels.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Paper That Straightens Curves"
        lead="It is easy to tell a straight line from a curve and hard to tell one curve from another. So change the paper until the curve goes straight."
        demo={<PaperChooser />}
        minHeight={660}
      >
        <Result>Exponentials are straight when only the vertical axis is logarithmic. Powers are straight when both axes are, and the slope is the power.</Result>
        <Deeper title="Why it works">
          <p>
            Take logarithms of y = a · b<sup>x</sup> and the rules of logarithms give
          </p>
          <Formula>log y = log a + x log b</Formula>
          <p>which is a straight line in x. Do the same for y = a · xᵖ:</p>
          <Formula>log y = log a + p log x</Formula>
          <p>
            This time log y is a straight line in log x, with slope p. Nothing has happened to the function. Only the spacing of the paper has changed.
          </p>
        </Deeper>
      </DemoSection>

      <DemoSection
        title="Power Laws in Real Measurements"
        lead="Planets, animals and earthquakes. Switch on the log–log paper and tilt the purple line until it fits."
        demo={<PowerLawLab />}
        minHeight={660}
      >
        <Prose>
          Three very different things turn out to follow the same kind of rule. Gravity explains the planets, almost perfectly. For the animals and the earthquakes the exponents are measured, and
          the reasons behind them are still being worked out.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'On a logarithmic scale, equal distances mean equal ratios.',
          'Such a scale can hold tiny and enormous numbers together, but not zero or negative ones.',
          'A straight line with a log vertical axis means exponential change; a straight line on log–log axes means a power law.',
          'When you read a chart, look at the axes first. On a log axis a gentle slope can hide a huge change.',
        ]}
        see={
          <>
            <LessonLink to="powers-and-roots">Powers and Roots</LessonLink>, <LessonLink to="reading-graphs">Reading Graphs</LessonLink>, and{' '}
            <ModuleLink href="/classical-mechanics/gravity-and-orbits">Classical Mechanics: Gravity and Orbits</ModuleLink> for where Kepler’s three halves comes from.
          </>
        }
      />
    </Lesson>
  );
}
