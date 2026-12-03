'use client';

/**
 * Canvas helpers and the colour code for the Cryptography demos.
 *
 * The same things keep the same colours in every lesson:
 *  - plaintext, the message:                                   INK.plain (sky)
 *  - ciphertext, the scrambled message:                        INK.cipher (rose)
 *  - keys and key material (shared or symmetric):              INK.key (amber)
 *  - public values (public keys, transmitted numbers):         INK.public (emerald)
 *  - private values (private keys, secret exponents, nonces):  INK.secret (orange)
 *  - the attacker, Eve, and anything an attack recovers:       INK.attack (red)
 *  - hashes, digests, commitments:                             INK.hash (violet)
 *  - quantum computation:                                      INK.quantum (fuchsia)
 *  - lattices and noise:                                       INK.lattice (teal)
 *  - a measured or computed value, reference lines:            INK.measured (slate-white)
 *  - the module accent, selection, draggable handles:          INK.accent / INK.handle (emerald)
 * Bits: a 1 is drawn INK.bitOn and a 0 INK.bitOff; a bit that changed is INK.changed (yellow).
 * The three people are Alice (sends), Bob (receives) and Eve (listens): ALICE, BOB, EVE below.
 * 2D figures you drag go on the Geometry module's board (`components/Geometry/shared/board.ts`).
 */
import { INK as MECHANICS_INK } from '@/components/Mechanics/shared/canvas';

export {
  arrow,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  MONO,
  pointerPos,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '@/components/Mechanics/shared/canvas';

export const INK = {
  background: MECHANICS_INK.background,
  panel: MECHANICS_INK.panel,
  grid: MECHANICS_INK.grid,
  axis: MECHANICS_INK.axis,
  muted: MECHANICS_INK.muted,
  text: MECHANICS_INK.text,
  dim: MECHANICS_INK.dim,
  plain: '#38bdf8',
  plainSoft: 'rgba(56, 189, 248, 0.25)',
  cipher: '#fb7185',
  cipherSoft: 'rgba(251, 113, 133, 0.25)',
  key: '#fbbf24',
  keySoft: 'rgba(251, 191, 36, 0.25)',
  public: '#34d399',
  publicSoft: 'rgba(52, 211, 153, 0.25)',
  secret: '#fb923c',
  secretSoft: 'rgba(251, 146, 60, 0.25)',
  attack: '#f87171',
  attackSoft: 'rgba(248, 113, 113, 0.25)',
  hash: '#a78bfa',
  hashSoft: 'rgba(167, 139, 250, 0.25)',
  quantum: '#e879f9',
  quantumSoft: 'rgba(232, 121, 249, 0.25)',
  lattice: '#2dd4bf',
  latticeSoft: 'rgba(45, 212, 191, 0.25)',
  measured: '#cbd5e1',
  bitOn: '#e2e8f0',
  bitOff: '#1e293b',
  changed: '#facc15',
  handle: '#34d399',
  accent: '#34d399',
  accentSoft: 'rgba(52, 211, 153, 0.25)',
};

/** Colours for several series at once. */
export const SERIES = ['#38bdf8', '#fbbf24', '#34d399', '#e879f9', '#fb923c', '#a78bfa', '#2dd4bf', '#f472b6'];

/** The three people of every protocol, with their colours. */
export const ALICE = { name: 'Alice', colour: '#38bdf8' };
export const BOB = { name: 'Bob', colour: '#34d399' };
export const EVE = { name: 'Eve', colour: '#f87171' };
