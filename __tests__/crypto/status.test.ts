import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { CRYPTOGRAPHY_PAGES } from '@/lib/cryptography-config';
import {
  algorithmById,
  ALGORITHMS,
  budgetLog2,
  categoryBits,
  CERT_SIGNATURES,
  classicalCounterpart,
  coreYearsToLog2Cycles,
  DATE_OF_RECORD,
  DEADLINES,
  decimalYear,
  DEFAULT_HANDSHAKE,
  formatDate,
  handshakeBytes,
  INITIAL_WINDOW_BYTES,
  KEY_EXCHANGES,
  LESSON_ATTACKS,
  log10YearsFor,
  MIGRATION_CATEGORIES,
  MISTAKE_KINDS,
  MILESTONES,
  milestonesUpTo,
  NIST_PROCESS,
  pollardRhoLog2,
  PQ_SHARE,
  RECORDS,
  SECURITY_LEVELS,
  selectAlgorithms,
  sizeOf,
  sizeRatio,
} from '@/lib/crypto/status';

const RECORD_DAY = decimalYear(DATE_OF_RECORD);
const isUrl = (u: string) => /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//i.test(u);

describe('dated records are well formed', () => {
  it('every process event, milestone and adoption point has a valid date on or before the date of record and a source', () => {
    const dated = [...NIST_PROCESS, ...MILESTONES, ...PQ_SHARE];
    expect(dated.length).toBeGreaterThan(30);
    for (const d of dated) {
      const y = decimalYear(d.date);
      expect(Number.isFinite(y), d.date).toBe(true);
      expect(y, d.date).toBeLessThanOrEqual(RECORD_DAY);
      expect(y).toBeGreaterThanOrEqual(2016);
      expect(isUrl(d.url), d.url).toBe(true);
    }
  });

  it('every milestone has a known category, and every category has milestones', () => {
    const ids = MIGRATION_CATEGORIES.map((c) => c.id);
    for (const m of MILESTONES) expect(ids).toContain(m.category);
    for (const id of ids) expect(MILESTONES.some((m) => m.category === id)).toBe(true);
  });

  it('process events and adoption points are in date order', () => {
    for (const list of [NIST_PROCESS, PQ_SHARE]) {
      for (let i = 1; i < list.length; i++) expect(decimalYear(list[i].date)).toBeGreaterThanOrEqual(decimalYear(list[i - 1].date));
    }
  });

  it('adoption percentages are sane and rising overall', () => {
    for (const p of PQ_SHARE) {
      expect(p.percent).toBeGreaterThan(0);
      expect(p.percent).toBeLessThanOrEqual(100);
    }
    expect(PQ_SHARE[PQ_SHARE.length - 1].percent).toBeGreaterThan(PQ_SHARE[0].percent);
  });

  it('deadlines lie ahead of the date of record and have sources', () => {
    for (const d of DEADLINES) {
      expect(d.year).toBeGreaterThan(2026);
      expect(isUrl(d.url)).toBe(true);
    }
    // NIST IR 8547: deprecate after 2030, disallow after 2035.
    expect(DEADLINES.some((d) => d.who === 'NIST' && d.year === 2030)).toBe(true);
    expect(DEADLINES.some((d) => d.who === 'NIST' && d.year === 2035)).toBe(true);
  });

  it('the two broken candidates are marked', () => {
    const broken = NIST_PROCESS.filter((e) => e.kind === 'broken').map((e) => e.title);
    expect(broken.some((t) => t.includes('SIKE'))).toBe(true);
    expect(broken.some((t) => t.includes('Rainbow'))).toBe(true);
  });
});

