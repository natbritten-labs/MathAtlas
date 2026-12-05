import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RingsAroundTown } from '@/components/Economics/EconomicGeography/VonThunen/RingsAroundTown';
import { BidRentTent } from '@/components/Economics/EconomicGeography/VonThunen/BidRentTent';
import { RiverAndRivalTown } from '@/components/Economics/EconomicGeography/VonThunen/RiverAndRivalTown';

export const metadata: Metadata = {
  title: 'Rings Around the City | Economic Geography | Economics Atlas',
  description:
    'Von Thünen’s isolated state: bid-rent lines sort farmland into rings around a market town, a land-rent landscape shaped like a circus tent, and a river that stretches the rings.',
};

export default function VonThunenPage() {
  return (
    <EconomicsPageLayout moduleId="economic-geography" slug="von-thunen">
      <PageHeader title="Rings Around the City" theme="teal">
        <p>
          Imagine a single market town in the middle of a flat, featureless plain, with farmers all around who must cart their
          crops to it. Nothing differs from place to place except the distance to town. Out of that one difference comes a whole
          map: rings of land use, from market gardens at the gates to cattle ranches at the edge of the wild.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Rings Form"
          theme="teal"
          description={
            <p>
              Each crop can afford to pay less rent for land the further it is from town, because more of its value goes on
              freight. Raise the price of grain and watch its ring push into the forest; make freight dearer and the whole map
              shrinks. Visit farms at different distances to see every crop’s offer for the same field.
            </p>
          }
        />
        <RingsAroundTown />
        <DeepDive title="Bid Rent and the Isolated State" accentColor="teal">
          <p>
            Johann Heinrich von Thünen farmed an estate at Tellow, in Mecklenburg, and kept meticulous accounts of its costs and
            yields for years. In 1826 he published the first volume of <em>The Isolated State</em>, which asked how a rational
            landscape would be laid out around a single city on a uniform plain with no other trade.
          </p>
          <p>
            His key quantity is what is now called <em>bid rent</em>: the most a farmer growing a given crop could pay for a
            hectare and still break even. With yield Y, price p, production cost c per tonne and freight f per tonne per km, a
            field d km from town is worth Y(p − c) − Yfd a year. Competition among farmers bids rent up to exactly that, and the
            land goes to whichever use bids most. Each bid-rent line falls at a rate equal to the freight on one hectare’s
            output, Yf, so crops that are heavy, bulky or perishable per hectare have steep lines: they win close to town and lose
            quickly further out.
          </p>
          <p>
            Von Thünen’s own ordering surprises modern readers: right after the dairies and market gardens came forest. In a world
            heated by wood, firewood was in great demand and very heavy to haul, so it paid to grow it close in. Then came grain
            under increasingly extensive rotations, then livestock, which could walk to market, then wilderness. He was also one of
            the first to reason in terms of marginal products, and his formula for the natural wage is carved on his gravestone.
          </p>
          <p>
            The same logic reappears in cities. William Alonso’s 1964 model of urban land use replaces crops with offices, shops
            and housing, and freight with commuting: the steepest bidders crowd the centre, which is why downtown land is so dear
            and why skyscrapers cluster there.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Circus Tent"
          theme="teal"
          description={
            <p>
              Now lift the map into three dimensions: the height above each field is the rent it earns. Orbit around the tent and
              find the creases where one crop takes over from another. Then dig a navigable river through town and watch the tent
              grow a ridge.
            </p>
          }
        />
        <BidRentTent />
        <DeepDive title="Cones, Envelopes and Rivers" accentColor="teal">
          <p>
            On an open plain distance is the same in every direction, so each crop’s bid rent is a cone centred on the town, and
            the rent actually paid is the upper envelope of the cones: a tent with a peak at the market and a seam wherever two
            cones cross. Each seam, seen from above, is a ring boundary.
          </p>
          <p>
            Von Thünen added a navigable river to his model and noted that it would stretch the zones along its banks. The
            cheapest route to market for a farm off the river runs overland to the water and then downstream. Minimising the cost
            of that route gives the same rule as Snell’s law of refraction: the overland leg should meet the river at the angle
            whose cosine is the ratio of the two freight rates. Freight then grows only slowly along the river, so the rings
            become long lenses and a ridge of high rent runs out along the water.
          </p>
          <p>
            Railways did the same in the nineteenth century, and highways in the twentieth. Every cheapening of transport
            stretches and flattens the tent: land far from the city gains value, land near it loses its monopoly, and the margin of
            cultivation moves outward.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A River and a Rival Town"
          theme="teal"
          description={
            <p>
              Real landscapes have more than one market. Drag a smaller town around the countryside: it grows its own little set
              of rings, and a pale seam marks where farmers are indifferent between the two markets. Move it onto the river, or
              far from it, and see how the hinterlands compete.
            </p>
          }
        />
        <RiverAndRivalTown />
        <DeepDive title="Hinterlands and Market Areas" accentColor="teal">
          <p>
            With two markets, each field sells to whichever one leaves its farmer the most, and the boundary between their
            hinterlands is where the two offers tie. A town that pays lower prices has a smaller hinterland, but close to it the
            saving on freight still wins. A river through one market extends that market’s reach far along the water, and can
            swallow the hinterland of a town that is not on it.
          </p>
          <p>
            Von Thünen’s isolated state was an abstraction, but its patterns have been found in practice: rings of horticulture,
            dairying and grazing around nineteenth-century cities, and today the commuter belts, exurbs and agricultural zones
            around modern ones. Once there are many markets, the question becomes how they divide the land between them, which is
            the subject of central place theory in 
            <Link href="/economics/economic-geography/central-places" className="text-module hover:underline">
              Christaller’s Hexagons
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Bid rent is what a crop can pay for land after production and freight costs; it falls with distance from market.</li>
          <li>Land goes to the highest bidder, so the upper envelope of the bid-rent lines decides the land use and forms rings.</li>
          <li>Crops with high freight per hectare have steep bid-rent lines and win the land nearest town.</li>
          <li>Cheaper transport, along a river, road or railway, stretches the rings and flattens the rent landscape.</li>
          <li>The same logic of bid rent explains land use and land prices within cities.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
