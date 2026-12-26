import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { MiddleColumn } from '@/components/CellularAutomata/Thirty/MiddleColumn';
import { SecretPicture } from '@/components/CellularAutomata/Thirty/SecretPicture';

export const metadata: Metadata = {
  title: 'Rule 30 and Randomness | Cellular Automata | MathAtlas',
  description: 'Test the middle column of rule 30 against a fair coin, use it to hide a picture, and then break the cipher.',
};

export default function Rule30Page() {
  return (
    <CellularAutomataPageLayout slug="rule-30-and-randomness">
      <Opening title="Rule 30 and Randomness">
        Start rule 30 from a single cell. There is no chance anywhere in it, and still the column straight below that cell looks like a record of coin tosses. Stephen Wolfram noticed it in the early 1980s, and nobody has been able to prove how random it is.
      </Opening>

      <Part title="Coin or Rule?" intro={<>The amber column is the one in question. Run more steps, and compare it with other rules.</>} demo={<MiddleColumn />} minHeight={1080}>
        <Fact kind="Rule" name="Rule 30">
          new cell = left XOR (middle OR right)
        </Fact>
        <Prose>In 2019 Wolfram offered 30,000 dollars in all for the answers to three questions. Does the middle column ever become periodic? Do 0 and 1 appear equally often in the long run? Can its nth cell be found with much less work than running all the steps? On 25 December 2026 all three prizes were still open.</Prose>
        <Drawer title="What has been proved">
          <p>Rule 30 can be solved for its left cell: left = new XOR (middle OR right). So two neighbouring columns determine the column to their left, that one and the next determine another, and so on.</p>
          <p>If two neighbouring columns both repeated for ever, all columns to their left would repeat as well. Erica Jen showed in the 1980s that this cannot happen when the start is a single cell. So at most one column can ever become periodic. Whether the middle one does is unknown.</p>
        </Drawer>
      </Part>

      <Part title="Hide a Picture, Then Lose It" intro={<>If the column looks random, use it as a secret code. Then see what an attacker can do.</>} demo={<SecretPicture />} minHeight={1000}>
        <Prose>Wolfram proposed this cipher in 1985. In 1991 Willi Meier and Othmar Staffelbach published the attack you can run here. It uses the same sideways trick: from the known column and a guess for one half of the ring, the other half follows. Passing tests for randomness is not enough to make a secret safe.</Prose>
      </Part>

      <Closing
        points={[
          <>A rule without any chance in it can pass tests made for coin tosses.</>,
          <>Passing tests is evidence. For rule 30 a proof is still missing.</>,
          <>What looks random can still be predicted by somebody who knows how it was made.</>,
        ]}
      >
        <ModuleLink href="/theory-of-computation/kolmogorov-complexity">Kolmogorov Complexity</ModuleLink>, <ModuleLink href="/cryptography">Cryptography</ModuleLink>, and <ModuleLink href="/cellular-automata/what-we-can-never-know">What We Can Never Know</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
