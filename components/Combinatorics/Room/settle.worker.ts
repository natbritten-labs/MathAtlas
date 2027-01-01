/** Draws large fair stacks out of the way of the page */
import type { Heights, Room } from '@/lib/combinatorics/boxes';
import { settle } from '@/lib/combinatorics/quarry';

export interface Order { id: number; room: Room; seed: number; start: Heights; count: number }
const world = self as unknown as { onmessage: (e: MessageEvent<Order>) => void; postMessage(m: unknown): void };
world.onmessage = ({ data: { id, room, seed, start, count } }) => world.postMessage({ id, stacks: settle(room, seed, start, count) });
