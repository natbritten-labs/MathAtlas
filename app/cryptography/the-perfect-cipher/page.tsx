import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { EveryMessageAtOnce } from '@/components/Cryptography/Pad/EveryMessageAtOnce';
import { ShannonsProof } from '@/components/Cryptography/Pad/ShannonsProof';
import { TheTwoTimePad } from '@/components/Cryptography/Pad/TheTwoTimePad';

export const metadata: Metadata = {
  title: 'The Perfect Cipher | Cryptography | MathAtlas',
  description:
    'Encrypt a message with a one-time pad and find a key for every other message it could be, watch Shannon’s theorem hold exactly in a world of two-letter messages, and see a reused pad give up both messages to an automatic language-model attack.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function ThePerfectCipherPage() {
  return (
    <CryptographyPageLayout slug="the-perfect-cipher">
      <PageHeader title="The Perfect Cipher" theme="emerald">
        <p>
          If the key is truly random, as long as the message, and never used again, the ciphertext says nothing at all about the message:
          every possible message of that length is equally likely. Claude Shannon proved it in the 1940s. The catch is in the conditions,
          and breaking any one of them breaks the cipher.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Every Message at Once"
          theme="emerald"
          description={
            <p>
              Type a message for Alice to encrypt, then type any other message of your own as Eve, or tap one from the list: each gets its
              own key that produces exactly the same ciphertext.
            </p>
          }
        />
        <EveryMessageAtOnce />
        <DeepDive title="Vernam, Mauborgne and the pad" accentColor="emerald">
          <p>
            <strong>The cipher.</strong> In 1917 Gilbert Vernam, an engineer at AT&amp;T, designed a teleprinter that combined each
            character of a message with a character from a punched key tape, bit by bit, in what we now call XOR; he patented it in 1919.
            Vernam’s key tapes were loops that repeated. Joseph Mauborgne of the US Army Signal Corps saw that the system becomes unbreakable
            only if the key is random, as long as the message, and never used again: the one-time pad. On letters the same idea reads c
            <sub>i</sub> = (m<sub>i</sub> + k<sub>i</sub>) mod 26, and on bits c<sub>i</sub> = m<sub>i</sub> ⊕ k<sub>i</sub>.
          </p>
          <p>
            <strong>Why every message fits.</strong> Given a ciphertext c and any message m′ of the same length, the key k′ = c − m′ (or c ⊕
            m′ on bytes) decrypts c to m′, and it is the only key that does. If the real key was chosen uniformly from all keys, k′ was
            exactly as likely as the true key, so the ciphertext is equally consistent with every message. Eve learns the length, which is why
            real systems sometimes pad messages to a fixed size, and nothing more.
          </p>
          <p>
            <strong>Truly random.</strong> If the pad is produced by a pseudorandom generator from a short seed, the result is a stream cipher.
            It may be very good, but its security is now computational: there are only as many pads as seeds, and an attacker with enough time
            could try them all. Pads made by people typing &ldquo;random&rdquo; letters, or by a weak generator, fail in a subtler way, as the
            second demo shows.
          </p>
          <p>
            <strong>The catch.</strong> Alice and Bob must share as much secret key as they will ever send, deliver it safely in advance, and
            destroy each page after use. That key distribution problem is why the pad is rare. It has served where the stakes justified the
            couriers: the Moscow–Washington hotline set up in 1963 reportedly used one-time tapes. The rest of this module is about
            getting by with short keys, and then with no shared key at all.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Shannon’s Proof"
          theme="emerald"
          description={
            <p>
              Set how likely NO, GO and OK are, then tap any ciphertext and compare the before and after grids. They match exactly for the
              one-time pad; switch to the other ciphers and watch them come apart.
            </p>
          }
        />
        <ShannonsProof />
        <DeepDive title="Perfect secrecy, and why it costs so much key" accentColor="emerald">
          <p>
            <strong>The definition.</strong> Claude Shannon set out the mathematics of secrecy in &ldquo;Communication Theory of Secrecy
            Systems&rdquo;, published in the Bell System Technical Journal in 1949 and based on a classified report he wrote in 1945. A cipher
            has <em>perfect secrecy</em> if P(M = m | C = c) = P(M = m) for every message m and every ciphertext c that can occur: seeing the
            ciphertext leaves the eavesdropper’s beliefs exactly where they were, whatever those beliefs were. Equivalently, M and C are
            independent, and the mutual information I(M; C) = H(M) − H(M | C) is zero.
          </p>
          <p>
            <strong>The pad achieves it.</strong> With k uniform over all 26<sup>n</sup> keys, exactly one key takes each message to each
            ciphertext, so P(C = c | M = m) = 26<sup>−n</sup> for every m and c. Bayes’ rule then gives P(m | c) = P(m) · 26<sup>−n</sup> / P(c)
            with P(c) = 26<sup>−n</sup>, which is P(m). The demo computes exactly this sum over keys for every cell.
          </p>
          <p>
            <strong>The price: at least as many keys as messages.</strong> Fix a ciphertext c that can occur. Every message m with P(m) &gt; 0
            must still have P(m | c) &gt; 0, so some key decrypts c to m; and different messages need different keys, because one key
            decrypts c to only one thing. So there are at least as many keys as possible messages. In terms of entropy, Shannon showed H(K) ≥
            H(M): from H(M) = H(M | C) ≤ H(M, K | C) = H(K | C) ≤ H(K). The Caesar option has 26 keys for 676 messages and the seeded pad 16,
            so neither can be perfect; the biased key has 169. Shannon also showed that when there are exactly as many keys as messages and ciphertexts, a
            perfectly secret cipher must pick every key with equal probability and have exactly one key taking each message to each
            ciphertext: the structure of the one-time pad.
          </p>
          <p>
            <strong>The way out.</strong> Since perfect secrecy needs a key as long as everything ever sent, practical cryptography relaxes
            it: a cipher is <em>computationally</em> secure if no attacker with realistic resources can learn anything useful, even though
            in principle the ciphertext does determine the message. That bargain, a 128-bit key protecting gigabytes, rests on problems
            believed to be hard rather than proved hard. See also{' '}
            <Link href="/information-theory/shannon-entropy" className={LINK}>
              Shannon Entropy
            </Link>{' '}
            for the bits in H(M), and{' '}
            <Link href="/p-versus-np/cryptography" className={LINK}>
              P versus NP: Cryptography
            </Link>{' '}
            for why computational security needs P ≠ NP.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Two-Time Pad"
          theme="emerald"
          description={
            <p>
              Two messages share one pad. Press Play and watch the search read both of them off c<sub>1</sub> ⊕ c<sub>2</sub>; tap a column to
              see the alternatives, then reveal the truth. In Two pictures, draw on the second picture and watch it appear in Eve’s.
            </p>
          }
        />
        <TheTwoTimePad />
        <DeepDive title="Why a reused pad is fatal" accentColor="emerald">
          <p>
            <strong>The pad cancels.</strong> If c<sub>1</sub> = m<sub>1</sub> ⊕ k and c<sub>2</sub> = m<sub>2</sub> ⊕ k, then c<sub>1</sub> ⊕
            c<sub>2</sub> = m<sub>1</sub> ⊕ m<sub>2</sub>. The key has vanished, and what remains is two messages combined with each other.
            Natural language is highly redundant (a letter of English text carries far less information than the log<sub>2</sub> 26 ≈ 4.7
            bits of a random letter), so the pair (m<sub>1</sub>, m<sub>2</sub>) is very nearly determined by their XOR. The only
            thing c<sub>1</sub> ⊕ c<sub>2</sub> can never say is which message is which.
          </p>
          <p>
            <strong>The search.</strong> At position i Eve knows x<sub>i</sub> = m<sub>1,i</sub> ⊕ m<sub>2,i</sub>. For letters and spaces,
            each value of x<sub>i</sub> allows only a handful of character pairs. The demo scores every pair of partial texts by a character
            model of English (how likely each character is after the three before it, in both texts), extends the best few hundred by
            every allowed pair, and keeps the best again: a beam search, a cheap relative of the dynamic programming used in speech
            recognition. Hypotheses that end in the same few characters have the same future, so only the better one is kept. On sample
            messages the model has never seen it recovers around 93% of the characters of both messages. Language models can separate the
            two texts automatically like this (Mason and others, 2006); doing it by hand, guessing words, is shown in{' '}
            <Link href="/cryptography/modes-and-mistakes" className={LINK}>
              Modes and Mistakes
            </Link>
            .
          </p>
          <p>
            <strong>Venona.</strong> In the 1940s the Soviet Union’s pad pages were in some cases duplicated and used twice. From 1943 the US
            Army’s Signal Intelligence Service, and its successors, worked on the intercepted traffic; matching messages that shared pages
            and then peeling them apart took years of work, and thousands of messages were partly decrypted. A pad used twice is no longer a
            one-time pad.
          </p>
          <p>
            <strong>The same mistake today.</strong> Every stream cipher, and AES in counter mode, works by XORing the message with a keystream
            derived from a key and a nonce. Reusing the nonce reuses the keystream, and the two-time pad attack applies word for word. The
            pictures make the point visually: each ciphertext alone is noise, their XOR is both pictures.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>With a random, message-length, never-reused key, every message is equally consistent with the ciphertext.</li>
          <li>Shannon: perfect secrecy means the posterior equals the prior, and it needs at least as many keys as messages.</li>
          <li>A short, reused, biased or seeded key lets the ciphertext move Eve’s beliefs, measurably in bits.</li>
          <li>Use a pad twice and c₁ ⊕ c₂ = m₁ ⊕ m₂: a language model then recovers both messages.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
