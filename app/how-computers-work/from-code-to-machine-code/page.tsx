import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ParseTreeDemo } from '@/components/HowComputersWork/FromCodeToMachineCode/ParseTreeDemo';
import { CodegenDemo } from '@/components/HowComputersWork/FromCodeToMachineCode/CodegenDemo';
import { CompileRunDemo } from '@/components/HowComputersWork/FromCodeToMachineCode/CompileRunDemo';

export const metadata: Metadata = {
  title: 'From Code to Machine Code | How Computers Work | MathAtlas',
  description:
    'A tiny compiler, end to end: type a program, see its parse tree, the registers given to its variables and the RISC-V it becomes, then run that code on the same simulator and compare.',
};

const LINK = 'text-module hover:underline';

export default function FromCodeToMachineCodePage() {
  return (
    <HowComputersWorkPageLayout slug="from-code-to-machine-code">
      <PageHeader title="From Code to Machine Code" theme="purple">
        <p>
          A compiler translates a program written for people into instructions for a machine. This one is small enough to read in one sitting: a language with integer variables,
          arithmetic, <code>if</code>, <code>while</code> and <code>print</code>, compiled to the RISC-V instructions from{' '}
          <Link href="/how-computers-work/machine-code-and-assembly" className={LINK}>
            Machine Code and Assembly
          </Link>
          . It works in the same stages as a real one: read the text into a tree, walk the tree emitting instructions, and improve the result.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Parse Tree"
          theme="purple"
          description={<p>Edit the program or choose an example. The tree redraws as you type; tap a node to see what it does.</p>}
        />
        <ClientOnly minHeight={700}>
          <ParseTreeDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The parser reads tokens (names, numbers, symbols) and builds the tree by following a grammar: a program is a list of statements, a sum is products joined by + or −, a
          product is factors joined by *. Because a product is a part of a sum, * ends up deeper in the tree than +, and deeper means computed first. Parentheses only tell the
          parser where a subtree starts and ends; once the tree is built they are gone. Grammars like this one are the context-free grammars of{' '}
          <ModuleLink href="/theory-of-computation/grammars-and-stacks">Theory of Computation</ModuleLink>, and this parser is a recursive-descent parser: one function per grammar
          rule, calling each other.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Generating Code"
          theme="purple"
          description={<p>Tap a line of source, or a line of assembly, to see which instructions each statement became. Colours match lines to their code.</p>}
        />
        <ClientOnly minHeight={680}>
          <CodegenDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The code generator walks the tree. A number becomes <code>li</code>, a variable a copy from its register, and an operator the code for its left child, then its right,
          then one instruction combining them. A <code>while</code> loop becomes a label, the test, a branch out when the test fails, the body, and a jump back. Register allocation
          here is as naive as it can be: every variable gets its own saved register, s1 to s11, so a program may have eleven variables. That choice is safe across the call to the
          multiply routine because of the calling convention in{' '}
          <Link href="/how-computers-work/functions-and-the-stack" className={LINK}>
            Functions and the Stack
          </Link>
          : s registers survive calls, and the routine only touches a registers.
        </p>
        <TheoremProof
          kind="Claim"
          name="why the generated code is correct"
          accent="purple"
          statement={
            <>
              For every expression e and depth d, the code generated for e at depth d leaves the value of e in temporary register t<sub>d</sub>, and changes no variable register
              and no temporary t<sub>k</sub> with k &lt; d.
            </>
          }
        >
          <p>
            By induction on the size of the tree. A number or a variable is one instruction writing t<sub>d</sub> only. For e = a + b the code is
          </p>
          <Formula>
            code(a, d); code(b, d + 1); add t<sub>d</sub>, t<sub>d</sub>, t<sub>d+1</sub>
          </Formula>
          <p>
            By the induction hypothesis, code(a, d) puts a in t<sub>d</sub>; code(b, d + 1) puts b in t<sub>d+1</sub> without touching t<sub>d</sub> or anything below it; the add
            then writes t<sub>d</sub> only. Every other operator is the same, with a multiply calling a routine that uses only a registers. An assignment evaluates at depth 0 and
            copies t<sub>0</sub> into the variable’s register, so after each statement every variable register holds what the interpreter’s variable holds. Statements are handled
            in order, and branches compare the same values the interpreter tests, so both print the same numbers.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Compile, Run and Compare"
          theme="purple"
          description={
            <p>
              Choose a program, or write your own and press Compile and run. The compiled code runs on the same simulator as every other demo, beside an interpreter that evaluates
              the tree directly. Switch optimisation on and off.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <CompileRunDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Two optimisations are switched on together. Constant folding computes any subtree whose leaves are all numbers while compiling, so 60 * 60 * 24 becomes 86400 and the
          multiply routine is never called for it. Immediate operands replace “load a constant into a register, then add the register” with one <code>addi</code>, since RISC-V
          instructions can carry a 12-bit constant inside them. Both are safe because they compute exactly what the slow version would, with the same 32-bit wrapping.
        </p>
        <DeepDive title="What real compilers do differently" accentColor="purple">
          <p>
            A production compiler such as GCC or LLVM first translates the tree into an intermediate representation, a simple machine-independent code with an unlimited supply of
            virtual registers, and runs dozens of optimisation passes over it: removing code whose result is never used, moving work out of loops, inlining small functions. Only
            then does it choose real registers. Register allocation by graph colouring, due to Gregory Chaitin and colleagues at IBM in the early 1980s, treats variables as the
            vertices of a graph, joins two when they are needed at the same time, and colours the graph with as few colours (registers) as possible, spilling to the stack when it
            runs out.
          </p>
          <p>
            Grace Hopper’s A-0 system of 1952 is often called the first compiler, and the first FORTRAN compiler, delivered by John Backus’s team at IBM in 1957, showed that
            compiled code could be nearly as fast as code written by hand. Finding the best possible code is hard in general: optimal register allocation, like many problems here,
            is NP-hard (see <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>
            ), so compilers use good heuristics instead.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A compiler parses text into a tree, walks the tree to emit instructions, and improves them. Precedence lives in the shape of the tree.</li>
          <li>Each expression is computed into a temporary register; each variable here gets a saved register of its own.</li>
          <li>The compiled program and an interpreter of the same tree must agree on every input. Checking that on examples is how compiler bugs are caught.</li>
          <li>Constant folding and immediate operands shrink both the program and the number of instructions it runs, without changing what it computes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/machine-code-and-assembly" className={LINK}>
            Machine Code and Assembly
          </Link>{' '}
          for the instructions themselves, <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink> for grammars and why every general-purpose language computes
          the same things, and <ModuleLink href="/algorithms">Algorithms</ModuleLink> for the tree walks a compiler is built from.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
