import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ThePenguinProblem } from '@/components/Cryptography/Modes/ThePenguinProblem';
import { ReusingANonce } from '@/components/Cryptography/Modes/ReusingANonce';
import { ThePaddingOracle } from '@/components/Cryptography/Modes/ThePaddingOracle';

export const metadata: Metadata = {
  title: 'Modes and Mistakes | Cryptography | MathAtlas',
  description:
    'Encrypt a picture with AES in ECB mode and watch its outline survive, recover two messages sent under a reused CTR nonce by guessing words, rewrite a payment without the key, and break CBC byte by byte with a padding oracle.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function ModesAndMistakesPage() {
  return (
    <CryptographyPageLayout slug="modes-and-mistakes">
      <PageHeader title="Modes and Mistakes" theme="emerald">
        <p>
          A block cipher only scrambles 16 bytes at a time. How you chain the blocks of a longer message (the mode) decides whether
          patterns leak, and small mistakes in using a perfectly good cipher have broken real systems more often than the ciphers
          themselves.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Penguin Problem"
          theme="emerald"
          description={
            <p>
              Compare the picture encrypted with ECB and with CBC, press New random key, and turn on Show repeated blocks. Then switch to A
              message and type some text that repeats.
            </p>
          }
        />
        <ThePenguinProblem />
        <DeepDive title="Modes of operation, and what secure encryption should hide" accentColor="emerald">
          <p>
            <strong>The modes.</strong> A mode of operation says how to use a block cipher on a message of any length. The first four were
            standardised for DES in FIPS 81 in 1980: electronic codebook (ECB), cipher block chaining (CBC), cipher feedback (CFB) and
            output feedback (OFB). NIST SP 800-38A (2001) carried them over to AES and added counter mode (CTR). In ECB each block is
            encrypted on its own: C<sub>i</sub> = E<sub>K</sub>(P<sub>i</sub>). In CBC each plaintext block is first XORed with the
            previous ciphertext block, C<sub>i</sub> = E<sub>K</sub>(P<sub>i</sub> ⊕ C<sub>i−1</sub>), starting from an initialisation
            vector C<sub>0</sub> = IV. CTR encrypts a counter, nonce ‖ 0, nonce ‖ 1, …, and XORs the result with the message like a
            one-time pad: C<sub>i</sub> = P<sub>i</sub> ⊕ E<sub>K</sub>(nonce ‖ i). The demos use an 8-byte nonce followed by a 64-bit
            big-endian counter; SP 800-38A only asks that every counter block be unique, and its own example starts from a full 16-byte
            counter block, which the tests check.
          </p>
          <p>
            <strong>What should leak: nothing.</strong> The modern standard for encryption is <em>semantic security</em>, made precise as
            indistinguishability under chosen-plaintext attack (IND-CPA): Eve chooses two messages of the same length, one of them is
            encrypted, and even with the right to have anything else encrypted she should not be able to tell which one she was given
            noticeably better than by tossing a coin. ECB fails at once. It is deterministic, so Eve picks one message with two equal
            blocks and one without, and looks for a repeat. Any deterministic scheme fails the same way, because encrypting the same message
            twice gives the same ciphertext: secure encryption has to be randomised or stateful.
          </p>
          <p>
            <strong>IVs and nonces.</strong> CBC gets its randomness from the IV, which must be unpredictable: if Eve can predict the next
            IV, she can choose a plaintext block that cancels it and test guesses about earlier blocks. CTR needs only that a nonce is never
            used twice with the same key, which the next demo shows is not optional. Both modes hide equal blocks, but neither stops
            ciphertext being altered: for that, see the second and third demos.
          </p>
          <p>
            <strong>The penguin.</strong> The picture of the Linux mascot encrypted in ECB mode, still perfectly recognisable, has become
            the standard illustration of why ECB is unsafe. The demo draws its own penguin from a handful of shapes, one byte per pixel,
            so that flat areas give long runs of equal 16-byte blocks. See also{' '}
            <Link href="/cryptography/block-ciphers" className={LINK}>
              Block Ciphers
            </Link>{' '}
            for AES itself.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Reusing a Nonce"
          theme="emerald"
          description={
            <p>
              Two messages share a key and a nonce. Type a guessed word and drag along the bars: where the other message turns into English,
              keep the placement and build both messages up. Then flip bits to change a payment you cannot read.
            </p>
          }
        />
        <ReusingANonce />
        <DeepDive title="Two-time pads, malleability and authenticated encryption" accentColor="emerald">
          <p>
            <strong>Why a nonce must never repeat.</strong> CTR turns AES into a stream cipher: the keystream depends only on the key and
            the nonce. Encrypt two messages with the same pair and both get the same keystream S, so c<sub>1</sub> ⊕ c<sub>2</sub> = (m
            <sub>1</sub> ⊕ S) ⊕ (m<sub>2</sub> ⊕ S) = m<sub>1</sub> ⊕ m<sub>2</sub>. The key has vanished from the equation. What is
            left is two English texts XORed together, and English is redundant enough that a correct guessed word in one message reveals
            readable text in the other. Every extension of a fragment suggests the next guess, and the messages unravel from the middle
            outwards. The same is true of every stream cipher, and of a one-time pad used twice: see also{' '}
            <Link href="/cryptography/the-perfect-cipher" className={LINK}>
              The Perfect Cipher
            </Link>
            .
          </p>
          <p>
            <strong>History.</strong> Soviet one-time pads reused in the 1940s were partly broken by the US Venona project. A pad page used
            twice is exactly this demo: the two messages XORed together, waiting for guessed words.
          </p>
          <p>
            <strong>Malleability.</strong> In CTR, flipping ciphertext bit i flips plaintext bit i and nothing else. So Eve, who cannot read
            a payment order, can still change 100 to 900 if she knows or guesses where the amount is, and the receiver has no way to
            notice: decryption never fails. CBC is malleable too, in a messier way: flipping a bit of one ciphertext block garbles that
            block and flips the same bit of the next. Encryption alone gives confidentiality, not integrity. The fix is a message
            authentication code (MAC), a keyed checksum that Eve cannot recompute (see also{' '}
            <Link href="/cryptography/fingerprints" className={LINK}>
              Fingerprints
            </Link>
            ), or better an <em>authenticated encryption</em> mode that does both jobs at once, such as AES-GCM or ChaCha20-Poly1305:
            any change to the ciphertext makes decryption refuse.
          </p>
          <p>
            <strong>Authenticated modes still need unique nonces.</strong> AES-GCM is CTR mode plus an authenticator. Reusing a GCM nonce
            leaks m<sub>1</sub> ⊕ m<sub>2</sub> exactly as here, and worse, it can leak enough about the authentication key to let an
            attacker forge messages that are accepted. Designs that tolerate a repeated nonce (such as AES-GCM-SIV) exist for systems
            that cannot guarantee uniqueness.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Padding Oracle"
          theme="emerald"
          description={
            <p>
              The server only ever says &ldquo;padding OK&rdquo; or &ldquo;padding error&rdquo;. Press Play and watch Eve turn those answers
              into the secret message one byte at a time, from the end of each block to its start; use Step to follow single queries.
            </p>
          }
        />
        <ThePaddingOracle />
        <DeepDive title="Vaudenay’s attack, and why you authenticate before you decrypt" accentColor="emerald">
          <p>
            <strong>Padding.</strong> CBC needs whole blocks, so a message is padded first. PKCS#7 padding adds n bytes each of value n, from
            one 01 up to sixteen 10s (in hex), so it can always be removed by reading the last byte. A server that decrypts and then
            complains when the padding is malformed is answering a question about the plaintext: does it end in 01, or 02 02, or 03 03 03, …?
          </p>
          <p>
            <strong>The attack.</strong> In CBC decryption, P<sub>i</sub> = D<sub>K</sub>(C<sub>i</sub>) ⊕ C<sub>i−1</sub>. Write I = D
            <sub>K</sub>(C<sub>i</sub>) for the intermediate block. Eve sends a forged block C′ followed by C<sub>i</sub>; the server
            computes I ⊕ C′ and checks its padding. She cycles the last byte of C′ through all 256 values: exactly when I[15] ⊕ g = 01 the
            padding is valid, so I[15] = g ⊕ 01 and the real plaintext byte is P[15] = I[15] ⊕ C<sub>i−1</sub>[15]. She then sets the
            last byte to give 02, and searches byte 14 for 02 02, and so on: for byte j, with pad = 16 − j, a yes means P[j] = g ⊕ pad ⊕
            C<sub>i−1</sub>[j]. Each byte takes at most 256 queries and 128 on average, so a block falls in about 2,000 queries instead
            of 2<sup>128</sup> guesses. The one subtlety is the first byte found: a yes might come from 02 02 rather than 01, so Eve changes
            byte 14 and asks again.
          </p>
          <p>
            <strong>History.</strong> Serge Vaudenay published the attack at Eurocrypt in 2002. It has kept returning: a 2010 attack on
            ASP.NET used a padding oracle in the web framework, and POODLE (2014) used a related padding weakness in SSL 3.0. The oracle
            need not be an explicit error message. A different error code, a different response time, or a connection dropped a few
            microseconds sooner all leak the same bit, which is why cryptographic code tries to take the same time and give the same answer
            whatever went wrong.
          </p>
          <p>
            <strong>The fix.</strong> Check integrity before doing anything else with the ciphertext. With encrypt-then-MAC, the sender
            computes a MAC over the ciphertext and the receiver verifies it first, so a forged C′ is rejected before decryption and padding
            are ever reached; authenticated encryption modes such as AES-GCM build this in. TLS 1.3, the current version of the protocol
            behind HTTPS, allows only authenticated encryption modes, and CBC with separate padding is gone from it.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>ECB encrypts equal blocks to equal blocks, so pictures and repeated text leak through it.</li>
          <li>CBC and CTR hide repeats, but only with an unpredictable IV or a nonce that is never reused.</li>
          <li>A reused CTR nonce gives c₁ ⊕ c₂ = m₁ ⊕ m₂, and guessed words then recover both messages.</li>
          <li>Encryption is not integrity: authenticate before decrypting, or one leaked bit per query breaks CBC.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
