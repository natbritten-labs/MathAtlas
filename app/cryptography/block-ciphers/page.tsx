import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { InsideOneRound } from '@/components/Cryptography/Blocks/InsideOneRound';
import { TheAvalanche } from '@/components/Cryptography/Blocks/TheAvalanche';
import { WhyNotFewerRounds } from '@/components/Cryptography/Blocks/WhyNotFewerRounds';

export const metadata: Metadata = {
  title: 'Block Ciphers | Cryptography | MathAtlas',
  description:
    'Step through AES round by round on the FIPS 197 test vector, flip one bit and watch half the ciphertext change, cut AES down to a few rounds to see its structure show through, and search every key of a toy cipher.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function BlockCiphersPage() {
  return (
    <CryptographyPageLayout slug="block-ciphers">
      <PageHeader title="Block Ciphers" theme="emerald">
        <p>
          A block cipher scrambles a fixed-size block of bits under a key, so thoroughly that without the key the output looks random,
          yet with it everything can be undone. AES, standardised in 2001 and now in almost every secure connection, does it with four
          simple steps repeated ten or more times.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Inside One Round"
          theme="emerald"
          description={
            <p>
              Press Step to walk the official AES test vector through its four steps, ten times over, and tap any byte to see exactly what
              happened to it. Then type your own block and key, as hex or as 16 characters of text.
            </p>
          }
        />
        <InsideOneRound />
        <DeepDive title="Confusion, diffusion, the S-box and the key schedule" accentColor="emerald">
          <p>
            <strong>Confusion and diffusion.</strong> In 1949 Claude Shannon named the two things a cipher must do. Confusion makes the
            relation between key and ciphertext as complicated as possible; diffusion spreads the influence of every plaintext bit over
            the whole ciphertext. A <em>substitution–permutation network</em> alternates the two: a layer of small nonlinear substitutions
            (S-boxes), a layer that moves and mixes bits between them, and a key addition, repeated for several rounds. AES is one: SubBytes
            is the confusion, ShiftRows and MixColumns the diffusion, AddRoundKey the key. Every step can be undone, so decryption runs
            the inverse steps in reverse order. See also{' '}
            <Link href="/information-theory/shannon-entropy" className={LINK}>
              Shannon entropy
            </Link>
            .
          </p>
          <p>
            <strong>The S-box.</strong> AES&rsquo;s S-box is not an arbitrary table. It sends a byte b to its inverse b<sup>−1</sup> in the
            field GF(2<sup>8</sup>) (with 0 sent to 0), then applies a fixed affine map to its bits and adds the constant 63 (in hex). Inversion is about as
            nonlinear as a map on bytes can be: no XOR difference in the input leads to any one output difference for more than 4 of the
            256 inputs (differential uniformity 4), and every combination of output bits differs from every affine function of the input
            bits in at least 112 of the 256 inputs (nonlinearity 112). The demo computes both. The affine map is there so the S-box has
            no fixed points and no simple algebraic description; on its own, it would be useless, with differential uniformity 256 and
            nonlinearity 0.
          </p>
          <p>
            <strong>MixColumns and the key schedule.</strong> MixColumns treats each column as four elements of GF(2<sup>8</sup>) and
            multiplies by a fixed invertible matrix, chosen so that changing k of the four input bytes always changes at least 5 − k of
            the outputs. The key schedule stretches the 16-byte key into eleven round keys of 16 bytes, 44 words of 4 bytes: each word is
            the word four places back XORed with the previous word, except that every fourth word first has its bytes turned, passed through
            the S-box and a round constant added. AES-192 and AES-256 use longer keys and 12 and 14 rounds.
          </p>
          <p>
            <strong>History.</strong> The Data Encryption Standard, DES, was published in 1977 with a 56-bit key, criticised as too short
            from the start. In 1998 the Electronic Frontier Foundation&rsquo;s purpose-built machine, Deep Crack, found a DES key by
            exhaustive search. NIST had already opened an open competition for a successor in 1997; after three years of public analysis it
            chose Rijndael, by the Belgian cryptographers Joan Daemen and Vincent Rijmen, in October 2000, and published it as AES in FIPS
            197 in November 2001.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Avalanche"
          theme="emerald"
          description={
            <p>
              Tap any one of the 128 plaintext or key bits and watch the yellow difference spread, from one bit to one byte to one column
              to the whole block in two rounds. Then switch off MixColumns and watch the avalanche never start.
            </p>
          }
        />
        <TheAvalanche />
        <DeepDive title="The avalanche criterion and the wide-trail strategy" accentColor="emerald">
          <p>
            <strong>The strict avalanche criterion.</strong> A function satisfies it if flipping any single input bit flips each output
            bit with probability exactly one half. Then the number of output bits that change behaves like 128 fair coin tosses: mean 64,
            standard deviation √32 ≈ 5.7, so almost always between about 50 and 78. The histogram compares 200 real runs with that
            binomial curve. A cipher whose outputs fall short leaks: an attacker who sees that some output bits barely depend on some input
            bits can attack them separately.
          </p>
          <p>
            <strong>Why MixColumns matters.</strong> SubBytes works on each byte alone, ShiftRows only moves bytes, and AddRoundKey adds
            the same key to both copies. None of them can turn a difference in one byte into a difference in two. So with MixColumns
            removed the flipped bit stays in one byte for all ten rounds, and the cipher falls apart into sixteen independent 8-bit
            ciphers, each breakable by trying its 256 key bytes. With MixColumns, one changed byte becomes a whole changed column; ShiftRows
            then sends that column&rsquo;s four bytes to four different columns, and the next MixColumns fills the block. The demo checks it:
            after round 2, all 16 bytes differ, for every one of the 128 input bits.
          </p>
          <p>
            <strong>The wide-trail strategy.</strong> Daemen and Rijmen designed AES so that its resistance could be proved, not just
            hoped for. An S-box that sees a nonzero difference is called active. The <em>branch number</em> of MixColumns is 5: the active
            bytes going into a column and coming out of it total at least 5 whenever any are active. With ShiftRows spreading each column
            over four, this gives at least 5 active S-boxes in any two consecutive rounds and at least 25 in any four. Each active S-box
            passes a chosen difference with probability at most 4/256 = 2<sup>−6</sup>, so any four-round differential trail has
            probability at most 2<sup>−150</sup>, far too small to use against a 128-bit block. A similar bound, built on the
            nonlinearity, holds for linear cryptanalysis.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why Not Fewer Rounds?"
          theme="emerald"
          description={
            <p>
              Slide the rounds from 1 to 10 and watch the stripes in the encrypted counters dissolve into noise. Then switch to Try every key
              and press Play to break a 16-bit toy cipher by brute force, and compare the time with real key sizes.
            </p>
          }
        />
        <WhyNotFewerRounds />
        <DeepDive title="The best attacks, the security margin and quantum search" accentColor="emerald">
          <p>
            <strong>How close attacks come.</strong> Two decades of public cryptanalysis have not found a practical attack on full AES.
            The best known key-recovery attack on AES-128, biclique cryptanalysis (Bogdanov, Khovratovich and Rechberger, 2011), needs
            about 2<sup>126</sup> operations instead of 2<sup>128</sup>: a factor of about four, and still hopelessly out of reach. Against
            AES cut down to fewer rounds, attacks do much better: the best of them break about 7 of the 10 rounds of AES-128. The
            three-round pattern in the demo, where the XOR of 256 related outputs is zero, is the starting point of one family of such
            attacks, the integral or &ldquo;square&rdquo; attacks, which the designers analysed themselves.
          </p>
          <p>
            <strong>The security margin.</strong> The rounds beyond the best attack are the margin: room for attacks to improve before
            the full cipher is touched. Rounds cost speed, so designers choose the count as the number of rounds that can be attacked
            plus a safety allowance. For AES-128 that margin is three rounds out of ten; AES-256 has 14 rounds and a key twice as long.
          </p>
          <p>
            <strong>Exhaustive search.</strong> Every block cipher can be attacked by trying every key, and the only defence is a key
            space too large to search. Each extra bit doubles the work. The toy cipher&rsquo;s 65,536 keys fall in a fraction of a second.
            DES&rsquo;s 2<sup>56</sup> keys fell to special hardware in 1998. At a generous 10<sup>12</sup> keys per second, 2<sup>128</sup>{' '}
            keys would take about 1.1 × 10<sup>19</sup> years, around 800 million times the age of the universe.
          </p>
          <p>
            <strong>Quantum computers.</strong> Grover&rsquo;s algorithm searches N possibilities in about √N steps, so in principle it
            turns a 2<sup>128</sup> key search into about 2<sup>64</sup> quantum steps; those steps are slow and hard to run in parallel,
            but it is why AES-256, whose 2<sup>256</sup> keys become 2<sup>128</sup>, is recommended for data that must stay secret for
            decades. See also{' '}
            <Link href="/cryptography/the-quantum-threat" className={LINK}>
              The Quantum Threat
            </Link>{' '}
            and{' '}
            <Link href="/quantum/grovers" className={LINK}>
              Grover&rsquo;s algorithm
            </Link>
            . For using a block cipher on messages longer than one block, and what goes wrong when it is done badly, see also{' '}
            <Link href="/cryptography/modes-and-mistakes" className={LINK}>
              Modes and Mistakes
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>AES repeats four steps: substitute each byte, shift the rows, mix each column, and XOR in a round key.</li>
          <li>The S-box gives confusion; ShiftRows and MixColumns give diffusion, filling the whole block within two rounds.</li>
          <li>One flipped bit changes about 64 of the 128 output bits, just as a random output would.</li>
          <li>A few rounds leave visible structure, and 128-bit keys put exhaustive search far out of reach.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
