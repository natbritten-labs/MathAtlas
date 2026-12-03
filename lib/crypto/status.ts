/**
 * Where cryptography stands, as of 29 November 2026: the post-quantum standards and their sizes, the
 * NIST process that chose them, deployment milestones, the measured share of web traffic using
 * post-quantum key agreement, government deadlines, the arithmetic of a TLS handshake's bytes, the
 * largest public cryptanalytic computations as "bits of work", and a recap of every attack in the module.
 *
 * Every dated claim carries a source URL. Sizes are from the FIPS documents (FIPS 203 Table 3, FIPS 204
 * Table 2, FIPS 205 Table 2), the Falcon specification (FN-DSA is not yet a final FIPS), the HQC
 * specification of 22 August 2025 (FIPS 207 is not yet published) and the usual encodings for the
 * classical schemes. Factoring records come from lesson 9 (`FACTORING_RECORDS`); only the work figures
 * are added here.
 */

import { FACTORING_RECORDS } from './factoring';
import { SECONDS_PER_YEAR } from './block-ciphers';

/** The date the figures on this page were checked. */
export const DATE_OF_RECORD = '2026-11-29';

// ---------------------------------------------------------------------------------------------
// The algorithms: post-quantum standards and candidates beside the classical schemes they replace.

export type Role = 'kem' | 'signature';
export type Family = 'module lattice' | 'NTRU lattice' | 'hash' | 'code' | 'factoring' | 'elliptic curve';
type AlgorithmStatus = 'standard' | 'in preparation' | 'classical';

export interface Algorithm {
  id: string;
  name: string;
  role: Role;
  family: Family;
  /** The document that specifies it (or will). */
  standard: string;
  status: AlgorithmStatus;
  /** NIST post-quantum security category (1–5); null for the classical schemes. */
  category: number | null;
  /** Classical security in bits: NIST SP 800-57 for the classical schemes, the category's anchor otherwise. */
  classicalBits: number;
  /** Public key (encapsulation key) in bytes. */
  publicKey: number;
  /** Ciphertext (KEM), key share (Diffie–Hellman) or signature, in bytes. */
  output: number;
  /** True if no known quantum algorithm breaks it outright. */
  quantumSafe: boolean;
  note: string;
  url: string;
}

const FIPS203 = 'https://csrc.nist.gov/pubs/fips/203/final';
const FIPS204 = 'https://csrc.nist.gov/pubs/fips/204/final';
const FIPS205 = 'https://csrc.nist.gov/pubs/fips/205/final';
const FALCON = 'https://falcon-sign.info/';
const HQC_SPEC = 'https://www.pqc-hqc.org/doc/hqc_specifications_2025_08_22.pdf';
const SP800_57 = 'https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final';

/** The bits of security a NIST category is pegged to (category 2 is SHA-256 collisions, about 128). */
export function categoryBits(category: number): number | null {
  return ({ 1: 128, 2: 128, 3: 192, 4: 192, 5: 256 } as Record<number, number>)[category] ?? null;
}

