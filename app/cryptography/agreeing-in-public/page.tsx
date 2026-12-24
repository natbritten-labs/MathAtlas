import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MixingInPublic } from '@/components/Cryptography/KeyExchange/MixingInPublic';
import { BabyStepsGiantSteps } from '@/components/Cryptography/KeyExchange/BabyStepsGiantSteps';
import { WeakGroups } from '@/components/Cryptography/KeyExchange/WeakGroups';

export const metadata: Metadata = {
  title: 'Agreeing in Public | Cryptography | MathAtlas',
  description:
    'Two people agree a secret while everyone listens. Mix colours, then powers modulo a prime, and break the discrete logarithm in small and weak groups by brute force, baby steps and giant steps, and Pohlig–Hellman.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function AgreeingInPublicPage() {
  return (
    <CryptographyPageLayout slug="agreeing-in-public">
      <PageHeader title="Agreeing in Public" theme="emerald">
        <p>
          Before 1976, two people had to meet, or trust a courier, to share a key. Whitfield Diffie and Martin Hellman showed how two
          strangers can agree a secret while an eavesdropper hears every word, using an operation that is easy to do and seems hard to undo:
          raising a number to a power modulo a prime.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Mixing in Public"
          theme="emerald"
          description={
            <p>
              Pick a secret colour for Alice and for Bob and press Play to watch them end with the same paint while Eve holds only the public
              mixtures. Then switch to Numbers and do the same with powers modulo a prime, from p = 23 up to 64 bits.
            </p>
          }
        />
        <MixingInPublic />
        <DeepDive title="Why both sides agree, what Eve has to solve, and who found it first" accentColor="emerald">
          <p>
            <strong>Why it works.</strong> Alice sends A = g<sup>a</sup> mod p and Bob sends B = g<sup>b</sup> mod p. Alice computes
            B<sup>a</sup> = (g<sup>b</sup>)<sup>a</sup> = g<sup>ba</sup> and Bob computes A<sup>b</sup> = (g<sup>a</sup>)<sup>b</sup> =
            g<sup>ab</sup>, all modulo p. Exponents multiply, and multiplication of whole numbers does not care about order, so the two
            results are the same number. Reducing modulo p at every step changes nothing, because the remainder of a product depends only on
            the remainders of its factors. See also{' '}
            <Link href="/number-theory/modular-arithmetic" className={LINK}>
              Number Theory: modular arithmetic
            </Link>
            .
          </p>
          <p>
            <strong>What Eve must solve.</strong> Eve knows p, g, A and B. Finding a from A = g<sup>a</sup> mod p is the{' '}
            <em>discrete logarithm problem</em>; computing g<sup>ab</sup> from g<sup>a</sup> and g<sup>b</sup> is the{' '}
            <em>computational Diffie–Hellman problem</em>. Solving the first solves the second, and no one knows a way to do the second
            without, in effect, the first. Neither is proved hard: Diffie–Hellman rests on decades of failed attempts, not on a theorem. Why
            even a proof would need P ≠ NP is in{' '}
            <Link href="/p-versus-np/cryptography" className={LINK}>
              P versus NP: cryptography
            </Link>
            . The numbers are taken from a subgroup of prime order q (here the squares modulo a safe prime p = 2q + 1): in the full group,
            g<sup>a</sup> would reveal whether a is even.
          </p>
          <p>
            <strong>History.</strong> Diffie and Hellman published the idea in &ldquo;New Directions in Cryptography&rdquo; (IEEE Transactions
            on Information Theory, November 1976). Ralph Merkle had independently found an earlier form of key agreement in public, now called
            Merkle&rsquo;s puzzles, in which the eavesdropper&rsquo;s work grows only as the square of the honest parties&rsquo;. At GCHQ,
            James Ellis, Clifford Cocks and Malcolm Williamson had found equivalent ideas in the early 1970s, but the work was kept secret
            until 1997.
          </p>
          <p>
            <strong>What it does not do.</strong> Diffie–Hellman alone does not say <em>who</em> you agreed a key with. An attacker who can
            change messages, not just read them, can run the protocol separately with Alice and with Bob, a man in the middle, and read
            everything while each believes they are talking to the other. The fix is to sign the public values, which needs the signatures in{' '}
            <Link href="/cryptography/rsa" className={LINK}>
              RSA
            </Link>{' '}
            and{' '}
            <Link href="/cryptography/elliptic-curves" className={LINK}>
              Elliptic Curves
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Baby Steps, Giant Steps"
          theme="emerald"
          description={
            <p>
              Choose a group size and press Play to race brute force against baby-step giant-step on Eve&rsquo;s problem: find x from h =
              g<sup>x</sup> mod p. Watch the table fill, the giant steps sweep the circle, and the counts land on the √n line of the plot.
            </p>
          }
        />
        <BabyStepsGiantSteps />
        <DeepDive title="The time–memory trade-off, Pollard’s rho, and why √n is the limit for generic attacks" accentColor="emerald">
          <p>
            <strong>The method.</strong> Let n be the order of g and m = ⌈√n⌉. Any x below n can be written x = im + j with 0 ≤ i, j &lt; m.
            Then g<sup>x</sup> = h becomes g<sup>j</sup> = h · g<sup>−im</sup>. Store the m baby steps g<sup>0</sup>, g<sup>1</sup>, …,
            g<sup>m−1</sup> in a table, then compute the giant steps h, h · g<sup>−m</sup>, h · g<sup>−2m</sup>, … and look each one up.
            Some i must give a hit, and then x = im + j. That is at most 2m group operations and m stored values, against about n/2 tries on
            average for brute force. Daniel Shanks described the method in 1971.
          </p>
          <p>
            <strong>Time against memory.</strong> The table is the price: √n time needs √n memory. For a group of order 2<sup>80</sup> that is
            a trillion stored values. John Pollard&rsquo;s rho method (1978) gets the same √n time with almost no memory: it takes a
            pseudo-random walk through the group, built so that each position is a known combination g<sup>u</sup>h<sup>v</sup>, waits for
            the walk to repeat itself (the birthday paradox says after about √n steps), and solves for x from the two ways of writing the
            repeated element.
          </p>
          <p>
            <strong>A lower bound.</strong> Victor Shoup proved in 1997 that any <em>generic</em> algorithm, one that only multiplies group
            elements and compares them without looking at how they are written, needs about √n group operations to find discrete logarithms
            in a group of prime order n. Baby-step giant-step and rho are therefore optimal among generic methods. That is why real systems use
            subgroups whose order q has at least 256 bits: √q is then 2<sup>128</sup>.
          </p>
          <p>
            <strong>Why 2048-bit primes anyway.</strong> Numbers modulo p are not a generic group: they can be factored, compared in size and
            sieved. The number field sieve uses that structure to find discrete logarithms modulo p much faster than √n, which is why
            finite-field Diffie–Hellman needs p of 2048 bits or more even though a 256-bit subgroup would stop generic attacks. Sieves are the
            subject of{' '}
            <Link href="/cryptography/factoring" className={LINK}>
              Factoring
            </Link>
            . On a well-chosen elliptic curve no such structure is known, so 256-bit curves suffice. A quantum computer would break both, by
            Shor&rsquo;s algorithm: see also{' '}
            <Link href="/quantum/shors" className={LINK}>
              Quantum Computing: Shor&rsquo;s algorithm
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Weak Groups"
          theme="emerald"
          description={
            <p>
              Choose a smooth prime and press Play to watch Eve solve x one small block of p − 1 at a time and join the answers; then switch to
              a safe prime of the same size and see the single big block refuse to fall quickly.
            </p>
          }
        />
        <WeakGroups />
        <DeepDive title="Pohlig–Hellman, safe primes and small-subgroup attacks" accentColor="emerald">
          <p>
            <strong>The reduction.</strong> Suppose g has order n = q<sub>1</sub>
            <sup>e₁</sup> · … · q<sub>k</sub>
            <sup>eₖ</sup>. Raising both sides of g<sup>x</sup> = h to the power n/q<sub>i</sub>
            <sup>eᵢ</sup> moves the problem into a subgroup of order q<sub>i</sub>
            <sup>eᵢ</sup>, where its answer is x mod q<sub>i</sub>
            <sup>eᵢ</sup>. Inside that subgroup, x is found one base-q<sub>i</sub> digit at a time, each digit by baby-step giant-step in a
            group of order q<sub>i</sub>. The Chinese remainder theorem then rebuilds x mod n from the pieces. The total work is about Σ
            e<sub>i</sub>√q<sub>i</sub>, so it is the <em>largest prime factor</em> of the order that sets the difficulty, not the size of p.
            Stephen Pohlig and Martin Hellman published the method in 1978.
          </p>
          <p>
            <strong>Safe primes and prime-order subgroups.</strong> The defence is to work in a group whose order has a large prime factor and
            to use only that part. With a safe prime p = 2q + 1, the squares modulo p form a subgroup of prime order q, and every element of
            it except 1 generates it. The standard groups published for internet protocols (RFC 3526, RFC 7919) are of this kind, with
            p − 1 = 2q.
          </p>
          <p>
            <strong>Small-subgroup attacks.</strong> Choosing a good group is not enough if a party does not check what it receives. If Bob
            sends Alice an element of a small subgroup instead of a genuine B, her reply leaks her secret modulo the size of that subgroup;
            repeated with several small subgroups, the leaks can be combined by the Chinese remainder theorem, Pohlig–Hellman style. Attacks
            of this kind were described by Lim and Lee in 1997. The fix is to check that each received value really lies in the prime-order
            subgroup.
          </p>
          <p>
            <strong>Shared groups.</strong> Most of the work of the number field sieve depends only on p, not on the particular logarithm.
            Adrian et al., 2015 (the Logjam attack) found that many servers used the same few 512-bit groups, so one precomputation made
            all of them breakable. Using groups of 2048 bits or more removes the problem.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Diffie–Hellman lets two strangers agree a key in public, because (g<sup>a</sup>)<sup>b</sup> = (g<sup>b</sup>)<sup>a</sup>.</li>
          <li>Eve sees p, g, g<sup>a</sup> and g<sup>b</sup>; recovering a is the discrete logarithm problem.</li>
          <li>Baby-step giant-step solves it in about √n steps, but for a group of order 2<sup>2048</sup> that is still 2<sup>1024</sup>.</li>
          <li>Pohlig–Hellman breaks groups whose order has only small factors, so real groups have a large prime order.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
