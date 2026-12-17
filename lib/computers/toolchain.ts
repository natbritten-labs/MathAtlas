/**
 * The whole tool chain in one call: compile a toy-language program (compiler.ts), assemble the
 * result (assembler.ts), run it on the single-cycle machine (cpu.ts) and run the interpreter on the
 * same syntax tree, so the two can be compared.
 */
import { assemble, type Program } from './assembler';
import { asmText, compile, interpret, type CompileError } from './compiler';
import { createMachine, run } from './cpu';

export interface ToolchainResult {
  errors: CompileError[];
  asm: string;
  program: Program | null;
  /** Instructions in the program text (static count). */
  size: number;
  /** Instructions the machine executed. */
  executed: number;
  machineOutput: string;
  machineFinished: boolean;
  machineError: string | null;
  interpreterOutput: string;
  interpreterFinished: boolean;
  agree: boolean;
}

export function compileAndRun(source: string, optimise: boolean, maxSteps = 100_000): ToolchainResult {
  const c = compile(source, { optimise });
  const empty = {
    asm: '',
    program: null,
    size: 0,
    executed: 0,
    machineOutput: '',
    machineFinished: false,
    machineError: null,
    interpreterOutput: '',
    interpreterFinished: false,
    agree: false,
  };
  if (c.errors.length || !c.ast) return { errors: c.errors, ...empty };
  const asm = asmText(c.asm);
  const program = assemble(asm);
  if (program.errors.length)
    return {
      ...empty,
      errors: program.errors.map((e) => ({
        line: e.line,
        column: 1,
        message: `the generated assembly did not assemble: ${e.message}`,
      })),
      asm,
    };
  const m = createMachine(program);
  const summary = run(m, maxSteps);
  const interp = interpret(c.ast, maxSteps);
  const machineFinished = summary.halted && !summary.error;
  return {
    errors: [],
    asm,
    program,
    size: program.text.length,
    executed: m.steps,
    machineOutput: m.output,
    machineFinished,
    machineError: summary.error,
    interpreterOutput: interp.output,
    interpreterFinished: interp.finished,
    agree: machineFinished && interp.finished && m.output === interp.output,
  };
}
