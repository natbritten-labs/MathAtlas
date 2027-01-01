/** When each part of the opening begins, in seconds */
export const TIMES = { swing: 4.2, own: 6.5, gold: 13.2, second: 20.2, name: 27.6, more: 32.4, share: 39.4, over: 45.5 };

export const INVITE = 'Drag a jet to change how much it sells, and watch the others answer. Tap a jet or the gauge to hear about it.';
/** On a touch screen a finger moving up or down scrolls the page */
export const INVITE_TOUCH = 'Drag a jet sideways to change how much it sells, and watch the others answer. Tap a jet or the gauge to hear about it.';

export const OPENING: [number, string][] = [
  [0.5, 'This is about how much a firm decides to sell. The price it gets depends on how much everybody else sells too.'],
  [TIMES.own, 'One firm owns the only mineral spring. Its jet shows how much water it sells. The fuller the basin, the lower the price.'],
  [TIMES.gold, 'Each golden ball on the water is $10 of profit a day. Pumping a barrel costs $20. It earns most with 40 barrels, sold at $60.'],
  [TIMES.second, 'A second spring sells the same water. Each owner answers the other, by less each time, until neither can gain by changing alone.'],
  [TIMES.name, 'Antoine Augustin Cournot described this balance between two springs in 1838.'],
  [TIMES.more, 'More springs open. Each owner sells less than before, but together they sell more. The basin fills, and the price sinks.'],
  [TIMES.share, 'Perfect competition would sell 80 barrels a day. With n equal springs they sell n/(n + 1) of that, so these 12 sell about 74.'],
  [TIMES.over, INVITE],
];

const round = (n: number, places: number) => (Math.abs(n - Math.round(n)) < 0.5 / 10 ** places ? `${Math.round(n)}` : n.toFixed(places));
const barrels = (n: number) => { const s = round(n, n < 20 ? 1 : 0); return `${s} ${s === '1' ? 'barrel' : 'barrels'}`; };
const bare = (n: number) => round(n, n < 20 ? 1 : 0);
/** A price, to the cent */
export const price = (n: number) => (Math.abs(n - Math.round(n)) < 0.005 ? `$${Math.round(n)}` : `$${n.toFixed(2)}`);
/** Money earned in a day, to the dollar */
const earned = (n: number) => `${Math.round(n) < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-GB')}`;
const makes = (n: number) => (Math.round(n) < 0 ? `loses ${earned(-n)}` : `earns ${earned(n)}`);

export const plate = (amount: number, profit: number) => `${barrels(amount)}, ${Math.round(profit) < 0 ? `loses ${earned(-profit)}` : `profit ${earned(profit)}`}`;

export function market(many: number, total: number, at: number): string {
  return `${many === 1 ? '1 spring sells' : `${many} springs sell`} ${barrels(total)} a day at ${price(at)}`;
}
export function each(amounts: readonly number[], profits: readonly number[], mine: number): string {
  if (mine >= 0) return `Yours sells ${bare(amounts[mine])} and ${makes(profits[mine])} a day`;
  const same = Math.max(...amounts) - Math.min(...amounts) < 0.06;
  if (!same) return 'They are answering one another';
  return `${amounts.length === 1 ? 'It sells' : 'Each sells'} ${bare(amounts[0])} and ${makes(profits[0])} a day`;
}

export const GAUGE_WORDS = 'The gauge hangs on the water. Every barrel more takes $1 off the price, so the gold pointer sinks. The green ring is the cost.';
export const STAIR_WORDS = 'The basin holds 70 barrels a day before it runs over. When pumping costs $20, seven springs fill it to the brim and an eighth sends water down to the town.';
export const ALONE = 'One spring has nobody to agree with. It already sells the amount that earns the most.';
export const ANSWERING = 'You keep to your amount. The others answer it one after another.';
export const SETTLING = 'Each owner in turn moves to whatever earns the most against the rest.';

/** About one spring: what it earns, and whether its owner could do better alone */
export function aboutSpring(amount: number, at: number, profit: number, best: number, most: number): string {
  const now = `This owner sells ${barrels(amount)} at ${price(at)} and ${makes(profit)} a day.`;
  if (most - profit < 0.5) return `${now} While the others stay as they are, no other amount earns more.`;
  return `${now} With ${barrels(best)} it would earn ${earned(most)}, if the others stayed as they are.`;
}
/** When the others have settled round an amount that the visitor keeps to */
export function kept(mine: number, profit: number, others: number, balance: number, many: number): string {
  const rest = many === 1 ? '' : many === 2 ? ` The other owner has settled at ${bare(others)}.` : ` The others have settled at ${bare(others)} each.`;
  return `You sell ${barrels(mine)}.${rest} You ${Math.round(profit) < 0 ? `lose ${earned(-profit)}` : `earn ${earned(profit)}`} a day. In the balance it would be ${earned(balance)}.`;
}
export function settled(many: number, total: number): string {
  if (many === 1) return `One spring alone sells ${barrels(total)}, half of what perfect competition would sell.`;
  return `With ${many} equal springs they sell ${many}/${many + 1} of what perfect competition would. No owner can gain by changing alone.`;
}
export const dearer = (up: boolean) => (up
  ? 'Pumping costs more, so each owner sells less. The basin sinks and the price rises, but by less than the cost did.'
  : 'Pumping costs less, so each owner sells more. The basin rises and the price sinks, but by less than the cost did.');
export function agreed(many: number, total: number, profit: number, balance: number): string {
  return `All ${many} agree to sell ${barrels(total)} between them, as one owner would. Each earns ${earned(profit)}, where the balance gives ${earned(balance)}.`;
}
export function tempted(quota: number, profit: number, cheat: number, gain: number): string {
  return `But any one of them can gain by pumping more. With ${barrels(cheat)} instead of ${bare(quota)} this owner earns ${earned(gain)} instead of ${earned(profit)}.`;
}
