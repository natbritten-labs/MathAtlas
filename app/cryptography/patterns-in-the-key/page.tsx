import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheRepeatingKey } from '@/components/Cryptography/Vigenere/TheRepeatingKey';
import { FindingTheLength } from '@/components/Cryptography/Vigenere/FindingTheLength';
import { OneLetterAtATime } from '@/components/Cryptography/Vigenere/OneLetterAtATime';

export const metadata: Metadata = {
  title: 'Patterns in the Key | Cryptography | MathAtlas',
  description:
    'Encrypt on the Vigenère square and watch a repeating keyword flatten the letter counts. Then find the key length from repeated fragments and the index of coincidence, and read the key off one Caesar cipher at a time.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function PatternsInTheKeyPage() {
  return (
    <CryptographyPageLayout slug="patterns-in-the-key">
      <PageHeader title="Patterns in the Key" theme="emerald">
        <p>
          Use a different Caesar shift for each letter, cycling through a keyword, and the letter counts flatten out: for three
          centuries the Vigenère cipher was called “the indecipherable cipher”. Its weakness is the repetition. Find the length of the
          key and the cipher splits into Caesar ciphers, each broken by counting.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Repeating Key"
          theme="emerald"
          description={
            <p>
              Press Play and watch each letter find its cipher letter on the square, where its column meets the key letter’s row. Then drag
              the keyword length from 1 upwards and watch the letter counts flatten and the index of coincidence fall towards random.
            </p>
          }
        />
        <TheRepeatingKey />
        <DeepDive title="Bellaso, Vigenère, and why mixing alphabets flattens the counts" accentColor="emerald">
          <p>
            <strong>Who invented it.</strong> Giovan Battista Bellaso described the cipher in 1553: a short, easily remembered keyword
            chooses a different shifted alphabet for each letter of the message. It was later misattributed to Blaise de Vigenère, who
            in 1586 published a stronger relative, the autokey cipher, in which the message itself extends the key after a short
            primer, so that the key never repeats. The simpler repeating-key version took Vigenère’s name and the reputation of “le
            chiffre indéchiffrable”, the indecipherable cipher.
          </p>
          <p>
            <strong>Several Caesar shifts.</strong> Number the letters A = 0, …, Z = 25 and let the keyword be k<sub>0</sub>k
            <sub>1</sub>…k<sub>L−1</sub>. The i-th letter of the message, p<sub>i</sub>, becomes c<sub>i</sub> = p<sub>i</sub> + k
            <sub>i mod L</sub> (mod 26), and decryption subtracts. The square is just the addition table mod 26: row k is the alphabet
            shifted by k. A cipher like this, which uses more than one substitution alphabet, is called polyalphabetic. Here every
            alphabet is a shift, so the cipher is really L Caesar ciphers taking turns.
          </p>
          <p>
            <strong>Why one alphabet changes nothing.</strong> The index of coincidence, IoC = Σ n<sub>i</sub>(n<sub>i</sub> − 1) / (N(N −
            1)), depends only on the collection of letter counts n<sub>i</sub>, not on which letter has which count. Any single
            substitution, a Caesar shift or a scrambled alphabet, only relabels the counts, so the IoC of the ciphertext is exactly the
            IoC of the plaintext, about 0.066 for English.
          </p>
          <p>
            <strong>Why several alphabets lower it.</strong> Two ciphertext letters can only be expected to coincide as often as English
            letters do if they were enciphered with the same shift. With L different shifts, two letters picked at random share a shift
            only about 1 time in L; otherwise they match about as often as random letters, 1 time in 26. So the IoC falls from about
            0.066 towards 1/26 ≈ 0.0385 as the keyword grows, and a keyword as long as the message, with random letters, makes it
            indistinguishable from random.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Finding the Length"
          theme="emerald"
          description={
            <p>
              The keyword is hidden; you have only the ciphertext. Tap repeated fragments and read the key length off the distances, then
              switch to the index of coincidence and slide the number of columns until every column looks like English.
            </p>
          }
        />
        <FindingTheLength />
        <DeepDive title="Kasiski, Friedman and the index of coincidence" accentColor="emerald">
          <p>
            <strong>Kasiski’s test.</strong> Friedrich Kasiski, a retired Prussian army officer, published the method in 1863. Charles
            Babbage had broken Vigenère ciphers earlier, apparently in the 1850s, but did not publish. The idea: a common word such as
            “the” is enciphered the same way whenever it falls on the same part of the keyword, which happens when the distance between
            two occurrences is a multiple of the key length L. So repeated fragments of ciphertext sit a multiple of L apart, and L
            divides most of the distances between them. Short repeats can also be coincidences, and every factor of L divides the true
            distances too, so the chart compares each candidate’s count with the share a random distance would give (one in L).
          </p>
          <p>
            <strong>The index of coincidence.</strong> William Friedman introduced it in 1922, in “The Index of Coincidence and Its
            Applications in Cryptography”. For a text of N letters with counts n<sub>A</sub>, …, n<sub>Z</sub>, IoC = Σ n<sub>i</sub>(n
            <sub>i</sub> − 1) / (N(N − 1)): the probability that two letters picked from different positions are the same. For a long
            text whose letters occur with probabilities p<sub>i</sub>, it tends to Σ p<sub>i</sub>². For English that is about 0.066
            (0.0655 with the letter frequencies used here), because a few letters (e, t, a, o) are very common; for 26 equally likely
            letters it is 26 × (1/26)² = 1/26 ≈ 0.0385.
          </p>
          <p>
            <strong>Columns.</strong> Write the ciphertext in rows of L. If L is the key length, column j holds every letter enciphered
            with key letter k<sub>j</sub>: one Caesar cipher, so its IoC is English. If L is a multiple of the key length the same is
            true, which is why the bars peak again at 2L and 3L; the smallest peak is the length. For any other L each column mixes
            several shifts and its IoC drops.
          </p>
          <p>
            <strong>Friedman’s estimate.</strong> From the IoC κ<sub>o</sub> of the whole ciphertext alone: two letters fall in the same
            column with probability about (N/L − 1)/(N − 1), and then match with probability κ<sub>p</sub> ≈ 0.066; otherwise they match
            with probability κ<sub>r</sub> = 1/26. Setting κ<sub>o</sub> equal to that mixture and solving gives L ≈ N(κ<sub>p</sub> − κ
            <sub>r</sub>) / ((N − 1)κ<sub>o</sub> − Nκ<sub>r</sub> + κ<sub>p</sub>). It is right on average but noisy: on texts of a
            few hundred letters a single estimate is often off by half or double, which is why the column test is the one Eve trusts.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="One Letter at a Time"
          theme="emerald"
          description={
            <p>
              Slide a column’s letter counts until they line up with English, or press Auto, and watch one key letter and every L-th letter
              of the message appear. Then press Play to solve every column, and open the second tab to see how much text the attack needs.
            </p>
          }
        />
        <OneLetterAtATime />
        <DeepDive title="Chi-squared, how much text, and the road to the one-time pad" accentColor="emerald">
          <p>
            <strong>Why it works.</strong> Once the length L is known, column j is a sample of English letters all shifted by the same
            amount k<sub>j</sub>. Undo each of the 26 possible shifts and compare the counts with English by the chi-squared statistic χ²
            = Σ (O<sub>i</sub> − E<sub>i</sub>)² / E<sub>i</sub>, where O<sub>i</sub> is how often letter i occurs and E<sub>i</sub> is how
            often it would in English text of the same length. The right shift lines the column’s tall bars up with e, t and a and gives
            the smallest χ². Chi-squared is unreliable when some expected counts are tiny, so the six letters rarer than 1% in English
            (j, k, q, v, x, z) are pooled into one bin: otherwise one stray z in a column of 50 letters, expected 0.04 times, would add
            about 25 on its own.
          </p>
          <p>
            <strong>Key length against text length.</strong> Each column gets only N/L letters, so a long key needs a long message. In
            the experiment, at about 25 letters per column most attempts succeed, and by about 40 per column nearly all do; below that,
            short columns can fit English better at a wrong shift, and the length itself becomes hard to find. A key as long as the
            message leaves one letter per column, and the method has nothing to work with.
          </p>
          <p>
            <strong>Towards the perfect cipher.</strong> In 1917 Gilbert Vernam, an engineer at AT&amp;T, built a teleprinter cipher that
            combined each character of the message with a character of key tape. Joseph Mauborgne of the US Army Signal Corps insisted
            that the key be random and never reused, which is the one-time pad: see also{' '}
            <Link href="/cryptography/the-perfect-cipher" className={LINK}>
              The Perfect Cipher
            </Link>
            . A running-key cipher, which takes a long key from a book, avoids repetition but not statistics: the key is English too, and
            pairs of likely letters (e under e, t under t) give it away by the same kind of counting.
          </p>
          <p>
            <strong>Real sizes.</strong> A Vigenère keyword of L letters has 26<sup>L</sup> possibilities, about 2<sup>4.7L</sup>: a
            twenty-letter keyword gives 26<sup>20</sup> ≈ 2<sup>94</sup>, far more than the 2<sup>56</sup> keys of DES. Yet the attack
            never searches keys at all. It solves one letter at a time, 26 tries per column, so the work grows with L, not with 26
            <sup>L</sup>; what a long key costs the attacker is only the need for more ciphertext. Modern ciphers such as AES-128 are designed so that no such shortcut is known and
            the best attack is close to trying all 2<sup>128</sup> keys. See also{' '}
            <Link href="/information-theory/shannon-entropy" className={LINK}>
              Information Theory: Shannon entropy
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A repeating keyword turns one Caesar shift into several, which flattens the letter counts but does not remove them.</li>
          <li>Repeated fragments sit a multiple of the key length apart, so their distances reveal the length (Kasiski, 1863).</li>
          <li>Columns one key length apart have the index of coincidence of English, about 0.066, against 0.0385 for random letters.</li>
          <li>With the length known, each column falls to letter counting, given a few dozen letters per column.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
