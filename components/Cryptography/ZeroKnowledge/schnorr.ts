import { primeOrderGroup, schnorrKeys, type PrimeOrderGroup } from '@/lib/crypto/zero-knowledge';
import { seededRng } from '@/lib/crypto/random';
import { ALICE, BOB } from '../shared/canvas';

/**
 * The fixed group and key pair the Schnorr tabs share, built from fixed seeds so the server and the
 * client agree: a 64-bit safe prime p = 2q + 1 and g generating the squares, of prime order q.
 */

export const GROUP: PrimeOrderGroup = primeOrderGroup(1989, 64);

/** Peggy's key pair for a given seed. */
export function keysFor(seed: number) {
  return schnorrKeys(GROUP, seededRng(seed * 4099 + 1));
}

/** The prover and verifier of zero-knowledge tradition, in Alice's and Bob's colours. */
export const PEGGY = { name: 'Peggy', colour: ALICE.colour };
export const VICTOR = { name: 'Victor', colour: BOB.colour };
