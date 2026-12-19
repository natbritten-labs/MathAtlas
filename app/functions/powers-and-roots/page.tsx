import React from 'react';
import type { Metadata } from 'next';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { PowerFamily } from '@/components/Functions/Powers/PowerFamily';
import { ExponentLadder } from '@/components/Functions/Powers/ExponentLadder';
import { ScaleABody } from '@/components/Functions/Powers/ScaleABody';
import { KleiberLab } from '@/components/Functions/Powers/KleiberLab';

export const metadata: Metadata = {
  title: 'Powers and Roots | Functions and Their Graphs | MathAtlas',
  description:
    'What half powers and negative powers mean, why a giant’s bones would break, and the exponent hidden in Max Kleiber’s 1932 measurements of how much heat animals give off.',
};

export default function PowersPage() {
  return (
    <Lesson
      slug="powers-and-roots"
      intro={
        <p>
          x³ means x multiplied by itself three times over, so what could x to the power one half mean? Or x to the power −1? There is only one sensible answer to each, and the
          answers turn out to describe how bones, skin and heat change with the size of an animal.
        </p>
      }
    >
      <DemoSection
        title="Filling the Gaps Between Powers"
        lead="Start with whole powers, where each step right multiplies by the base. Then ask for steps of a half, a third or a quarter."
        demo={<ExponentLadder />}
        minHeight={600}
      >
        <Formula>
          x<sup>0</sup> = 1, &nbsp; x<sup>−n</sup> = 1/x<sup>n</sup>, &nbsp; x<sup>1/n</sup> = the n-th root of x
        </Formula>
        <Result>For positive x, adding exponents multiplies the powers: x<sup>a</sup> · x<sup>b</sup> = x<sup>a + b</sup>. Keep that rule and every fractional and negative exponent is decided for you.</Result>
      </DemoSection>

      <DemoSection
        title="The Family Portrait"
        lead="Choose the top and bottom of the exponent and see the graph of x to that power, for negative inputs too where they make sense."
        demo={<PowerFamily />}
        minHeight={680}
      >
        <Prose>
          Between 0 and 1 the bigger power is the lower curve: half of a half is only a quarter. Past 1 the order reverses. That switch at x = 1 is why a small animal and a large one
          live by different rules.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Why Giants Would Break Their Legs"
        lead="Make a person larger without changing their shape. Height, bone and weight do not grow together."
        demo={<ScaleABody />}
        minHeight={660}
      >
        <Prose>
          The strength of a bone depends on the area of its cross-section, which goes up with the square of the height. Weight goes with the volume, the cube. Galileo set this out in
          his <em>Two New Sciences</em> of 1638: an animal three times the size needs bones that are much more than three times as thick. It is why an elephant is not shaped like a
          large mouse.
        </Prose>
      </DemoSection>

      <DemoSection
        title="How Much Heat Does an Animal Give Off?"
        lead="Max Kleiber collected measurements on animals from doves to cattle. Find the exponent that joins the dots."
        demo={<KleiberLab />}
        minHeight={720}
      >
        <Prose>
          Heat leaves through the skin, so a first guess is the exponent 2/3, the power that turns a volume into an area. Kleiber’s figures point a little higher, and he later settled
          on 3/4, which is easy to work out with a slide rule. Many explanations have been offered for three quarters.
        </Prose>
        <Deeper title="How sure is the three quarters?">
          <p>
            Less sure than it is often made to sound. This is a table of thirteen averages, some for cattle and sheep, which run large fermenting stomachs. Press “Leave out cattle and
            sheep” and the best exponent moves.
          </p>
          <p>
            Later collections with hundreds of species give answers between 2/3 and 3/4 depending on which animals are included and how temperature is allowed for, and biologists still
            argue about whether there is a single exponent at all. What nobody disputes is that it is well below 1: gram for gram, small animals burn much more than large ones.
          </p>
        </Deeper>
      </DemoSection>

      <Takeaways
        points={[
          'Fractional and negative powers are fixed by one rule: adding exponents multiplies the powers.',
          'x to the power 1/n is the n-th root, and a minus sign in the exponent means one over.',
          'Double every length and areas go up 4 times, volumes 8 times. Shape cannot stay the same while size changes a lot.',
          'Measured quantities often follow a power law, but the exponent comes with uncertainty, and it depends on which data you include.',
        ]}
        see={
          <>
            <LessonLink to="log-scales">Log Scales</LessonLink>, for why a power law is a straight line on the right paper, and{' '}
            <LessonLink to="exponential-growth">Exponential Growth</LessonLink>, where the variable is the exponent instead of the base.
          </>
        }
      />
    </Lesson>
  );
}
