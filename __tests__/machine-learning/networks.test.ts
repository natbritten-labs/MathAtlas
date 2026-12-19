import { describe, expect, it } from 'vitest';
import { backward, input, neuronGraph, neuronLoss, numericalGradient, topologicalOrder } from '@/lib/machine-learning/autodiff';
import { adamStep, classify, createAdam, createMlp, forward, layerGradientNorms, lossAndGradient, meanLoss, parameterCount, predict, sgdStep } from '@/lib/machine-learning/mlp';
import { makeDataset, accuracy } from '@/lib/machine-learning/datasets';
import {
  applyDense,
  cnnAdamStep,
  cnnClassify,
  cnnLossAndGradient,
  cnnParameterCount,
  convolve,
  createCnnAdam,
  createTinyCnn,
  img,
  maxPool,
  pad,
  randomDense,
  relativeDifference,
  shift,
} from '@/lib/machine-learning/cnn';
import { DIGITS } from '@/lib/machine-learning/data/digits';
import { mulberry32 } from '@/lib/rl/random';

describe('scalar autodiff', () => {
  it('differentiates a graph where paths meet (product and sum rules)', () => {
    const x = input(3, 'x');
    const y = input(-2, 'y');
    const f = x.mul(y).add(x.square()).add(y.tanh().mul(x)); // xy + x² + x·tanh y
    backward(f);
    expect(x.grad).toBeCloseTo(-2 + 6 + Math.tanh(-2), 12);
    expect(y.grad).toBeCloseTo(3 + 3 * (1 - Math.tanh(-2) ** 2), 12);
  });

  it('matches finite differences for every op', () => {
    const fn = (v: number[]) => {
      const a = input(v[0], 'a');
      const b = input(v[1], 'b');
      return { a, b, out: a.mul(b).exp().add(a.div(b)).sub(b.sigmoid().log()).add(a.relu()) };
    };
    const at = [0.7, 1.3];
    const { a, b, out } = fn(at);
    backward(out);
    const num = numericalGradient((v) => fn(v).out.data, at);
    expect(a.grad).toBeCloseTo(num[0], 6);
    expect(b.grad).toBeCloseTo(num[1], 6);
  });

  it('the neuron graph gives the gradient of the neuron loss', () => {
    const v = { x1: 0.5, x2: -1, w1: 0.8, w2: 0.3, b: 0.1, target: 1 };
    const { loss, nodes } = neuronGraph(v);
    backward(loss);
    expect(loss.data).toBeCloseTo(neuronLoss(v), 14);
    const keys = ['w1', 'w2', 'b'] as const;
    const num = numericalGradient((p) => neuronLoss({ ...v, w1: p[0], w2: p[1], b: p[2] }), [v.w1, v.w2, v.b]);
    keys.forEach((k, i) => expect(nodes[k].grad).toBeCloseTo(num[i], 8));
    expect(topologicalOrder(loss).length).toBe(13);
  });
});

describe('MLP', () => {
  it('backpropagation agrees with finite differences for every activation and output', () => {
    for (const act of ['tanh', 'relu', 'sigmoid'] as const) {
      for (const out of ['softmax', 'linear'] as const) {
        const net = createMlp([2, 5, 4, out === 'softmax' ? 3 : 2], act, out, 7);
        const X = [[0.3, -0.8], [1.2, 0.4], [-0.5, 0.9]];
        const Y = out === 'softmax' ? [0, 2, 1] : [[0.1, -0.3], [1, 0.5], [0, 0]];
        const { grads } = lossAndGradient(net, X, Y);
        for (const [l, i] of [[0, 3], [1, 7], [2, 1]]) {
          const w = net.W[l];
          const orig = w[i];
          const h = 1e-6;
          w[i] = orig + h;
          const up = meanLoss(net, X, Y);
          w[i] = orig - h;
          const down = meanLoss(net, X, Y);
          w[i] = orig;
          expect(grads.W[l][i]).toBeCloseTo((up - down) / (2 * h), 6);
        }
      }
    }
  });

  it('learns XOR, which a single neuron cannot', () => {
    const X = [[0, 0], [0, 1], [1, 0], [1, 1]];
    const Y = [0, 1, 1, 0];
    const net = createMlp([2, 8, 2], 'tanh', 'softmax', 1);
    const opt = createAdam(net);
    for (let i = 0; i < 500; i++) adamStep(net, opt, lossAndGradient(net, X, Y).grads, 0.05);
    X.forEach((x, i) => expect(classify(net, x)).toBe(Y[i]));
  });

  it('training on the spirals reduces the loss and reaches high accuracy on fixed seeds', () => {
    const data = makeDataset('spirals', 300, 0.05, 4);
    const X = data.map((p) => [p.x, p.y]);
    const Y = data.map((p) => p.label);
    const net = createMlp([2, 16, 16, 2], 'tanh', 'softmax', 2);
    const opt = createAdam(net);
    const before = meanLoss(net, X, Y);
    for (let i = 0; i < 1500; i++) adamStep(net, opt, lossAndGradient(net, X, Y).grads, 0.02);
    expect(meanLoss(net, X, Y)).toBeLessThan(before / 4);
    expect(accuracy(data, (x, y) => classify(net, [x, y]))).toBeGreaterThan(0.95);
  });

  it('plain gradient descent lowers the loss of a regression net', () => {
    const X = Array.from({ length: 30 }, (_, i) => [-1 + i / 15]);
    const Y = X.map(([x]) => [Math.sin(3 * x)]);
    const net = createMlp([1, 12, 1], 'tanh', 'linear', 3);
    const l0 = meanLoss(net, X, Y);
    for (let i = 0; i < 300; i++) sgdStep(net, lossAndGradient(net, X, Y).grads, 0.2);
    expect(meanLoss(net, X, Y)).toBeLessThan(l0 / 3);
    expect(parameterCount(net)).toBe(12 + 12 + 12 + 1);
    expect(predict(net, [0.2]).length).toBe(1);
    expect(forward(net, [0.2]).length).toBe(3);
  });

  it('sigmoid gradients vanish with depth; ReLU with He initialisation keeps them', () => {
    const rng = mulberry32(5);
    const X = Array.from({ length: 16 }, () => Array.from({ length: 16 }, () => rng() * 2 - 1));
    const Y = X.map(() => [rng()]);
    const sizes = [16, ...new Array(10).fill(16), 1];
    const sig = layerGradientNorms(lossAndGradient(createMlp(sizes, 'sigmoid', 'linear', 1), X, Y).grads);
    const relu = layerGradientNorms(lossAndGradient(createMlp(sizes, 'relu', 'linear', 1), X, Y).grads);
    expect(sig[0] / sig[sig.length - 2]).toBeLessThan(1e-4);
    expect(relu[0] / relu[relu.length - 2]).toBeGreaterThan(1e-2);
  });
});