export const ALGORITHMS: Algorithm[] = [
  // Key encapsulation: ML-KEM (FIPS 203, Table 3).
  { id: 'mlkem512', name: 'ML-KEM-512', role: 'kem', family: 'module lattice', standard: 'FIPS 203', status: 'standard', category: 1, classicalBits: 128, publicKey: 800, output: 768, quantumSafe: true, note: 'The smallest parameter set; from CRYSTALS-Kyber.', url: FIPS203 },
  { id: 'mlkem768', name: 'ML-KEM-768', role: 'kem', family: 'module lattice', standard: 'FIPS 203', status: 'standard', category: 3, classicalBits: 192, publicKey: 1184, output: 1088, quantumSafe: true, note: 'NIST’s recommended default, and the one in the hybrid X25519MLKEM768 used by browsers.', url: FIPS203 },
  { id: 'mlkem1024', name: 'ML-KEM-1024', role: 'kem', family: 'module lattice', standard: 'FIPS 203', status: 'standard', category: 5, classicalBits: 256, publicKey: 1568, output: 1568, quantumSafe: true, note: 'Required by the NSA’s CNSA 2.0 for national security systems.', url: FIPS203 },
  // HQC (selected March 2025; sizes from the August 2025 specification, Table 6).
  { id: 'hqc1', name: 'HQC-1', role: 'kem', family: 'code', standard: 'FIPS 207 (in preparation)', status: 'in preparation', category: 1, classicalBits: 128, publicKey: 2241, output: 4433, quantumSafe: true, note: 'The backup KEM, chosen so that a break of lattices would not take all key exchange with it. Sizes may change before the FIPS.', url: HQC_SPEC },
  { id: 'hqc3', name: 'HQC-3', role: 'kem', family: 'code', standard: 'FIPS 207 (in preparation)', status: 'in preparation', category: 3, classicalBits: 192, publicKey: 4514, output: 8978, quantumSafe: true, note: 'Code-based: decoding a random linear code with errors.', url: HQC_SPEC },
  { id: 'hqc5', name: 'HQC-5', role: 'kem', family: 'code', standard: 'FIPS 207 (in preparation)', status: 'in preparation', category: 5, classicalBits: 256, publicKey: 7237, output: 14421, quantumSafe: true, note: 'Code-based, highest category.', url: HQC_SPEC },
  // Classical key agreement.
  { id: 'x25519', name: 'X25519', role: 'kem', family: 'elliptic curve', standard: 'RFC 7748', status: 'classical', category: null, classicalBits: 128, publicKey: 32, output: 32, quantumSafe: false, note: 'Today’s usual key share: 32 bytes each way. Its “ciphertext” is the other side’s key share.', url: 'https://www.rfc-editor.org/rfc/rfc7748' },
  // Signatures: ML-DSA (FIPS 204, Table 2).
  { id: 'mldsa44', name: 'ML-DSA-44', role: 'signature', family: 'module lattice', standard: 'FIPS 204', status: 'standard', category: 2, classicalBits: 128, publicKey: 1312, output: 2420, quantumSafe: true, note: 'From CRYSTALS-Dilithium; the general-purpose post-quantum signature.', url: FIPS204 },
  { id: 'mldsa65', name: 'ML-DSA-65', role: 'signature', family: 'module lattice', standard: 'FIPS 204', status: 'standard', category: 3, classicalBits: 192, publicKey: 1952, output: 3309, quantumSafe: true, note: 'Category 3.', url: FIPS204 },
  { id: 'mldsa87', name: 'ML-DSA-87', role: 'signature', family: 'module lattice', standard: 'FIPS 204', status: 'standard', category: 5, classicalBits: 256, publicKey: 2592, output: 4627, quantumSafe: true, note: 'Required by CNSA 2.0.', url: FIPS204 },
  // SLH-DSA (FIPS 205, Table 2): "s" small and slow to sign, "f" fast and larger.
  { id: 'slh128s', name: 'SLH-DSA-SHA2-128s', role: 'signature', family: 'hash', standard: 'FIPS 205', status: 'standard', category: 1, classicalBits: 128, publicKey: 32, output: 7856, quantumSafe: true, note: 'From SPHINCS+. Rests only on the hash function: tiny keys, big signatures.', url: FIPS205 },
  { id: 'slh128f', name: 'SLH-DSA-SHA2-128f', role: 'signature', family: 'hash', standard: 'FIPS 205', status: 'standard', category: 1, classicalBits: 128, publicKey: 32, output: 17088, quantumSafe: true, note: 'The fast-signing variant: quicker, but more than twice the size.', url: FIPS205 },
  { id: 'slh192s', name: 'SLH-DSA-SHA2-192s', role: 'signature', family: 'hash', standard: 'FIPS 205', status: 'standard', category: 3, classicalBits: 192, publicKey: 48, output: 16224, quantumSafe: true, note: 'Category 3, small variant.', url: FIPS205 },
  { id: 'slh256s', name: 'SLH-DSA-SHA2-256s', role: 'signature', family: 'hash', standard: 'FIPS 205', status: 'standard', category: 5, classicalBits: 256, publicKey: 64, output: 29792, quantumSafe: true, note: 'Category 5, small variant.', url: FIPS205 },
  { id: 'slh256f', name: 'SLH-DSA-SHA2-256f', role: 'signature', family: 'hash', standard: 'FIPS 205', status: 'standard', category: 5, classicalBits: 256, publicKey: 64, output: 49856, quantumSafe: true, note: 'The largest signature in the standards: about 49 kilobytes.', url: FIPS205 },
  // FN-DSA (Falcon): FIPS 206 in development; sizes from the Falcon specification.
  { id: 'fndsa512', name: 'FN-DSA-512 (Falcon)', role: 'signature', family: 'NTRU lattice', standard: 'FIPS 206 (in preparation)', status: 'in preparation', category: 1, classicalBits: 128, publicKey: 897, output: 666, quantumSafe: true, note: 'The most compact lattice signature, but signing needs careful floating-point arithmetic.', url: FALCON },
  { id: 'fndsa1024', name: 'FN-DSA-1024 (Falcon)', role: 'signature', family: 'NTRU lattice', standard: 'FIPS 206 (in preparation)', status: 'in preparation', category: 5, classicalBits: 256, publicKey: 1793, output: 1280, quantumSafe: true, note: 'Category 5.', url: FALCON },
  // Classical signatures (raw encodings: an uncompressed P-256 point without its prefix byte, r ‖ s).
  { id: 'ecdsa256', name: 'ECDSA P-256', role: 'signature', family: 'elliptic curve', standard: 'FIPS 186-5', status: 'classical', category: null, classicalBits: 128, publicKey: 64, output: 64, quantumSafe: false, note: 'The usual certificate signature today. DER encoding makes a signature 70–72 bytes.', url: 'https://csrc.nist.gov/pubs/fips/186-5/final' },
  { id: 'ed25519', name: 'Ed25519', role: 'signature', family: 'elliptic curve', standard: 'RFC 8032', status: 'classical', category: null, classicalBits: 128, publicKey: 32, output: 64, quantumSafe: false, note: 'Compact and fast; used by SSH and Signal.', url: 'https://www.rfc-editor.org/rfc/rfc8032' },
  { id: 'rsa2048', name: 'RSA-2048', role: 'signature', family: 'factoring', standard: 'FIPS 186-5', status: 'classical', category: null, classicalBits: 112, publicKey: 256, output: 256, quantumSafe: false, note: 'Still the commonest certificate key. 112-bit security; the public key counts the modulus only.', url: SP800_57 },
  { id: 'rsa3072', name: 'RSA-3072', role: 'signature', family: 'factoring', standard: 'FIPS 186-5', status: 'classical', category: null, classicalBits: 128, publicKey: 384, output: 384, quantumSafe: false, note: '128-bit security classically; no help against Shor.', url: SP800_57 },
];

export function algorithmById(id: string): Algorithm | undefined {
  return ALGORITHMS.find((a) => a.id === id);
}

/** What is measured: the public key, the ciphertext or signature, or both together (what crosses the wire). */
export type SizeMeasure = 'publicKey' | 'output' | 'both';

export function sizeOf(a: Algorithm, measure: SizeMeasure): number {
  if (measure === 'publicKey') return a.publicKey;
  if (measure === 'output') return a.output;
  return a.publicKey + a.output;
}

export interface AlgorithmFilter {
  role: Role | 'all';
  /** Only the schemes believed to resist quantum computers (plus nothing classical). */
  postQuantumOnly: boolean;
}

export type SortKey = 'size' | 'name' | 'security';

/** The algorithms that pass the filter, sorted (by size ascending, name, or security then size). */
export function selectAlgorithms(filter: AlgorithmFilter, measure: SizeMeasure, sort: SortKey): Algorithm[] {
  const list = ALGORITHMS.filter((a) => (filter.role === 'all' || a.role === filter.role) && (!filter.postQuantumOnly || a.quantumSafe));
  const bySize = (x: Algorithm, y: Algorithm) => sizeOf(x, measure) - sizeOf(y, measure);
  if (sort === 'name') return [...list].sort((x, y) => x.name.localeCompare(y.name));
  if (sort === 'security') return [...list].sort((x, y) => x.classicalBits - y.classicalBits || bySize(x, y));
  return [...list].sort(bySize);
}