describe('dates', () => {
  it('decimalYear handles days, months and years, and rejects junk', () => {
    expect(decimalYear('2024-01-01')).toBe(2024);
    expect(decimalYear('2024')).toBe(2024.5);
    expect(decimalYear('2024-08')).toBeCloseTo(2024 + (31 + 29 + 31 + 30 + 31 + 30 + 31 + 14) / 366, 6);
    expect(decimalYear('2024-13')).toBeNaN();
    expect(decimalYear('nonsense')).toBeNaN();
    expect(decimalYear('')).toBeNaN();
  });

  it('formatDate writes British dates', () => {
    expect(formatDate('2024-08-13')).toBe('13 August 2024');
    expect(formatDate('2022-09')).toBe('September 2022');
    expect(formatDate('2016')).toBe('2016');
    expect(formatDate('2024-00')).toBe('—');
    expect(formatDate('x')).toBe('—');
  });

  it('milestonesUpTo filters by year and category, newest first', () => {
    expect(milestonesUpTo(2015, ['standards', 'browsers'])).toEqual([]);
    const all = milestonesUpTo(2030, MIGRATION_CATEGORIES.map((c) => c.id));
    expect(all.length).toBe(MILESTONES.length);
    for (let i = 1; i < all.length; i++) expect(decimalYear(all[i - 1].date)).toBeGreaterThanOrEqual(decimalYear(all[i].date));
    expect(milestonesUpTo(2030, ['messaging']).every((m) => m.category === 'messaging')).toBe(true);
    expect(milestonesUpTo(2030, [])).toEqual([]);
  });
});

describe('sizes match the published tables', () => {
  const size = (id: string) => {
    const a = algorithmById(id);
    if (!a) throw new Error(id);
    return [a.publicKey, a.output];
  };

  it('ML-KEM (FIPS 203, Table 3: encapsulation key and ciphertext)', () => {
    expect(size('mlkem512')).toEqual([800, 768]);
    expect(size('mlkem768')).toEqual([1184, 1088]);
    expect(size('mlkem1024')).toEqual([1568, 1568]);
  });

  it('ML-DSA (FIPS 204, Table 2: public key and signature)', () => {
    expect(size('mldsa44')).toEqual([1312, 2420]);
    expect(size('mldsa65')).toEqual([1952, 3309]);
    expect(size('mldsa87')).toEqual([2592, 4627]);
  });

  it('SLH-DSA (FIPS 205, Table 2)', () => {
    expect(size('slh128s')).toEqual([32, 7856]);
    expect(size('slh128f')).toEqual([32, 17088]);
    expect(size('slh192s')).toEqual([48, 16224]);
    expect(size('slh256s')).toEqual([64, 29792]);
    expect(size('slh256f')).toEqual([64, 49856]);
  });

  it('Falcon and HQC (specifications; their FIPS are not final)', () => {
    expect(size('fndsa512')).toEqual([897, 666]);
    expect(size('fndsa1024')).toEqual([1793, 1280]);
    expect(size('hqc1')).toEqual([2241, 4433]);
    expect(algorithmById('hqc1')?.status).toBe('in preparation');
    expect(algorithmById('fndsa512')?.status).toBe('in preparation');
  });

  it('every algorithm is well formed', () => {
    const ids = new Set<string>();
    for (const a of ALGORITHMS) {
      expect(ids.has(a.id)).toBe(false);
      ids.add(a.id);
      expect(a.publicKey).toBeGreaterThan(0);
      expect(a.output).toBeGreaterThan(0);
      expect(isUrl(a.url)).toBe(true);
      expect(a.quantumSafe).toBe(a.status !== 'classical');
      if (a.category !== null) expect(a.classicalBits).toBe(categoryBits(a.category));
    }
    expect(categoryBits(6)).toBeNull();
  });
});

