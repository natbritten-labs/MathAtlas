import React from 'react';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Divergence } from '@/components/EconomicGrowth/IndustrialRevolution/Divergence';
import { AllenMachine } from '@/components/EconomicGrowth/IndustrialRevolution/AllenMachine';
import { BritishAcceleration } from '@/components/EconomicGrowth/IndustrialRevolution/BritishAcceleration';

export const metadata: Metadata = {
  title: 'The Industrial Revolution and the Great Divergence | Economic Growth | MathAtlas',
  description:
    'When Britain pulled ahead of Italy, the Netherlands, China and India on Maddison Project data, Robert Allen’s high-wage explanation as a machine-choice model, and how slowly British growth actually accelerated.',
};

export default function IndustrialRevolutionPage() {
  return (
    <EconomicGrowthPageLayout slug="industrial-revolution">
      <PageHeader title="The Industrial Revolution and the Great Divergence" theme="emerald">
        <p>
          The hockey stick bends first in Britain, in the late eighteenth century. Why there, and why then? The new historical national accounts
          let us say when Britain pulled ahead and how fast it grew; the explanations, from wages and coal to science and culture, are still argued
          over.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Little and the Great Divergence"
          theme="emerald"
          description={
            <p>
              Compare Britain (red) with its European rivals and the great Asian economies from 1300 to 1913, either in dollars or as a ratio to
              Britain. Slide the year to read off the ratios, and find when Britain passed Italy and the Netherlands for good.
            </p>
          }
        />
        <Divergence />
        <DeepDive title="When Did Europe Pull Ahead?" accentColor="emerald">
          <p>
            Kenneth Pomeranz’s The Great Divergence (2000) argued that the most advanced parts of China, around the Yangzi delta, were as prosperous
            as England until about 1800, and that Britain’s break owed much to two accidents: coal close to where it was needed, and the land and
            resources of the Americas. The phrase stuck, but the dating has been revised. Stephen Broadberry, Hanhui Guan and David Daokui Li (Journal
            of Economic History, 2018) reconstructed Chinese GDP from 980 and found China richer than England in the Song dynasty but falling behind
            from the fourteenth century on, and well behind by 1700. India, in the reconstruction by Broadberry, Johann Custodis and Bishnupriya Gupta
            (2015), was declining relative to Britain from 1600.
          </p>
          <p>
            Inside Europe there was a Little Divergence first. After the Black Death, the North Sea economies of Holland and England grew, helped by
            Atlantic trade, while Italy and Spain stagnated; Holland was the richest place in the world in the seventeenth century. Britain overtook the
            Netherlands only around the start of the nineteenth century. So the Great Divergence was not an event of 1800 but the end of a long
            process, to which the Industrial Revolution added the decisive ingredient: growth that kept going.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why Machines Paid in Britain"
          theme="emerald"
          description={
            <p>
              A machine saves labour but needs capital and coal. Each line is its cost relative to the hand method; it is adopted where the line drops
              below 1. Set the prices for your own economy, and how fast engineers improve the machine with use.
            </p>
          }
        />
        <AllenMachine />
        <DeepDive title="High Wages, Cheap Coal, and Their Critics" accentColor="emerald">
          <p>
            Robert Allen’s The British Industrial Revolution in Global Perspective (2009) starts from prices. Eighteenth-century Britain, thanks to its
            commercial success, had high wages compared with the rest of Europe and Asia, and coal from its northern fields was the cheapest energy in
            the world. Machines such as the spinning jenny, the water frame and the steam engine substituted capital and coal for labour, so they paid
            first in Britain, which is why they were invented there. In “The Industrial Revolution in Miniature” (Journal of Economic History, 2009)
            he estimated that the jenny was profitable in England but not in France or India. Once engineers had improved the machines with use, they
            became profitable in lower-wage economies too, which is how the technology spread, the effect the learning slider shows.
          </p>
          <p>
            The argument is contested. Jane Humphries and Benjamin Schneider (Economic History Review, 2019) argued that the hand spinners the jenny
            replaced were poorly paid women and children, so British wages were not high where it mattered. Others have asked why high wages did not
            produce the same inventions in the Netherlands. Joel Mokyr (The Enlightened Economy, 2009; A Culture of Growth, 2016) puts the weight on
            ideas instead: an “industrial Enlightenment” in which scientists, engineers and skilled craftsmen shared useful knowledge and believed it
            could be improved. Morgan Kelly, Joel Mokyr and Cormac Ó Gráda have stressed Britain’s large supply of skilled mechanics. Mokyr shared the
            2025 Nobel prize, partly for this work.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Fast Was the Revolution?"
          theme="emerald"
          description={
            <p>
              The blue line is Britain’s average growth over a sliding window; the gold bars are the classic periods of the revolution. Shorten the
              window to see the noise, lengthen it to see the trend.
            </p>
          }
        />
        <BritishAcceleration />
        <DeepDive title="Revolution or Evolution?" accentColor="emerald">
          <p>
            Arnold Toynbee popularised the phrase “Industrial Revolution” in lectures published in 1884, and Walt Rostow described a sudden “take-off
            into self-sustained growth” (1960). New estimates from the 1980s, by Nicholas Crafts and Knick Harley, revised early growth down: British
            income per person grew only about a third of a percent a year in the late eighteenth century and less than one percent until the 1830s.
            The cotton mills and steam engines were spectacular but small at first, and most workers were still in farming, building and services.
          </p>
          <p>
            Broadberry and colleagues’ British Economic Growth 1270–1870 (2015), the source of the British series here, confirms the gradual picture
            and adds a long prelude: income per person had already roughly doubled between the Black Death and 1700, partly through the Malthusian
            effect of a smaller population, and partly through commerce. What was revolutionary was that growth never stopped, and that it spread
            from cotton and iron to the whole economy, as later general-purpose technologies (railways, electricity, the internal combustion engine)
            did again.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>The North Sea economies pulled ahead of southern Europe after 1500; Britain passed the Netherlands only around 1800.</li>
          <li>China and India were falling behind Britain well before 1800, though the gap became a chasm only in the nineteenth century.</li>
          <li>Allen: labour-saving machines paid first where wages were high and coal cheap, and spread as they improved.</li>
          <li>Mokyr: a culture of useful knowledge, the industrial Enlightenment, made continual invention possible.</li>
          <li>British growth accelerated gradually; the revolution was in persistence, not speed.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