/** How many times bigger a is than b by this measure; null when b is zero-sized. */
export function sizeRatio(a: Algorithm, b: Algorithm, measure: SizeMeasure): number | null {
  const denom = sizeOf(b, measure);
  return denom > 0 ? sizeOf(a, measure) / denom : null;
}

/** The classical scheme a post-quantum one would replace, for comparison. */
export function classicalCounterpart(a: Algorithm): Algorithm {
  return algorithmById(a.role === 'kem' ? 'x25519' : 'ecdsa256') as Algorithm;
}

// ---------------------------------------------------------------------------------------------
// The NIST process.

export type ProcessKind = 'milestone' | 'selection' | 'standard' | 'broken';

export interface ProcessEvent {
  /** ISO date, to the day where the day is well documented, else the month. */
  date: string;
  kind: ProcessKind;
  title: string;
  detail: string;
  url: string;
}

const NIST_PQC = 'https://csrc.nist.gov/projects/post-quantum-cryptography/post-quantum-cryptography-standardization';

export const NIST_PROCESS: ProcessEvent[] = [
  { date: '2016-12-20', kind: 'milestone', title: 'Call for proposals', detail: 'NIST asks the world for quantum-resistant key encapsulation and signature schemes. Submissions close on 30 November 2017.', url: NIST_PQC },
  { date: '2017-12', kind: 'milestone', title: 'Round 1: 69 candidates', detail: '69 schemes are published as first-round candidates: lattices, codes, multivariate equations, hashes, isogenies and more.', url: `${NIST_PQC}/round-1-submissions` },
  { date: '2019-01-30', kind: 'milestone', title: 'Round 2: 26 candidates', detail: 'NIST IR 8240 explains the cut to 17 KEMs and 9 signatures.', url: 'https://csrc.nist.gov/pubs/ir/8240/final' },
  { date: '2020-07-22', kind: 'milestone', title: 'Round 3: 7 finalists, 8 alternates', detail: 'Finalists include Kyber, Dilithium, Falcon and the multivariate signature Rainbow (NIST IR 8309).', url: 'https://csrc.nist.gov/pubs/ir/8309/final' },
  { date: '2022-02-25', kind: 'broken', title: 'Rainbow broken', detail: 'Ward Beullens, “Breaking Rainbow takes a weekend on a laptop”: the secret key for the finalist’s level 1 parameters in about 53 hours on a laptop.', url: 'https://eprint.iacr.org/2022/214' },
  { date: '2022-07-05', kind: 'selection', title: 'Four algorithms selected', detail: 'CRYSTALS-Kyber for key encapsulation; CRYSTALS-Dilithium, Falcon and SPHINCS+ for signatures. BIKE, Classic McEliece, HQC and SIKE go to a fourth round (NIST IR 8413).', url: 'https://csrc.nist.gov/pubs/ir/8413/upd1/final' },
  { date: '2022-07-30', kind: 'broken', title: 'SIKE broken', detail: 'Wouter Castryck and Thomas Decru break the isogeny scheme SIKE with a classical attack: SIKEp434 in about ten minutes on a single core, in the final version of their paper. It had advanced to round 4 weeks earlier.', url: 'https://eprint.iacr.org/2022/975' },
  { date: '2023-07-17', kind: 'milestone', title: 'Extra signatures: 40 candidates', detail: 'A second call for signatures not based on structured lattices draws 50 submissions, 40 accepted.', url: 'https://csrc.nist.gov/News/2023/additional-pqc-digital-signature-candidates' },
  { date: '2023-08-24', kind: 'milestone', title: 'Draft FIPS 203, 204, 205', detail: 'Kyber, Dilithium and SPHINCS+ written up as ML-KEM, ML-DSA and SLH-DSA, for public comment.', url: 'https://csrc.nist.gov/News/2023/three-draft-fips-for-post-quantum-cryptography' },
  { date: '2024-08-13', kind: 'standard', title: 'FIPS 203, 204, 205 published', detail: 'ML-KEM, ML-DSA and SLH-DSA become the first post-quantum standards.', url: NIST_PQC },
  { date: '2024-10-24', kind: 'milestone', title: 'Extra signatures: round 2, 14 candidates', detail: 'NIST IR 8528 explains the choice.', url: 'https://csrc.nist.gov/pubs/ir/8528/final' },
  { date: '2025-03-11', kind: 'selection', title: 'HQC selected', detail: 'The code-based HQC is chosen as a backup to ML-KEM resting on different mathematics (NIST IR 8545). Its FIPS is under development.', url: 'https://www.nist.gov/news-events/news/2025/03/nist-selects-hqc-fifth-algorithm-post-quantum-encryption' },
  { date: '2026-05-14', kind: 'milestone', title: 'Extra signatures: round 3, 9 candidates', detail: 'FAEST, HAWK, MAYO, MQOM, QR-UOV, SDitH, SNOVA, SQIsign and UOV advance (NIST IR 8610); NIST expects the round to take about two years.', url: 'https://www.nist.gov/news-events/news/2026/05/nine-candidates-advance-third-round-additional-digital-signatures-pqc' },
  { date: '2026-07-29', kind: 'broken', title: 'HAWK withdrawn', detail: 'The HAWK team withdraws their lattice signature after a mathematical vulnerability is announced; NIST’s notice says Anthropic reported that its AI model found it. Eight candidates remain.', url: 'https://www.nist.gov/news-events/news/2026/05/nine-candidates-advance-third-round-additional-digital-signatures-pqc' },
  { date: '2026-10-27', kind: 'standard', title: 'NIST IR 8547 final', detail: 'The transition plan: quantum-vulnerable public-key algorithms deprecated after 2030, disallowed after 2035. FN-DSA (FIPS 206) and HQC are still in development.', url: 'https://csrc.nist.gov/news/2026/transition-to-pqc-standards-nist-ir-8547' },
];

