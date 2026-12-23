import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MakeAKeyPair } from '@/components/Cryptography/RSA/MakeAKeyPair';
import { SignAndVerify } from '@/components/Cryptography/RSA/SignAndVerify';
import { TextbookBreaks } from '@/components/Cryptography/RSA/TextbookBreaks';

export const metadata: Metadata = {
  title: 'RSA | Cryptography | MathAtlas',
  description:
    'Multiplying two primes is easy and undoing it seems hard. Build an RSA key step by step, encrypt and sign, then break textbook RSA with a small exponent, a broadcast, a shared modulus, Wiener’s continued fractions and shared primes.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function RsaPage() {
  return (
    <CryptographyPageLayout slug="rsa">
      <PageHeader title="RSA" theme="emerald">
        <p>
          Pick two large primes and multiply them: anyone can use the product to lock a message, but only someone who knows the primes can unlock it. RSA,
          published in 1977, made public-key encryption and digital signatures practical, and its security rests on how hard it is to factor the product.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Make a Key Pair"
          theme="emerald"
          description={
            <p>
              Press Play to watch a key being built card by card, from two primes to d, then type a message and see it encrypted and decrypted. Change the size up
              to 2048 bits, or pick e = 3 and see some primes refused.
            </p>
          }
        />
        <MakeAKeyPair />
        <DeepDive title="Why decryption undoes encryption, who found it, and what factoring has to do with it" accentColor="emerald">
          <p>
            <strong>History.</strong> Ron Rivest, Adi Shamir and Leonard Adleman, at MIT, devised the system in 1977; it was published in Communications of the ACM
            in 1978, answering the challenge Diffie and Hellman had set in 1976 of finding a practical public-key encryption scheme. At GCHQ, Clifford Cocks had
            found an equivalent scheme in 1973, but it stayed secret until it was declassified in 1997.
          </p>
          <p>
            <strong>Why it works.</strong> d is chosen so that ed = 1 + kλ(n) for some whole number k. For any m coprime to p, Fermat&rsquo;s little theorem says
            m<sup>p−1</sup> ≡ 1 (mod p), and p − 1 divides λ(n), so m<sup>ed</sup> = m · (m<sup>λ(n)</sup>)<sup>k</sup> ≡ m (mod p). That also holds when p divides
            m, since both sides are then 0. The same argument works modulo q, and a number that is congruent to m modulo both p and q is congruent to m modulo n = pq.
            So (m<sup>e</sup>)<sup>d</sup> ≡ m (mod n) for every m. The original paper used φ(n) and Euler&rsquo;s theorem; λ(n) is the smallest exponent that works
            and gives a smaller d.
          </p>
          <p>
            <strong>Speed.</strong> Square-and-multiply computes m<sup>e</sup> with about log<sub>2</sub>e squarings, which is why almost every key uses e = 65537 =
            2<sup>16</sup> + 1: seventeen multiplications. d is as large as n, so decryption is slower; the owner, who knows p and q, computes c<sup>d</sup> modulo p
            and modulo q with exponents half the size and joins the results by the Chinese remainder theorem, about four times faster. Finding d needs the extended
            Euclidean algorithm: see also{' '}
            <Link href="/number-theory/euclidean" className={LINK}>
              Number Theory: the Euclidean algorithm
            </Link>
            .
          </p>
          <p>
            <strong>RSA and factoring.</strong> Anyone who can factor n can compute λ(n) and then d, so factoring breaks RSA. Knowing d also lets one factor n
            efficiently. What is not known is whether computing m from m<sup>e</sup> mod n, the &ldquo;RSA problem&rdquo;, needs factoring at all; there might be a
            shortcut that never finds p and q. None has been found. How hard factoring is, and how the records have grown, is the subject of{' '}
            <Link href="/cryptography/factoring" className={LINK}>
              Factoring
            </Link>
            ; a quantum computer running Shor&rsquo;s algorithm would factor efficiently (see also{' '}
            <Link href="/quantum/shors" className={LINK}>
              Quantum Computing: Shor&rsquo;s algorithm
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Sign and Verify"
          theme="emerald"
          description={
            <p>
              Change one character of the message, or flip one bit of the signature, and watch verification fail. Then let Eve try to forge, first on textbook
              signatures and then on hash-then-sign.
            </p>
          }
        />
        <SignAndVerify />
        <DeepDive title="Signatures, hashing, padding and certificates" accentColor="emerald">
          <p>
            <strong>Encryption run backwards.</strong> In RSA, signing is applying the private exponent and verifying is applying the public one, because
            (m<sup>d</sup>)<sup>e</sup> ≡ m just as (m<sup>e</sup>)<sup>d</sup> ≡ m. That symmetry is special to RSA: in general signature schemes and encryption
            schemes are separate things, and elliptic-curve signatures, for example, are not a decryption of anything.
          </p>
          <p>
            <strong>Why hash first.</strong> Textbook signatures inherit RSA&rsquo;s algebra: any s is a valid signature of s<sup>e</sup> mod n, and the signatures of
            m<sub>1</sub> and m<sub>2</sub> multiply to a signature of m<sub>1</sub>m<sub>2</sub>. Signing a hash of the message breaks the algebra, and lets a
            message of any length be signed in one operation. A bare hash is still not enough in theory, so real schemes put the hash inside a padding that fills the
            width of n: PKCS#1 v1.5, which is old but still common, and PSS, Bellare and Rogaway&rsquo;s probabilistic signature scheme (1996), which comes with a
            security proof.
          </p>
          <p>
            <strong>Certificates.</strong> A signature proves that the holder of a private key signed, but who holds the key? A certificate is a statement such as
            &ldquo;this public key belongs to example.com&rdquo;, signed by a certificate authority, whose own key is vouched for by another signature, up to a
            root key that browsers and operating systems ship with. Every TLS connection checks such a chain of signatures.
          </p>
          <p>
            <strong>Padding for encryption, too.</strong> Bleichenbacher (1998) showed a padding oracle attack on RSA encryption with PKCS#1 v1.5 padding: a server
            that merely says whether a decrypted message was correctly padded lets an attacker decrypt, one question at a time. The same idea against block ciphers is
            in{' '}
            <Link href="/cryptography/modes-and-mistakes" className={LINK}>
              Modes and Mistakes
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Textbook Breaks"
          theme="emerald"
          description={
            <p>
              Choose an attack and press Play: each starts from what Eve sees and ends with what she recovered beside the truth. Type a longer message or turn on
              padding to watch the first two fail.
            </p>
          }
        />
        <TextbookBreaks />
        <DeepDive title="Twenty years of attacks, and why none of them factors n" accentColor="emerald">
          <p>
            <strong>Misuse, not factoring.</strong> None of these attacks factors a well-made modulus. Each exploits how RSA was used: no padding, the same message to
            several people, a modulus shared between keys, a private exponent chosen too small, or primes from a bad random generator. Dan Boneh&rsquo;s survey
            &ldquo;Twenty Years of Attacks on the RSA Cryptosystem&rdquo; (Notices of the AMS, 1999) collects them.
          </p>
          <p>
            <strong>Small exponents and broadcasts.</strong> With e = 3 and no padding, a message whose cube is below n is just the cube root of the ciphertext.
            Håstad (1980s) showed that sending one message to e recipients is enough even when m<sup>e</sup> is larger than each modulus: the Chinese remainder
            theorem gives m<sup>e</sup> modulo the product, where it no longer wraps; his results also cover messages that are related rather than identical. The
            common-modulus attack needs only the extended Euclidean algorithm. OAEP (Bellare and Rogaway, 1994) defeats all three by turning every encryption of the
            same message into a fresh random-looking number.
          </p>
          <p>
            <strong>Small private exponents.</strong> Wiener (1990) showed that d &lt; n<sup>1/4</sup>/3 can be read off the continued fraction of e/n. The reason is
            that ed − kφ(n) = 1 with φ(n) close to n, so e/n is extremely close to k/d, closer than 1/(2d²); a theorem of Legendre says any fraction that close is a
            convergent. Boneh and Durfee (1999) used lattices to raise the bound to d &lt; n<sup>0.292</sup>. See also{' '}
            <Link href="/number-theory/continued-fractions" className={LINK}>
              Number Theory: continued fractions
            </Link>
            .
          </p>
          <p>
            <strong>Shared primes.</strong> Two moduli built with the same prime fall to one gcd, which takes microseconds however large the numbers. The danger is
            real when many devices generate keys from too little randomness, as the 2012 studies of real keys showed.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>An RSA public key is n = pq and e; the private d = e<sup>−1</sup> mod λ(n) needs p and q to compute.</li>
          <li>Encryption is c = m<sup>e</sup> mod n and decryption c<sup>d</sup> mod n; signing runs it the other way.</li>
          <li>Textbook RSA without padding falls to cube roots, broadcasts, shared moduli and small d, without factoring n.</li>
          <li>Real RSA needs 2048 bits or more, OAEP or PSS padding, a large d and good randomness.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
