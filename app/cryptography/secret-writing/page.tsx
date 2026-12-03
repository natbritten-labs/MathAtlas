import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ShiftTheAlphabet } from '@/components/Cryptography/Classical/ShiftTheAlphabet';
import { CountTheLetters } from '@/components/Cryptography/Classical/CountTheLetters';
import { ClimbingToTheMessage } from '@/components/Cryptography/Classical/ClimbingToTheMessage';

export const metadata: Metadata = {
  title: 'Secret Writing | Cryptography | MathAtlas',
  description:
    'Turn a Caesar cipher disc and watch Eve try all 26 shifts. Break a substitution cipher with 26! keys by counting letters, then watch a hill-climbing solver find the message one swap at a time.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function SecretWritingPage() {
  return (
    <CryptographyPageLayout slug="secret-writing">
      <PageHeader title="Secret Writing" theme="emerald">
        <p>
          For most of history, encryption meant rearranging or replacing letters by a rule only sender and receiver knew. Such ciphers can
          have astronomically many keys and still fall in minutes, because language leaves fingerprints that survive the scrambling.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Shift the Alphabet"
          theme="emerald"
          description={
            <p>
              Turn the inner wheel or move the slider and watch the message encrypt. Then open Eve’s view: she sees only the ciphertext,
              decrypts it all 26 ways, and picks the one that looks most like English.
            </p>
          }
        />
        <ShiftTheAlphabet />
        <DeepDive title="Caesar, clock arithmetic and the affine cipher" accentColor="emerald">
          <p>
            <strong>Caesar’s shift.</strong> The Roman historian Suetonius, in his Lives of the Caesars (early second century), says that
            when Julius Caesar wrote confidentially he replaced each letter by the one three places further on, so that D stood for A. He
            adds that Augustus used a shift of one, writing B for A. Any cipher that moves every letter the same distance is now called a
            Caesar cipher, whatever the shift.
          </p>
          <p>
            <strong>Clock arithmetic.</strong> Number the letters A = 0, B = 1, …, Z = 25. Encryption with key k is x ↦ x + k mod 26 and
            decryption is y ↦ y − k mod 26: arithmetic on a clock with 26 hours, which is exactly what the disc is. Shifting by k and then
            by j is shifting by k + j, and every shift can be undone, so the 26 keys form a group, the integers modulo 26 under addition.
            ROT13 is the shift that is its own inverse, because 13 + 13 ≡ 0 (mod 26). See also{' '}
            <Link href="/number-theory/modular-arithmetic" className={LINK}>
              Number Theory: modular arithmetic
            </Link>
            .
          </p>
          <p>
            <strong>Why 26 keys is fatal.</strong> Auguste Kerckhoffs argued in 1883 that a cipher must stay secure even if the enemy knows
            everything about it except the key. Eve knows it is a shift, so she tries all 26 and stops at the one that reads as English.
            To make that automatic she needs a score: the chi-squared statistic χ² = Σ (O<sub>i</sub> − E<sub>i</sub>)² / E<sub>i</sub>,
            where O<sub>i</sub> is how often letter i occurs in a trial decryption and E<sub>i</sub> is how often it would in English text
            of the same length. The right shift gives a small χ²; a wrong one lines up e with some rare letter and gives a large one.
          </p>
          <p>
            <strong>The affine cipher.</strong> Multiplying as well as adding gives x ↦ ax + b mod 26. Decryption needs a<sup>−1</sup> mod
            26, which exists only when a shares no factor with 26, that is, when a is odd and not 13: there are 12 such values (1, 3, 5, 7,
            9, 11, 15, 17, 19, 21, 23, 25), so 12 × 26 = 312 keys. For example 3 × 9 = 27 ≡ 1, so a = 3 is undone by multiplying by 9.
            Three hundred keys fall to the same exhaustive search, and two known letters of plaintext give two equations that pin down a
            and b directly.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Count the Letters"
          theme="emerald"
          description={
            <p>
              Tap a ciphertext bar, then the English letter you think it stands for, and watch the text fill in. Try Suggest by frequency,
              then use the common pairs and three-letter words to fix what it gets wrong.
            </p>
          }
        />
        <CountTheLetters />
        <DeepDive title="Al-Kindi, a queen’s cipher, and why a huge keyspace is not enough" accentColor="emerald">
          <p>
            <strong>The first codebreaking manual.</strong> In the ninth century the Baghdad scholar al-Kindi wrote A Manuscript on
            Deciphering Cryptographic Messages, the earliest known description of frequency analysis. Take a long text in the same
            language, count its letters, count the symbols of the cipher, and match the commonest with the commonest. The method needs
            enough text, since a short message need not follow the averages, and even on a long one, as the demo shows, frequency rank alone gets
            e and a few others right and scrambles the middle of the table, where t, a, o, i, n and s have similar frequencies.
          </p>
          <p>
            <strong>Mary, Queen of Scots.</strong> In 1586 Anthony Babington and fellow conspirators wrote to the imprisoned Mary about a
            plan to free her and kill Elizabeth I. Their letters used a nomenclator, a substitution alphabet plus symbols for common words
            and names. Francis Walsingham’s agents intercepted every letter, and his decipherer Thomas Phelippes broke the cipher by
            frequency analysis. Mary’s reply approving the plot was the evidence at her trial, and she was executed in February 1587.
          </p>
          <p>
            <strong>A big keyspace is not security.</strong> There are 26! = 403,291,461,126,605,635,584,000,000 ≈ 2<sup>88.4</sup>{' '}
            substitution keys, far more than the 2<sup>56</sup> keys of DES, the standard block cipher of the 1970s. Trying them all is
            out of the question, but nobody has to: each letter can be attacked separately, because the cipher leaves the statistics of
            each letter, each pair and each word intact. Size of keyspace is a necessary condition for security, never a sufficient one.
          </p>
          <p>
            <strong>Countermeasures.</strong> Homophonic ciphers give a common letter several symbols, used in turn, so that each symbol
            appears about equally often and the single-letter counts go flat. Nomenclators add code symbols for frequent words and names.
            Both raise the work, but pairs, repeated words and context still leak, and both were broken routinely. The lasting fix was to
            change the substitution from letter to letter, which is the next lesson: see also{' '}
            <Link href="/cryptography/patterns-in-the-key" className={LINK}>
              Patterns in the Key
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Climbing to the Message"
          theme="emerald"
          description={
            <p>
              Press Play and watch the solver swap letters of the key until the gibberish turns into English. Then slide the length down
              to 60 letters, press Reset, and watch it fail.
            </p>
          }
        />
        <ClimbingToTheMessage />
        <DeepDive title="Scoring English, climbing hills, and the unicity distance" accentColor="emerald">
          <p>
            <strong>The score.</strong> Treat English as a Markov chain in which each letter depends on the three before it. The
            probability of a text t<sub>1</sub>t<sub>2</sub>…t<sub>n</sub> is then roughly the product of the probabilities of its
            overlapping four-letter runs, and its logarithm is the sum Σ log<sub>10</sub> p(t<sub>i</sub>t<sub>i+1</sub>t<sub>i+2</sub>t<sub>i+3</sub>).
            The probabilities are estimated from about 21,700 letters of English. Most of the 26<sup>4</sup> = 456,976 possible runs never
            occur there, so each estimate is blended with what shorter runs predict (smoothing); otherwise every unseen run would score the
            same and the solver would have nothing to climb. A model trained on millions of letters does better still.
          </p>
          <p>
            <strong>Why hill climbing works.</strong> Swapping two letters of a key changes only the places where those two letters occur.
            Near the true key, most swaps that fix a letter raise the score, so a greedy climb that keeps only improving swaps walks up to
            it. Far from the true key the landscape has false peaks, keys where every single swap makes things worse yet the text is still
            wrong. The remedies are restarts from fresh random keys, as here, or simulated annealing, which sometimes accepts a worse key
            with probability e<sup>Δ/T</sup> for a score drop Δ &lt; 0 and a temperature T that is lowered as the search goes on.
          </p>
          <p>
            <strong>Unicity distance.</strong> Shannon’s 1949 paper on the communication theory of secrecy systems asks how much ciphertext
            makes the decryption unique. The key carries H(K) = log<sub>2</sub> 26! ≈ 88.4 bits of uncertainty. Each letter of English
            carries about 1.5 bits of information out of a possible log<sub>2</sub> 26 ≈ 4.7, so its redundancy is D ≈ 4.7 − 1.5 = 3.2
            bits per letter, and each ciphertext letter rules out keys worth about D bits. The unicity distance is U = H(K) / D ≈ 88.4 / 3.2
            ≈ 28 letters. Beyond that, typically only one key gives meaningful English. That is a statement about uniqueness, not about
            effort: this solver needs about 150 letters before it finds the key reliably. See also{' '}
            <Link href="/information-theory/shannon-entropy" className={LINK}>
              Information Theory: Shannon entropy
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A Caesar shift has only 26 keys, so the attacker simply tries them all and keeps the one that reads as English.</li>
          <li>A substitution cipher has 26! ≈ 2<sup>88</sup> keys, yet letter counts expose it: a huge keyspace is not security.</li>
          <li>Scoring text against a model of English turns codebreaking into a search a computer can climb, one swap at a time.</li>
          <li>About 28 letters make a substitution decryption unique (the unicity distance); a practical solver needs several times that.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
