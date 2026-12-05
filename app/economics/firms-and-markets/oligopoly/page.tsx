import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CournotDuopoly } from '@/components/Economics/FirmsAndMarkets/Oligopoly/CournotDuopoly';
import { NumberOfFirms } from '@/components/Economics/FirmsAndMarkets/Oligopoly/NumberOfFirms';
import { CartelGame } from '@/components/Economics/FirmsAndMarkets/Oligopoly/CartelGame';

export const metadata: Metadata = {
  title: 'Oligopoly | Firms and Markets | Economics Atlas',
  description:
    'Compete against a few rivals: Cournot best responses and equilibrium, how price falls toward cost as firms are added, the Bertrand price war, and why cartels are tempting and fragile.',
};

export default function OligopolyPage() {
  return (
    <EconomicsPageLayout moduleId="firms-and-markets" slug="oligopoly">
      <PageHeader title="Oligopoly" theme="emerald">
        <p>
          Most markets you know are neither perfectly competitive nor monopolies. Three or four phone carriers, a handful of
          airlines on a route, two makers of large passenger jets. In an <em>oligopoly</em> each firm is big enough that its
          choices move the market, so the best plan depends on what the rivals do. Economics meets strategy.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Cournot’s Duopoly"
          theme="emerald"
          description={
            <p>
              Two firms choose how much to produce. Click anywhere to set their starting outputs, then run the adjustment: each
              firm in turn moves to its best response to the other. Try starting from different corners, and give one firm a
              cost advantage.
            </p>
          }
        />
        <CournotDuopoly />
        <DeepDive title="Best Responses and Nash Equilibrium" accentColor="emerald">
          <p>
            In 1838 Augustin Cournot imagined two owners of mineral springs selling identical water. Each chooses an output; the
            price is set by total output. Firm 1’s profit depends on firm 2’s output, so for each possible q₂ there is a best q₁:
            its <em>best response</em>. With demand P = 100 − (q₁ + q₂) and marginal cost $20, firm 1’s best response is
            q₁ = (80 − q₂)/2. In effect firm 1 acts as a monopolist on the demand its rival leaves over.
          </p>
          <p>
            The <em>Cournot equilibrium</em> is where both firms are on their best-response lines at once: q₁ = q₂ = 26⅔, price
            $46.67, profit $711 each. Neither can gain by changing its output alone, which makes it an example of what John Nash
            would define in general more than a century later, a Nash equilibrium. Total output (53⅓) lies between monopoly (40)
            and competition (80).
          </p>
          <p>
            The zig-zag in the demo is one story of how firms might get there, each reacting to the other’s last move. Because each
            best response has slope −½, every step halves the distance to the equilibrium. A firm with lower costs has its line
            shifted out, and ends up with a bigger market share and more profit.
          </p>
          <p>
            See also: <Link href="/game-theory/nash-equilibrium" className="text-module hover:underline">Nash Equilibrium</Link> in
            the Game Theory module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="From Monopoly to Competition"
          theme="emerald"
          description={
            <p>
              Slide the number of quantity-setting firms from one to twenty and watch the price creep down toward marginal cost.
              Then switch to price competition and start a price war between just two firms.
            </p>
          }
        />
        <NumberOfFirms />
        <DeepDive title="Cournot, Bertrand and the Number of Firms" accentColor="emerald">
          <p>
            With n identical Cournot firms, each produces (a − c)/(b(n + 1)) and the price is P = (a + nc)/(n + 1). One firm gives
            the monopoly price, $60 here; three give $40; nine give $28. As n grows the price approaches marginal cost: perfect
            competition is the limit of oligopoly. When a firm expands it lowers the price for everyone, but it only cares about
            the loss on its own sales, so more firms means more output.
          </p>
          <p>
            In 1883 the mathematician Joseph Bertrand objected in a review of Cournot’s book: firms set prices, not quantities.
            If two firms sell identical goods and buyers go to the cheaper one, each can steal the whole market by undercutting
            slightly, so any price above marginal cost is unstable. The only equilibrium is P = MC, with zero profit, from just
            two firms. This is the <em>Bertrand paradox</em>.
          </p>
          <p>
            Which model fits depends on the industry. Where capacity has to be built in advance (steel, cement, aircraft seats on a
            schedule) firms effectively commit to quantities and Cournot works well; David Kreps and José Scheinkman showed in 1983
            that capacity-then-price competition gives the Cournot outcome. Where firms can serve anyone at a posted price, prices
            are fierce, unless the products differ: the escape route of 
            <Link href="/economics/firms-and-markets/monopolistic-competition" className="text-module hover:underline">monopolistic competition</Link>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Cartel’s Dilemma"
          theme="emerald"
          description={
            <p>
              You and a rival have agreed to split the monopoly output. Each round, keep your quota or cheat. Play several rounds
              against each rival strategy and compare your total with the dashed line for steady cooperation.
            </p>
          }
        />
        <CartelGame />
        <DeepDive title="Collusion, Cheating and Repeated Games" accentColor="emerald">
          <p>
            Oligopolists would earn more by acting together as a monopolist. A <em>cartel</em> is an agreement to do that:
            restrict output, raise price, share the profit. Here the joint monopoly output is 40, so each firm’s quota is 20 and
            each earns $800. But each member is tempted: if your rival sticks to 20, producing more earns you more, even though it
            lowers the price for both. Played once, the game is a <em>prisoner’s dilemma</em>: cheating is the better move whatever
            the rival does, yet mutual cheating leaves both worse off.
          </p>
          <p>
            Firms meet again and again, though. In a repeated game a firm can punish cheating by competing hard in future rounds.
            Strategies such as <em>tit for tat</em> (copy the rival’s last move) and <em>grim trigger</em> (cooperate until the
            rival cheats once, then never again) can sustain cooperation as long as firms care enough about future profit. In this
            market, grim trigger works if a dollar next round is worth at least half a dollar today.
          </p>
          <p>
            OPEC is the best-known cartel, and its members have often produced above their quotas. Cartels are illegal in most
            countries: in the 1990s the lysine price-fixing conspiracy, caught on FBI tapes, and the vitamin cartel led to record
            fines. Larger cartels are harder to hold together, since each member’s gain from cheating is larger relative to its
            quota, and cheating is harder to detect.
          </p>
          <p>
            See also: <Link href="/game-theory/repeated-games" className="text-module hover:underline">Repeated Games</Link> and{' '}
            <Link href="/game-theory/payoff-matrices" className="text-module hover:underline">Payoff Matrices</Link> in the Game
            Theory module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>In an oligopoly each firm’s best choice depends on its rivals’ choices.</li>
          <li>Cournot equilibrium is where every firm is on its best response to the others: a Nash equilibrium in quantities.</li>
          <li>With more Cournot firms, the price falls toward marginal cost.</li>
          <li>With identical products and price competition, two Bertrand firms already drive the price to marginal cost.</li>
          <li>Cartels are a prisoner’s dilemma: each member gains by cheating, but repetition and the threat of punishment can sustain collusion.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
