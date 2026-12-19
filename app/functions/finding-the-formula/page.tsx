import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { FamilyFitter } from '@/components/Functions/FindingTheFormula/FamilyFitter';
import { CensusForecast } from '@/components/Functions/FindingTheFormula/CensusForecast';
import { SprintForecast } from '@/components/Functions/FindingTheFormula/SprintForecast';
import { DrawYourOwn } from '@/components/Functions/FindingTheFormula/DrawYourOwn';

export const metadata: Metadata = {
  title: 'Finding the Formula | Functions and Their Graphs | MathAtlas',
  description:
    'Which family of curves fits the data? Try five on real measurements, read what the misses say, and rerun two published forecasts that ran their curves too far.',
};

export default function FindingTheFormulaPage() {
  return (
    <Lesson
      slug="finding-the-formula"
      intro={
        <p>
          Here are some measurements. Which function are they from? There is never only one answer, since endlessly many curves pass through any set of dots. The skill is in picking a
          family that has a reason to be right, checking what it misses, and knowing where to stop trusting it.
        </p>
      }
    >
      <DemoSection
        title="Which Family?"
        lead="Each family has been fitted as well as it can be. Compare how much they miss, and then look at how they miss."
        demo={<FamilyFitter />}
        minHeight={860}
      >
        <Result>Good fit, small misses with no pattern. If the misses form a wave or a bowl, the curve has the wrong shape, however small they are.</Result>
        <Deeper title="What “best fit” means">
          <p>
            For each curve, take every miss, square it and add them up. The best curve of a family is the one that makes that total smallest. This is the method of least squares,
            published by Adrien-Marie Legendre in 1805 and also claimed by Carl Friedrich Gauss. Squaring stops misses above and below from cancelling, and it makes one large miss count
            for more than several small ones.
          </p>
          <p>
            <ModuleLink href="/statistics/regression">Statistics: Regression</ModuleLink> goes into how much to trust the result, and{' '}
            <ModuleLink href="/statistics/models-and-overfitting">Statistics: Models and Overfitting</ModuleLink> into what happens when a formula has too many adjustable numbers.
          </p>
        </Deeper>
      </DemoSection>

      <DemoSection
        title="Data of Your Own"
        lead="Move the points and see when one family takes over from another. How far do you have to drag one stray point to spoil the fit?"
        demo={<DrawYourOwn />}
        minHeight={720}
      />

      <DemoSection
        title="Forecasting a Nation"
        lead="Stand in 1860 with eight censuses behind you. What do the curves say about 2020? Then press the button for a forecast that was really published."
        demo={<CensusForecast />}
        minHeight={700}
      >
        <Prose>
          For decades the forecast by Pearl and Reed looked excellent. Then the birth rate rose after the Second World War, and later so did immigration, and the curve knew nothing
          of either. A curve that fits the past has not necessarily understood what drives it.
        </Prose>
      </DemoSection>

      <DemoSection
        title="The Race of 2156"
        lead="In 2004 a short article in the journal Nature fitted straight lines to the Olympic 100 metres and found that women would overtake men at about the 2156 Games. Follow the lines there, and then keep going."
        demo={<SprintForecast />}
        minHeight={700}
      >
        <Prose>
          Between and around the measurements, a fitted curve is a reasonable guide. Far outside them it is only an opinion about what stays the same. Carry
          these two lines far enough and they promise a race that takes no time at all.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'Choose a family of curves for a reason, then let the data choose its numbers.',
          'Plot the misses. A pattern in them means the family is wrong.',
          'A formula with more adjustable numbers usually fits more closely, which is not the same as being better.',
          'Filling in between measurements is fairly safe. Running a curve far beyond them is not.',
        ]}
        see={
          <>
            <LessonLink to="log-scales">Log Scales</LessonLink>, for spotting a family by eye, <LessonLink to="polynomials">Polynomials</LessonLink>, for curves that hit every point and
            still mislead, and <ModuleLink href="/statistics">Statistics</ModuleLink>.
          </>
        }
      />
    </Lesson>
  );
}
