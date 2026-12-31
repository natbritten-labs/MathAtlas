/** Throws the vessels and works out how each one softens, out of the way of the picture */
import { DataUtils } from 'three';
import { carry, type Skin } from '@/lib/topology/clay';
import { throwVessel, type Vessel } from '@/lib/topology/porcelain';

export interface Order {
  id: number;
  vessel: Vessel;
  cell: number;
  keys: number;
}
export interface Delivery {
  id: number;
  /** Directions are packed small, since the picture keeps all of them at once */
  skin: Omit<Skin, 'normals'> & { normals: Uint16Array };
}

const world = self as unknown as { onmessage: (e: MessageEvent<Order>) => void; postMessage(m: Delivery, t: Transferable[]): void };
world.onmessage = ({ data }) => {
  const skin = carry(throwVessel(data.vessel), data.cell, data.keys);
  const normals = Uint16Array.from(skin.normals, (v) => DataUtils.toHalfFloat(v));
  world.postMessage({ id: data.id, skin: { ...skin, normals } }, [skin.places.buffer, normals.buffer, skin.triangles.buffer, skin.start.buffer] as Transferable[]);
};
