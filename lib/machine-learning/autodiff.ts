/**
 * Reverse-mode automatic differentiation on scalars. Each Value remembers the operation that made
 * it and its inputs; backward() visits the graph from the output back to the inputs, multiplying
 * each upstream gradient by a local derivative and adding the products where paths meet. That is
 * the chain rule, organised so one backward pass gives the derivative with respect to every input
 * at once (Linnainmaa, 1970; for neural networks, Rumelhart, Hinton and Williams, 1986).
 */

export type Op = 'input' | '+' | '−' | '×' | '÷' | 'square' | 'exp' | 'log' | 'tanh' | 'σ' | 'relu';

let nextId = 0;

export class Value {
  readonly id = nextId++;
  grad = 0;
  constructor(
    public data: number,
    public readonly parents: Value[] = [],
    public readonly op: Op = 'input',
    public label = '',
    /** ∂(this)/∂(parent k), filled in by the operation. */
    public readonly local: number[] = [],
  ) {}

  add(o: Value | number) {
    const b = wrap(o);
    return new Value(this.data + b.data, [this, b], '+', '', [1, 1]);
  }
  sub(o: Value | number) {
    const b = wrap(o);
    return new Value(this.data - b.data, [this, b], '−', '', [1, -1]);
  }
  mul(o: Value | number) {
    const b = wrap(o);
    return new Value(this.data * b.data, [this, b], '×', '', [b.data, this.data]);
  }
  div(o: Value | number) {
    const b = wrap(o);
    return new Value(this.data / b.data, [this, b], '÷', '', [1 / b.data, -this.data / (b.data * b.data)]);
  }
  square() {
    return new Value(this.data * this.data, [this], 'square', '', [2 * this.data]);
  }
  exp() {
    const e = Math.exp(this.data);
    return new Value(e, [this], 'exp', '', [e]);
  }
  log() {
    return new Value(Math.log(this.data), [this], 'log', '', [1 / this.data]);
  }
  tanh() {
    const t = Math.tanh(this.data);
    return new Value(t, [this], 'tanh', '', [1 - t * t]);
  }
  sigmoid() {
    const s = 1 / (1 + Math.exp(-this.data));
    return new Value(s, [this], 'σ', '', [s * (1 - s)]);
  }
  relu() {
    return new Value(Math.max(0, this.data), [this], 'relu', '', [this.data > 0 ? 1 : 0]);
  }
  named(label: string) {
    this.label = label;
    return this;
  }
}

const wrap = (o: Value | number) => (o instanceof Value ? o : new Value(o, [], 'input', String(o)));

export function input(data: number, label: string): Value {
  return new Value(data, [], 'input', label);
}

/** Every node reachable from root, parents before children. */
export function topologicalOrder(root: Value): Value[] {
  const order: Value[] = [];
  const seen = new Set<Value>();
  const visit = (v: Value) => {
    if (seen.has(v)) return;
    seen.add(v);
    for (const p of v.parents) visit(p);
    order.push(v);
  };
  visit(root);
  return order;
}

/**
 * Fill in .grad on every node: ∂root/∂node. Returns the order in which nodes were finished, from
 * the root back to the inputs, so a demo can replay the backward pass one node at a time.
 */
export function backward(root: Value): Value[] {
  const order = topologicalOrder(root);
  for (const v of order) v.grad = 0;
  root.grad = 1;
  const reversed = order.slice().reverse();
  for (const v of reversed) v.parents.forEach((p, k) => (p.grad += v.local[k] * v.grad));
  return reversed;
}

/** Central finite difference (f(x + h) − f(x − h)) / 2h for each coordinate. */
export function numericalGradient(f: (x: number[]) => number, x: readonly number[], h = 1e-5): number[] {
  return x.map((_, i) => {
    const up = x.slice();
    const down = x.slice();
    up[i] += h;
    down[i] -= h;
    return (f(up) - f(down)) / (2 * h);
  });
}

export interface NeuronInputs {
  x1: number;
  x2: number;
  w1: number;
  w2: number;
  b: number;
  target: number;
}

/**
 * One neuron and its loss as a computation graph: z = w₁x₁ + w₂x₂ + b, a = σ(z), L = (a − t)².
 * Returns the loss node and the named nodes for drawing.
 */
export function neuronGraph(v: NeuronInputs): { loss: Value; nodes: Record<string, Value> } {
  const x1 = input(v.x1, 'x₁');
  const w1 = input(v.w1, 'w₁');
  const x2 = input(v.x2, 'x₂');
  const w2 = input(v.w2, 'w₂');
  const b = input(v.b, 'b');
  const t = input(v.target, 't');
  const p1 = w1.mul(x1).named('w₁x₁');
  const p2 = w2.mul(x2).named('w₂x₂');
  const s = p1.add(p2).named('sum');
  const z = s.add(b).named('z');
  const a = z.sigmoid().named('a');
  const d = a.sub(t).named('a − t');
  const loss = d.square().named('L');
  return { loss, nodes: { x1, w1, x2, w2, b, t, p1, p2, s, z, a, d, loss } };
}

/** The neuron's loss as a plain function of its parameters, for finite differences. */
export function neuronLoss(v: NeuronInputs): number {
  const z = v.w1 * v.x1 + v.w2 * v.x2 + v.b;
  const a = 1 / (1 + Math.exp(-z));
  return (a - v.target) ** 2;
}
