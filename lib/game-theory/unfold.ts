/** The particular game trees the lessons draw. */
import { CENTIPEDE, CENTIPEDE_PILES } from './data/experiments';
import { end, move, quantalResponse, type Behaviour, type Tree } from './tree';

/** A newcomer enters a market or stays out; the shop already there then fights or shares. Payoffs: newcomer, shop. */
export const entryGame = (fight: number): Tree => move(0, 'newcomer', { 'stay out': end(0, 4), enter: move(1, 'shop', { fight: end(-2, fight), share: end(2, 2) }) });

/** Two chances to stop, and a last word that belongs to the first player. */
export const threeStages: Tree = move(0, 'start', {
  stop: end(2, 1),
  'go on': move(1, 'middle', { stop: end(1, 4), 'go on': move(0, 'finish', { generous: end(3, 3), greedy: end(5, 0) }) }),
});

/** They attack or stay away; you then fight or retreat, unless retreat has been made impossible. Payoffs: they, you. */
export const riverGame = (fighting: number, burnt: boolean): Tree => move(0, 'army', {
  'stay away': end(0, 5),
  attack: move(1, 'you', burnt ? { fight: end(-3, fighting) } : { retreat: end(4, 0), fight: end(-3, fighting) }),
});

/** Whoever takes the larger pile ends the game; every pass doubles both piles. Payoffs in dollars. */
export function centipede(length: 4 | 6): Tree {
  const at = (k: number): Tree => {
    const [big, small] = CENTIPEDE_PILES.map((p) => p * 2 ** k);
    const stop = k % 2 === 0 ? end(big, small) : end(small, big);
    return k === length ? stop : move((k % 2) as 0 | 1, String(k), { take: stop, pass: at(k + 1) });
  };
  return at(0);
}

/** The chance that the centipede game ends at each point, for given chances of taking. */
export function endings(length: 4 | 6, b: Behaviour): number[] {
  let reach = 1;
  const out: number[] = [];
  for (let k = 0; k < length; k++) { out.push(reach * b[String(k)][0]); reach *= b[String(k)][1]; }
  return [...out, reach];
}

/** Log-likelihood of the published games under quantal responses of a given sharpness. */
export function fit(length: 4 | 6, sharpness: number): number {
  const p = endings(length, quantalResponse(centipede(length), sharpness).behaviour);
  return CENTIPEDE[length].ended.reduce((s, share, i) => s + CENTIPEDE[length].games * share * Math.log(Math.max(1e-300, p[i])), 0);
}

/** The sharpness, to one decimal, that makes the published games most likely. */
export function bestFit(length: 4 | 6): number {
  let best = 0;
  for (let k = 1; k <= 100; k++) if (fit(length, k / 10) > fit(length, best)) best = k / 10;
  return best;
}

/**
 * One bet at the end of a poker hand. The bettor knows whether they have the winning hand, which happens with
 * chance `strong`; the caller can only beat a bluff. Average chips from the pot each side ends up with, on top of
 * what is already lost, for given rates of bluffing with a losing hand and calling a bet.
 */
export function lastBet(pot: number, bet: number, strong: number, bluff: number, call: number): { bettor: number; caller: number } {
  const bettor = strong * (pot + call * bet) + (1 - strong) * bluff * ((1 - call) * pot - call * bet);
  return { bettor, caller: pot - bettor };
}

/** The equilibrium of that bet. When strong hands are common enough, every hand bets and the caller always folds. */
export function lastBetAnswer(pot: number, bet: number, strong: number): { bluff: number; call: number; share: number } {
  const wanted = (strong / (1 - strong)) * (bet / (pot + bet));
  const share = bet / (pot + 2 * bet);
  return wanted > 1 ? { bluff: 1, call: 0, share: 1 - strong } : { bluff: wanted, call: pot / (pot + bet), share };
}
