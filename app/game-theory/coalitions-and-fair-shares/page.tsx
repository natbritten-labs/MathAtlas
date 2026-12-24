import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { OrdersOfArrival } from '@/components/GameTheory/Coalitions/OrdersOfArrival';
import { CanAnyoneObject } from '@/components/GameTheory/Coalitions/CanAnyoneObject';
import { PowerInTheCouncil } from '@/components/GameTheory/Coalitions/PowerInTheCouncil';

export const metadata: Metadata = {
  title: 'Shapley Value, the Core and Voting Power | Game Theory | MathAtlas',
  description: 'Divide what a group earns by averaging every order of arrival, find divisions that no group would leave, and measure voting power in the EU.',
};

export default function CoalitionsPage() {
  return (
    <GameTheoryPageLayout slug="coalitions-and-fair-shares">
      <Opening title="Coalitions and Fair Shares">
        A band earns more together than its members would apart. How much is each of them worth? Asking what the band would lose without the drummer gives one answer, and asking what the drummer would earn alone gives another. Two ideas sort this out. One is about fairness and the other about keeping the band together.
      </Opening>

      <Part
        title="In What Order Did You Arrive?"
        intro={<>Imagine the three walking in one after another, each being paid what they add. That depends on the order, so try every order.</>}
        demo={<OrdersOfArrival />}
        minHeight={900}
      >
        <Fact kind="Formula" name="Shapley, 1953">
          Player <em>i</em> gets the sum, over all groups <em>S</em> without them, of <strong>|<em>S</em>|! (<em>n</em> − |<em>S</em>| − 1)! ⁄ <em>n</em>! × (<em>v</em>(<em>S</em> with <em>i</em>) − <em>v</em>(<em>S</em>))</strong>.
        </Fact>
        <Drawer title="Explaining a computer’s decision">
          <p>Suppose a model predicts the price of a house from its size, its age and its street. How much of the prediction is due to each? Treat the facts as players and the prediction as what they earn together, and the Shapley value shares it out. The method known as SHAP, published by Scott Lundberg and Su-In Lee in 2017, is a set of ways to approximate this.</p>
          <p>With thirty facts there are more than a billion groups, so shortcuts are needed. One also has to decide what the model should do when a fact is missing, and different choices give different explanations. <ModuleLink href="/machine-learning">Machine Learning</ModuleLink> introduces the models themselves.</p>
        </Drawer>
      </Part>

      <Part
        title="Would Anyone Walk Out?"
        intro={<>A division can be fair and still fall apart. Move the ring and look for a place where no person and no pair could do better alone.</>}
        demo={<CanAnyoneObject />}
        minHeight={900}
      >
        <Fact kind="Definition">
          The <strong>core</strong> is the set of divisions that hand out everything and give every group at least what it could make on its own.
        </Fact>
        <Prose>
          The core can be large, a single point or empty. When any two of three people can take everything, it is empty, and the same problem returns in elections. <ModuleLink href="/social-choice/condorcet-cycles">Condorcet Cycles</ModuleLink> shows majorities chasing one another in a circle.
        </Prose>
      </Part>

      <Part
        title="A Vote Is Not a Share of Power"
        intro={<>The Council of the European Union decides many questions by qualified majority: enough countries, holding enough of the people. How often does each country’s vote decide the matter?</>}
        demo={<PowerInTheCouncil />}
        minHeight={960}
      >
        <Prose>
          Lloyd Shapley and Martin Shubik proposed their measure in 1954. Lionel Penrose had found the other in 1946, and John Banzhaf reinvented it in 1965 while showing that some voters in a county board near New York had votes that could never matter.
        </Prose>
      </Part>

      <Closing
        points={[
          'The Shapley value averages what each player adds over every order of arrival.',
          'The core holds the divisions that no group would leave. It may be empty.',
          'Fair and stable are different: the Shapley value can lie outside the core.',
          'A share of the votes, or of the people, is not the same as a share of the power.',
        ]}
      >
        <Link href="/game-theory/bargaining" className={LINK}>Bargaining</Link> for two sides, <ModuleLink href="/social-choice/apportionment">Apportionment</ModuleLink> for handing out seats, and <ModuleLink href="/auctions-and-market-design/stable-matching">Stable Matching</ModuleLink> for pairs that nobody wants to break.
      </Closing>
    </GameTheoryPageLayout>
  );
}
