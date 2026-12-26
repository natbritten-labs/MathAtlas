import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { CutDemo } from '@/components/NumberSystems/Line/CutDemo';
import { TwoNamesDemo } from '@/components/NumberSystems/Line/TwoNamesDemo';
import { ZoomDemo } from '@/components/NumberSystems/Line/ZoomDemo';

export const metadata: Metadata = {
  title: 'The Holes in the Line | Number Systems | MathAtlas',
  description:
    'Zoom into the number line for two hundred places, cut a real number out of the fractions by hand, and settle the matter of 0.999….',
};

export default function TheHolesInTheLinePage() {
  return (
    <NumberSystemsPageLayout slug="the-holes-in-the-line">
      <Opening title="The Holes in the Line">
        Between any two fractions there is another one, and another between those. So the fractions seem to fill the whole line. They do not. The diagonal of a square with side 1 ends at a point where there is no fraction at all, and there are far more such points than fractions.
      </Opening>

      <DemoSection title="Zoom for Ever" try="Press play and dive at √2. Then dive at 1/3, and see what is different." demo={<ZoomDemo />} minHeight={1100}>
        <Prose>
          The green marks are the simplest fractions in view. However deep you go there are always more of them, closer and closer to the bright line of √2. Never one on it.
        </Prose>
        <Result
          name="√2 is not a fraction"
          statement={<>There are no whole numbers p and q with (p/q)<sup>2</sup> = 2.</>}
        >
          <p>Suppose that there were, and take p/q in lowest terms. Then p<sup>2</sup> = 2q<sup>2</sup>, so p<sup>2</sup> is even, and so p is even: p = 2r. Then 4r<sup>2</sup> = 2q<sup>2</sup>, so q<sup>2</sup> = 2r<sup>2</sup>, and q is even as well. Then p/q was not in lowest terms after all.</p>
        </Result>
        <Drawer title="Did they drown him for it?">
          <p>A story says that Hippasus, a follower of Pythagoras, was drowned at sea for giving away that some lengths have no ratio. The writers who tell something of the kind lived many centuries after the event, and they do not agree. In some versions his offence was about a twelve-sided solid, and in one no name is given. It is a legend.</p>
          <p>What is certain is that the Greeks of the fifth and fourth centuries BCE knew the fact and built a theory of ratios that could live with it. We do not know who found it first.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Make a Number with a Knife" try="Answer “below” and “above” in turn, again and again, and see which number you are making." demo={<CutDemo />} minHeight={1000}>
        <Prose>
          If the line has holes, how do you fill them? In 1858 Richard Dedekind was preparing a lecture course in Zurich when it struck him that the hole itself could be the number. He published the idea in 1872.
        </Prose>
        <Prose>
          Take a number that you have in mind, √2 say. It may not be a fraction, but every fraction knows on which side of it it lies. So the number cuts all fractions into a lower and an upper part. Now turn that round, and let every such cut <em>be</em> a real number.
        </Prose>
        <Result
          name="no holes are left"
          statement={<>Call a real number any set L of fractions that is not empty and not everything, that contains every fraction below each of its members, and that has no largest member. Then every collection of real numbers that has an upper bound has a smallest upper bound.</>}
        >
          <p>Let U be the set of all fractions that belong to at least one of the numbers in the collection. U is not empty. Some fraction lies outside the upper bound, hence outside U. If a fraction is in U, so are all fractions below it. And U has no largest member, since none of the sets that it is put together from has one. So U is a real number.</p>
          <p>It contains every number in the collection, so it is an upper bound. Any upper bound must contain them all, and so it contains U. Nothing smaller will do.</p>
        </Result>
        <Drawer title="Another way: numbers that huddle together">
          <p>Georg Cantor, also in 1872, built the real numbers from sequences of fractions whose members get closer and closer to each other, such as 1, 1.4, 1.41, 1.414. Two sequences name the same number when their difference goes to 0. What you do when you calculate with decimals is closer to this than to a cut.</p>
          <p>Both ways lead to the same system. Up to renaming, there is only one ordered field without holes. <ModuleLink href="/real-analysis/what-is-a-real-number">What Is a Real Number?</ModuleLink> goes into both, and <ModuleLink href="/real-analysis/foundations">Foundations</ModuleLink> shows what they are needed for.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="One Number, Two Names" try="Look at 0.999… and 1. Then type a numeral of your own and see whether it has a second name." demo={<TwoNamesDemo />} minHeight={1150}>
        <Prose>
          Is 0.999… equal to 1, or is it just below? The row of nines is not a process that is still running. It is a numeral with a digit in every place, and it names one point on the line. Any point below 1 is passed by some finite row of nines. So the only point it can name is 1.
        </Prose>
        <Formula>0.999… = 1, just as 1/3 + 1/3 + 1/3 = 1</Formula>
        <Prose>
          Nothing is wrong with the number, only with the hope that every number has exactly one decimal. Each base has such twins. In base 2 they are the likes of 0.0111… and 0.1.
        </Prose>
      </DemoSection>

      <Takeaways points={[
        <>Between any two fractions there is another, and still there are places on the line with no fraction, such as √2.</>,
        <>A real number can be defined by what it does to the fractions: it cuts them in two.</>,
        <>A decimal is a name and not the number. Fractions whose digits come to an end have two names.</>,
      ]}>
        <Link href="/number-systems/algebraic-and-transcendental" className={LINK}>Algebraic and Transcendental</Link> for what kinds of points fill the holes, <Link href="/number-systems/another-way-to-be-close" className={LINK}>Another Way to Be Close</Link> for filling them differently, <ModuleLink href="/set-theory/uncountable-sets">Uncountable Sets</ModuleLink> for why there are more holes than fractions, and <ModuleLink href="/number-theory/continued-fractions">Continued Fractions</ModuleLink> for the best fractions near a number.
      </Takeaways>
    </NumberSystemsPageLayout>
  );
}
