/**
 * A linear probe: logistic regression from a model's residual-stream vectors to a yes-or-no property of each
 * token. If a straight line (a hyperplane) separates the two answers on text the probe never saw, the property can
 * be read off the stream linearly at that layer. That shows the information is there, not that the model uses it.
 */

/**
 * Whether each token lies inside a quotation: true when an odd number of double quotes come before it. Tokens that
 * contain a quote mark themselves are ambiguous and get null, and are left out of training and testing.
 */
export function insideQuotes(pieces: readonly string[]): (boolean | null)[] {
  let open = false;
  return pieces.map((p) => {
    const marks = (p.match(/"/g) ?? []).length;
    if (marks) {
      open = marks % 2 ? !open : open;
      return null;
    }
    return open;
  });
}

export interface Probe {
  weights: Float64Array;
  bias: number;
  mean: Float64Array;
  scale: Float64Array;
}

/**
 * Fit a probe by full-batch gradient descent on the log loss, with features standardised to mean 0 and variance 1,
 * the two answers weighted equally however unequal their counts, and a small L2 penalty. `rows` holds n vectors of
 * length d, one after another.
 */
export function fitProbe(rows: Float32Array, labels: readonly boolean[], d: number, steps = 200, rate = 0.5, l2 = 1e-3): Probe {
  const n = labels.length;
  const mean = new Float64Array(d);
  const scale = new Float64Array(d);
  for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) mean[j] += rows[i * d + j] / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < d; j++) {
      const u = rows[i * d + j] - mean[j];
      scale[j] += (u * u) / n;
    }
  for (let j = 0; j < d; j++) scale[j] = 1 / Math.sqrt(scale[j] + 1e-8);
  const x = new Float64Array(n * d);
  for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) x[i * d + j] = (rows[i * d + j] - mean[j]) * scale[j];
  const yes = labels.filter(Boolean).length;
  const weightYes = yes ? n / (2 * yes) : 0;
  const weightNo = n - yes ? n / (2 * (n - yes)) : 0;
  const w = new Float64Array(d);
  let b = 0;
  const g = new Float64Array(d);
  for (let s = 0; s < steps; s++) {
    g.fill(0);
    let gb = 0;
    for (let i = 0; i < n; i++) {
      let z = b;
      for (let j = 0; j < d; j++) z += w[j] * x[i * d + j];
      const err = (1 / (1 + Math.exp(-z)) - (labels[i] ? 1 : 0)) * (labels[i] ? weightYes : weightNo);
      gb += err / n;
      for (let j = 0; j < d; j++) g[j] += (err * x[i * d + j]) / n;
    }
    for (let j = 0; j < d; j++) w[j] -= rate * (g[j] + l2 * w[j]);
    b -= rate * gb;
  }
  return { weights: w, bias: b, mean, scale };
}

/** The probe's probability that each row has the property. */
export function probeScores(p: Probe, rows: Float32Array, d: number): Float64Array {
  const n = rows.length / d;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let z = p.bias;
    for (let j = 0; j < d; j++) z += p.weights[j] * (rows[i * d + j] - p.mean[j]) * p.scale[j];
    out[i] = 1 / (1 + Math.exp(-z));
  }
  return out;
}

/**
 * Balanced accuracy: the share of yes rows the probe calls yes (probability above a half) and the share of no rows it
 * calls no, averaged. A probe that guesses, or always gives the commoner answer, scores 50% however unequal the counts.
 */
export function probeAccuracy(scores: ArrayLike<number>, labels: readonly boolean[]): number {
  let yes = 0;
  let no = 0;
  let yesRight = 0;
  let noRight = 0;
  for (let i = 0; i < labels.length; i++) {
    if (labels[i]) {
      yes++;
      if (scores[i] > 0.5) yesRight++;
    } else {
      no++;
      if (scores[i] <= 0.5) noRight++;
    }
  }
  return yes && no ? (yesRight / yes + noRight / no) / 2 : NaN;
}