// ---------------------------------------------------------------------------------------------
// The migration: milestones by category.

export type MigrationCategory = 'standards' | 'browsers' | 'servers' | 'messaging' | 'libraries' | 'government';

export const MIGRATION_CATEGORIES: { id: MigrationCategory; label: string }[] = [
  { id: 'standards', label: 'Standards' },
  { id: 'browsers', label: 'Browsers' },
  { id: 'servers', label: 'Servers and CDNs' },
  { id: 'messaging', label: 'Messaging' },
  { id: 'libraries', label: 'Libraries and OS' },
  { id: 'government', label: 'Government' },
];

export interface Milestone {
  date: string;
  category: MigrationCategory;
  title: string;
  detail: string;
  url: string;
}

export const MILESTONES: Milestone[] = [
  { date: '2016-07', category: 'browsers', title: 'Chrome tries CECPQ1', detail: 'Google’s first post-quantum experiment: a lattice key exchange alongside the classical one for a small share of Chrome connections.', url: 'https://security.googleblog.com/2016/07/experimenting-with-post-quantum.html' },
  { date: '2016-12-20', category: 'standards', title: 'NIST opens its competition', detail: 'The call for post-quantum proposals.', url: NIST_PQC },
  { date: '2022-04-08', category: 'libraries', title: 'OpenSSH 9.0: hybrid by default', detail: 'sntrup761x25519-sha512, NTRU Prime with X25519, becomes the default key exchange, to protect recorded sessions.', url: 'https://www.openssh.org/txt/release-9.0' },
  { date: '2022-05-04', category: 'government', title: 'US NSM-10: 2035 target', detail: 'National Security Memorandum 10 sets 2035 as the goal for moving US federal systems to quantum-resistant cryptography.', url: 'https://csrc.nist.gov/news/2026/transition-to-pqc-standards-nist-ir-8547' },
  { date: '2022-07-05', category: 'standards', title: 'NIST picks four algorithms', detail: 'Kyber; Dilithium, Falcon and SPHINCS+.', url: 'https://csrc.nist.gov/pubs/ir/8413/upd1/final' },
  { date: '2022-09', category: 'government', title: 'NSA CNSA 2.0', detail: 'The suite for US national security systems: ML-KEM-1024 and ML-DSA-87 (then Kyber and Dilithium), with deadlines per kind of equipment up to 2033.', url: 'https://media.defense.gov/2022/Sep/07/2003071834/-1/-1/0/CSA_CNSA_2.0_ALGORITHMS_.PDF' },
  { date: '2022-10', category: 'servers', title: 'Cloudflare: hybrid on by default', detail: 'Cloudflare turns on hybrid post-quantum key agreement for every site it serves, waiting for browsers to ask for it.', url: 'https://blog.cloudflare.com/post-quantum-for-all/' },
  { date: '2023-09', category: 'messaging', title: 'Signal PQXDH', detail: 'Signal adds Kyber to the X25519 handshake that starts every conversation.', url: 'https://signal.org/blog/pqxdh/' },
  { date: '2024-02', category: 'messaging', title: 'iMessage PQ3', detail: 'Apple announces post-quantum key establishment and periodic re-keying for iMessage, rolling out with iOS 17.4.', url: 'https://security.apple.com/blog/imessage-pq3/' },
  { date: '2024-04', category: 'browsers', title: 'Chrome 124: hybrid by default', detail: 'Hybrid X25519 with Kyber on by default in Chrome on desktop; Cloudflare saw post-quantum requests jump from about 2% to about 12% within a month.', url: 'https://blog.cloudflare.com/radar-2024-year-in-review/' },
  { date: '2024-08-13', category: 'standards', title: 'FIPS 203, 204, 205', detail: 'The first post-quantum standards are published.', url: NIST_PQC },
  { date: '2024-10', category: 'browsers', title: 'Firefox 132: ML-KEM hybrid on desktop', detail: 'Firefox turns on the hybrid mlkem768x25519 by default on desktop.', url: 'https://bugzilla.mozilla.org/show_bug.cgi?id=1919097' },
  { date: '2024-11', category: 'browsers', title: 'Chrome 131: X25519MLKEM768', detail: 'Chrome moves from the draft Kyber hybrid to the standard ML-KEM one, X25519MLKEM768, and turns it on for Android too.', url: 'https://security.googleblog.com/2024/09/a-new-path-for-kyber-on-web.html' },
  { date: '2024-11-12', category: 'government', title: 'NIST IR 8547 draft', detail: 'NIST proposes deprecating quantum-vulnerable algorithms after 2030 and disallowing them after 2035.', url: 'https://csrc.nist.gov/pubs/ir/8547/ipd' },
  { date: '2025-02', category: 'libraries', title: 'Go 1.24: X25519MLKEM768 by default', detail: 'Go’s TLS library offers the hybrid by default.', url: 'https://go.dev/doc/go1.24' },
  { date: '2025-03-11', category: 'standards', title: 'HQC selected as backup KEM', detail: 'A code-based alternative to ML-KEM.', url: 'https://www.nist.gov/news-events/news/2025/03/nist-selects-hqc-fifth-algorithm-post-quantum-encryption' },
  { date: '2025-03-18', category: 'libraries', title: 'Java 24: ML-KEM and ML-DSA', detail: 'JDK 24 adds both standards to the Java platform (JEPs 496 and 497).', url: 'https://openjdk.org/jeps/496' },
  { date: '2025-03-20', category: 'government', title: 'UK NCSC timelines', detail: 'Discovery and planning by 2028, highest-priority migration by 2031, everything by 2035.', url: 'https://www.ncsc.gov.uk/guidance/pqc-migration-timelines' },
  { date: '2025-04-08', category: 'libraries', title: 'OpenSSL 3.5', detail: 'Adds ML-KEM, ML-DSA and SLH-DSA to the library under most of the web’s servers.', url: 'https://openssl-library.org/post/2025-04-08-openssl-35-final-release/' },
  { date: '2025-04-09', category: 'libraries', title: 'OpenSSH 10.0: ML-KEM by default', detail: 'mlkem768x25519-sha256 becomes the default key agreement.', url: 'https://www.openssh.org/releasenotes.html' },
  { date: '2025-09', category: 'browsers', title: 'Apple iOS 26 and macOS 26', detail: 'TLS 1.3 with X25519MLKEM768 is on by default for apps using Apple’s URLSession and Network frameworks.', url: 'https://support.apple.com/en-gb/122756' },
  { date: '2025-10-02', category: 'messaging', title: 'Signal’s Triple Ratchet', detail: 'SPQR, a post-quantum ratchet, runs beside the Double Ratchet so ongoing conversations keep refreshing post-quantum keys.', url: 'https://signal.org/blog/spqr/' },
  { date: '2025-10-06', category: 'libraries', title: 'OpenSSH 10.1 warns', detail: 'The client warns when a connection negotiates a key agreement that is not post-quantum.', url: 'https://www.openssh.org/releasenotes.html' },
  { date: '2025-10-28', category: 'servers', title: 'Over half of human traffic', detail: 'Cloudflare reports that most human-initiated traffic it carries now uses post-quantum key agreement.', url: 'https://blog.cloudflare.com/pq-2025/' },
  { date: '2026-08', category: 'standards', title: 'RFC 10024: hybrid TLS key agreement', detail: 'The IETF publishes X25519MLKEM768 and its relatives for TLS 1.3 as a Proposed Standard.', url: 'https://www.rfc-editor.org/info/rfc10024' },
  { date: '2026-09-29', category: 'servers', title: 'Merkle Tree Certificates tested', detail: 'Cloudflare reports an experiment with Chrome serving Merkle Tree Certificates, an IETF draft for small post-quantum certificates, and aims for early 2027 for its own such CA.', url: 'https://blog.cloudflare.com/pq-ca-with-mtcs/' },
  { date: '2026-10-27', category: 'government', title: 'NIST IR 8547 final', detail: 'Deprecate after 2030, disallow after 2035; the most sensitive US federal systems must use post-quantum key establishment by the end of 2030 and signatures by the end of 2031 (Executive Order 14412, OMB M-26-15).', url: 'https://csrc.nist.gov/news/2026/transition-to-pqc-standards-nist-ir-8547' },
];

