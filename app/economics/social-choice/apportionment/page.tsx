import React from 'react';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FourRoundings } from '@/components/Economics/SocialChoice/Apportionment/FourRoundings';
import { AlabamaParadox } from '@/components/Economics/SocialChoice/Apportionment/AlabamaParadox';
import { ParadoxGallery } from '@/components/Economics/SocialChoice/Apportionment/ParadoxGallery';

export const metadata: Metadata = {
  title: 'Apportionment Paradoxes | Voting and Social Choice | Economics Atlas',
  description:
    'Divide a legislature’s seats among states by Hamilton, Jefferson, Webster and Huntington–Hill, and meet the Alabama, population and new states paradoxes.',
};

export default function ApportionmentPage() {
  return (
    <EconomicsPageLayout moduleId="social-choice" slug="apportionment">
      <PageHeader title="Apportionment Paradoxes" theme="indigo">
        <p>
          A state with 4.3% of the population deserves 4.3% of the seats, but seats come in whole numbers. Rounding sounds like the easiest
          problem in this module. It has occupied presidents, Congress and mathematicians for more than two centuries, and it is full of
          paradoxes, including a bigger legislature that costs a state a seat.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Four Ways to Round"
          theme="indigo"
          description={
            <p>
              Six states share the seats. Each row shows a state’s exact quota and the seats each method gives it. Change the house size and
              populations and look for beads that escape the shaded band: those states got more or fewer seats than their quota rounded up or
              down.
            </p>
          }
        />
        <FourRoundings />
        <DeepDive title="Hamilton, Jefferson, Webster and Huntington–Hill" accentColor="indigo">
          <p>
            In 1792 Congress passed a bill dividing the House by Alexander Hamilton’s method: give each state the whole part of its quota, then
            hand the leftover seats to the largest fractional parts. George Washington vetoed it, the first presidential veto, and Congress
            adopted Thomas Jefferson’s method instead: find a divisor so that rounding every state’s population ÷ divisor down gives the right
            total.
          </p>
          <p>
            Rounding down favours large states, whose quotas are large enough that the lost fractions matter little to them. Jefferson’s
            method can even give a state more than its quota rounded up, as in the demo. Daniel Webster championed ordinary rounding, which
            treats large and small states evenly. Since 1941 the House has used the method of Joseph Hill and Edward Huntington, which rounds
            at the geometric mean of neighbouring whole numbers and so always gives every state at least one seat.
          </p>
          <p>
            The same methods divide parliamentary seats among parties in proportional representation. Jefferson’s method is known in Europe as
            the D’Hondt method, after Victor D’Hondt, and is used in many countries including Spain and Portugal; Webster’s is the Sainte-Laguë
            method, after André Sainte-Laguë, used in New Zealand and Norway. Hamilton’s is the largest remainder method.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Alabama Loses a Seat"
          theme="indigo"
          description={
            <p>
              Here are the 38 states of the 1880 census, one dot per seat. Grow the House from 275 seats to 350 under Hamilton’s method and
              watch Alabama, in gold, at 299 and 300. Then switch to Webster’s method and grow it again.
            </p>
          }
        />
        <AlabamaParadox />
        <DeepDive title="The Alabama Paradox" accentColor="indigo">
          <p>
            After the 1880 census, C. W. Seaton, chief clerk of the Census Office, computed Hamilton apportionments for every House size from
            275 to 350 and found that Alabama would get 8 seats in a House of 299 but only 7 in a House of 300. Adding a seat raises every
            quota by the same proportion, so states with large quotas gain more in absolute terms; Texas and Illinois, with bigger quotas,
            overtook Alabama’s fractional part, and each took a seat.
          </p>
          <p>
            A method that can never take a seat away when the house grows is called <em>house monotone</em>. Every divisor method is, because
            it hands out seats one at a time in order of priority. Hamilton’s method is not, and the Alabama paradox, together with later
            trouble of the same kind, helped push Congress to abandon it in the early twentieth century.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Growing States and New States"
          theme="indigo"
          description={
            <p>
              Two more ways rounding misbehaves. In the population paradox a faster-growing state loses a seat to a slower-growing one. In the
              new states paradox, admitting a state with its fair share of new seats moves a seat between two old states. Switch methods to see
              which are immune.
            </p>
          }
        />
        <ParadoxGallery />
        <DeepDive title="Balinski and Young’s Impossibility" accentColor="indigo">
          <p>
            In the 1900 apportionment, Virginia lost a seat to Maine even though Virginia’s population was growing faster: the population
            paradox. In 1907 Oklahoma joined the Union with its fair share of five new seats, and under Hamilton’s method New York would have
            lost a seat to Maine: the new states paradox.
          </p>
          <p>
            Divisor methods avoid both paradoxes, but each of them can occasionally give a state a number of seats outside its quota band.
            Michel Balinski and H. Peyton Young proved in 1980 that this trade-off is unavoidable: with four or more states, no apportionment
            method can both always stay within quota and never suffer the population paradox. Their book <em>Fair Representation</em> (1982)
            argued that Webster’s method is the best compromise: it is unbiased between large and small states and violates quota extremely
            rarely in practice.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>Hamilton’s method rounds by largest remainders; divisor methods (Jefferson, Webster, Huntington–Hill) round population ÷ divisor.</li>
          <li>Under Hamilton’s method, a bigger house can cost a state a seat: Alabama in 1880 went from 8 seats at 299 to 7 at 300.</li>
          <li>Divisor methods never suffer the Alabama, population or new states paradoxes, but can break quota.</li>
          <li>Balinski and Young: no method both always satisfies quota and avoids the population paradox.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
