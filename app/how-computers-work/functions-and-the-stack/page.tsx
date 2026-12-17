import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { CallReturnDemo } from '@/components/HowComputersWork/FunctionsAndTheStack/CallReturnDemo';
import { ConventionDemo } from '@/components/HowComputersWork/FunctionsAndTheStack/ConventionDemo';
import { RecursionDemo } from '@/components/HowComputersWork/FunctionsAndTheStack/RecursionDemo';

export const metadata: Metadata = {
  title: 'Functions and the Stack | How Computers Work | MathAtlas',
  description:
    'Call and return on a RISC-V simulator: the return address in ra, the calling convention that lets functions share 32 registers, and recursion with the stack growing and shrinking as you step.',
};

const LINK = 'text-module hover:underline';

export default function FunctionsAndTheStackPage() {
  return (
    <HowComputersWorkPageLayout slug="functions-and-the-stack">
      <PageHeader title="Functions and the Stack" theme="purple">
        <p>
          A function is a piece of code that many places can use. The machine has no idea what a function is: it has a program counter, 32 registers and memory. Calling and
          returning are two ordinary jump instructions plus an agreement, the calling convention, about who may change which registers. Recursion needs one more idea, the stack: a
          region of memory where each call keeps what it must not lose. Everything here runs on the simulator from{' '}
          <Link href="/how-computers-work/machine-code-and-assembly" className={LINK}>
            Machine Code and Assembly
          </Link>
          .
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Call and Return"
          theme="purple"
          description={
            <p>
              Step through each program. The purple arc is the last call, the yellow arc the last return, and the yellow flag marks the instruction ra points to. The third program
              has a bug: run it.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <CallReturnDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          <code>call triple</code> assembles to <code>jal ra, triple</code>, jump and link: write the address of the next instruction into ra (register x1), then jump. The function
          ends with <code>ret</code>, which is <code>jalr zero, 0(ra)</code>: jump to the address in ra and throw the link away. Because the return address travels in a register,
          one copy of triple serves every caller, and each call comes back to its own place. Arguments and results travel in registers too: a0 to a7 carry arguments in, and a0
          (with a1) carries the result out.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          ra is a single register, so a function that calls another must save its own ra first, or the inner call overwrites it. The third program forgets, and its outer{' '}
          <code>ret</code> returns into itself forever.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Calling Convention"
          theme="purple"
          description={
            <p>
              The program adds up 1², 2², 3² and 4² by calling square four times. Choose a version: the table shows the registers the caller relies on, just before and just after
              each call.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <ConventionDemo />
        </ClientOnly>
        <TheoremProof
          kind="Rule"
          name="the RISC-V integer calling convention"
          accent="purple"
          statement={
            <>
              A function may change t0–t6, a0–a7 and ra freely, so a caller that needs one of them after a call must save it first. A function must return s0–s11 and sp with the
              values they had when it was called, so if it uses one it saves it on entry and restores it before returning.
            </>
          }
        >
          <p>Why this split works: suppose every function keeps the rule, and look at any call. Everything the caller needs after the call is in one of three places:</p>
          <Formula>an s register, the stack above sp, or a t or a register it saved to the stack itself.</Formula>
          <p>
            The callee hands back every s register and sp unchanged, so the first two are intact. It may have written to the stack, but only below the sp it was given, and the
            third place is above that sp. So nothing the caller needs has changed, and by induction on the depth of nested calls the same holds for every call in the program. A
            single function that breaks the rule breaks this argument for every caller above it, which is why the second version of the program gives a wrong answer without any
            error.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The split is a bargain about cost. A leaf function, one that calls nothing, can usually do all its work in t and a registers and save nothing at all. A function that
          keeps values alive across many calls puts them in s registers and pays for saving them once, on entry. The names in the register table, t for temporary, s for saved, a
          for argument, are this convention written into the assembler.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Recursion and the Stack"
          theme="purple"
          description={
            <p>
              Choose factorial or Fibonacci and n, then step from call to call. Each box is one call in progress, newest at the bottom, with the words it saved. The line beneath
              traces the depth over time.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <RecursionDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The stack pointer sp starts at the top of memory, 0x10000 on this machine, and the stack grows downward. A function makes its frame by subtracting from sp and storing
          into the space it made; it pops the frame by adding the same amount back. Because each call’s frame sits below its caller’s, frames are released in the reverse of the
          order they were made, last in, first out, exactly the order in which calls finish. fact(n) needs n frames at once. fib(n) makes about 2·fib(n + 1) calls, but the stack
          only ever holds one root-to-leaf path of its call tree, so it is never deeper than n.
        </p>
        <DeepDive title="Who invented the call stack?" accentColor="purple">
          <p>
            Alan Turing’s 1945–46 report proposing the Automatic Computing Engine already described a stack of return addresses for nested subroutines, kept by two routines he
            called BURY and UNBURY. At Cambridge, David Wheeler’s closed subroutines for the EDSAC, described in Wilkes, Wheeler and Gill’s 1951 book on programming it, made the
            subroutine library a practical tool. Edsger Dijkstra’s 1960 paper “Recursive Programming” showed how a stack of frames lets a compiler support recursive procedures in
            ALGOL 60.
          </p>
          <p>
            A frame often holds more than ra and a few saved registers: local arrays, arguments beyond the eighth, and sometimes a frame pointer (s0, also called fp) marking the
            frame’s start so a debugger can walk the chain of calls. Recursing too deep runs the stack into other memory, a stack overflow; real systems leave an unmapped guard
            page below the stack so this faults cleanly instead of corrupting data.
          </p>
        </DeepDive>
        <DeepDive title="Tail calls: recursion without a growing stack" accentColor="purple">
          <p>
            If the last thing a function does is call another and return its result unchanged, it does not need its frame any more: it can pop the frame and jump with{' '}
            <code>j</code> instead of <code>call</code>, leaving ra pointing at its own caller. The callee’s <code>ret</code> then returns straight there. A tail-recursive loop
            this way runs in constant stack space. Factorial written as fact(n, acc) = fact(n − 1, n·acc) is tail-recursive; the version above, which multiplies after the call
            returns, is not, which is why it needs a frame per level.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>
            <code>call f</code> is jump and link: ra gets the address of the next instruction. <code>ret</code> jumps to ra. A function that makes calls must save its own ra.
          </li>
          <li>The calling convention splits the registers: t, a and ra may be changed by any call; s registers and sp must come back unchanged.</li>
          <li>Breaking the convention rarely crashes. It gives wrong answers or loops, far from the function that broke it.</li>
          <li>The stack grows down from the top of memory. Each call pushes a frame and pops it before returning, so recursion depth, not the number of calls, sets its size.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/from-code-to-machine-code" className={LINK}>
            From Code to Machine Code
          </Link>{' '}
          for a compiler that decides which registers to use, <ModuleLink href="/algorithms/recurrences">Algorithms</ModuleLink> for the recurrences that count recursive calls, and{' '}
          <ModuleLink href="/theory-of-computation/grammars-and-stacks">Theory of Computation</ModuleLink> for a stack as the memory of a pushdown automaton.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
