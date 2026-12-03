/**
 * Tiny scalar reverse-mode automatic differentiation — the "micrograd" pattern.
 *
 * Every Value is a node in a computational DAG. Operations build the graph by
 * creating new Values whose `prev` references their parents and whose
 * `_backward` closure knows how to push gradients backward through that op.
 *
 * Forward pass: just compute and store `data`.
 * Backward pass: topologically sort, set the seed grad on the output to 1, then
 * call `_backward` in reverse order. Each call multiplies the local derivative
 * by the upstream grad and accumulates onto the parents — the chain rule, one
 * edge at a time.
 *
 * This is the entire mathematical core of every neural-network training loop.
 */

type Op = 'leaf' | 'add' | 'mul' | 'sub' | 'square' | 'tanh' | 'sigmoid';

export class Value {
  data: number;
  grad: number;
  prev: Value[];
  op: Op;
  /** Push grad onto each parent using this node's local derivative. */
  _backward: () => void;

  constructor(data: number, prev: Value[] = [], op: Op = 'leaf') {
    this.data = data;
    this.grad = 0;
    this.prev = prev;
    this.op = op;
    this._backward = () => {};
  }

  add(other: Value | number): Value {
    const b = other instanceof Value ? other : new Value(other);
    const out = new Value(this.data + b.data, [this, b], 'add');
    out._backward = () => {
      // d(a+b)/da = 1, d(a+b)/db = 1
      this.grad += out.grad;
      b.grad += out.grad;
    };
    return out;
  }

  mul(other: Value | number): Value {
    const b = other instanceof Value ? other : new Value(other);
    const out = new Value(this.data * b.data, [this, b], 'mul');
    out._backward = () => {
      // d(a*b)/da = b, d(a*b)/db = a
      this.grad += b.data * out.grad;
      b.grad += this.data * out.grad;
    };
    return out;
  }

  sub(other: Value | number): Value {
    const b = other instanceof Value ? other : new Value(other);
    const out = new Value(this.data - b.data, [this, b], 'sub');
    out._backward = () => {
      this.grad += out.grad;
      b.grad += -out.grad;
    };
    return out;
  }

  square(): Value {
    const out = new Value(this.data * this.data, [this], 'square');
    out._backward = () => {
      // d(x^2)/dx = 2x
      this.grad += 2 * this.data * out.grad;
    };
    return out;
  }

  tanh(): Value {
    const t = Math.tanh(this.data);
    const out = new Value(t, [this], 'tanh');
    out._backward = () => {
      // d(tanh x)/dx = 1 - tanh^2(x)
      this.grad += (1 - t * t) * out.grad;
    };
    return out;
  }

  sigmoid(): Value {
    const s = 1 / (1 + Math.exp(-this.data));
    const out = new Value(s, [this], 'sigmoid');
    out._backward = () => {
      // d(sigmoid x)/dx = sigmoid(x) * (1 - sigmoid(x))
      this.grad += s * (1 - s) * out.grad;
    };
    return out;
  }

  /**
   * Run the backward pass starting from this node.
   * Topologically sorts the DAG (parents before children), seeds this.grad = 1,
   * then walks the reversed order calling each node's _backward. After this
   * runs, every Value reachable from `this` has its .grad populated.
   */
  backward(): void {
    const topo: Value[] = [];
    const visited = new Set<Value>();
    const build = (v: Value) => {
      if (visited.has(v)) return;
      visited.add(v);
      for (const p of v.prev) build(p);
      topo.push(v);
    };
    build(this);

    // Zero grads on every node we reached
    for (const v of topo) v.grad = 0;
    this.grad = 1;
    // Reverse topo order: child grads ready before parent grads computed
    for (let i = topo.length - 1; i >= 0; i--) topo[i]._backward();
  }
}

/** Convenience constructor — `v(3.0)` reads better than `new Value(...)`. */
export function v(data: number): Value {
  return new Value(data, [], 'leaf');
}

/**
 * The single-edge local derivative for one operation, evaluated at the
 * parent values. Used by ComputationGraphDemo to label the edges that flow
 * backward through the graph.
 */
export function localDerivative(node: Value, parentIndex: number): number {
  const p = node.prev[parentIndex];
  if (!p) return 0;
  switch (node.op) {
    case 'add':
      return 1;
    case 'sub':
      return parentIndex === 0 ? 1 : -1;
    case 'mul': {
      const other = node.prev[1 - parentIndex];
      return other ? other.data : 0;
    }
    case 'square':
      return 2 * p.data;
    case 'tanh':
      return 1 - node.data * node.data;
    case 'sigmoid':
      return node.data * (1 - node.data);
    default:
      return 0;
  }
}

/** Topological sort of the DAG rooted at `root` (parents before children). */
export function topoSort(root: Value): Value[] {
  const topo: Value[] = [];
  const visited = new Set<Value>();
  const build = (v: Value) => {
    if (visited.has(v)) return;
    visited.add(v);
    for (const p of v.prev) build(p);
    topo.push(v);
  };
  build(root);
  return topo;
}
