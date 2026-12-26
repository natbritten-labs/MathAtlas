import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { EmergentEconomiesPageLayout } from '@/components/EmergentEconomies/EmergentEconomiesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TippingCity } from '@/components/EmergentEconomies/Segregation/TippingCity';
import { TippingSweep } from '@/components/EmergentEconomies/Segregation/TippingSweep';
import { PaintTheCity } from '@/components/EmergentEconomies/Segregation/PaintTheCity';

export const metadata: Metadata = {
  title: 'Schelling’s Segregation Model | Emergent Economies | MathAtlas',
  description:
    'Thomas Schelling’s 1971 model: residents who only mildly prefer like neighbours sort a mixed city into separate districts. Run it, sweep the threshold, and paint your own city.',
};

export default function SegregationPage() {
  return (
    <EmergentEconomiesPageLayout slug="segregation">
      <PageHeader title="Schelling’s Segregation Model" theme="cyan">
        <p>
          In 1971 the economist Thomas Schelling pushed coins around a checkerboard to ask a simple question. Suppose nobody
          minds being in the minority on their street, but everybody would rather not be heavily outnumbered. What happens to a
          mixed city? The answer startled him: the city sorts itself into large one-group districts, far more segregated than
          anyone wanted. The individual rule and the collective pattern can be wildly different.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Mild Preferences, Stark Patterns"
          theme="cyan"
          description={
            <p>
              Each resident wants at least a certain share of like neighbours. Press Play with the threshold at 37.5%, three of
              eight, and watch the hollow, discontented tiles move. Then drag the threshold up and down while it runs, and
              compare the white line (what people end up with) to the dashed line (what they asked for).
            </p>
          }
        />
        <TippingCity />
        <DeepDive title="How Schelling’s Model Works" accentColor="cyan">
          <p>
            The rules fit in a sentence. Residents of two groups live on a grid with some empty lots. A resident is content if
            at least a fraction <em>t</em> of its occupied neighbouring lots hold its own group; a discontented resident moves to
            an empty lot. Repeat until nobody wants to move.
          </p>
          <p>
            The surprise is the gap between <em>t</em> and the outcome. With <em>t</em> = 3/8, everyone would be content as a
            37.5% minority on their block, yet the city typically settles with each resident surrounded by around three
            quarters like neighbours, in districts dozens of lots across. The mechanism is a chain reaction. When a discontented
            resident leaves, its old neighbours lose one like neighbour and may become discontented; when it arrives somewhere,
            it can tip the newcomers’ neighbours over their own thresholds. Clusters, once started, are self-reinforcing, and
            the borders between them are where all the discontent lives.
          </p>
          <p>
            Schelling first presented the idea in 1969 and published the full analysis, “Dynamic Models of Segregation,” in
            1971, working by hand with pennies and dimes on a board. He later popularised it in{' '}
            <em>Micromotives and Macrobehavior</em> (1978). It is now one of the founding examples of agent-based modelling.
            Schelling shared the 2005 Nobel memorial prize in economics for his game-theoretic work on conflict and cooperation.
          </p>
          <p>
            See also: <ModuleLink href="/fractals/cellular-automata">Cellular Automata</ModuleLink>{' '}
            in the Fractals module, where similarly local rules grow global patterns, and <ModuleLink href="/cellular-automata/traffic-and-crowds">Traffic and Crowds</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Tipping Curve"
          theme="cyan"
          description={
            <p>
              The same starting city is run to rest at every threshold from 0% to 85%. Watch the curve fill in, then click any
              point to see that city. Look for the jump, and for the hollow points where the city never settles. Then make the
              cyan group a minority.
            </p>
          }
        />
        <TippingSweep />
        <DeepDive title="Thresholds, Tipping and Measuring Segregation" accentColor="cyan">
          <p>
            Below a threshold of about a quarter, almost nobody is ever discontented and the city stays close to its random
            mix. Somewhere between a quarter and a third the outcome changes character: segregation jumps well above the dashed
            line of what people asked for, and keeps climbing. At very high thresholds, residents moving at random rarely land
            anywhere acceptable, and the city churns without settling. Let them pick lots where they would be content and it
            freezes into near-total separation instead.
          </p>
          <p>
            Real segregation is measured with indices like the <em>index of dissimilarity</em>, introduced by Otis and Beverly
            Duncan in 1955: the share of one group that would have to move between neighbourhoods for every neighbourhood to
            match the city-wide mix. Values above 0.6 are conventionally called high; many American metropolitan areas have
            measured above that for Black and white residents. The demo computes the same index over 5×5 blocks.
          </p>
          <p>
            The word “tipping” predates Schelling: the political scientist Morton Grodzins used it in 1957 for neighbourhoods
            that turned over rapidly once a minority share passed some level. Schelling’s model gives one mechanism for such
            tipping, and shows how sensitive the outcome can be to small changes in tolerance. Later work showed the result
            survives many variations: different neighbourhood sizes, movers who weigh distance, and even, as Romans Pancs and
            Nicolaas Vriend found in 2007, residents who actively prefer an even mix but dislike being in a small minority.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Paint Your Own City"
          theme="cyan"
          description={
            <p>
              Start from a perfectly integrated checkerboard, where everyone is content at 50%. Pick the eraser and knock out a
              few lots, then press Play. Afterwards, paint residents by hand, or give the two groups different thresholds.
            </p>
          }
        />
        <PaintTheCity />
        <DeepDive title="What the Model Shows, and What It Doesn’t" accentColor="cyan">
          <p>
            The checkerboard is an equilibrium: at a threshold of 50% nobody wants to move. But it is a fragile one. Empty a
            dozen lots and a few residents lose a like neighbour, their moves upset others, and the pattern unravels into
            districts. Integrated arrangements can exist and still be unstable, which is why Schelling stressed that a stable
            mix may need deliberate effort to sustain.
          </p>
          <p>
            It is just as important to be clear about what the model does <em>not</em> say. It shows that mild individual
            preferences are <em>sufficient</em> to produce strong segregation; it does not show that real segregation is caused
            by preferences, or that it is benign or nobody’s responsibility. In American cities, segregation was built in large
            part by law and institutions: racially restrictive covenants, mortgage redlining from the 1930s onward, discriminatory
            lending and real-estate practices, exclusionary zoning, highway routing and public-housing siting. Income differences
            and wealth gaps, themselves shaped by that history, sort neighbourhoods too. Schelling’s point cuts the other way
            as well: even after formal barriers fall, segregation can persist with no one intending it.
          </p>
          <p>
            Sociologists have tested the preference side with surveys since the 1970s, starting with the Detroit Area Studies
            led by Reynolds Farley, which found sizeable differences between groups in the neighbourhood mixes people said they
            would accept. Models that combine such stated preferences with income and housing markets reproduce real patterns
            better than any single cause alone.
          </p>
          <p>
            See also: <ModuleLink href="/economic-geography">Economic Geography</ModuleLink>{' '}
            for other forces that shape where people and activity cluster.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Residents who only want to avoid being heavily outnumbered can still sort a mixed city into separate districts.</li>
          <li>The collective outcome can be far more extreme than any individual’s preference: a micromotive is not a macrobehaviour.</li>
          <li>Segregation rises sharply once the threshold passes about a quarter to a third, a tipping point.</li>
          <li>Integrated patterns can be equilibria and still be fragile: small disturbances can unravel them.</li>
          <li>The model shows preferences are sufficient for segregation, not that they are the cause; real segregation also reflects law, discrimination and income.</li>
        </ul>
      </SummaryCard>
    </EmergentEconomiesPageLayout>
  );
}
