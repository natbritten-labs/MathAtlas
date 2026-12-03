import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SealedEnvelopes } from '@/components/Cryptography/ZeroKnowledge/SealedEnvelopes';
import { ThreeColours } from '@/components/Cryptography/ZeroKnowledge/ThreeColours';
import { SchnorrsProtocol } from '@/components/Cryptography/ZeroKnowledge/SchnorrsProtocol';

export const metadata: Metadata = {
  title: 'Proving Without Revealing | Cryptography | MathAtlas',
  description:
    'Convince someone you know a secret without giving any of it away. Seal values in commitments and try to break them, verify a graph colouring round by round while a cheater’s chances collapse, and run, cheat and break Schnorr’s protocol.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function ProvingWithoutRevealingPage() {
  return (
    <CryptographyPageLayout slug="proving-without-revealing">
      <PageHeader title="Proving Without Revealing" theme="emerald">
        <p>
          Can you convince someone that you know a secret, or that a puzzle has a solution, without revealing anything about it?
          Surprisingly, yes: an interactive proof can make a cheater fail with overwhelming probability while an honest prover gives away
          nothing the verifier could not have produced alone. These zero-knowledge proofs now protect logins, private payments and blockchain
          scaling.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Sealed Envelopes"
          theme="emerald"
          description={
            <p>
              Seal a prediction, then attack the envelope from both sides: let Bob try to read it with no nonce, a short one and a long one,
              and let Alice try to open it as something else. Then flip a coin over the phone, and see a Pedersen commitment that hides
              perfectly.
            </p>
          }
        />
        <SealedEnvelopes />
        <DeepDive title="Hiding, binding, and why no commitment is perfect at both" accentColor="emerald">
          <p>
            <strong>Two promises.</strong> A commitment scheme lets Alice fix a value now and reveal it later. It is <em>hiding</em> if the
            commitment tells Bob nothing about the value, and <em>binding</em> if Alice cannot later open it as a different value. The hash
            commitment SHA-256(nonce ‖ value) is hiding because the random nonce makes every value equally plausible to anyone who cannot try
            all 2<sup>128</sup> nonces, and binding because opening it two ways would mean finding two inputs with the same SHA-256 hash, a
            collision, which no one knows how to do. Both properties are <em>computational</em>: they hold against anyone with realistic
            computing power. The first tab shows why the nonce matters: with no nonce, or one short enough to try in full, a commitment to
            one of a few values can simply be guessed.
          </p>
          <p>
            <strong>Not both perfectly.</strong> If a commitment C is perfectly hiding, then C must be consistent with every value, so an
            opening to every value exists, and someone with unlimited computing power could find one: binding can then be only
            computational. If instead C is perfectly binding, it determines the value, and unlimited computing power could find it by
            trying them all: hiding can then be only computational. Every scheme chooses which promise rests on a hard problem.
          </p>
          <p>
            <strong>Pedersen commitments.</strong> Torben Pryds Pedersen (1991) commits to m as C = g<sup>m</sup>h<sup>r</sup> mod p, with
            r random and g, h generating a group of prime order q. For every value m′ there is exactly one r′ with
            g<sup>m′</sup>h<sup>r′</sup> = C, so C is perfectly hiding. Binding rests on the discrete logarithm: if h = g<sup>τ</sup>, then C = g<sup>m + τr</sup>, and
            whoever knows τ solves m + τr = m′ + τr′ for r′ and opens C as anything. So h must be made in a way that guarantees no one knows
            τ, for example by hashing a public string to a group element. Pedersen commitments are also additive: multiplying two commitments
            commits to the sum of the values, which is why they are used to hide amounts in private payments.
          </p>
          <p>
            <strong>Coin flipping by telephone.</strong> Manuel Blum (1981) asked how two people who do not trust each other can flip a fair
            coin over the phone. Alice commits to a bit a, Bob announces a bit b, Alice opens, and the coin is a ⊕ b. Bob chose b without
            knowing a (hiding), and Alice cannot change a after hearing b (binding), so if either one picks at random the result is a fair
            coin. Without the commitment, whoever speaks second decides.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Three Colours"
          theme="emerald"
          description={
            <p>
              You are the verifier: click an edge to open its two ends, then reshuffle and repeat, and switch to the cheater or to a graph
              that cannot be 3-coloured. Then watch a cheater’s survival curve fall, and set real transcripts beside ones made with no
              colouring at all.
            </p>
          }
        />
        <ThreeColours />
        <DeepDive title="Completeness, soundness, zero knowledge, and the simulator" accentColor="emerald">
          <p>
            <strong>The definition.</strong> Shafi Goldwasser, Silvio Micali and Charles Rackoff defined interactive proofs and zero
            knowledge in 1985, in &ldquo;The Knowledge Complexity of Interactive Proof Systems&rdquo;. A proof system for a claim must be{' '}
            <em>complete</em> (an honest prover with a true claim convinces the verifier), <em>sound</em> (if the claim is false, no prover,
            however clever, convinces the verifier except with small probability) and, to be <em>zero-knowledge</em>, there must be a{' '}
            <em>simulator</em>: an efficient procedure that, without knowing the secret, produces transcripts distributed like those of a
            real proof. Whatever the verifier could compute from a real transcript, they could compute from a simulated one, so the proof
            teaches them nothing beyond the fact that the claim is true. Goldwasser and Micali received the 2012 Turing Award.
          </p>
          <p>
            <strong>The 3-colouring proof.</strong> Oded Goldreich, Silvio Micali and Avi Wigderson (1986; journal version 1991) gave this
            protocol. Completeness: with a proper colouring, every opened edge shows two different colours. Soundness: if the graph has no
            proper colouring, any colouring the prover commits to has at least one bad edge among the E edges, and binding forces them to
            open what they committed, so each round catches them with probability at least 1/E. After t rounds a cheater survives with
            probability at most (1 − 1/E)<sup>t</sup>, which is below e<sup>−k</sup> after kE rounds. Zero knowledge: because the colours are
            shuffled afresh, the opened pair is a uniformly random pair of distinct colours, and the simulator produces exactly that by
            choosing the edge first.
          </p>
          <p>
            <strong>Every NP statement.</strong> Deciding whether a graph can be 3-coloured is NP-complete: any statement with a short
            checkable proof, such as &ldquo;this number has a factor below k&rdquo; or &ldquo;this map has a route through every town exactly
            once&rdquo;, can be translated efficiently into a graph that is 3-colourable exactly when the statement is true. So, given
            commitments, every NP statement has a zero-knowledge proof. That is the theorem of Goldreich, Micali and Wigderson, and the reason
            zero knowledge became a general tool rather than a curiosity. The complexity theory behind it is in{' '}
            <Link href="/p-versus-np/interactive-proofs" className={LINK}>
              P versus NP: interactive proofs
            </Link>
            .
          </p>
          <p>
            <strong>Cheating verifiers.</strong> The simulator here picks the edge first, which matches a verifier who chooses at random. A
            verifier might instead choose the edge as some function of the commitments. The full simulator handles this by guessing the edge,
            running the verifier on its commitments, and starting again whenever the guess was wrong; with E edges it succeeds after about E
            tries on average, so it stays efficient.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Schnorr’s Protocol"
          theme="emerald"
          description={
            <p>
              Press Play to watch Peggy prove she knows x with y = g<sup>x</sup> in three messages. Then cheat without x and watch the odds
              shrink, make Peggy reuse her randomness and extract x from two answers, and turn the protocol into a signature with a hash.
            </p>
          }
        />
        <SchnorrsProtocol />
        <DeepDive title="Sigma protocols, Fiat–Shamir, and Schnorr signatures in use" accentColor="emerald">
          <p>
            <strong>Schnorr identification.</strong> Claus-Peter Schnorr presented the protocol in 1989 (journal version 1991). It is the model{' '}
            <em>sigma protocol</em>: three moves, commitment t = g<sup>r</sup>, challenge c, response s = r + cx mod q. It is complete, since
            g<sup>s</sup> = g<sup>r</sup>(g<sup>x</sup>)<sup>c</sup> = t·y<sup>c</sup>. It has <em>special soundness</em>: two accepting
            answers s₁, s₂ to different challenges for the same t give x = (s₁ − s₂)/(c₁ − c₂) mod q, so a prover who could answer more than
            one challenge must know x, and one who does not can only guess the challenge in advance. And it is zero-knowledge against an
            honest verifier: pick c and s at random and set t = g<sup>s</sup>y<sup>−c</sup>. That is exactly the cheater&rsquo;s trick, and
            it produces transcripts distributed like real ones. The cheater fails only because the real verifier picks c after seeing t.
          </p>
          <p>
            <strong>The Fiat–Shamir transform.</strong> Amos Fiat and Adi Shamir (1986) replaced the verifier&rsquo;s random challenge with a
            hash of the commitment and the message; modern schemes such as BIP 340 hash the public key too, as the demo does: c = H(t ‖ y ‖
            message). The prover cannot choose t to fit c because c depends on t. The
            result is non-interactive: (t, s) is a signature that anyone holding y can check at any time. Its security is argued in the
            &ldquo;random oracle model&rdquo;, which treats the hash as a truly random function.
          </p>
          <p>
            <strong>Signatures in use.</strong> Schnorr patented his signature scheme, and the patent expired in 2008. Meanwhile DSA and
            ECDSA became the standards. EdDSA, including the widely used Ed25519, is Schnorr-like, and Bitcoin adopted
            Schnorr signatures over the secp256k1 curve with the Taproot upgrade of 2021 (BIP 340). Every one of them needs fresh, secret r
            for every signature: the second-last tab shows what a repeated r gives away.
          </p>
          <p>
            <strong>Proving whole computations.</strong> Succinct non-interactive proofs, zk-SNARKs and zk-STARKs, now prove large
            computations with short proofs that are quick to check, and they are used to scale blockchains by checking a proof instead of
            re-running the work. Zcash (2016) used zk-SNARKs for private payments: a transaction proves it is valid without revealing who
            paid whom or how much.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A commitment is a sealed envelope: hiding keeps the value secret, binding stops it changing, and no scheme is perfect at both.</li>
          <li>Each round of a zero-knowledge proof gives a cheater a fresh chance to be caught, so the chances of fooling the verifier multiply away.</li>
          <li>Zero knowledge means a simulator with no secret can produce transcripts that look exactly like real ones.</li>
          <li>Schnorr’s protocol proves knowledge of x from y = g<sup>x</sup>; with a hash as the challenge it becomes a signature.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
