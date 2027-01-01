import { pack, searchPairs, type Packing, type PairSearch, type Power } from '@/lib/fermat/blocks';

export type Ask =
  | { kind: 'pack'; id: number; a: number; b: number; along: [number, number, number] }
  | { kind: 'search'; id: number; N: number; p: Power };
export type Answer =
  | { kind: 'pack'; id: number; packing: Packing; atlas: Uint8Array<ArrayBuffer> }
  | { kind: 'search'; id: number; found: PairSearch };

self.onmessage = ({ data }: MessageEvent<Ask>) => {
  const post = self.postMessage.bind(self) as (message: Answer, options?: { transfer: Transferable[] }) => void;
  if (data.kind === 'search') {
    post({ kind: 'search', id: data.id, found: searchPairs(data.N, data.p) });
    return;
  }
  const packing = pack(data.a, data.b, 3, data.along);
  const { c, cells } = packing;
  // The same places for the graphics card, with the cube of 12 beside them as a measure
  const small = pack(9, 10, 3, data.along);
  const wide = c + small.c;
  const atlas = new Uint8Array(2 * wide * c * c);
  const put = (from: Packing, shift: number) => {
    const n = from.c;
    for (let i = 0; i < from.cells.length; i++) {
      const v = from.cells[i];
      if (v) atlas[2 * (shift + (i % n) + wide * (Math.floor(i / (n * n)) + c * (Math.floor(i / n) % n))) + v - 1] = 255;
    }
  };
  put(packing, 0);
  put(small, c);
  post({ kind: 'pack', id: data.id, packing, atlas }, { transfer: [atlas.buffer, cells.buffer] });
};
