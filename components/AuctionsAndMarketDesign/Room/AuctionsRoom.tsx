'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { HINT, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const REPLIES = [HINT];

export function AuctionsRoom() {
  return (
    <RoomFrame
      title="Auctions and Market Design"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A cold flower hall before dawn. Two long beds of tulips stand on either side of a wet stone aisle, a thousand flowers in each, with a great enamel clock between them. The flowers on the left were sold by a falling price and those on the right by a rising price, and each stands as high as its price. Press Enter to bid on the next flower, and again to stop the clock. Use the left and right arrow keys to change how many bidders there are. The buttons choose the kind of auction or sell two thousand new flowers."
    />
  );
}
