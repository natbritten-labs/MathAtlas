import React from 'react';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Replication } from '@/components/EconomicGrowth/Ideas/Replication';
import { MarketSize } from '@/components/EconomicGrowth/Ideas/MarketSize';
import { ScaleEffect } from '@/components/EconomicGrowth/Ideas/ScaleEffect';

export const metadata: Metadata = {
  title: 'Ideas Are Different | Economic Growth | MathAtlas',
  description:
    'Paul Romer’s insight that ideas are nonrival: the replication argument and increasing returns, why bigger markets make more inventions worthwhile, and the scale effect that US data contradict.',
};

export default function IdeasPage() {
  return (
    <EconomicGrowthPageLayout slug="ideas-and-nonrivalry">
      <PageHeader title="Ideas Are Different" theme="emerald">
        <p>
          A tractor can be driven by one farmer at a time. The design of the tractor can be used by every factory in the world at once, and using it
          does not wear it out. That difference, between rival things and nonrival ideas, is the heart of modern growth theory, and it overturns the
          logic of the Malthusian world.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Copy the Factory, Not the Blueprint"
          theme="emerald"
          description={
            <p>
              Scale up the economy by copying every machine and worker. The orange line is what happens with the stock of ideas held fixed; the green
              line lets ideas grow with the economy. Change how much ideas matter with σ.
            </p>
          }
        />
        <Replication />
        <DeepDive title="Nonrivalry and Increasing Returns" accentColor="emerald">
          <p>
            Thomas Jefferson put it in a letter of 1813: “He who receives an idea from me, receives instruction himself without lessening mine; as he
            who lights his taper at mine, receives light without darkening me.” Economists call this nonrivalry. It is different from
            excludability, which is whether others can be stopped from using something: a patented formula is nonrival but, for a while, excludable.
          </p>
          <p>
            Paul Romer drew out the consequence in “Endogenous Technological Change” (Journal of Political Economy, 1990), work for which he shared
            the 2018 Nobel Memorial Prize with William Nordhaus. If doubling all the rival inputs (capital, labour, land) doubles output, as the
            replication argument says, then doubling ideas as well must more than double it. Production has increasing returns once ideas are
            counted. But with increasing returns, paying every input its marginal product would cost more than the whole of output, so perfect
            competition cannot finance invention. Something else must: monopoly profits protected by patents and secrecy, government research, or
            prizes. Kenneth Arrow had seen the problem in 1962: the market will under-invest in invention because the inventor cannot capture all of
            its value.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Bigger Markets, More Inventions"
          theme="emerald"
          description={
            <p>
              Each of sixty possible inventions has a fixed cost of creation. Grow the number of consumers and watch more of them become worth making.
              Then lower the marginal cost, or let the patents expire.
            </p>
          }
        />
        <MarketSize />
        <DeepDive title="More People, More Ideas" accentColor="emerald">
          <p>
            Because an idea can serve any number of people at no extra cost, the return to inventing it grows with the size of the market. The
            trade-off is static against dynamic efficiency: once a good exists, the cheapest way to share it is at marginal cost, but if it is sold at
            marginal cost nobody covers the fixed cost of inventing it. Patents are a compromise, granting a temporary monopoly. In the demo, an expired
            patent raises everyone’s surplus on goods already made, while the count of goods worth making is set by what inventors expected to earn.
          </p>
          <p>
            Michael Kremer turned the logic into a theory of the very long run in “Population Growth and Technological Change: One Million B.C. to
            1990” (Quarterly Journal of Economics, 1993). If each person has an occasional idea and ideas are shared, a larger population discovers
            more, so technology grows faster when population is larger. In a Malthusian world, technology lets population grow, which speeds up
            technology, which lets population grow faster still. Kremer showed that, over most of history, the growth rate of world population did
            rise roughly in proportion to its level, and that regions cut off from each other at the end of the last ice age developed technology in
            order of their size: Eurasia, then the Americas, Australia, and last Tasmania.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Scale Effect Meets the Data"
          theme="emerald"
          description={
            <p>
              In Romer’s model, growth is proportional to the number of researchers. Set how fast research effort grows and compare the model’s green
              prediction with what actually happened in the United States.
            </p>
          }
        />
        <ScaleEffect />
        <DeepDive title="Jones’s Critique" accentColor="emerald">
          <p>
            In Romer’s model, ideas are produced as A′ = θ L<sub>A</sub> A: the more researchers, and the more existing knowledge they stand on, the
            more new ideas. The growth rate A′/A = θ L<sub>A</sub> is proportional to the number of researchers. That is the “scale effect”: a larger
            economy with more researchers grows permanently faster.
          </p>
          <p>
            Charles Jones pointed out in “R&amp;D-Based Models of Economic Growth” (Journal of Political Economy, 1995) that this is badly at odds with
            the data. The number of scientists and engineers in research in the rich countries rose several-fold after 1950, while growth rates did not
            rise at all. His fix, semi-endogenous growth, keeps Romer’s nonrival ideas but lets each new idea be harder to find. Growth then depends on
            the growth rate of the number of researchers rather than its level. The lesson Where Ideas Come From simulates both models side by side.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Ideas are nonrival: one person’s use does not reduce anyone else’s.</li>
          <li>Counting ideas as an input gives increasing returns, so perfect competition cannot pay for invention (Romer 1990).</li>
          <li>A bigger market makes more inventions worth their fixed cost, so more people can mean more ideas per person.</li>
          <li>Romer’s model predicts growth proportional to research effort; the data reject that scale effect (Jones 1995).</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
