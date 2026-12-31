import { bendRadius, bubbleDensity, chargeOf, momentum, type Kind, type Leg } from '@/lib/particle-physics/bubble-chamber';
import type { ChamberEvent, Track } from '@/lib/particle-physics/chamber-events';
import { vees, type Type } from './events';

export const INVITE = 'Tap a thread to name the particle, or clear liquid to send in another. Drag to turn the tank.';
/** When each part of the opening begins, in seconds */
export const PAIR_AT = 14.5, VEES_AT = 21.5, SPRAY_AT = 29;
export const OPENING: [number, string][] = [
  [0.6, 'One electron is crossing a tank of clear liquid, kept on the point of boiling. It leaves a thread of tiny bubbles.'],
  [7.5, 'A magnet bends its path. As the electron loses energy, the bend tightens into a spiral.'],
  [PAIR_AT, 'A photon has no charge and leaves no thread. Here one turns into an electron and a positron, which curl opposite ways.'],
  [VEES_AT, 'A pion hits a proton, and its thread stops. Two particles with no charge fly on unseen, until one decays into a V.'],
  [SPRAY_AT, 'With more energy, one collision makes many new particles. Blue threads are negative, and gold ones positive.'],
  [SPRAY_AT + 7.5, INVITE],
];

const NAMES: Partial<Record<Kind, string>> = {
  'e-': 'Electron', 'e+': 'Positron', 'mu-': 'Muon', 'mu+': 'Antimuon', 'pi-': 'Negative pion', 'pi+': 'Positive pion', p: 'Proton',
  'K+': 'Positive kaon', K0: 'Neutral kaon', Lambda: 'Lambda', 'Sigma-': 'Negative sigma', gamma: 'Photon',
};
const round = (x: number) => (x >= 10 ? String(Math.round(x)) : x >= 1 ? x.toFixed(1) : x.toFixed(2));
const size = (gev: number) => (gev < 1 ? `${gev < 0.01 ? (gev * 1000).toFixed(1) : Math.round(gev * 1000)} MeV/c` : `${gev.toFixed(1)} GeV/c`);
const life = (ns: number) => (ns >= 1 ? `${round(ns)} billionths of a second` : `${round(ns * 1000)} million-millionths of a second`);

/** The name of a track, and how it can be told */
export function clue(track: Track, leg: Leg, event: ChamberEvent): { name: string; facts: string; line: string } {
  const { kind } = track;
  const p = momentum(leg.p);
  const q = chargeOf(kind);
  const last = track.legs[track.legs.length - 1];
  const across = Math.hypot(leg.p[1], leg.p[2]);
  const bend = q && event.field ? `, radius ${round(bendRadius(across, event.field))} cm` : '';
  const say = (line: string) => ({ name: NAMES[kind]!, facts: size(p) + bend, line });
  if (kind === 'gamma') return say('No charge, so no bubbles. The photon passed close to a proton and turned into an electron and a positron.');
  if (!q) {
    const into = kind === 'Lambda' ? 'a proton and a pion' : 'two pions';
    return say(`No charge, so no bubbles. It flew ${round(last.s)} cm, then decayed into ${into}. Their energy and momentum add up to its mass.`);
  }
  const sign = q > 0 ? 'positive' : 'negative';
  const way = q > 0 ? 'clockwise' : 'anticlockwise';
  const dense = bubbleDensity(p / leg.p[0]);
  if (!event.field) return say('The magnet is off, so every thread is straight. Nothing in its shape shows which charge it has.');
  if (kind === 'Sigma-') return say(`Its thread ends in a kink. After ${life(last.own)} by its own clock it decayed into a pion and a neutron, which leaves no thread.`);
  if (kind === 'e-' || kind === 'e+') {
    return say(`It turns ${way}, so it is ${sign}. It bends easily, yet its bubbles are sparse, so it is still fast. Only an electron or a positron is so light.`);
  }
  const source = event.vertices[track.from];
  if (kind.startsWith('mu') && source && momentum(source.before[0].p) === 0) {
    return say('A pion stopped here and decayed. Its muon always goes about 1 cm, then stops and decays in its turn.');
  }
  if (dense > 1.7) {
    const how = kind === 'p' ? 'Slow, yet hard to bend, so it is heavy.' : 'Its speed and its bend together give its mass.';
    return say(`It bends ${way}, so it is ${sign}. Bubbles lie ${dense >= 10 ? 'over ten' : dense.toFixed(1)} times as thick as on a fast thread, so it is slow. ${how}`);
  }
  if (track.from < 0) return say(`One of the beam, which is all pions. It bends ${way}, so it is negative, and it bends little because it carries so much momentum.`);
  return say(`It bends ${way}, so it is ${sign}. It is too fast for its bubbles to give it away, so the energy and momentum at its start must tell its name.`);
}

/** What has just happened */
export function news(type: Type, event: ChamberEvent): string {
  if (type === 'spray') return 'A pion has hit a proton. The beam’s energy became seven pions where there was one, and the two without charge left no thread.';
  if (type === 'pair') return 'A photon came in unseen and turned into an electron and a positron. Charge cannot appear alone, so there is one of each.';
  if (type === 'kink') return 'The pion became a positive kaon and a negative sigma. The sigma soon decays, which puts a kink in its thread.';
  const n = vees(event).length;
  if (!n) return 'The pion’s thread stops at a proton. A neutral kaon and a lambda flew on unseen.';
  return `The pion’s thread stops at a proton. A neutral kaon and a lambda flew on unseen, and ${n > 1 ? 'both decayed into a V' : 'one of them decayed into a V'}.`;
}

export function fieldNews(field: number, was: number): string {
  if (!field) return 'The same event with the magnet off. Every thread is straight, and nothing in its shape shows the charge.';
  const now = `The same event in a field of ${field} tesla.`;
  if (field === was) return now;
  if (!was) return `${now} Positive particles bend clockwise again, and negative ones anticlockwise.`;
  return `${now} A ${field > was ? 'stronger' : 'weaker'} field makes every bend ${field > was ? 'tighter' : 'wider'}.`;
}
