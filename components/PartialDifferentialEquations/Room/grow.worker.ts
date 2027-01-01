/** Makes the animal’s skin out of the way of the page */
import { growChameleon } from '@/lib/pdes/chameleon';

const world = self as unknown as { onmessage: (e: MessageEvent<number>) => void; postMessage(m: unknown, t: Transferable[]): void };
world.onmessage = ({ data }) => {
  const c = growChameleon(data);
  const { links, ...rest } = c;
  world.postMessage(c, [...Object.values(rest), links.start, links.near, links.weight, links.area].map((a) => a.buffer as ArrayBuffer));
};
