import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { ModularClockVisualizer } from '@/components/NumberTheory/ModularClockVisualizer';
import { CongruenceClassExplorer } from '@/components/NumberTheory/CongruenceClassExplorer';
import { ModularMultiplicationTable } from '@/components/NumberTheory/ModularMultiplicationTable';
import { ChineseRemainderDemo } from '@/components/NumberTheory/ChineseRemainderDemo';
import { ModularExponentiationDemo } from '@/components/NumberTheory/ModularExponentiationDemo';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/NumberTheory/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Modular Arithmetic | Number Theory',
  description:
    'Enter the world of clock arithmetic: congruences, modular operations, and the Chinese Remainder Theorem.',
};

export default function ModularArithmeticPage() {
  return (
    <NumberTheoryPageLayout slug="modular-arithmetic">
      {/* Introduction */}
      <PageHeader title="Clock Arithmetic" theme="amber">
        <p>
          Modular arithmetic is arithmetic on a clock: count past the top and you wrap back
          to zero. That simple idea runs modern cryptography.
        </p>
      </PageHeader>

      {/* Demo 1: Modular Clock */}
      <section className="space-y-4">
        <SectionHeader
          title="The Modular Clock"
          theme="amber"
          description={
            <p className="mb-0">
              Pick an operation and a modulus, and watch the arc travel around the dial. Notice
              where it wraps past the top back to 0.
            </p>
          }
        />
        <ModularClockVisualizer />
        <DeepDive title="The Modular Clock" accentColor="amber">
          <p>
            <strong>Modular arithmetic</strong> is the mathematics of remainders. When we
            say <em>a &equiv; b (mod n)</em>, we mean a and b leave the same remainder when
            divided by n. It&apos;s like a clock: after 12 comes 1 again.
          </p>
          <p>
            Far from being a curiosity, modular arithmetic is the foundation of modern
            cryptography, computer science, and much of algebraic number theory. The integers
            modulo n form rich algebraic structures that connect directly to group theory.
          </p>
          <p>
            Visualize modular arithmetic as positions on a clock face. Addition moves you
            clockwise, and when you pass the modulus, you wrap back around to 0. Multiplication
            creates interesting patterns of jumps around the dial.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Congruence Classes */}
      <section className="space-y-4">
        <SectionHeader
          title="Congruence Classes"
          theme="amber"
          description={
            <p className="mb-0">
              Change the modulus and watch every integer fall into exactly one class. Adding or
              multiplying any members of two classes always lands in the same class.
            </p>
          }
        />
        <CongruenceClassExplorer />
        <DeepDive title="Congruence Classes" accentColor="amber">
          <p>
            Modular arithmetic partitions the integers into <strong>congruence classes</strong>.
            Every integer belongs to exactly one class mod n. This partition is compatible
            with addition and multiplication &mdash; you can compute with classes instead of
            individual numbers.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Multiplication Table */}
      <section className="space-y-4">
        <SectionHeader
          title="Modular Multiplication Table"
          theme="amber"
          description={
            <p className="mb-0">
              Change n and highlight the <strong>units</strong>: the rows that contain a 1.
              Notice they are exactly the numbers that share no factor with n.
            </p>
          }
        />
        <ModularMultiplicationTable />
        <DeepDive title="Modular Multiplication Table" accentColor="amber">
          <p>
            The multiplication table mod n reveals the algebraic structure. The <strong>units</strong> (elements
            with multiplicative inverses) form a group under multiplication &mdash; this
            is (Z/nZ)*, a central object in number theory and a direct connection
            to <em>Group Theory</em>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Chinese Remainder Theorem */}
      <section className="space-y-4">
        <SectionHeader
          title="The Chinese Remainder Theorem"
          theme="yellow"
          description={
            <p className="mb-0">
              Build a system of congruences with coprime moduli and watch the number line light
              up. The solutions repeat every product of the moduli.
            </p>
          }
        />
        <ChineseRemainderDemo />
        <DeepDive title="The Chinese Remainder Theorem" accentColor="amber">
          <p>
            Given a system of congruences with coprime moduli, there is always a unique solution
            modulo the product. This ancient result (attributed to Sun Tzu, ~3rd century) is
            both theoretically deep and computationally essential.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Modular Exponentiation */}
      <section className="space-y-4">
        <SectionHeader
          title="Fast Modular Exponentiation"
          theme="yellow"
          description={
            <p className="mb-0">
              Enter a base, exponent, and modulus, then step through the bits of the exponent.
              Each step squares, and multiplies in only when the bit is 1.
            </p>
          }
        />
        <ModularExponentiationDemo />
        <DeepDive title="Fast Modular Exponentiation" accentColor="amber">
          <p>
            Computing a<sup>b</sup> mod m naively requires b multiplications. The <strong>repeated
            squaring</strong> algorithm uses the binary expansion of b to do it in only
            log(b) steps &mdash; essential for cryptography where exponents have hundreds of digits.
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="green">
        <ul className="space-y-1 list-disc list-inside">
          <li>Congruences, the clock metaphor, and congruence classes</li>
          <li>The group structure of units (Z/nZ)* under multiplication</li>
          <li>The Chinese Remainder Theorem for solving systems of congruences</li>
          <li>Fast modular exponentiation via repeated squaring</li>
        </ul>
      </SummaryCard>
    </NumberTheoryPageLayout>
  );
}
