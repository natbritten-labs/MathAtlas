/**
 * Example RISC-V programs used across the module's demos and checked by the tests. Each one
 * leaves its answer in a0 and exits with an environment call (a7 = 10).
 */

export interface ExampleProgram {
  id: string;
  title: string;
  /** What it computes, for the demo's description. */
  summary: string;
  source: string;
  /** The value a0 holds when it exits. */
  expectA0: number;
}

export const SUM_TO_TEN: ExampleProgram = {
  id: 'sum',
  title: 'Sum 1 to 10',
  summary: 'A loop adding 1 + 2 + … + 10 into a0.',
  expectA0: 55,
  source: `# Add 1 + 2 + ... + 10
    li   a0, 0          # running total
    li   t0, 1          # counter
    li   t1, 10         # limit
loop:
    add  a0, a0, t0     # total += counter
    addi t0, t0, 1      # counter += 1
    ble  t0, t1, loop   # repeat while counter <= 10
    li   a7, 10         # exit
    ecall`,
};

export const FACTORIAL_LOOP: ExampleProgram = {
  id: 'factorial-loop',
  title: 'Factorial (loop)',
  summary: '5! by repeated addition, since RV32I has no multiply instruction.',
  expectA0: 120,
  source: `# 5! with a loop. RV32I has no multiply,
# so multiply by adding in an inner loop.
    li   a0, 1          # result
    li   t0, 5          # n
outer:
    beqz t0, done
    mv   t1, a0         # copy of result
    li   a0, 0
    mv   t2, t0         # add result to itself n times
inner:
    add  a0, a0, t1
    addi t2, t2, -1
    bnez t2, inner
    addi t0, t0, -1
    j    outer
done:
    li   a7, 10
    ecall`,
};

export const FIBONACCI: ExampleProgram = {
  id: 'fibonacci',
  title: 'Fibonacci',
  summary: 'The 20th Fibonacci number, keeping only the last two.',
  expectA0: 6765,
  source: `# F(20), with F(0) = 0 and F(1) = 1
    li   t0, 0          # F(i)
    li   t1, 1          # F(i+1)
    li   t2, 20         # steps left
next:
    beqz t2, done
    add  t3, t0, t1     # F(i+2)
    mv   t0, t1
    mv   t1, t3
    addi t2, t2, -1
    j    next
done:
    mv   a0, t0
    li   a7, 10
    ecall`,
};

export const SUM_ARRAY: ExampleProgram = {
  id: 'sum-array',
  title: 'Sum an array',
  summary: 'Load eight words from memory one by one and add them up.',
  expectA0: 3 + 1 + 4 + 1 + 5 + 9 + 2 + 6,
  source: `.data
nums: .word 3, 1, 4, 1, 5, 9, 2, 6
.text
    la   t0, nums       # address of nums[0]
    li   t1, 8          # count
    li   a0, 0          # total
loop:
    lw   t2, 0(t0)      # load nums[i]
    add  a0, a0, t2
    addi t0, t0, 4      # next word: 4 bytes on
    addi t1, t1, -1
    bnez t1, loop
    li   a7, 10
    ecall`,
};

export const FACTORIAL_RECURSIVE: ExampleProgram = {
  id: 'factorial-recursive',
  title: 'Factorial (recursive)',
  summary: 'fact(n) = n × fact(n − 1), each call saving ra and n on the stack.',
  expectA0: 720,
  source: `# fact(6), recursively. Each call pushes ra and n.
    li   a0, 6
    call fact
    li   a7, 10
    ecall

fact:                   # a0 = n; returns n! in a0
    addi sp, sp, -8     # make room for two words
    sw   ra, 4(sp)      # save the return address
    sw   a0, 0(sp)      # save n
    li   t0, 1
    ble  a0, t0, base   # n <= 1: return 1
    addi a0, a0, -1
    call fact           # a0 = fact(n - 1)
    lw   t1, 0(sp)      # t1 = n
    mv   t2, a0         # multiply a0 by n by adding
    li   a0, 0
mul:
    add  a0, a0, t2
    addi t1, t1, -1
    bnez t1, mul
    j    out
base:
    li   a0, 1
out:
    lw   ra, 4(sp)      # restore the return address
    addi sp, sp, 8      # pop the frame
    ret`,
};

export const FIB_RECURSIVE: ExampleProgram = {
  id: 'fib-recursive',
  title: 'Fibonacci (recursive)',
  summary: 'fib(n) = fib(n − 1) + fib(n − 2): two calls per call, and the stack rises and falls.',
  expectA0: 55,
  source: `# fib(10) with two recursive calls per call
    li   a0, 10
    call fib
    li   a7, 10
    ecall

fib:                    # a0 = n; returns fib(n)
    li   t0, 2
    blt  a0, t0, small  # fib(0) = 0, fib(1) = 1
    addi sp, sp, -12
    sw   ra, 8(sp)
    sw   s0, 4(sp)      # s0 is callee-saved: save it before use
    sw   a0, 0(sp)
    addi a0, a0, -1
    call fib            # fib(n - 1)
    mv   s0, a0
    lw   a0, 0(sp)
    addi a0, a0, -2
    call fib            # fib(n - 2)
    add  a0, a0, s0
    lw   s0, 4(sp)
    lw   ra, 8(sp)
    addi sp, sp, 12
small:
    ret`,
};

export const BUBBLE_SORT: ExampleProgram = {
  id: 'bubble-sort',
  title: 'Bubble sort',
  summary: 'Sort ten words in memory; a0 ends up holding the smallest.',
  expectA0: 1,
  source: `.data
arr: .word 9, 4, 7, 1, 8, 2, 6, 3, 10, 5
.text
    li   t0, 9              # passes left
pass:
    beqz t0, done
    la   t1, arr
    mv   t2, t0             # comparisons this pass
cmp:
    lw   t3, 0(t1)
    lw   t4, 4(t1)
    ble  t3, t4, noswap
    sw   t4, 0(t1)          # swap neighbours
    sw   t3, 4(t1)
noswap:
    addi t1, t1, 4
    addi t2, t2, -1
    bnez t2, cmp
    addi t0, t0, -1
    j    pass
done:
    la   t1, arr
    lw   a0, 0(t1)
    li   a7, 10
    ecall`,
};

export const EXAMPLES: readonly ExampleProgram[] = [SUM_TO_TEN, FACTORIAL_LOOP, FIBONACCI, SUM_ARRAY, FACTORIAL_RECURSIVE, FIB_RECURSIVE, BUBBLE_SORT];
