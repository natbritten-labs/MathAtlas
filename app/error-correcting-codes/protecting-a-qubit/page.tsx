import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ThreeQubits } from '@/components/Codes/Quantum/ThreeQubits';
import { NineQubits } from '@/components/Codes/Quantum/NineQubits';
import { SurfacePatch } from '@/components/Codes/Quantum/SurfacePatch';
import { MeasureThreshold } from '@/components/Codes/Quantum/MeasureThreshold';

export const metadata: Metadata = {
  title: 'Protecting a Qubit | Error-Correcting Codes | MathAtlas',
  description: 'Repair a quantum state without looking at it: run the three-qubit code and Shor’s nine-qubit code, decode a surface code by hand, and measure its threshold.',
};

export default function ProtectingAQubitPage() {
  return (
    <CodesPageLayout slug="protecting-a-qubit">
      <Opening title="Protecting a Qubit">
        Quantum computers are fragile, and every trick in this module seems to be forbidden to them. An unknown quantum state cannot be copied, so there is no repetition. Looking at it destroys it, so there is no checking. And it can go wrong by any amount, not just flip. In 1995 Peter Shor found a way
        round all three.
      </Opening>

      <Part
        title="Ask Whether They Agree"
        intro="Spread one qubit over three, so that a|0⟩ + b|1⟩ becomes a|000⟩ + b|111⟩. That is not three copies: none of the three knows a or b by itself. Let one drift, and ask only whether neighbours agree."
        demo={<ThreeQubits />}
        minHeight={1000}
      >
        <Drawer title="Why can a quantum state not be copied?">
          <p>
            Suppose a machine could copy any state. Fed |0⟩ it gives |00⟩, and fed |1⟩ it gives |11⟩. Quantum evolution is linear, so fed a|0⟩ + b|1⟩ it must give a|00⟩ + b|11⟩. But two copies would be (a|0⟩ + b|1⟩)(a|0⟩ + b|1⟩), which also contains |01⟩ and |10⟩. The two agree only when a or b is zero.
          </p>
          <p>
            This is the no-cloning theorem, published in 1982 by William Wootters and Wojciech Zurek and by Dennis Dieks. The same short calculation shows what is allowed. The state a|00⟩ + b|11⟩ can be made, and it is the seed of every quantum code.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Shor’s Nine"
        intro="A qubit can also suffer a flip of sign, which three qubits cannot see. Shor put one code inside another: blocks of three guard against bit flips, and three such blocks guard each other’s signs."
        demo={<NineQubits />}
        minHeight={760}
      >
        <Fact kind="Theorem" name="correct a few, correct them all">
          If a quantum code can repair the bit flip, the sign flip and both together on any one qubit, then it can repair any error at all on that qubit, however small or strange.
        </Fact>
        <Prose>
          Every change to a single qubit is a combination of those three and no change, and measuring the checks picks out one of them.
        </Prose>
      </Part>

      <Part
        title="A Patch of Surface"
        intro="The most widely tested design today lays qubits on a grid, where each check involves only neighbours. Flip some qubits and see which checks raise the alarm. The decoder sees the alarms and nothing else."
        demo={<SurfacePatch />}
        minHeight={1000}
      >
        <Prose>
          Alexei Kitaev had the original idea in 1997, on the surface of a torus, which gave the code its name.
        </Prose>
      </Part>

      <Part
        title="The Threshold"
        intro="Is a bigger patch safer? It has more protection, and also more qubits that can fail. Thousands of patches are decoded here as you watch."
        demo={<MeasureThreshold />}
        minHeight={850}
      >
        <Fact kind="Theorem" name="threshold">
          There is a rate of noise below which every increase in the size of the code makes the protected qubit safer, with failures falling exponentially. Below it, computations of any length are possible.
        </Fact>
        <Drawer title="Has anyone got below it?">
          <p>
            Yes, in the laboratory. Google’s team announced in August 2024, and published in Nature (volume 638, 2025), that each step in size on their superconducting chip, from 3 to 5 to 7, divided the error rate by 2.14 ± 0.02. The 7 × 7 patch lost its qubit in 0.143% of cycles and outlived the best single
            qubit on the chip by a factor of 2.4.
          </p>
          <p>
            Others followed. A Harvard and QuEra group reported a factor of 2.14 with neutral atoms (Nature, published online in 2025), and a team at the University of Science and Technology of China reported 1.40 on a superconducting chip (Physical Review Letters, December 2025). A preprint of October 2026 by researchers using an IBM processor over the cloud (<a href="https://arxiv.org/abs/2610.23840" className={LINK}>arXiv:2610.23840</a>) reports factors of 1.68 and 1.85 and
            has not yet been refereed.
          </p>
          <p>
            These are memories that hold one qubit a little longer. Useful computation is thought to need error rates many orders of magnitude lower, and hundreds or thousands of physical qubits for each protected one unless better codes take over. This field moves quickly: these results were checked in December 2026.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Quantum codes spread a state over several qubits without copying it.',
          'Checks ask whether qubits agree and never what they hold, so the state survives being checked.',
          'Measuring the checks turns a continuous drift into a definite error or none.',
          'Below the threshold, bigger codes are better. Above it they are worse.',
        ]}
      >
        <ModuleLink href="/quantum">Quantum Computing</ModuleLink> for what qubits are used for, and <Link href="/error-correcting-codes/parity-and-hamming" className={LINK}>Parity and Hamming’s Idea</Link> for the ordinary version of these checks.
      </Closing>
    </CodesPageLayout>
  );
}
