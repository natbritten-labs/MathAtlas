import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FromCurveToClock } from '@/components/Cryptography/Elliptic/FromCurveToClock';
import { AgreeAndSign } from '@/components/Cryptography/Elliptic/AgreeAndSign';
import { TheReusedNonce } from '@/components/Cryptography/Elliptic/TheReusedNonce';

export const metadata: Metadata = {
  title: 'Elliptic-Curve Cryptography | Cryptography | MathAtlas',
  description:
    'Points on a curve over a finite field form a group with short keys and hard discrete logarithms. Add points modulo p, watch multiples cycle like a clock, agree a key with ECDH, sign with ECDSA on P-256 and secp256k1, and recover a private key from a reused nonce.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function EllipticCurvesPage() {
  return (
    <CryptographyPageLayout slug="elliptic-curves">
      <PageHeader title="Elliptic-Curve Cryptography" theme="emerald">
        <p>
          The points of an elliptic curve can be added like numbers, and over a finite field they form a group where the discrete logarithm
          problem is much harder than for numbers modulo a prime. That is why a 256-bit elliptic-curve key protects as much as a 3072-bit
          RSA key, and why most secure connections and every Bitcoin signature now use curves.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="From Curve to Clock"
          theme="emerald"
          description={
            <p>
              Tap two dots to add points modulo p and watch the line wrap round the grid; then press Play on The clock to see P, 2P, 3P, …
              jump about and return to the start. In Find k, race Alice’s double-and-add against Eve’s search for the secret multiplier.
            </p>
          }
        />
        <FromCurveToClock />
        <DeepDive title="Hasse’s bound, counting points, and choosing a curve" accentColor="emerald">
          <p>
            <strong>The same rule, modulo p.</strong> Over the real numbers, P + Q is found by drawing the line through P and Q, taking the
            third point where it meets the curve and reflecting it. The coordinates of the result are given by formulas: with slope λ = (y
            <sub>Q</sub> − y<sub>P</sub>)/(x<sub>Q</sub> − x<sub>P</sub>), the sum has x = λ² − x<sub>P</sub> − x<sub>Q</sub> and y = λ(x
            <sub>P</sub> − x) − y<sub>P</sub>. Those formulas make sense with any numbers that can be added, multiplied and divided, so
            they work modulo a prime p, where dividing means multiplying by an inverse. The rule is still associative, O is still the
            identity and −(x, y) = (x, p − y), so the points form a group. The picture over the real numbers, and the rational points where
            the theory began, are in{' '}
            <Link href="/birch-swinnerton-dyer/chords-and-tangents" className={LINK}>
              Birch and Swinnerton-Dyer: chords and tangents
            </Link>
            .
          </p>
          <p>
            <strong>How many points.</strong> Roughly half the numbers modulo p are squares, and each square gives two values of y, so a
            curve has about p points. Helmut Hasse proved that the number of points #E(𝔽<sub>p</sub>) always lies within 2√p of p + 1.
            Cryptography needs the exact number, because the order of the base point must be a large prime. René Schoof gave the first
            algorithm, in 1985, that counts points in time polynomial in the number of digits of p, which made choosing random curves
            practical. Try y² = x³ + 7 with a prime p that leaves remainder 2 on division by 3: the count is always exactly p + 1, because
            every number then has exactly one cube root.
          </p>
          <p>
            <strong>Why curves.</strong> Neal Koblitz and Victor Miller independently proposed elliptic-curve cryptography in 1985.
            Discrete logarithms modulo a prime fall to index calculus, a family of sieve methods that use the fact that numbers factor into
            small primes. Points on a well-chosen curve have no such notion of “small”, and no method better than the generic √n attacks
            (baby-step giant-step, Pollard’s rho) is known for them. That is why a 256-bit curve gives about 2<sup>128</sup> security.
          </p>
          <p>
            <strong>Which curves.</strong> NIST published P-256 among its recommended curves in 2000; secp256k1 comes from the SEC 2
            standard and was picked for Bitcoin. Daniel Bernstein’s Curve25519 (2006) was designed so that simple, constant-time code is
            also correct code, with no special cases an attacker can trigger. Some curves are weak by structure: the MOV attack carries the
            discrete logarithm on certain curves, including the p + 1 curves above, into an ordinary finite field where index calculus
            works, and curves with exactly p points can be broken by Smart’s attack. Standard curves are chosen to avoid these.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Agree and Sign"
          theme="emerald"
          description={
            <p>
              Step Alice and Bob through a key agreement on the toy curve and on P-256, then sign a message of your own and change one
              character of Bob’s copy to see the check fail. Key sizes compares equal-security keys and times both kinds in your browser.
            </p>
          }
        />
        <AgreeAndSign />
        <DeepDive title="ECDH, ECDSA and where they are used" accentColor="emerald">
          <p>
            <strong>Key agreement.</strong> Elliptic-curve Diffie–Hellman is the protocol of{' '}
            <Link href="/cryptography/agreeing-in-public" className={LINK}>
              Agreeing in Public
            </Link>{' '}
            with “raise g to the power a” replaced by “add G to itself a times”. Alice’s a·B and Bob’s b·A are both (ab)·G. As there, it
            says nothing about who is on the other end, so in practice the public points are signed. TLS 1.3 connections agree their keys
            this way, usually on X25519 or P-256, and increasingly combined with a post-quantum scheme.
          </p>
          <p>
            <strong>Why the signature works.</strong> Alice’s signature is r = x(k·G) mod n and s = k<sup>−1</sup>(e + r·d) mod n, where e
            is the hash and d her private key. Bob computes u<sub>1</sub> = e·s<sup>−1</sup> and u<sub>2</sub> = r·s<sup>−1</sup>, so u
            <sub>1</sub>·G + u<sub>2</sub>·Q = s<sup>−1</sup>(e + r·d)·G = k·G, whose x-coordinate is r. Only someone who knows d can make
            s fit; anyone with Q can check it. Changing one character changes the hash, so e changes and the check fails.
          </p>
          <p>
            <strong>Standards and use.</strong> ECDSA was standardised in ANSI X9.62 in 1999 and in FIPS 186. It signs in TLS 1.3, in SSH,
            and in Bitcoin and Ethereum, both on secp256k1; Bitcoin has also accepted Schnorr signatures since the Taproot upgrade of 2021.
            EdDSA, and its best-known form Ed25519 (Bernstein and others, 2011), derives its nonce from the key and the message by design,
            for the reason the next demo makes painfully clear.
          </p>
          <p>
            <strong>Short keys.</strong> NIST SP 800-57 rates a 256-bit curve, a 3072-bit RSA modulus and a 128-bit symmetric key as about
            equally strong. Doubling the security level doubles the curve size but multiplies the RSA size by five. A large quantum computer
            would break curves as well as RSA, by Shor’s algorithm (see also{' '}
            <Link href="/quantum/shors" className={LINK}>
              Quantum Computing: Shor’s algorithm
            </Link>
            ), which is why{' '}
            <Link href="/cryptography/the-quantum-threat" className={LINK}>
              The Quantum Threat
            </Link>{' '}
            and{' '}
            <Link href="/cryptography/lattices" className={LINK}>
              Lattices
            </Link>{' '}
            follow.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Reused Nonce"
          theme="emerald"
          description={
            <p>
              Alice has signed two messages with the same nonce. Press Step to follow Eve from the repeated r to the nonce, the private key,
              and a signature of her own that verifies as Alice’s; then try the Biased nonces tab.
            </p>
          }
        />
        <TheReusedNonce />
        <DeepDive title="The PlayStation 3, Android wallets, and deterministic nonces" accentColor="emerald">
          <p>
            <strong>The algebra.</strong> Two signatures with the same k satisfy s<sub>1</sub>k = h<sub>1</sub> + r·d and s<sub>2</sub>k =
            h<sub>2</sub> + r·d modulo n. Subtracting gives k = (h<sub>1</sub> − h<sub>2</sub>)/(s<sub>1</sub> − s<sub>2</sub>), and then
            d = (s<sub>1</sub>k − h<sub>1</sub>)/r. The size of the curve is irrelevant: the attack costs two divisions modulo n on
            secp256k1 just as on the toy curve. Leaking a single nonce is as bad, since d = (s·k − h)/r.
          </p>
          <p>
            <strong>In the wild.</strong> In 2010 a group of researchers showed that Sony had used the same nonce for every signature on the
            PlayStation 3, which exposed the signing key that was meant to stop anyone else’s code from running on the console. In 2013 a
            flaw in some Android random number generators led to repeated nonces and stolen bitcoins: the reuse is visible on the public
            blockchain, where anyone can spot two signatures with the same r.
          </p>
          <p>
            <strong>The fix.</strong> RFC 6979 (Thomas Pornin, 2013) computes the nonce from the private key and the message hash with
            HMAC, so it never repeats for different messages and needs no random number generator at the moment of signing. This page’s
            signer uses it by default, checked against the RFC’s own test vectors.
          </p>
          <p>
            <strong>Small biases.</strong> A nonce need not repeat to leak. If a few of its top bits are always zero, each signature gives a
            little information about d, and lattice methods can combine many such signatures into the key; work along these lines goes back
            to Howgrave-Graham and Smart in 2001 and Nguyen and Shparlinski in 2002. The same idea has broken implementations whose timing
            revealed the length of the nonce. See also{' '}
            <Link href="/cryptography/lattices" className={LINK}>
              Lattices
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>The chord-and-tangent rule works modulo p, and the curve’s points form a finite group of about p elements.</li>
          <li>Computing k·P takes a few hundred steps for a 256-bit k; finding k from k·P takes about 2<sup>128</sup>.</li>
          <li>ECDH agrees a key and ECDSA signs with keys far shorter than RSA’s at the same security.</li>
          <li>An ECDSA nonce must never repeat or be predictable: one reused nonce gives away the private key.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
