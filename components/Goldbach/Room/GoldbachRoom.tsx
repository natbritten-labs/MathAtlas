'use client';

import { useSyncExternalStore } from 'react';
import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, isSmall, OPENINGS } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A comet over a still mountain lake at dusk, with its reflection in the water. It is made of grains of light, one for every even number. '
  + 'A grain’s height above the lake shows how many ways its number can be written as a sum of two primes, and the tail has bands: gold for multiples of 3, blue for most others. '
  + 'Left and right arrow keys travel along the tail, up and down move round it. Enter chooses a grain and shows two primes that add up to it. '
  + 'Below the comet you can light one band, ask for another number, or type an even number of your own.';

const never = () => () => {};

export function GoldbachRoom() {
  // A phone draws fewer numbers, and the words say how many
  const small = useSyncExternalStore(never, isSmall, () => false);
  return <RoomFrame title="Goldbach’s Conjecture" opening={small ? OPENINGS.small : OPENINGS.large} replies={REPLIES} load={load} label={LABEL} />;
}
