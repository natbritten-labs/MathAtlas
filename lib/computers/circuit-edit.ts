/**
 * Editing operations for circuits built by the reader: add and remove gates, connect and
 * disconnect wires, change a gate's kind. Each returns a new circuit; none throws. Ids are
 * generated (A, B, C… for inputs; Y, Z… for outputs; G1, G2… for gates).
 */
import { ARITY, type Circuit, type GateKind } from './logic';
import type { CircuitLayout } from './layout';

export const MAX_EDIT_GATES = 40;

export interface EditableCircuit {
  circuit: Circuit;
  layout: CircuitLayout;
  /** Switch positions of the INPUT gates. */
  inputs: Record<string, 0 | 1>;
}

const INPUT_NAMES = 'ABCDEFGHJKLMNPQRSTUVW'.split('');
const OUTPUT_NAMES = ['Y', 'Z', 'Y2', 'Z2', 'Y3', 'Z3', 'Y4', 'Z4'];

export function freshId(c: Circuit, kind: GateKind): string {
  const used = new Set(c.gates.map((g) => g.id));
  if (kind === 'INPUT') return INPUT_NAMES.find((n) => !used.has(n)) ?? `I${c.gates.length}`;
  if (kind === 'OUTPUT') return OUTPUT_NAMES.find((n) => !used.has(n)) ?? `O${c.gates.length}`;
  for (let k = 1; ; k++) if (!used.has(`G${k}`)) return `G${k}`;
}

export function addGate(e: EditableCircuit, kind: GateKind, x: number, y: number): EditableCircuit {
  if (e.circuit.gates.length >= MAX_EDIT_GATES) return e;
  const id = freshId(e.circuit, kind);
  const gate = { id, kind, inputs: [] as string[], label: kind === 'INPUT' || kind === 'OUTPUT' ? id : undefined };
  return {
    circuit: { gates: [...e.circuit.gates, gate] },
    layout: { ...e.layout, [id]: { x, y } },
    inputs: kind === 'INPUT' ? { ...e.inputs, [id]: 0 } : e.inputs,
  };
}

export function removeGate(e: EditableCircuit, id: string): EditableCircuit {
  const gates = e.circuit.gates.filter((g) => g.id !== id).map((g) => ({ ...g, inputs: g.inputs.filter((i) => i !== id) }));
  const layout = { ...e.layout };
  delete layout[id];
  const inputs = { ...e.inputs };
  delete inputs[id];
  return { circuit: { gates }, layout, inputs };
}

/** Why a wire from `from` to `to` cannot be added, or null if it can. */
export function connectProblem(c: Circuit, from: string, to: string): string | null {
  const a = c.gates.find((g) => g.id === from);
  const b = c.gates.find((g) => g.id === to);
  if (!a || !b) return 'pick two gates';
  if (a.kind === 'OUTPUT') return `${a.label ?? a.id} is an output lamp; wires start from inputs and gates`;
  if (b.kind === 'INPUT' || b.kind === 'CONST0' || b.kind === 'CONST1') return `${b.label ?? b.id} has no inputs; wires end at gates and lamps`;
  const max = ARITY[b.kind][1];
  if (b.inputs.length >= max) return `${b.label ?? b.id} already has ${max} input${max === 1 ? '' : 's'}; remove one first`;
  return null;
}

/** Wire `from`'s output to the next free input of `to`. Returns the circuit unchanged if not allowed. */
export function connect(e: EditableCircuit, from: string, to: string): EditableCircuit {
  if (connectProblem(e.circuit, from, to)) return e;
  return { ...e, circuit: { gates: e.circuit.gates.map((g) => (g.id === to ? { ...g, inputs: [...g.inputs, from] } : g)) } };
}

/** Set input pin `pin` of gate `to` to read from `from` (or remove it with null). */
export function setInput(e: EditableCircuit, to: string, pin: number, from: string | null): EditableCircuit {
  return {
    ...e,
    circuit: {
      gates: e.circuit.gates.map((g) => {
        if (g.id !== to) return g;
        const inputs = [...g.inputs];
        if (from === null) inputs.splice(pin, 1);
        else if (pin < inputs.length) inputs[pin] = from;
        else if (inputs.length < ARITY[g.kind][1]) inputs.push(from);
        return { ...g, inputs };
      }),
    },
  };
}

/** Change a logic gate's kind, trimming its inputs to fit. Inputs and outputs keep their kind. */
export function setKind(e: EditableCircuit, id: string, kind: GateKind): EditableCircuit {
  return {
    ...e,
    circuit: {
      gates: e.circuit.gates.map((g) => (g.id === id && g.kind !== 'INPUT' && g.kind !== 'OUTPUT' ? { ...g, kind, inputs: g.inputs.slice(0, ARITY[kind][1]) } : g)),
    },
  };
}

export const moveGate = (e: EditableCircuit, id: string, x: number, y: number): EditableCircuit => ({ ...e, layout: { ...e.layout, [id]: { x, y } } });

export const toggleInput = (e: EditableCircuit, id: string): EditableCircuit => ({ ...e, inputs: { ...e.inputs, [id]: e.inputs[id] === 1 ? 0 : 1 } });

/** Minimum inputs of a kind, for sanitizeCircuit. */
export const minInputs = (kind: string) => ARITY[kind as GateKind]?.[0] ?? 0;