describe('selecting and comparing algorithms', () => {
  it('filters by role and quantum safety, and sorts by size', () => {
    const sigs = selectAlgorithms({ role: 'signature', postQuantumOnly: false }, 'output', 'size');
    expect(sigs.every((a) => a.role === 'signature')).toBe(true);
    for (let i = 1; i < sigs.length; i++) expect(sizeOf(sigs[i], 'output')).toBeGreaterThanOrEqual(sizeOf(sigs[i - 1], 'output'));
    expect(sigs[sigs.length - 1].id).toBe('slh256f');
    const pq = selectAlgorithms({ role: 'all', postQuantumOnly: true }, 'both', 'security');
    expect(pq.every((a) => a.quantumSafe)).toBe(true);
    for (let i = 1; i < pq.length; i++) expect(pq[i].classicalBits).toBeGreaterThanOrEqual(pq[i - 1].classicalBits);
    const named = selectAlgorithms({ role: 'kem', postQuantumOnly: false }, 'publicKey', 'name');
    expect(named.map((a) => a.name)).toEqual([...named.map((a) => a.name)].sort((x, y) => x.localeCompare(y)));
  });

  it('sizes and ratios', () => {
    const mldsa = algorithmById('mldsa44')!;
    const ecdsa = algorithmById('ecdsa256')!;
    expect(sizeOf(mldsa, 'both')).toBe(1312 + 2420);
    expect(sizeRatio(mldsa, ecdsa, 'output')).toBeCloseTo(2420 / 64, 10);
    expect(classicalCounterpart(mldsa).id).toBe('ecdsa256');
    expect(classicalCounterpart(algorithmById('mlkem768')!).id).toBe('x25519');
  });
});

describe('the handshake calculator', () => {
  it('counts a classical handshake', () => {
    const h = handshakeBytes(DEFAULT_HANDSHAKE)!;
    // 2 certificates, 2 timestamps: 2 public keys, 2 + 1 + 2 = 5 signatures, 2 × 500 other bytes.
    expect(h.client).toBe(32);
    expect(h.server).toBe(32 + 2 * 64 + 5 * 64 + 1000);
    expect(h.total).toBe(h.client + h.server);
    expect(h.authentication).toBe(2 * 64 + 5 * 64);
    expect(h.fitsInitialWindow).toBe(true);
    expect(h.parts.reduce((s, p) => s + p.bytes, 0)).toBe(h.total);
    for (const p of h.parts) expect(p.bytes).toBe(p.count * p.each);
  });

  it('the hybrid key share is ML-KEM-768 plus X25519 (RFC 10024)', () => {
    const h = handshakeBytes({ ...DEFAULT_HANDSHAKE, keyExchange: 'x25519mlkem768' })!;
    expect(h.client).toBe(1216);
    expect(h.server).toBe(1120 + 2 * 64 + 5 * 64 + 1000);
  });

  it('ML-DSA-44 certificates', () => {
    const h = handshakeBytes({ ...DEFAULT_HANDSHAKE, keyExchange: 'x25519mlkem768', signature: 'mldsa44' })!;
    expect(h.authentication).toBe(2 * 1312 + 5 * 2420);
    expect(h.server).toBe(1120 + 2 * 1312 + 5 * 2420 + 1000);
    expect(h.fitsInitialWindow).toBe(INITIAL_WINDOW_BYTES >= h.server);
  });

  it('SLH-DSA certificates overflow the initial window', () => {
    const h = handshakeBytes({ ...DEFAULT_HANDSHAKE, signature: 'slh128s' })!;
    expect(h.server).toBe(32 + 2 * 32 + 5 * 7856 + 1000);
    expect(h.fitsInitialWindow).toBe(false);
  });

  it('every offered combination is computed, and bad input gives null', () => {
    for (const kx of KEY_EXCHANGES) {
      for (const s of CERT_SIGNATURES) {
        for (let c = 1; c <= 5; c++) {
          for (let t = 0; t <= 5; t++) {
            const h = handshakeBytes({ keyExchange: kx.id, signature: s, certificates: c, timestamps: t, otherBytesPerCertificate: 500 });
            expect(h).not.toBeNull();
            expect(Number.isFinite(h!.total)).toBe(true);
          }
        }
      }
    }
    expect(handshakeBytes({ ...DEFAULT_HANDSHAKE, keyExchange: 'nope' })).toBeNull();
    expect(handshakeBytes({ ...DEFAULT_HANDSHAKE, signature: 'mlkem768' })).toBeNull();
    expect(handshakeBytes({ ...DEFAULT_HANDSHAKE, certificates: 0 })).toBeNull();
    expect(handshakeBytes({ ...DEFAULT_HANDSHAKE, timestamps: -1 })).toBeNull();
    expect(handshakeBytes({ ...DEFAULT_HANDSHAKE, certificates: 1.5 })).toBeNull();
    expect(handshakeBytes({ ...DEFAULT_HANDSHAKE, otherBytesPerCertificate: NaN })).toBeNull();
  });
});

