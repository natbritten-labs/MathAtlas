'use client';

import { ModuleLink } from '@/components/shared/ModuleLink';
import { RingsAndFieldsPageLayout } from '@/components/RingsAndFields/RingsAndFieldsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ReedSolomonDemo } from '@/components/RingsAndFields/ReedSolomonDemo';
import { RSADemo } from '@/components/RingsAndFields/RSADemo';
import { AlgebraicCurvesDemo } from '@/components/RingsAndFields/AlgebraicCurvesDemo';

export default function ApplicationsPage() {
  return (
    <RingsAndFieldsPageLayout slug="applications">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Applications of Ring Theory
        </h2>
        <p className="text-foreground/80">
          Scratched CDs that still play, secure websites, and elliptic-curve cryptography all run on
          rings and fields. Here are three places the algebra does real work.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Reed-Solomon Error Correction
        </h2>
        <p className="text-foreground/80 mb-4">
          Enter a three-symbol message, press Introduce Error, and choose which symbol to corrupt.
          Watch the decoder recover the original message.
        </p>
        <ReedSolomonDemo />
        <DeepDive title="Reed-Solomon Error Correction" accentColor="emerald">
          <p>
            Rings and fields are not just abstract constructions -- they are the foundation
            of technologies we use every day. Error-correcting codes rely on finite field
            arithmetic, public-key cryptography exploits the structure of Z/nZ, and algebraic
            geometry studies the zero sets of polynomial rings.
          </p>
          <p>
            <strong>Reed-Solomon codes</strong> encode messages as polynomials over a finite
            field and evaluate them at multiple points. The redundancy allows recovering the
            original message even when some symbols are corrupted. Enter a message, introduce
            an error, and watch the correction algorithm recover the original.
          </p>
          <p>
            <strong>Key insight:</strong> A degree-k polynomial is uniquely determined by
            k+1 points. With more evaluation points than necessary, corrupted points can be
            detected and corrected by finding the polynomial that fits the majority.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          RSA Cryptography
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a pair of primes and a message, then press Next Step to walk through key generation,
          encryption, and decryption. Decryption returns your message.
        </p>
        <RSADemo />
        <DeepDive title="RSA Cryptography" accentColor="emerald">
          <p>
            The <strong>RSA algorithm</strong> relies on the ring Z/nZ where n = pq is a
            product of two large primes. The multiplicative structure of this ring -- described
            by Euler&apos;s theorem -- allows encryption with a public key and decryption with
            a private key. Security depends on the difficulty of factoring n.
          </p>
          <p>
            <strong>Key insight:</strong> RSA works because computing e-th powers mod n is
            easy, but finding the e-th root without knowing the factorization of n is hard.
            The ring structure of Z/nZ makes encryption and decryption inverse operations.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Algebraic Curves Preview
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between curves to see the shapes that single polynomial equations draw. Compare the
          smooth elliptic curve with the singular one.
        </p>
        <AlgebraicCurvesDemo />
        <DeepDive title="Algebraic Curves Preview" accentColor="emerald">
          <p>
            <strong>Algebraic geometry</strong> studies the zero sets of polynomials -- the
            solutions to equations like x&sup2; + y&sup2; = 1 or y&sup2; = x&sup3; - x.
            These curves are geometric objects defined purely by polynomial algebra. The
            interplay between the ring R[x, y] and the geometry of the curve is one of the
            deepest themes in modern mathematics.
          </p>
          <p>
            <strong>Key insight:</strong> Elliptic curves (like y&sup2; = x&sup3; - x) have
            a group structure: you can &quot;add&quot; points on the curve. This group law over
            finite fields is the basis of elliptic curve cryptography, currently the most
            efficient form of public-key encryption.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Reed-Solomon codes use finite field polynomial evaluation for error correction.</li>
          <li>RSA exploits the multiplicative structure of Z/nZ for public-key cryptography.</li>
          <li>Algebraic curves connect polynomial rings to geometry, with deep applications.</li>
          <li>Abstract algebra is not abstract -- it powers the technology around us.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/error-correcting-codes/clock-arithmetic-for-bytes">Clock Arithmetic for Bytes</ModuleLink>{' '}
          and <ModuleLink href="/error-correcting-codes/reed-solomon">Reed&ndash;Solomon Codes</ModuleLink> for
          the field of 256 elements at work.
        </p>
      </section>
    </RingsAndFieldsPageLayout>
  );
}
