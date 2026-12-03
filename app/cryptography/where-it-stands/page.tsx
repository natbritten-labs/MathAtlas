import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheNewStandards } from '@/components/Cryptography/Status/TheNewStandards';
import { TheGreatMigration } from '@/components/Cryptography/Status/TheGreatMigration';
import { RecordsAndRemainingQuestions } from '@/components/Cryptography/Status/RecordsAndRemainingQuestions';

export const metadata: Metadata = {
  title: 'Where It Stands | Cryptography | MathAtlas',
  description:
    'The post-quantum standards and what they cost in bytes, how far the move to them has got, and the factoring, discrete-logarithm and collision records set against today’s security levels, as of November 2026.',
};

const LINK = 'text-primary underline underline-offset-2';
const EXT = { target: '_blank', rel: 'noopener noreferrer', className: LINK } as const;

export default function WhereItStandsPage() {
  return (
    <CryptographyPageLayout slug="where-it-stands">
      <PageHeader title="Where It Stands" theme="emerald">
        <p>
          Cryptography is in the middle of its biggest change since public keys: replacing RSA and elliptic curves with algorithms believed to resist quantum
          computers. The new standards are published, much of the web’s key exchange has already switched, and the hardest parts (signatures, certificates and
          long-lived devices) are under way. Everything here is as of November 2026.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The New Standards"
          theme="emerald"
          description={
            <p>
              Switch between public keys, ciphertexts and signatures and watch the bars: ML-KEM costs about a kilobyte, while hash-based signatures run to tens of
              kilobytes. Then open the second tab and drag through ten years of the NIST process, two broken candidates included.
            </p>
          }
        />
        <TheNewStandards />
        <DeepDive title="What the new schemes rest on, and why there are several" accentColor="emerald">
          <p>
            <strong>The hard problems.</strong> ML-KEM (FIPS 203) and ML-DSA (FIPS 204) rest on module lattices: recovering a secret from linear equations
            modulo a prime that have small random errors added, the learning-with-errors problem, in a structured form that keeps keys around a kilobyte. FN-DSA,
            from Falcon, uses NTRU lattices and is the most compact signature, at the price of delicate floating-point sampling when signing. SLH-DSA (FIPS 205),
            from SPHINCS+, needs nothing but a hash function: it builds a large tree of one-time signatures, and its security reduces to properties of the hash. HQC
            hides a message in a codeword of an error-correcting code with deliberate errors. No efficient quantum algorithm is known for any of these. See also{' '}
            <Link href="/cryptography/lattices" className={LINK}>
              Lattices
            </Link>
            .
          </p>
          <p>
            <strong>Why several families.</strong> Lattices give the best sizes and speed, so they carry the main standards. But SIKE (isogenies) and Rainbow
            (multivariate equations) both reached late rounds of NIST’s process before classical attacks broke them, in 2022: Ward Beullens recovered Rainbow keys
            in about a weekend on a laptop, and Wouter Castryck and Thomas Decru broke SIKE’s smallest parameters on a single core. If a breakthrough hit lattices,
            SLH-DSA would still stand on hash functions alone, and HQC was chosen in March 2025 as a backup key exchange resting on codes. NIST’s extra-signatures
            round, now in its third stage, is looking for more alternatives.
          </p>
          <p>
            <strong>Security categories.</strong> NIST does not count post-quantum security in bits directly. Category 1 means at least as hard to break as finding
            an AES-128 key by search, quantum or classical; Category 3 matches AES-192, Category 5 AES-256, and Category 2 a SHA-256 collision. NIST recommends
            ML-KEM-768 (Category 3) as the default.
          </p>
          <p>
            <strong>Why key exchange went first.</strong> An attacker can record encrypted traffic today and decrypt it once a quantum computer exists, so key
            exchange protects the past and could not wait. In TLS, the client sends a hybrid key share, an X25519 share and an ML-KEM-768 encapsulation key side by
            side (1,216 bytes); the server answers with its X25519 share and an ML-KEM ciphertext (1,120 bytes), and both secrets go into the key. The IETF published
            this as{' '}
            <a href="https://www.rfc-editor.org/info/rfc10024" {...EXT}>
              RFC 10024
            </a>{' '}
            in August 2026. A forged signature, by contrast, only matters once someone can forge it, so signatures can follow.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Great Migration"
          theme="emerald"
          description={
            <p>
              Drag along the timeline to see who switched when, then past November 2026 into the deadlines. The other tabs show the measured share of web traffic
              using post-quantum keys and a calculator: choose a key exchange and a certificate signature and see where the handshake’s bytes go.
            </p>
          }
        />
        <TheGreatMigration />
        <DeepDive title="Hybrids, agility and the long tail" accentColor="emerald">
          <p>
            <strong>Why hybrids.</strong> Almost every deployment so far combines a classical key exchange with a post-quantum one, so an attacker must break both.
            That guards against a flaw in the new mathematics (the fate of SIKE) or in young implementations, and it keeps the classical algorithms that existing rules and
            certifications expect. NIST IR 8547 allows hybrid key establishment so long as one component is an approved scheme. OpenSSH has defaulted to a
            hybrid since version 9.0 in 2022; Chrome, Firefox, Apple’s system networking, Cloudflare, OpenSSL and Go all support or default to
            X25519MLKEM768.
          </p>
          <p>
            <strong>Signatures and certificates are slower.</strong> Replacing a 64-byte ECDSA signature with a 2,420-byte ML-DSA-44 one, several times over in
            every certificate chain, pushes a handshake past the data a server may send before its first acknowledgement, which costs a round trip on each new
            connection. Proposals to shrink this are being tried rather than deployed: Merkle Tree Certificates, an IETF draft in which an authority signs a whole
            tree of certificates at once, were tested by Cloudflare with Chrome in 2026, and Cloudflare reports it aims to run such an authority in early 2027.
          </p>
          <p>
            <strong>Agility and the long tail.</strong> Web browsers update every few weeks. Smart cards, cars, satellites, medical devices and industrial
            controllers can stay in service for decades with algorithms fixed in hardware or firmware, which is why government plans start with an inventory. The
            UK’s NCSC asks for discovery and planning by 2028, the highest-priority migrations by 2031 and everything by 2035; NIST will deprecate RSA,
            Diffie–Hellman and elliptic curves after 2030 and disallow them after 2035, and the most sensitive US federal systems must use post-quantum key
            establishment by the end of 2030 and signatures by the end of 2031. The NSA’s CNSA 2.0 sets dates from 2030 to 2033 for each kind of equipment.
          </p>
          <p>
            <strong>Reading the adoption figures.</strong> The share of traffic is one network’s view: Cloudflare measures the connections it terminates, and its
            posts describe the measure slightly differently over time (TLS 1.3 connections, human traffic, browser traffic). The jumps line up with browser releases,
            because the server side was ready first: Cloudflare had hybrid key agreement switched on for its customers from October 2022.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Records and Remaining Questions"
          theme="emerald"
          description={
            <p>
              Tap the records and set a computing budget to see how far the largest public breaks sit below the security levels in use. Then open the questions
              that remain, and the table of what every attack in this module needed.
            </p>
          }
        />
        <RecordsAndRemainingQuestions />
        <DeepDive title="Sources, the date of record, and how to keep up" accentColor="emerald">
          <p>
            <strong>The records.</strong> The factoring and finite-field records are by Fabrice Boudot, Pierrick Gaudry, Aurore Guillevic, Nadia Heninger, Emmanuel
            Thomé and Paul Zimmermann: RSA-240 and a 240-digit discrete logarithm in December 2019, done together to compare the two problems, and RSA-250 in
            February 2020. The elliptic-curve records, a 112-bit prime-field curve on PlayStation 3 consoles (2009) and a 117.35-bit curve over a binary field on
            FPGAs (2016), used parallel Pollard rho. The first SHA-1 collision (SHAttered, 2017) and the first chosen-prefix one (Gaëtan Leurent and Thomas
            Peyrin, 2020) showed SHA-1 unsafe for signatures and certificates. See also{' '}
            <Link href="/cryptography/factoring" className={LINK}>
              Factoring
            </Link>{' '}
            and{' '}
            <Link href="/cryptography/fingerprints" className={LINK}>
              Fingerprints
            </Link>
            .
          </p>
          <p>
            <strong>Bits of work.</strong> Comparing records as log₂ of the operations is rough: a clock cycle, a SHA-1 computation and a curve addition are
            different units, and the work quoted for a record is what one team spent with its hardware and software. But the gaps are so large that the comparison
            survives: the biggest public computations here are around 2<sup>56</sup> to 2<sup>68</sup> operations, and the weakest level still allowed, 112 bits,
            is over a billion times more.
          </p>
          <p>
            <strong>The date of record.</strong> Every figure on this page was checked on 29 November 2026, and many will date quickly: adoption shares rise month
            by month, FN-DSA and HQC are expected to become standards, and the extra-signatures round continues. To keep up, the primary sources are NIST’s{' '}
            <a href="https://csrc.nist.gov/projects/post-quantum-cryptography" {...EXT}>
              post-quantum cryptography project
            </a>
            , the IETF’s TLS and LAMPS working groups,{' '}
            <a href="https://radar.cloudflare.com/post-quantum" {...EXT}>
              Cloudflare Radar
            </a>
            , and the NCSC’s and NSA’s guidance. See also{' '}
            <Link href="/cryptography/the-quantum-threat" className={LINK}>
              The Quantum Threat
            </Link>{' '}
            for the estimates of the machine that would make all this necessary.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>ML-KEM, ML-DSA and SLH-DSA became standards in August 2024; FN-DSA and HQC are on the way.</li>
          <li>Post-quantum keys and signatures are bigger: about a kilobyte for ML-KEM, up to 49,856 bytes for SLH-DSA.</li>
          <li>Hybrid key exchange protects most browser traffic to Cloudflare already; certificates and long-lived devices come next.</li>
          <li>No public break comes near 112 bits, and no hardness is proved: security rests on conjectures and careful use.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
