'use client';

import { useSyncExternalStore } from 'react';
import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, isSmall, OPENINGS } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'An old cherry tree in blossom on a mossy island at dusk, with its reflection in still water and a pale moon behind it. '
  + 'Every fork of its branches is a number, with smaller numbers to the left and larger ones to the right. '
  + 'Arrow keys look round the tree. Enter sends a light from the trunk to one of the numbers. '
  + 'Two buttons choose between the tree that keeps itself in balance and one that never turns its branches.';

const never = () => () => {};

export function DataStructuresRoom() {
  // A phone has a smaller tree, and the words say how many numbers are in it
  const small = useSyncExternalStore(never, isSmall, () => false);
  return <RoomFrame title="Data Structures" opening={small ? OPENINGS.small : OPENINGS.large} replies={REPLIES} load={load} label={LABEL} />;
}
