import { describe, expect, it } from 'vitest';
import {
  addressBitsFor,
  binarySize,
  cellCharge,
  charge,
  dramAdvance,
  dramCreate,
  locations,
  parseAddress,
  ramRead,
  ramSelect,
  ramSelected,
  ramSim,
  ramWord,
  ramWrite,
  regionOf,
  retentionTime,
} from '@/lib/computers/memory';
import { MEMORY_SIZE } from '@/lib/computers/assembler';

describe('RAM from registers', () => {
  it('writes and reads every address independently', () => {
    for (const [ab, w] of [
      [2, 4],
      [3, 4],
    ] as const) {
      const sim = ramSim(ab, w);
      const words = 1 << ab;
      for (let k = 0; k < words; k++) ramWrite(sim, ab, w, k, (k * 5 + 3) % (1 << w));
      for (let k = 0; k < words; k++) {
        ramSelect(sim, ab, k);
        expect(ramSelected(sim, ab)).toBe(k);
        expect(ramRead(sim, w)).toBe((k * 5 + 3) % (1 << w));
        expect(ramWord(sim, k, w)).toBe((k * 5 + 3) % (1 << w));
      }
    }
  });

  it('changing the address without a write leaves memory alone', () => {
    const sim = ramSim(2, 4);
    ramWrite(sim, 2, 4, 1, 9);
    ramSelect(sim, 2, 2);
    expect(ramRead(sim, 4)).toBe(0);
    expect(ramWord(sim, 1, 4)).toBe(9);
  });
});

describe('DRAM leakage model', () => {
  it('retention time is where the charge crosses the threshold', () => {
    const tau = 10;
    const t = retentionTime(tau);
    expect(charge(t, tau)).toBeCloseTo(0.5, 12);
    expect(t).toBeCloseTo(10 * Math.LN2, 12);
  });

  it('a refresh interval under the retention time keeps every bit; a longer one loses the ones', () => {
    const bits = [1, 0, 1, 1, 0, 1, 0, 1] as const;
    const tau = 10;
    let ok = dramCreate([...bits], 4, 5);
    for (let k = 0; k < 400; k++) ok = dramAdvance(ok, 0.25, tau, 5);
    expect(ok.lost).toBe(0);
    expect(ok.cells.map((c) => c.reads)).toEqual([...bits]);
    let bad = dramCreate([...bits], 4, 12);
    for (let k = 0; k < 400; k++) bad = dramAdvance(bad, 0.25, tau, 12);
    expect(bad.lost).toBe(5);
    expect(bad.cells.every((c) => c.reads === 0)).toBe(true);
    let never = dramCreate([...bits], 4, Infinity);
    never = dramAdvance(never, 100, tau, Infinity);
    expect(never.lost).toBe(5);
    expect(cellCharge(never, 0, tau)).toBe(0);
  });
});

describe('addresses', () => {
  it('sizes', () => {
    expect(locations(16)).toBe(BigInt(65536));
    expect(binarySize(locations(16))).toBe('64 KiB');
    expect(binarySize(locations(32))).toBe('4 GiB');
    expect(binarySize(locations(64))).toBe('16 EiB');
    expect(binarySize(locations(0))).toBe('1 byte');
    expect(binarySize(locations(9))).toBe('512 bytes');
    expect(addressBitsFor(MEMORY_SIZE)).toBe(16);
    expect(addressBitsFor(65537)).toBe(17);
    expect(addressBitsFor(1)).toBe(0);
  });

  it('regions and parsing', () => {
    expect(regionOf(0)).toBe('code');
    expect(regionOf(0x2000)).toBe('data');
    expect(regionOf(0xfffc)).toBe('stack');
    expect(regionOf(0x10000)).toBe('outside');
    expect(regionOf(-4)).toBe('outside');
    expect(parseAddress('0x2000')).toBe(0x2000);
    expect(parseAddress('0b101')).toBe(5);
    expect(parseAddress(' 42 ')).toBe(42);
    for (const bad of ['', 'abc', '-1', '0x', '1e9', '0x123456789', '3.5']) expect(parseAddress(bad)).toBeNull();
  });
});