/** Milestones on or before a decimal year, newest first, in the chosen categories. */
export function milestonesUpTo(year: number, categories: readonly MigrationCategory[]): Milestone[] {
  return MILESTONES.filter((m) => categories.includes(m.category) && decimalYear(m.date) <= year).sort((a, b) => decimalYear(b.date) - decimalYear(a.date));
}

/** "2024-08-13" → 2024.61; "2024-08" → the middle of August; "2024" → the middle of the year. NaN if malformed. */
export function decimalYear(iso: string): number {
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(iso);
  if (!m) return NaN;
  const y = Number(m[1]);
  if (!m[2]) return y + 0.5;
  const month = Number(m[2]);
  if (month < 1 || month > 12) return NaN;
  const day = m[3] ? Number(m[3]) : 15;
  if (day < 1 || day > 31) return NaN;
  const start = Date.UTC(y, 0, 1);
  const end = Date.UTC(y + 1, 0, 1);
  return y + (Date.UTC(y, month - 1, day) - start) / (end - start);
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2024-08-13" → "13 August 2024", "2024-08" → "August 2024". */
export function formatDate(iso: string): string {
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(iso);
  if (!m) return '—';
  if (!m[2]) return m[1];
  const month = MONTHS[Number(m[2]) - 1];
  if (!month) return '—';
  return m[3] ? `${Number(m[3])} ${month} ${m[1]}` : `${month} ${m[1]}`;
}

// ---------------------------------------------------------------------------------------------
// Measured adoption: the share of traffic to Cloudflare using post-quantum key agreement.

export interface AdoptionPoint {
  date: string;
  percent: number;
  /** How the source words it: "about", "over" (a lower bound) or "under" (an upper bound). */
  bound: 'about' | 'over' | 'under';
  /** What exactly was measured, in the source's words. */
  measure: string;
  url: string;
}

/** Only figures a Cloudflare post states with a date; the measures differ slightly, as labelled. */
export const PQ_SHARE: AdoptionPoint[] = [
  { date: '2024-01', percent: 3, bound: 'under', measure: 'client support, “under 3% at the start of 2024”', url: 'https://blog.cloudflare.com/radar-origin-pq-key-transparency-aspa/' },
  { date: '2024-03-05', percent: 2, bound: 'about', measure: 'TLS 1.3 connections, “nearly two percent”', url: 'https://blog.cloudflare.com/pq-2024/' },
  { date: '2024-11-30', percent: 13, bound: 'about', measure: 'TLS 1.3 traffic, end of November 2024', url: 'https://blog.cloudflare.com/radar-2024-year-in-review/' },
  { date: '2025-01', percent: 29, bound: 'about', measure: 'human traffic, start of 2025', url: 'https://blog.cloudflare.com/radar-2025-year-in-review' },
  { date: '2025-10-28', percent: 50, bound: 'over', measure: 'human-initiated traffic, “over half”', url: 'https://blog.cloudflare.com/pq-2025/' },
  { date: '2025-12-02', percent: 52, bound: 'about', measure: 'human-generated web traffic, early December 2025', url: 'https://blog.cloudflare.com/radar-2025-year-in-review' },
  { date: '2026-02-27', percent: 60, bound: 'over', measure: 'client support, “over 60%”', url: 'https://blog.cloudflare.com/radar-origin-pq-key-transparency-aspa/' },
  { date: '2026-09-29', percent: 70, bound: 'about', measure: 'browser-generated traffic, “about 70%”', url: 'https://blog.cloudflare.com/post-quantum-visibility/' },
];

// ---------------------------------------------------------------------------------------------
// Deadlines still ahead (as of November 2026).

export interface Deadline {
  year: number;
  who: 'NIST' | 'NCSC' | 'NSA' | 'US federal';
  what: string;
  url: string;
}

const IR8547 = 'https://csrc.nist.gov/news/2026/transition-to-pqc-standards-nist-ir-8547';
const NCSC = 'https://www.ncsc.gov.uk/guidance/pqc-migration-timelines';
const CNSA = 'https://media.defense.gov/2022/Sep/07/2003071834/-1/-1/0/CSA_CNSA_2.0_ALGORITHMS_.PDF';

export const DEADLINES: Deadline[] = [
  { year: 2028, who: 'NCSC', what: 'discovery done and a migration plan built', url: NCSC },
  { year: 2030, who: 'NIST', what: 'RSA, Diffie–Hellman and elliptic curves deprecated', url: IR8547 },
  { year: 2030, who: 'US federal', what: 'high-impact systems use post-quantum key establishment (by 31 December)', url: IR8547 },
  { year: 2030, who: 'NSA', what: 'CNSA 2.0 only, for software and firmware signing and for networking equipment', url: CNSA },
  { year: 2031, who: 'NCSC', what: 'highest-priority migrations done', url: NCSC },
  { year: 2031, who: 'US federal', what: 'high-impact systems use post-quantum signatures (by 31 December)', url: IR8547 },
  { year: 2033, who: 'NSA', what: 'CNSA 2.0 only, for browsers, servers, cloud services and operating systems', url: CNSA },
  { year: 2035, who: 'NIST', what: 'quantum-vulnerable algorithms disallowed', url: IR8547 },
  { year: 2035, who: 'NCSC', what: 'migration complete for all systems', url: NCSC },
];

// ---------------------------------------------------------------------------------------------
// The handshake calculator.

export interface KeyExchangeOption {
  id: string;
  name: string;
  /** Client key share and server key share (or ciphertext), in bytes. */
  client: number;
  server: number;
  postQuantum: boolean;
  url: string;
}

/** Key shares as sent in TLS 1.3. The hybrid concatenates ML-KEM-768 and X25519 (RFC 10024). */
export const KEY_EXCHANGES: KeyExchangeOption[] = [
  { id: 'x25519', name: 'X25519', client: 32, server: 32, postQuantum: false, url: 'https://www.rfc-editor.org/rfc/rfc8446' },
  { id: 'x25519mlkem768', name: 'X25519MLKEM768 (hybrid)', client: 1184 + 32, server: 1088 + 32, postQuantum: true, url: 'https://www.rfc-editor.org/info/rfc10024' },
  { id: 'mlkem768', name: 'ML-KEM-768 alone', client: 1184, server: 1088, postQuantum: true, url: FIPS203 },
  { id: 'mlkem1024', name: 'ML-KEM-1024 alone', client: 1568, server: 1568, postQuantum: true, url: FIPS203 },
];

/** The signature schemes offered for certificates. */
export const CERT_SIGNATURES = ['ecdsa256', 'ed25519', 'rsa2048', 'mldsa44', 'mldsa65', 'fndsa512', 'slh128s'] as const;

export interface HandshakeConfig {
  keyExchange: string;
  /** The one signature scheme used throughout the chain (an assumption: real chains can mix). */
  signature: string;
  /** Certificates sent by the server: leaf plus intermediates (the root is not sent). */
  certificates: number;
  /** Signed certificate timestamps from Certificate Transparency logs, embedded in the leaf. */
  timestamps: number;
  /** Everything else in each certificate (names, dates, extensions), assumed, in bytes. */
  otherBytesPerCertificate: number;
}

export const DEFAULT_HANDSHAKE: HandshakeConfig = {
  keyExchange: 'x25519',
  signature: 'ecdsa256',
  certificates: 2,
  timestamps: 2,
  otherBytesPerCertificate: 500,
};

/** RFC 6928's initial congestion window of ten 1460-byte segments: what a server can send before waiting. */
export const INITIAL_WINDOW_BYTES = 14600;

export type HandshakePartKind = 'keyShare' | 'publicKey' | 'signature' | 'other';

interface HandshakePart {
  kind: HandshakePartKind;
  label: string;
  /** How many items of this kind. */
  count: number;
  each: number;
  bytes: number;
  /** Sent by the client (only the client key share) or the server. */
  from: 'client' | 'server';
}

export interface HandshakeBytes {
  parts: HandshakePart[];
  client: number;
  server: number;
  total: number;
  /** Bytes spent on authentication: public keys and signatures (not the other certificate fields). */
  authentication: number;
  /** Does the server's first flight fit in the initial congestion window? */
  fitsInitialWindow: boolean;
}

/**
 * Bytes of cryptography in a TLS 1.3 handshake, counting only what the scheme choices change plus a
 * stated allowance for the rest of each certificate. Signatures: one per certificate (each signed by
 * its issuer), one CertificateVerify by the leaf key, and one per embedded timestamp. Public keys: one
 * per certificate. Null for unknown schemes or counts outside 1–5 certificates and 0–5 timestamps.
 */
export function handshakeBytes(cfg: HandshakeConfig): HandshakeBytes | null {
  const kx = KEY_EXCHANGES.find((k) => k.id === cfg.keyExchange);
  const sig = algorithmById(cfg.signature);
  if (!kx || !sig || sig.role !== 'signature') return null;
  const { certificates, timestamps, otherBytesPerCertificate: other } = cfg;
  if (!Number.isInteger(certificates) || certificates < 1 || certificates > 5) return null;
  if (!Number.isInteger(timestamps) || timestamps < 0 || timestamps > 5) return null;
  if (!Number.isFinite(other) || other < 0) return null;
  const signatures = certificates + 1 + timestamps;
  const parts: HandshakePart[] = [
    { kind: 'keyShare', label: 'client key share', count: 1, each: kx.client, bytes: kx.client, from: 'client' },
    { kind: 'keyShare', label: 'server key share', count: 1, each: kx.server, bytes: kx.server, from: 'server' },
    { kind: 'publicKey', label: 'public keys in certificates', count: certificates, each: sig.publicKey, bytes: certificates * sig.publicKey, from: 'server' },
    { kind: 'signature', label: 'signatures', count: signatures, each: sig.output, bytes: signatures * sig.output, from: 'server' },
    { kind: 'other', label: 'other certificate fields (assumed)', count: certificates, each: other, bytes: certificates * other, from: 'server' },
  ];
  const client = kx.client;
  const server = parts.filter((p) => p.from === 'server').reduce((s, p) => s + p.bytes, 0);
  const authentication = parts[2].bytes + parts[3].bytes;
  return { parts, client, server, total: client + server, authentication, fitsInitialWindow: server <= INITIAL_WINDOW_BYTES };
}

// ---------------------------------------------------------------------------------------------
// Records: the largest public cryptanalytic computations, as bits of work.

export type RecordKind = 'factoring' | 'finite-field log' | 'curve log' | 'hash collision';

export interface RecordComputation {
  id: string;
  name: string;
  kind: RecordKind;
  year: number;
  /** The size of the problem, as the record is usually described. */
  size: string;
  /** The effort as reported. */
  effort: string;
  /** log₂ of the work, in the unit below. */
  workLog2: number;
  unit: string;
  /** How workLog2 was obtained. */
  basis: string;
  who: string;
  url: string;
}

/** log₂ of the clock cycles in `coreYears` of computing at `ghz`. Null for non-positive inputs. */
export function coreYearsToLog2Cycles(coreYears: number, ghz: number): number | null {
  if (!(coreYears > 0) || !(ghz > 0) || !Number.isFinite(coreYears) || !Number.isFinite(ghz)) return null;
  return Math.log2(coreYears) + Math.log2(SECONDS_PER_YEAR) + Math.log2(ghz * 1e9);
}

/** log₂ of the expected group operations for Pollard’s rho on a group of prime order about 2^bits: √(πn/4). */
export function pollardRhoLog2(orderBits: number): number | null {
  if (!Number.isFinite(orderBits) || orderBits <= 0) return null;
  return orderBits / 2 + Math.log2(Math.PI / 4) / 2;
}

function factoringRecord(name: string): { year: number; digits: number; bits: number; who: string } {
  const r = FACTORING_RECORDS.find((f) => f.name === name);
  if (!r) throw new Error(`Unknown factoring record ${name}`);
  return r;
}

function nfsRecord(id: string, name: string, kind: RecordKind, coreYears: number, ghz: number, effortNote: string, url: string, base = name): RecordComputation {
  const r = factoringRecord(base);
  return {
    id,
    name,
    kind,
    year: r.year,
    size: `${r.digits} digits (${r.bits} bits)`,
    effort: `about ${coreYears.toLocaleString('en-GB')} core-years ${effortNote}`,
    workLog2: coreYearsToLog2Cycles(coreYears, ghz) as number,
    unit: 'CPU clock cycles',
    basis: `core-years × seconds per year × ${ghz} GHz`,
    who: r.who,
    url,
  };
}

export const RECORDS: RecordComputation[] = [
  nfsRecord('rsa768', 'RSA-768', 'factoring', 2000, 2.2, 'on a 2.2 GHz processor', 'https://eprint.iacr.org/2010/006'),
  nfsRecord('rsa240', 'RSA-240', 'factoring', 900, 2.1, 'on a 2.1 GHz Xeon Gold 6130 (800 sieving, 100 linear algebra)', 'https://caramba.loria.fr/dlp240-rsa240.txt'),
  {
    ...nfsRecord('dlp240', 'DLP-240', 'finite-field log', 3100, 2.1, 'on a 2.1 GHz Xeon Gold 6130 (2,400 sieving, 700 linear algebra)', 'https://caramba.loria.fr/dlp240-rsa240.txt', 'RSA-240'),
    size: 'a 240-digit (795-bit) safe prime',
  },
  nfsRecord('rsa250', 'RSA-250', 'factoring', 2700, 2.1, 'on a 2.1 GHz Xeon Gold 6130', 'https://caramba.loria.fr/rsa250.txt'),
  {
    id: 'ecdl112',
    name: 'secp112r1 (112-bit)',
    kind: 'curve log',
    year: 2009,
    size: 'a 112-bit group on the standard curve secp112r1',
    effort: 'about 180 days on a cluster of 200 PlayStation 3 consoles',
    workLog2: pollardRhoLog2(112) as number,
    unit: 'group operations',
    basis: 'Pollard’s rho estimate √(πn/4) for a 112-bit n',
    who: 'Bos, Kaihara, Kleinjung, Lenstra and Montgomery',
    url: 'https://infoscience.epfl.ch/record/164550',
  },
  {
    id: 'ecdl117',
    name: '117.35-bit binary curve',
    kind: 'curve log',
    year: 2016,
    size: 'a 117.35-bit group on a curve over 𝔽₂¹²⁷',
    effort: 'about 200 days on 576 FPGAs',
    workLog2: pollardRhoLog2(117.35) as number,
    unit: 'group operations',
    basis: 'Pollard’s rho estimate √(πn/4) for a 117.35-bit n',
    who: 'Bernstein, Engels, Lange, Niederhagen, Paar, Schwabe and Zimmermann',
    url: 'https://eprint.iacr.org/2016/382',
  },
  {
    id: 'shattered',
    name: 'SHAttered (SHA-1)',
    kind: 'hash collision',
    year: 2017,
    size: 'two different PDFs with the same SHA-1 hash',
    effort: 'about 6,500 CPU-years and 110 GPU-years',
    workLog2: 63.1,
    unit: 'SHA-1 computations',
    basis: 'as reported by the authors',
    who: 'Stevens, Bursztein, Karpman, Albertini and Markov (CWI and Google)',
    url: 'https://shattered.io/',
  },
  {
    id: 'shambles',
    name: 'SHA-1 is a Shambles',
    kind: 'hash collision',
    year: 2020,
    size: 'a chosen-prefix collision: two chosen starts, one SHA-1 hash',
    effort: 'two months on 900 rented GPUs',
    workLog2: 63.4,
    unit: 'SHA-1 computations',
    basis: 'as reported by the authors',
    who: 'Leurent and Peyrin',
    url: 'https://sha-mbles.github.io/',
  },
];

/** Security levels in use today, with examples. */
export const SECURITY_LEVELS: { bits: number; examples: string }[] = [
  { bits: 112, examples: 'RSA-2048: deprecated after 2030' },
  { bits: 128, examples: 'AES-128, P-256, X25519, ML-KEM-512' },
  { bits: 192, examples: 'AES-192, ML-KEM-768, ML-DSA-65' },
  { bits: 256, examples: 'AES-256, ML-KEM-1024, ML-DSA-87' },
];

/** log₂ of the clock cycles in a budget of `cores` running for `years` at `ghz`. */
export function budgetLog2(cores: number, years: number, ghz = 3): number | null {
  if (!(cores > 0) || !(years > 0)) return null;
  return coreYearsToLog2Cycles(cores * years, ghz);
}

/** log₁₀ of the years `cores` at `ghz` need to do 2^bits clock cycles of work. */
export function log10YearsFor(bits: number, cores: number, ghz = 3): number | null {
  if (!Number.isFinite(bits) || !(cores > 0) || !(ghz > 0)) return null;
  return bits * Math.log10(2) - Math.log10(cores) - Math.log10(ghz * 1e9) - Math.log10(SECONDS_PER_YEAR);
}

// ---------------------------------------------------------------------------------------------
// The recap: what each lesson's attack needed.

/** What kind of mistake an attack exploited. */
export type MistakeKind = 'leak' | 'reuse' | 'size' | 'quantum';

export const MISTAKE_KINDS: { id: MistakeKind; label: string }[] = [
  { id: 'leak', label: 'structure shows through' },
  { id: 'reuse', label: 'something used twice' },
  { id: 'size', label: 'parameters too small' },
  { id: 'quantum', label: 'a future quantum computer' },
];

export interface LessonAttack {
  slug: string;
  demo: string;
  kind: MistakeKind;
  attack: string;
  mistake: string;
  fix: string;
}

export const LESSON_ATTACKS: LessonAttack[] = [
  { slug: 'secret-writing', kind: 'leak', demo: 'Count the Letters', attack: 'Letter counting and hill climbing read a substitution cipher', mistake: 'Each letter always becomes the same letter, so the counts survive', fix: 'Ciphers that hide statistics: modern block ciphers' },
  { slug: 'patterns-in-the-key', kind: 'reuse', demo: 'Finding the Length', attack: 'Kasiski and the index of coincidence find the key length, then each letter', mistake: 'A short key repeats', fix: 'Never repeat key material: a pad or a modern cipher' },
  { slug: 'the-perfect-cipher', kind: 'reuse', demo: 'The Two-Time Pad', attack: 'Guessed words pull two messages out of one pad', mistake: 'The pad was used twice', fix: 'Fresh key for every message; never reuse a pad or keystream' },
  { slug: 'block-ciphers', kind: 'size', demo: 'Why Not Fewer Rounds?', attack: 'Exhaustive key search on a 16-bit toy cipher', mistake: 'A key too short, or too few rounds', fix: 'AES with 128- or 256-bit keys and its full rounds' },
  { slug: 'modes-and-mistakes', kind: 'leak', demo: 'The Padding Oracle', attack: 'ECB shows the picture; a reused nonce leaks both messages; a padding oracle decrypts byte by byte', mistake: 'The wrong mode, a repeated nonce, an error message that leaks', fix: 'Authenticated encryption (AES-GCM, ChaCha20-Poly1305) with unique nonces' },
  { slug: 'fingerprints', kind: 'leak', demo: 'Extending a Hash', attack: 'Birthday collisions in short hashes; length extension forges a MAC', mistake: 'A truncated hash; SHA-256(secret ‖ message) used as a MAC', fix: 'Full-length hashes and HMAC' },
  { slug: 'agreeing-in-public', kind: 'size', demo: 'Weak Groups', attack: 'Pohlig–Hellman solves the discrete logarithm piece by piece', mistake: 'A group whose order has only small prime factors', fix: 'Safe primes or standard groups, at full size' },
  { slug: 'rsa', kind: 'leak', demo: 'Textbook Breaks', attack: 'Small exponents, a shared modulus, a shared prime and Wiener’s attack', mistake: 'Textbook RSA: no padding, reused or weak key material', fix: 'OAEP and PSS padding, independent keys, good randomness' },
  { slug: 'factoring', kind: 'size', demo: 'The Race', attack: 'Pollard’s methods and a quadratic sieve factor the modulus', mistake: 'A modulus too small, or primes of a special form', fix: 'RSA-2048 or more, until RSA is retired' },
  { slug: 'elliptic-curves', kind: 'reuse', demo: 'The Reused Nonce', attack: 'Two signatures with the same nonce give the private key', mistake: 'A repeated or predictable ECDSA nonce', fix: 'Deterministic nonces (RFC 6979) or Ed25519' },
  { slug: 'proving-without-revealing', kind: 'reuse', demo: 'Schnorr’s Protocol', attack: 'Two answers with the same randomness reveal the secret', mistake: 'The prover reused her random commitment', fix: 'Fresh randomness every run' },
  { slug: 'the-quantum-threat', kind: 'quantum', demo: 'Find the Period', attack: 'Shor’s period finding would factor and solve discrete logarithms', mistake: 'Relying on factoring or discrete logarithms against a future quantum computer', fix: 'Post-quantum key exchange now; signatures before such a machine exists' },
  { slug: 'lattices', kind: 'size', demo: 'Breaking Small Lattices', attack: 'LLL finds the short vector hiding a small learning-with-errors secret', mistake: 'A lattice dimension far too small', fix: 'Standard parameters such as ML-KEM-768' },
];