describe('records as bits of work', () => {
  it('core-years to clock cycles', () => {
    // 1 core-year at 1 GHz = 365.25 × 86400 × 10⁹ cycles.
    expect(2 ** coreYearsToLog2Cycles(1, 1)!).toBeCloseTo(365.25 * 86400 * 1e9, -6);
    expect(coreYearsToLog2Cycles(0, 2)).toBeNull();
    expect(coreYearsToLog2Cycles(1, -1)).toBeNull();
    // RSA-250: 2,700 core-years at 2.1 GHz is about 2^67.3 cycles.
    expect(RECORDS.find((r) => r.id === 'rsa250')!.workLog2).toBeCloseTo(67.28, 1);
  });

  it('Pollard rho estimate', () => {
    expect(pollardRhoLog2(112)).toBeCloseTo(56 + Math.log2(Math.PI / 4) / 2, 10);
    expect(pollardRhoLog2(0)).toBeNull();
    expect(pollardRhoLog2(NaN)).toBeNull();
  });

  it('every record is finite, dated and sourced, and far below today’s security levels', () => {
    for (const r of RECORDS) {
      expect(Number.isFinite(r.workLog2)).toBe(true);
      expect(r.workLog2).toBeGreaterThan(50);
      expect(r.workLog2).toBeLessThan(SECURITY_LEVELS[0].bits);
      expect(r.year).toBeLessThanOrEqual(2026);
      expect(isUrl(r.url)).toBe(true);
    }
    expect(RECORDS.map((r) => r.kind)).toEqual(expect.arrayContaining(['factoring', 'finite-field log', 'curve log', 'hash collision']));
  });

  it('budgets', () => {
    expect(budgetLog2(1, 1, 1)).toBeCloseTo(coreYearsToLog2Cycles(1, 1)!, 10);
    expect(budgetLog2(0, 1)).toBeNull();
    // Doing 2^bits cycles with the cores for the computed years gives back 2^bits.
    const years = log10YearsFor(128, 1e6, 3)!;
    expect(budgetLog2(1e6, 10 ** years, 3)).toBeCloseTo(128, 8);
    expect(log10YearsFor(128, 0)).toBeNull();
  });
});

describe('the recap matrix', () => {
  it('links only to existing lessons, covering lessons 1 to 13 once each', () => {
    const slugs = CRYPTOGRAPHY_PAGES.map((p) => p.slug);
    for (const a of LESSON_ATTACKS) expect(slugs).toContain(a.slug);
    expect(new Set(LESSON_ATTACKS.map((a) => a.slug)).size).toBe(LESSON_ATTACKS.length);
    expect(LESSON_ATTACKS.map((a) => a.slug)).toEqual(slugs.filter((s) => s !== 'where-it-stands'));
  });

  it('every attack has a known kind of mistake, and every kind is used', () => {
    const kinds = MISTAKE_KINDS.map((k) => k.id);
    for (const a of LESSON_ATTACKS) expect(kinds).toContain(a.kind);
    for (const k of kinds) expect(LESSON_ATTACKS.some((a) => a.kind === k)).toBe(true);
  });

  it('names demos that exist on the lesson pages built so far', () => {
    for (const a of LESSON_ATTACKS) {
      const file = path.resolve(__dirname, '../../app/cryptography', a.slug, 'page.tsx');
      if (!fs.existsSync(file)) continue;
      expect(fs.readFileSync(file, 'utf8'), a.slug).toContain(`title="${a.demo}"`);
    }
  });
});