describe('convolution', () => {
  const rng = mulberry32(1);
  const x = img(12, 12, Array.from({ length: 144 }, (_, i) => ((i % 12) > 2 && (i % 12) < 9 && i > 30 && i < 110 ? rng() : 0)));
  const edge = [-1, 0, 1, -2, 0, 2, -1, 0, 1];

  it('is translation equivariant: conv(shift x) = shift(conv x) away from the border', () => {
    expect(relativeDifference(convolve(shift(x, 2, 1), edge), shift(convolve(x, edge), 2, 1))).toBeLessThan(1e-12);
  });

  it('a generic dense layer is not', () => {
    const W = randomDense(144, 3);
    expect(relativeDifference(applyDense(W, shift(x, 2, 1)), shift(applyDense(W, x), 2, 1))).toBeGreaterThan(0.5);
  });

  it('pools and pads', () => {
    const p = maxPool(img(4, 4, [1, 2, 0, 0, 3, 4, 0, 9, 0, 0, 0, 0, 0, 5, 0, 0]));
    expect(Array.from(p.data)).toEqual([4, 9, 5, 0]);
    const big = pad(img(2, 2, [1, 2, 3, 4]), 4, 4);
    expect(big.data[5]).toBe(1);
    expect(big.data[10]).toBe(4);
  });
});

describe('tiny CNN on the digits', () => {
  const X = DIGITS.map((d) => d.pixels);
  const Y = DIGITS.map((d) => d.label);

  it('has a gradient that matches finite differences', () => {
    const net = createTinyCnn(3, 2);
    const idx = [0, 1, 2, 3, 4];
    const { grads } = cnnLossAndGradient(net, X, Y, idx);
    for (const [key, i] of [['filters', 4], ['dense', 11], ['fbias', 1], ['dbias', 3]] as const) {
      const p = net[key];
      const orig = p[i];
      p[i] = orig + 1e-6;
      const up = cnnLossAndGradient(net, X, Y, idx).loss;
      p[i] = orig - 1e-6;
      const down = cnnLossAndGradient(net, X, Y, idx).loss;
      p[i] = orig;
      expect(grads[key][i]).toBeCloseTo((up - down) / 2e-6, 5);
    }
  });

  it('learns to read held-out digits', () => {
    const net = createTinyCnn(6, 1);
    expect(cnnParameterCount(net)).toBe(6 * 9 + 6 + 10 * 54 + 10);
    const opt = createCnnAdam(net);
    const rng = mulberry32(9);
    const train = Array.from({ length: 640 }, (_, i) => i);
    for (let s = 0; s < 400; s++) {
      const batch = Array.from({ length: 32 }, () => train[Math.floor(rng() * train.length)]);
      cnnAdamStep(net, opt, cnnLossAndGradient(net, X, Y, batch).grads, 0.01);
    }
    let ok = 0;
    for (let i = 640; i < 800; i++) if (cnnClassify(net, X[i]) === Y[i]) ok++;
    expect(ok / 160).toBeGreaterThan(0.85);
  });
});
