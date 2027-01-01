import { arrows, bandAround, blockAround, calmFlows, type Band, type Block, type CalmFlows } from '@/lib/hodge/grain';
import { bodyMesh, distanceTo, fineSkin, outward, type Body } from '@/lib/hodge/sculpture';

/** Everything the picture needs to know about one body */
export interface Delivery {
  holes: number;
  body: Body;
  calm: CalmFlows;
  outwards: Float32Array;
  /** The calm flows once more, as arrows at the vertices */
  calmArrows: Float32Array[];
  skin: ReturnType<typeof fineSkin>;
  block: Block;
  band: Band;
  /** How far it is to the body from each place in a coarser block, for shade */
  room: Block;
  far: Float32Array;
}

self.onmessage = ({ data: { holes, resolution } }: MessageEvent<{ holes: number; resolution: number }>) => {
  const body = bodyMesh(holes, resolution), { mesh } = body, calm = calmFlows(body);
  if (!calm) return;
  const outwards = new Float32Array(3 * mesh.vertexCount);
  for (let v = 0; v < mesh.vertexCount; v++) outwards.set(outward(holes, [mesh.positions[3 * v], mesh.positions[3 * v + 1], mesh.positions[3 * v + 2]]), 3 * v);
  const block = blockAround(mesh, 0.045, 0.1), room = blockAround(mesh, 0.085, 0.75);
  const [nx, ny, nz] = room.size, far = new Float32Array(nx * ny * nz);
  for (let k = 0, id = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, id++) far[id] = distanceTo(holes, [room.from[0] + i * room.cell, room.from[1] + j * room.cell, room.from[2] + k * room.cell]);
  const delivery: Delivery = {
    holes, body, calm, outwards, calmArrows: calm.each.map((w) => arrows(mesh, w, outwards)), skin: fineSkin(holes, body), block, band: bandAround(mesh, block, 0.085), room, far,
  };
  self.postMessage(delivery);
};
