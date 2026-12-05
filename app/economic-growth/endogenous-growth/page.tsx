import React from 'react';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { JonesModel } from '@/components/EconomicGrowth/EndogenousGrowth/JonesModel';
import { IdeasHarder } from '@/components/EconomicGrowth/EndogenousGrowth/IdeasHarder';
import { QualityLadder } from '@/components/EconomicGrowth/EndogenousGrowth/QualityLadder';

export const metadata: Metadata = {
  title: 'Where Ideas Come From | Economic Growth | MathAtlas',
  description:
    'Romer’s endogenous growth and Jones’s semi-endogenous alternative simulated side by side, Bloom, Jones, Van Reenen and Webb’s evidence that ideas are getting harder to find, and Aghion and Howitt’s creative destruction.',
};

export default function EndogenousGrowthPage() {
  return (
    <EconomicGrowthPageLayout slug="endogenous-growth">
      <PageHeader title="Where Ideas Come From" theme="emerald">
        <p>
          If growth comes from new ideas, then growth theory needs a theory of where ideas come from: who produces them, why, and whether they get
          easier or harder to find as we go. Three answers dominate, and each can be run as a model you can steer.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Romer Against Jones"
          theme="emerald"
          description={
            <p>
              Ideas are produced by researchers standing on the shoulders of existing ideas. The spillover φ says how tall the shoulders are. At φ = 1
              (Romer, pink) growth is proportional to the number of researchers; below 1 (Jones, green) each idea is harder to find. Change φ, population
              growth and the research share.
            </p>
          }
        />
        <JonesModel />
        <DeepDive title="Endogenous and Semi-Endogenous Growth" accentColor="emerald">
          <p>
            In the Solow model, technology simply grows at a given rate. The endogenous-growth models of the late 1980s and early 1990s made it the
            result of deliberate effort. In Paul Romer’s version (1990), firms hire researchers to invent new varieties of intermediate goods and earn
            monopoly profits on them; the production of ideas is A′ = θ L<sub>A</sub> A. Gene Grossman and Elhanan Helpman (Innovation and Growth in
            the Global Economy, 1991) developed the same structure for trade.
          </p>
          <p>
            Write the idea production function more generally as A′ = θ L<sub>A</sub><sup>λ</sup> A<sup>φ</sup>. λ below 1 captures duplication:
            researchers stepping on each other’s toes. φ is the crux. Divide by A: growth g<sub>A</sub> = θ L<sub>A</sub><sup>λ</sup> A<sup>φ−1</sup>.
            For g<sub>A</sub> to stay constant when φ &lt; 1, L<sub>A</sub><sup>λ</sup> must grow as fast as A<sup>1−φ</sup>, which gives Charles
            Jones’s (1995) balanced growth rate g<sub>A</sub> = λn / (1 − φ). Policies that raise the share of people doing research raise the level
            of income but not its long-run growth rate, and long-run growth ultimately rests on population growth. Samuel Kortum (1997) and Paul
            Segerstrom (1998) reached related conclusions.
          </p>
          <p>
            The semi-endogenous view has an uncomfortable implication now that fertility has fallen below replacement in much of the world. Jones’s
            “The End of Economic Growth? Unintended Consequences of a Declining Population” (American Economic Review, 2022) works through it: if
            population eventually shrinks, the number of researchers falls and, in this class of models, growth in living standards could stall. The
            Demographic Transition lesson looks at the fertility data.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Are Ideas Getting Harder to Find?"
          theme="emerald"
          description={
            <p>
              Research productivity is how much growth each researcher produces. Enter how much research effort rose and how the growth of idea output
              changed, or press Moore’s law, and read off how fast ideas got harder to find.
            </p>
          }
        />
        <IdeasHarder />
        <DeepDive title="Bloom, Jones, Van Reenen and Webb (2020)" accentColor="emerald">
          <p>
            Nicholas Bloom, Charles Jones, John Van Reenen and Michael Webb measured research productivity directly in “Are Ideas Getting Harder to
            Find?” (American Economic Review, April 2020). Their headline example is Moore’s law: the density of transistors on a chip has doubled
            about every two years for half a century, a steady 35% a year, but the number of researchers needed to achieve that doubling is more than
            18 times larger than in the early 1970s. They found the same pattern in crop yields, in new drugs and in mortality from cancer and heart
            disease, and for the US economy as a whole, where they estimate that research productivity has fallen by a factor of 41 since the 1930s,
            more than 5% a year.
          </p>
          <p>
            In the language of the first demo, constant growth with exponentially rising effort means φ well below 1: the shoulders of giants are
            getting shorter. That supports Jones’s semi-endogenous model over Romer’s. Whether the cause is that the easy ideas were found first, or
            that the burden of knowledge (Benjamin Jones, 2009) means each researcher must spend longer learning before reaching the frontier, the
            implication is the same: sustaining growth requires ever more research.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Creative Destruction"
          theme="emerald"
          description={
            <p>
              Thirty sectors each climb a quality ladder: when an innovator arrives, it takes the market from the incumbent with a product a step
              better. Faint staircases are sectors, the green line their average. Change how often innovations arrive and how big each step is.
            </p>
          }
        />
        <QualityLadder />
        <DeepDive title="Schumpeter, Aghion and Howitt, and the 2025 Nobel" accentColor="emerald">
          <p>
            Joseph Schumpeter described capitalism in 1942 as a “perennial gale of creative destruction”: new products, methods and firms constantly
            sweeping away old ones. Philippe Aghion and Peter Howitt turned the idea into a model in “A Model of Growth Through Creative Destruction”
            (Econometrica, 1992). Innovations arrive at random, each improves the quality of a product by a factor γ, and the innovator earns monopoly
            profits until the next innovator replaces it. Average growth is the arrival rate times ln γ, as the demo shows.
          </p>
          <p>
            The model makes a prediction the variety model of Romer does not: growth destroys rents. Incumbents therefore have a reason to resist
            innovation, and firms already near the frontier respond to competition differently from laggards, which produces an inverted-U relation
            between competition and innovation (Aghion, Bloom, Blundell, Griffith and Howitt, 2005). Firm-level data on entry, exit and turnover
            became tests of growth theory. Daniel Garcia-Macia, Chang-Tai Hsieh and Peter Klenow (Econometrica, 2019) found, though, that in the US
            most growth comes from incumbents improving their own products rather than from new firms displacing them.
          </p>
          <p>
            On 13 October 2025 the Nobel Memorial Prize in Economic Sciences was awarded for “having explained innovation-driven economic growth”:
            half to Joel Mokyr, for identifying the prerequisites for sustained growth through technological progress, and half jointly to Philippe
            Aghion and Peter Howitt, for the theory of sustained growth through creative destruction. Mokyr’s work on the culture of growth appears in
            the Industrial Revolution lesson.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>
            Ideas come from research: A′ = θ L<sub>A</sub><sup>λ</sup> A<sup>φ</sup>, where φ measures how much existing ideas help find new ones.
          </li>
          <li>With φ = 1 (Romer), growth is proportional to research effort; with φ &lt; 1 (Jones), long-run growth is λn/(1 − φ).</li>
          <li>Research effort has risen many times over while growth has not: ideas are getting harder to find (Bloom et al. 2020).</li>
          <li>In Aghion and Howitt’s model, growth is creative destruction: each innovation replaces an incumbent.</li>
          <li>Mokyr, Aghion and Howitt shared the 2025 Nobel prize for explaining innovation-driven growth.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
