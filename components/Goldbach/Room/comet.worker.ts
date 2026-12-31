/** Counts the ways for every even number, out of the way of the picture */
import { buildComet, type Comet } from '@/lib/goldbach/sky';

const world = self as unknown as { onmessage: (e: MessageEvent<number>) => void; postMessage(m: Comet, t: Transferable[]): void };
world.onmessage = ({ data }) => {
  const comet = buildComet(data);
  world.postMessage(comet, [comet.ways.buffer, comet.places.buffer, comet.primes.buffer] as Transferable[]);
};
