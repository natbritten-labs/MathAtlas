'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A round golden dish on dark velvet, filled with deep translucent enamel in five colours kept apart by fine gold wires. Five cut gems set in it are the candidates in an election: ruby, sapphire, emerald, topaz and amethyst. '
  + 'Each point of the dish is a crowd of voters, and its colour shows which gem that crowd elects. When the way of counting changes, the enamel melts and sets in a new pattern. '
  + 'Arrow keys move the chosen gem. Enter chooses the next gem and counts a crowd gathered round it. The buttons choose how votes are counted.';

export function SocialChoiceRoom() {
  return <RoomFrame title="Voting and Social Choice" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
