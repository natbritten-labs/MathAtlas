'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'The inside of a quantum computer, hanging in the dark like a chandelier: five round gold plates, one below the other, with hundreds of thin steel cables looping down through them to a small chip at the bottom. '
  + 'Around the chip, over still black water, stand 64 cut crystals in gold settings, one for each answer that six qubits can give. They are a picture of the calculation. A search makes one crystal grow tall and bright while the others shrink away. '
  + 'Arrow keys turn the machine and tilt it. Enter hides the answer at another crystal and searches again. Buttons run one more round of the search, read the qubits, and show the whole machine.';

export function QuantumRoom() {
  return <RoomFrame title="Quantum Computing" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
