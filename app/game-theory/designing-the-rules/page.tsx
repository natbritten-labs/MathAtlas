import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PayForTheBridge } from '@/components/GameTheory/Rules/PayForTheBridge';
import { TheHeirloom } from '@/components/GameTheory/Rules/TheHeirloom';
import { ShareTheCake } from '@/components/GameTheory/Rules/ShareTheCake';

export const metadata: Metadata = {
  title: 'Mechanism Design: Rules People Cannot Cheat | Game Theory | MathAtlas',
  description: 'Try to cheat three ways of paying for a bridge, see how a rule can do the bluffing for you, and divide a cake without envy.',
};

export default function DesigningTheRulesPage() {
  return (
    <GameTheoryPageLayout slug="designing-the-rules">
      <Opening title="Designing the Rules">
        So far as players are concerned, the rules are given. Somebody wrote them, though, and could have written others. If you know that people will bend the rules to suit themselves, can you write rules under which honesty is the best they can do?
      </Opening>

      <Part
        title="Try to Cheat"
        intro={<>Four neighbours consider building a footbridge. Say what it is worth to you. You may lie. Compare your gain under three ways of paying.</>}
        demo={<PayForTheBridge />}
        minHeight={860}
      >
        <Fact kind="Definition">
          A rule is <strong>incentive compatible</strong> if telling the truth is at least as good for everybody as any lie. If that holds whatever the others say, truth is a dominant strategy.
        </Fact>
      </Part>

      <Part
        title="Let the Rule Do the Lying"
        intro={<>If everybody shades the truth in a predictable way, the rule can do the shading for them. Compare the two ways of settling who keeps the piano.</>}
        demo={<TheHeirloom />}
        minHeight={780}
      >
        <Fact kind="Principle" name="the revelation principle">
          Whatever outcome people reach in equilibrium under some rule, there is a rule that asks them for the truth, gives them reason to tell it, and reaches the same outcome.
        </Fact>
        <Prose>
          Allan Gibbard stated a version of it in 1973, and Roger Myerson and others gave it its general form around 1980. It is a tool for proofs. In practice an indirect rule may be simpler, or easier to trust.
        </Prose>
      </Part>

      <Part
        title="Dividing a Cake"
        intro={<>No money this time, only a cake and people with different tastes. Draw what each of them likes. The recipes never need to know everybody’s taste, only to ask for a cut or a choice.</>}
        demo={<ShareTheCake />}
        minHeight={900}
      >
        <Drawer title="What a cutter can gain by cheating">
          <p>These recipes protect the honest. Someone who follows the instructions is sure of a fair share whatever the others do. They do not make honesty the best policy, however. If Ann knows Bo’s taste she can cut a little off her halfway point, so that Bo only just prefers the side she does not want.</p>
          <p>To get both fairness and honesty one has to give up something else, usually efficiency. The same tension runs through voting, where <ModuleLink href="/social-choice/strategic-voting">every reasonable rule can sometimes be manipulated</ModuleLink>, and through selling, where <ModuleLink href="/auctions-and-market-design/vickrey-auction">a second-price auction</ModuleLink> is one of the happy exceptions.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Mechanism design starts from the outcome you want and looks for rules that lead there.',
          'Making people pay for the harm their claim does to others can make the truth their best choice.',
          'The revelation principle lets a designer look only at rules under which people tell the truth.',
          'Cut and choose guarantees fair shares to those who follow it, and says nothing against a clever cutter.',
        ]}
      >
        <ModuleLink href="/auctions-and-market-design/mechanism-design">Mechanism Design</ModuleLink> for the theory with auctions, <ModuleLink href="/auctions-and-market-design/four-classic-auctions">Four Classic Auctions</ModuleLink> and <ModuleLink href="/auctions-and-market-design/stable-matching">Stable Matching</ModuleLink> for its greatest successes, and <Link href="/game-theory/sharing-a-resource" className={LINK}>Sharing a Resource</Link> for what happens without rules.
      </Closing>
    </GameTheoryPageLayout>
  );
}
