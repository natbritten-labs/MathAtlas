import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { DrawTheRuleDemo } from '@/components/DiffEquations/Growth/DrawTheRuleDemo';
import { FitGrowthDemo } from '@/components/DiffEquations/Growth/FitGrowthDemo';
import { HarvestDemo } from '@/components/DiffEquations/Growth/HarvestDemo';

export const metadata: Metadata = {
  title: 'Growth and Its Limits | Differential Equations | MathAtlas',
  description: 'Fit one curve to a jar of yeast and to two centuries of census counts, fish a lake up to the brink and past it, and draw your own rule of growth.',
};

export default function GrowthAndLimitsPage() {
  return (
    <DiffEquationsPageLayout slug="growth-and-limits">
      <Opening title="Growth and Its Limits">
        In 1920 two scientists fitted a curve to 120 years of census counts and announced how many people the United States could hold. The same curve describes yeast in a jar almost perfectly. Why did it work for one and not for the other?
      </Opening>

      <Part title="One Curve for Yeast and for a Nation" intro="Move the three sliders until your curve meets the points. Then hide the later data and see what the fit would have promised." demo={<FitGrowthDemo />} minHeight={1150}>
        <Prose>
          At first each cell divides as if it were alone, and growth is exponential. Then food and space run short. The simplest way to say so is to let the rate per head fall in a straight line, down to zero at a limit K. Pierre-François Verhulst proposed this in 1838, and the solution is known as the logistic curve.
        </Prose>
        <Formula>y′ = r y (1 − y/K) &nbsp; ⟹ &nbsp; y(t) = K / (1 + (K/y<sub>0</sub> − 1) e<sup>−rt</sup>)</Formula>
        <Fact name="The logistic law">
          Let r, K &gt; 0 and 0 &lt; y<sub>0</sub> &lt; K. Then y rises for all time and tends to K without reaching it. Growth is fastest at the moment when y = K/2.
        </Fact>
        <Prose>
          Raymond Pearl and Lowell Reed’s limit for the United States was about 197 million. The count of 2020 was 331 million. The fit was not careless. The data simply cannot show a limit before growth has slowed down, and nothing says that r and K must stay the same for a century.
        </Prose>
      </Part>

      <Part title="Fishing at the Brink" intro="Raise the catch a little at a time. The lake looks healthy until it is too late." demo={<HarvestDemo />} minHeight={1150}>
        <Prose>
          Fish grow back fastest when the lake is half full. A catch below that top rate leaves two points of rest: an upper one that repairs small losses, and a lower one from which there is no return. As the catch goes up, the two move towards each other. At the top they meet and vanish.
        </Prose>
        <Fact name="The largest lasting catch">
          Let N′ = rN(1 − N/K) − H with r, K &gt; 0. If H &lt; rK/4 there are two points of rest, and every start above the lower one tends to the upper one. If H &gt; rK/4 there is none, and N reaches 0 in finite time from every start.
        </Fact>
        <Prose>
          Under the other rule, a fixed share, the catch goes down along with the stock, and there is no hidden edge. How two points of rest can meet and vanish is the topic of <Link href="/diff-equations/bifurcations" className={LINK}>Bifurcations</Link>. Warning signs before such a loss are shown in <ModuleLink href="/chaos/tipping-points">Tipping Points</ModuleLink>.
        </Prose>
      </Part>

      <Part title="Draw the Rule Yourself" intro="The first picture is the law. Draw another one over it, and all solutions change at once." demo={<DrawTheRuleDemo />} minHeight={1150}>
        <Prose>
          If the rate depends only on the amount, a drawing says everything. Where your curve lies above zero, y rises, and where it lies below, y falls. Zeros are places of rest. You can read off the fate of every start without solving anything.
        </Prose>
        <Fact name="Reading a point of rest">
          Let f be continuously differentiable with f(c) = 0. If f′(c) &lt; 0, solutions of y′ = f(y) that start near c tend to c. If f′(c) &gt; 0, they move away from it. If f′(c) = 0, the slope alone does not decide.
        </Fact>
        <Drawer title="Why one unknown can never swing">
          <p>Let f be continuously differentiable. Suppose a solution of y′ = f(y) went up through some value and later came down through it. At that value the rate would have to be positive the first time and not positive the second time. But it is f of the same number both times. So every solution that is not at rest goes in one direction for ever. It either tends to a zero of f or leaves every bounded range.</p>
          <p>Swings need a second unknown, a speed for example, or a rule that looks into the past.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'The logistic curve begins like an exponential and ends at a limit.',
        'A good fit to the past does not make a limit real.',
        'With a fixed catch, two points of rest can meet and vanish, and the stock with them.',
        'For one unknown, the zeros of the rule and its slopes there decide everything.',
      ]}>
        <Link href="/diff-equations/first-order" className={LINK}>First-Order Equations</Link> for solving such laws, <ModuleLink href="/economic-growth">Economic Growth</ModuleLink> for capital that drifts to a point of rest, <ModuleLink href="/statistics">Statistics</ModuleLink> for fitting and its dangers, and <ModuleLink href="/fractals">Fractals</ModuleLink> for what the logistic rule does in jumps instead of in smooth time.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
