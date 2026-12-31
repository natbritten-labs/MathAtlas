import type { Boats, Crossing, Deal, Shortage } from '@/lib/supply-and-demand/floating-market';

/** When each part of the opening begins, in seconds */
export const TIMES = { deal: 5.4, rise: 10.6, lanterns: 16.6, line: 22.4, curves: 27.8, gains: 33.4, harvest: 39.4, over: 44.9 };

export const INVITE = 'Drag a line of boats to move it, and see where the two cross. Tap a boat for its limit.';

const FIRST = 'A floating market at first light. The orange boat sells mangoes by the basket, and the blue boat wants one.';
export const OPENING: [number, string][] = [[0.6, FIRST], [TIMES.over, INVITE]];

export const money = (x: number) => (x < 0 ? '−' : '') + (Math.abs(x % 1) < 0.001 ? `$${Math.abs(x).toFixed(0)}` : `$${Math.abs(x).toFixed(2)}`);
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
/** The average price in the later half of a morning */
export const later = (deals: readonly Deal[]) => { const h = deals.slice(deals.length >> 1); return h.reduce((s, d) => s + d.price, 0) / h.length; };
/** To the nearest five cents */
export const near = (x: number) => money(Math.round(x * 20) / 20);

/** The lines of the opening after the first, for the morning that is shown */
export function story(boats: Boats, deals: readonly Deal[], cross: Crossing): [number, string][] {
  const [first] = deals;
  return [
    [TIMES.deal, `This seller would take ${money(boats.costs[first.seller])} or more. This buyer would pay up to ${money(boats.values[first.buyer])}. They agree on ${money(first.price)}.`],
    [TIMES.rise, 'More boats are out now. Each has its own limit, and nobody else knows it. They call out prices until two of them agree.'],
    [TIMES.lanterns, `Each lantern marks a deal, and its place shows the price. Nobody sets that price, but the later deals come close to ${near(later(deals))}.`],
    [TIMES.line, 'Now the boats line up. Blue buyers go from the highest limit down, and orange sellers from the lowest limit up.'],
    [TIMES.curves, 'Height is the price, and across is the number of baskets. The blue line is the demand curve. The orange line is the supply curve.'],
    [TIMES.gains, `They cross at about ${near(cross.price)}. To the left, a buyer would pay more than a seller needs. The lit water between them is the gain from trade.`],
    [TIMES.harvest, 'After a poor harvest, every seller needs $2 more. The supply curve moves, the price goes up, and fewer baskets are sold.'],
  ];
}

const change = (x: number) => (x === 0 ? 'the usual amount' : `${money(Math.abs(x))} ${x > 0 ? 'more' : 'less'} than usual`);

export function moved(demand: boolean, by: number, c: Crossing | null): string {
  const at = c ? `The curves cross at ${near(c.price)}, with ${count(c.q, 'basket')} sold.` : 'The curves do not cross, so nothing is sold.';
  return demand
    ? `Every buyer would pay ${change(by)}.${by ? ` Demand has shifted to the ${by > 0 ? 'right' : 'left'}.` : ''} ${at}`
    : `Every seller needs ${change(by)}.${by ? ` Supply has shifted to the ${by < 0 ? 'right' : 'left'}.` : ''} ${at}`;
}

export const HAGGLE = 'A new morning. Each boat calls prices at random, near the last deal and never past its own limit.';

export function result(deals: readonly Deal[], gained: number, c: Crossing | null, cap: number | null, without: number): string {
  if (!deals.length || !c) return 'Nobody could agree on a price this morning.';
  if (cap !== null && without) return `${count(deals.length, 'basket')} sold, none above ${money(cap)}, and ${count(without, 'buyer')} went without, though they would have paid that much.`;
  return `${count(deals.length, 'basket')} sold. The later deals averaged ${near(later(deals))}, and the curves cross at ${near(c.price)}. Together the boats gained ${money(gained)}, out of ${money(c.gain)} at most.`;
}

export function capped(cap: number, s: Shortage): string {
  return s.short
    ? `Nobody may charge more than ${money(cap)}. At that price ${count(s.wanted, 'buyer')} want a basket, but only ${count(s.offered, 'seller')} will sell. Luck decides who gets one.`
    : `Nobody may charge more than ${money(cap)}. The curves cross below that, so the cap changes nothing.`;
}

export const FREED = 'No cap now. The price can move to where the curves cross.';

/** What a tapped boat has to say. `price` is what it paid or got, or null if it did not trade. */
export function tellBoat(buyer: boolean, limit: number, price: number | null, busy: boolean, at: number, short: boolean): string {
  const own = buyer ? `This buyer would pay up to ${money(limit)}.` : `This seller would take ${money(limit)} or more.`;
  if (price !== null) {
    const gain = Math.round((buyer ? limit - price : price - limit) * 100) / 100;
    return `${own} They ${buyer ? 'paid' : 'got'} ${money(price)}, ${gain > 0 ? `a gain of ${money(gain)}` : 'so they gain nothing, but lose nothing either'}.`;
  }
  if (busy) return `${own} They have not made a deal yet, and nobody else knows their limit.`;
  if (short && buyer && limit >= at) return `${own} The price is only ${money(at)}, but there are too few baskets, and they go without.`;
  return `${own} They made no deal: ${buyer ? 'nobody left would sell for that' : 'nobody left would pay that much'}.`;
}
