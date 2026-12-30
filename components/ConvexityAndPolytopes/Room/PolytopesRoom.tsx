'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'This is a dodecahedron, a solid with twelve faces. Here each face is a film of soap.'],
  [7.5, 'Put twelve more around it, one on each face. In ordinary space, thin gaps stay open between them.'],
  [14.5, 'In four dimensions they can lean together, and the gaps close exactly.'],
  [21, 'So you can go on, shell after shell. After 120 cells there is no room left, and the shape is complete.'],
  [29, 'It is called the 120-cell. All its cells are the same size, but in this picture the outer ones look larger.'],
  [37, 'Drag to turn it in four dimensions. Tap a cell to see where it belongs.'],
];
const REPLIES = ['Drag to turn it in four dimensions. Tap a cell to see where it belongs.'];

export function PolytopesRoom() {
  return (
    <RoomFrame
      title="Convexity and Polytopes"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="The 120-cell, a four-dimensional shape made of 120 dodecahedra, seen from inside as a palace of soap films on fine struts, slowly turning. Two linked rings of ten cells glow red and blue. Use the arrow keys to turn it in four dimensions, and press Enter to choose a cell and hear about it."
    />
  );
}
