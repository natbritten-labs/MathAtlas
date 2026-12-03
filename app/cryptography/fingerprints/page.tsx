import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { InsideSha256 } from '@/components/Cryptography/Hashing/InsideSha256';
import { TheBirthdayBound } from '@/components/Cryptography/Hashing/TheBirthdayBound';
import { ExtendingAHash } from '@/components/Cryptography/Hashing/ExtendingAHash';

export const metadata: Metadata = {
  title: 'Fingerprints | Cryptography | MathAtlas',
  description:
    'Hash your own text with SHA-256 and step through its 64 rounds, find collisions in shortened hashes by the birthday bound, build a fair and a fraudulent contract with the same fingerprint, and forge a MAC by length extension.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function FingerprintsPage() {
  return (
    <CryptographyPageLayout slug="fingerprints">
      <PageHeader title="Fingerprints" theme="emerald">
        <p>
          A hash function turns any message, a word or a whole film, into a short fingerprint, so that changing one bit changes the
          fingerprint completely and nobody can find two messages with the same one. Hashes hold together passwords, software downloads,
          digital signatures and blockchains.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Inside SHA-256"
          theme="emerald"
          description={
            <p>
              Type a message and press Flip one bit of the message: about half of the 256 digest bits change. Then step through the padding,
              the message schedule and the 64 rounds that produce the digest.
            </p>
          }
        />
        <InsideSha256 />
        <DeepDive title="What a hash must resist, and how SHA-256 is built" accentColor="emerald">
          <p>
            <strong>Three kinds of resistance.</strong> A cryptographic hash H should be <em>preimage resistant</em> (given a digest y,
            finding any message m with H(m) = y is infeasible), <em>second-preimage resistant</em> (given m, finding a different m′ with
            H(m′) = H(m) is infeasible) and <em>collision resistant</em> (finding any two different messages with the same digest is
            infeasible). For an ideal n-bit hash the best generic attacks cost about 2<sup>n</sup>, 2<sup>n</sup> and 2<sup>n/2</sup>{' '}
            evaluations: for SHA-256, 2<sup>256</sup>, 2<sup>256</sup> and 2<sup>128</sup>. The last is only half the bits because of the
            birthday bound in the next demo. Collisions must exist, since infinitely many messages share 2<sup>256</sup> digests; the claim
            is only that nobody can find one.
          </p>
          <p>
            <strong>Merkle–Damgård.</strong> SHA-256 pads the message to a whole number of 64-byte blocks (a 1 bit, zeros, then the length
            in bits) and feeds the blocks one at a time through a compression function f that maps a 256-bit state and a 512-bit block to a
            new 256-bit state, starting from a fixed initial value. Ralph Merkle and Ivan Damgård showed independently, both in 1989, that if
            f is collision resistant then so is the whole hash, provided the length is included in the padding. Inside f, the block is
            expanded into 64 schedule words W<sub>0</sub>…W<sub>63</sub>, and 64 rounds each compute two new words from the eight working
            variables using additions mod 2<sup>32</sup>, rotations and the bitwise functions Ch, Maj, Σ<sub>0</sub> and Σ<sub>1</sub>;
            the round constants are the first 32 bits of the fractional parts of the cube roots of the first 64 primes. The output of the
            rounds is added to the incoming state, which makes f hard to run backwards.
          </p>
          <p>
            <strong>The SHA-2 family</strong> (SHA-224, SHA-256, SHA-384, SHA-512 and truncated variants) was designed by the NSA and
            published by NIST in 2001. Its predecessors have fallen. In 2005 Xiaoyun Wang and Hongbo Yu published practical collisions in
            MD5, and in 2017 Marc Stevens and colleagues at CWI Amsterdam and Google announced SHAttered, the first collision in
            SHA-1: two different PDF files with the same SHA-1 digest. No collision in SHA-256 is known.
          </p>
          <p>
            <strong>SHA-3.</strong> NIST standardised SHA-3 in 2015, based on Keccak. It is built differently, as a sponge: the message is
            absorbed into a large state and the digest squeezed out of part of it, so the digest is never the whole internal state. That
            makes it immune to the length-extension attack of the third demo. See also{' '}
            <Link href="/p-versus-np/cryptography" className={LINK}>
              P versus NP: Cryptography
            </Link>{' '}
            for why one-way functions need P ≠ NP.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Birthday Bound"
          theme="emerald"
          description={
            <p>
              Watch people enter a room until two share a birthday, then run the same search on shortened SHA-256 fingerprints and compare it
              with hitting one given fingerprint. In the last view, find a fair and a fraudulent contract with the same fingerprint.
            </p>
          }
        />
        <TheBirthdayBound />
        <DeepDive title="Why collisions cost only half the bits" accentColor="emerald">
          <p>
            <strong>The birthday paradox.</strong> Among k values drawn at random from N, the chance that all are different is (1 − 1/N)(1 −
            2/N)⋯(1 − (k − 1)/N) ≈ e<sup>−k(k−1)/2N</sup>, because there are k(k − 1)/2 pairs and each matches with chance 1/N. Setting this
            to one half gives k ≈ √(2N ln 2) ≈ 1.18 √N: for N = 365 that is 22.5, and indeed 23 people give a 50.7% chance of a shared
            birthday. The expected number of draws until the first repeat is about √(πN/2) ≈ 1.25 √N. For an n-bit hash, N = 2
            <sup>n</sup>, so a collision takes about 2<sup>n/2</sup> hashes, while hitting one particular digest takes about 2
            <sup>n</sup>: each try is a fresh 1-in-N chance, and earlier tries do not help.
          </p>
          <p>
            <strong>Yuval’s attack.</strong> Gideon Yuval pointed out in 1979, in a paper titled “How to swindle Rabin”, that the birthday
            bound turns into fraud against signatures. Signatures sign the hash of a document, so if Eve prepares about 2<sup>n/2</sup>{' '}
            harmless variants of a fair document (a comma here, a synonym there) and as many of a fraudulent one, some pair will share a
            hash; Alice signs the fair one and the signature is valid for the other. This is why a hash used for signatures needs twice as
            many bits as the security level wanted: 256 bits for 128-bit security.
          </p>
          <p>
            <strong>Searching without the memory.</strong> The demo stores every fingerprint it has seen, which at 2<sup>64</sup> hashes
            would need an impossible amount of memory. Paul van Oorschot and Michael Wiener described, in work from the 1990s, how to find
            collisions with very little memory and spread the search over many machines, using “distinguished points” along chains of
            repeated hashing; the cost stays about 2<sup>n/2</sup>.
          </p>
          <p>
            <strong>Collisions in practice.</strong> In 2008 researchers used an MD5 collision to create a rogue certificate authority
            certificate. Collisions are not only theoretical: once they become feasible, anything that signs hashes is in danger. See also{' '}
            <Link href="/cryptography/rsa" className={LINK}>
              RSA
            </Link>{' '}
            for hash-then-sign signatures.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Extending a Hash"
          theme="emerald"
          description={
            <p>
              Eve sees one signed request and wants to append &ldquo;&amp;amount=1000000&rdquo;. Slide her guess at the secret&rsquo;s length
              and send the forgery, or press Play to try every length; then switch the server to HMAC and try again.
            </p>
          }
        />
        <ExtendingAHash />
        <DeepDive title="Length extension, and why HMAC exists" accentColor="emerald">
          <p>
            <strong>The digest is the whole state.</strong> In a Merkle–Damgård hash the digest is exactly the internal state after the last
            block. Anyone who knows SHA-256(secret ‖ m) and the length of secret ‖ m can therefore work out the padding p the hash appended,
            load the digest back in as the state, and keep hashing: the result is SHA-256(secret ‖ m ‖ p ‖ x) for any extension x they
            like, without ever knowing the secret. The forged message must contain the glue p, which is why the attack needs a format that
            tolerates odd bytes, such as a query string where the last value of a repeated field wins.
          </p>
          <p>
            <strong>It happened.</strong> Web APIs that authenticated requests with a hash of a secret followed by the parameters were
            vulnerable; a 2009 attack on Flickr’s API signatures by Thai Duong and Juliano Rizzo is the best-known example.
          </p>
          <p>
            <strong>HMAC.</strong> Mihir Bellare, Ran Canetti and Hugo Krawczyk introduced HMAC in 1996, and it was published as RFC 2104 in
            1997: HMAC(K, m) = H((K ⊕ opad) ‖ H((K ⊕ ipad) ‖ m)), with two fixed padding constants. The outer hash hides the inner
            state, so continuing from the tag computes nothing useful, and HMAC comes with a proof that it is a secure MAC as long as the
            compression function behaves like a pseudorandom function. A MAC is also the fix for the malleability in{' '}
            <Link href="/cryptography/modes-and-mistakes" className={LINK}>
              Modes and Mistakes
            </Link>
            .
          </p>
          <p>
            <strong>Other fixes.</strong> SHA-3 is a sponge whose output is only part of its state, and truncated hashes such as SHA-512/256
            publish only half of the 512-bit state, so neither can be extended this way. The lesson holds generally: a hash function is not a
            MAC, and gluing a key onto a hash is not a safe way to make one.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>One changed input bit changes about half of a good hash’s output bits, in no visible pattern.</li>
          <li>Collisions in an n-bit hash cost about 2<sup>n/2</sup> tries, not 2<sup>n</sup>: the birthday bound.</li>
          <li>Signing a hash means a collision is a forgery, so signature hashes need 256 bits for 128-bit security.</li>
          <li>SHA-256(secret ‖ message) can be extended without the secret; use HMAC for message authentication.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
