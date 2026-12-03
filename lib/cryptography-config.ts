/**
 * Cryptography Module Configuration
 * Defines the structure and navigation for the Cryptography pages
 *
 * Making and breaking codes, with every cipher running live and every attack actually breaking
 * something: classical ciphers and the statistics that break them, the one-time pad, AES, modes of
 * operation and their failures, hashing, Diffie–Hellman, RSA, factoring, elliptic curves,
 * zero-knowledge proofs, the quantum threat, lattices and the move to post-quantum standards.
 */

interface CryptographyPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const CRYPTOGRAPHY_PAGES: CryptographyPageInfo[] = [
  {
    slug: 'secret-writing',
    title: 'Secret Writing',
    shortTitle: 'Secret Writing',
    description:
      'Shift the alphabet, then scramble it. Break a substitution cipher by counting letters, and watch a solver climb towards the message one swap at a time',
    demoCount: 3,
  },
  {
    slug: 'patterns-in-the-key',
    title: 'Patterns in the Key',
    shortTitle: 'Vigenère',
    description:
      'A repeating key hides the letter counts, but not for long. Find the key length from repeated fragments and the index of coincidence, then read the key off one letter at a time',
    demoCount: 3,
  },
  {
    slug: 'the-perfect-cipher',
    title: 'The Perfect Cipher',
    shortTitle: 'One-Time Pad',
    description:
      'A random key as long as the message makes every plaintext equally likely: Shannon proved it. Use the pad twice and both messages fall out of guessed words',
    demoCount: 3,
  },
  {
    slug: 'block-ciphers',
    title: 'Block Ciphers',
    shortTitle: 'AES',
    description:
      'Substitute, shift, mix and add the key, ten times over. Step through AES round by round on real test vectors and watch one flipped bit spread through the whole block',
    demoCount: 3,
  },
  {
    slug: 'modes-and-mistakes',
    title: 'Modes and Mistakes',
    shortTitle: 'Modes',
    description:
      'A good block cipher used badly leaks. See an image survive ECB encryption, chain blocks with CBC and CTR, and break a reused nonce and a padding oracle byte by byte',
    demoCount: 3,
  },
  {
    slug: 'fingerprints',
    title: 'Fingerprints',
    shortTitle: 'Hashing',
    description:
      'A hash turns any message into a short fingerprint. Compute SHA-256 round by round, find collisions in shortened hashes by the birthday bound, and extend a hash without knowing the secret',
    demoCount: 3,
  },
  {
    slug: 'agreeing-in-public',
    title: 'Agreeing in Public',
    shortTitle: 'Diffie–Hellman',
    description:
      'Two people agree a secret while everyone listens. Mix colours and powers modulo a prime, then break the discrete logarithm in weak groups by baby steps, giant steps and Pohlig–Hellman',
    demoCount: 3,
  },
  {
    slug: 'rsa',
    title: 'RSA',
    shortTitle: 'RSA',
    description:
      'Multiplying two primes is easy and undoing it seems hard. Make keys, encrypt and sign, then break textbook RSA with a small exponent, a shared modulus and Wiener’s continued fractions',
    demoCount: 3,
  },
  {
    slug: 'factoring',
    title: 'Factoring',
    shortTitle: 'Factoring',
    description:
      'RSA is only as strong as factoring is hard. Race trial division, Pollard’s rho and p − 1 methods and a quadratic sieve, and follow the records up to 250 digits',
    demoCount: 3,
  },
  {
    slug: 'elliptic-curves',
    title: 'Elliptic-Curve Cryptography',
    shortTitle: 'Elliptic Curves',
    description:
      'Points on a curve over a finite field form a group with shorter keys. Add points modulo p, agree a key, sign a message, and recover a private key from a reused nonce',
    demoCount: 3,
  },
  {
    slug: 'proving-without-revealing',
    title: 'Proving Without Revealing',
    shortTitle: 'Zero Knowledge',
    description:
      'Convince someone you know a secret without giving any of it away. Commit to values, prove a map is three-coloured round by round, and try to cheat Schnorr’s protocol',
    demoCount: 3,
  },
  {
    slug: 'the-quantum-threat',
    title: 'The Quantum Threat',
    shortTitle: 'Quantum Threat',
    description:
      'Shor’s algorithm would break RSA and elliptic curves; Grover’s only halves key lengths. Find a period the way Shor does, follow the falling estimates of qubits needed, and see why old traffic is at risk',
    demoCount: 3,
  },
  {
    slug: 'lattices',
    title: 'Lattices',
    shortTitle: 'Lattices',
    description:
      'Hiding a secret in noisy linear equations gives cryptography that quantum computers are not known to break. Encrypt with learning with errors, run a toy ML-KEM, and break small instances with LLL',
    demoCount: 3,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description:
      'The post-quantum standards, how far the move to them has got, and the factoring and discrete-logarithm records, as of November 2026',
    demoCount: 3,
  },
];

export function getCryptographyPageInfo(slug: string): CryptographyPageInfo | undefined {
  return CRYPTOGRAPHY_PAGES.find((page) => page.slug === slug);
}

export function getNextCryptographyPage(currentSlug: string): CryptographyPageInfo | undefined {
  const currentIndex = CRYPTOGRAPHY_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex === -1 || currentIndex === CRYPTOGRAPHY_PAGES.length - 1) return undefined;
  return CRYPTOGRAPHY_PAGES[currentIndex + 1];
}

export function getPreviousCryptographyPage(currentSlug: string): CryptographyPageInfo | undefined {
  const currentIndex = CRYPTOGRAPHY_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex <= 0) return undefined;
  return CRYPTOGRAPHY_PAGES[currentIndex - 1];
}

export function getTotalCryptographyDemos(): number {
  return CRYPTOGRAPHY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
