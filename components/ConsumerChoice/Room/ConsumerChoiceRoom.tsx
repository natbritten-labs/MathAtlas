'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A hillside of flooded rice terraces at sunrise. Each place on the hill is a basket, with more coffee to the right and more books to the left, and higher ground is a basket the buyer likes better. '
  + 'A straight wooden path on posts runs over the baskets that cost all the money there is. It just touches the edge of one terrace, which shines gold: the best the buyer can do. '
  + 'Left and right arrow keys make coffee dearer or cheaper. Up and down give the buyer more or less money. Enter goes from basket to basket and tells what each costs, and Escape lets it go. '
  + 'Two sliders do the same as the arrow keys, and three buttons choose what goes with the coffee: books, tea or milk.';

export function ConsumerChoiceRoom() {
  return <RoomFrame title="Consumer Choice" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
