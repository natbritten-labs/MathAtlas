import { distances, timeAt, etaAt, scaleWhen, type Distances, type Timeline } from './universe';

/**
 * Stops on a flight from Earth to the oldest light. Near ones are given in light years, far ones by
 * redshift, from which every distance and time follows. The flight's coordinate q is log₁₀ of the
 * distance in light years as far as a redshift of 0.07, and beyond that grows with the logarithm of 1 + z,
 * since distances hardly change there while history does.
 */
export interface Stop {
  name: string;
  kind: 'moon' | 'sun' | 'planet' | 'star' | 'cloud' | 'centre' | 'galaxy' | 'cluster' | 'quasar' | 'infant' | 'glow';
  /** Distance in light years, or a redshift. */
  ly?: number;
  z?: number;
  then: string;
}
export const STOPS: readonly Stop[] = [
  { name: 'the Moon', kind: 'moon', ly: 4.063e-8, then: 'You see the Moon as it was a heartbeat or two ago.' },
  { name: 'the Sun', kind: 'sun', ly: 1.5813e-5, then: 'If the Sun went out, we would have eight more minutes of daylight.' },
  { name: 'Neptune', kind: 'planet', ly: 30.07 * 1.5813e-5, then: 'The outermost planet, and its light is still from this morning or last night.' },
  { name: 'Alpha Centauri', kind: 'star', ly: 4.32, then: 'The nearest stars after the Sun. A video call would have pauses of more than eight years.' },
  { name: 'Vega', kind: 'star', ly: 25.04, then: 'Vega has yet to hear about anything from the last quarter of a century.' },
  { name: 'the Pleiades', kind: 'cloud', ly: 440, then: 'This light set out at about the time when Galileo was a young man.' },
  { name: 'the Orion Nebula', kind: 'cloud', ly: 1350, then: 'Stars are being born here. We see it as it was in the seventh century.' },
  { name: 'the middle of the Milky Way', kind: 'centre', ly: 26670, then: 'The light left during the last ice age, when people painted caves.' },
  { name: 'the Large Magellanic Cloud', kind: 'galaxy', ly: 161700, then: 'A small companion of our galaxy. Its light set out when mammoths, Neanderthals and early people like us shared the Earth.' },
  { name: 'the Andromeda galaxy', kind: 'galaxy', ly: 2.5e6, then: 'The farthest thing most people can see without a telescope. When the light left, our ancestors had begun to make stone tools.' },
  { name: 'the Virgo cluster', kind: 'cluster', ly: 5.38e7, then: 'Over a thousand galaxies. The dinosaurs had been gone for some 12 million years when this light set out.' },
  { name: 'the Coma cluster', kind: 'cluster', z: 0.0231, then: 'Insects were flying through swampy forests that would one day be coal.' },
  { name: 'the quasar 3C 273', kind: 'quasar', z: 0.158, then: 'A black hole at its meal, outshining its galaxy. On Earth there was nothing yet but microbes.' },
  { name: 'the Bullet cluster', kind: 'cluster', z: 0.296, then: 'Two clusters that have passed through each other. The light is about as old as the oldest widely accepted fossils on Earth.' },
  { name: 'galaxies at their busiest', kind: 'galaxy', z: 2, then: 'Star birth across the universe was at its height. The Sun and the Earth would not exist for another six billion years.' },
  { name: 'the quasar J0313−1806', kind: 'quasar', z: 7.642, then: 'A black hole of 1.6 billion suns, somehow already in place.' },
  { name: 'MoM-z14', kind: 'infant', z: 14.44, then: 'The most distant galaxy confirmed by its spectrum, as far as we could find in December 2026.' },
  { name: 'the oldest light', kind: 'glow', z: 1089.9, then: 'Before this the universe was a glowing fog. We see its last scattering, wherever we look, and no telescope for light can see beyond. It is a moment in time and not an edge in space.' },
];
const JOIN = 0.07;
const STRETCH = 1.15;
/** Flight coordinate of a redshift or a distance. */
export function coordinate(T: Timeline, s: { ly?: number; z?: number }): number {
  if (s.ly !== undefined) return Math.log10(s.ly);
  const z = s.z!;
  if (z <= JOIN) return Math.log10(distances(T, z).now * 1e9);
  return Math.log10(distances(T, JOIN).now * 1e9) + STRETCH * Math.log10((1 + z) / (1 + JOIN));
}
export interface Place extends Distances {
  z: number;
}
/** Everything about light reaching us from coordinate q. Distances in billions of light years, times in billions of years. */
export function placeAt(T: Timeline, q: number): Place {
  const join = Math.log10(distances(T, JOIN).now * 1e9);
  if (q > join) {
    const z = (1 + JOIN) * 10 ** ((q - join) / STRETCH) - 1;
    return { z, ...distances(T, z) };
  }
  const d = 10 ** (q - 9);
  // Nearby the differences between the distances are smaller than d²/(c/H0); below a million light years they are nothing.
  if (d < 1e-3) return { z: 0, now: d, then: d, travel: d, angular: d, luminosity: d, age: T.t[T.now] * (977.792 / T.u.h0) - d };
  const g = 977.792 / T.u.h0;
  const a = scaleWhen(T, 'eta', T.eta[T.now] - d / g);
  const z = 1 / a - 1;
  const age = timeAt(T, a) * g;
  return { z, ...distances(T, z), now: (T.eta[T.now] - etaAt(T, a)) * g, age };
}
