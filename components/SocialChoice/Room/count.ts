import * as THREE from 'three';
import { screenFiller } from '@/components/shared/room/stage';
import type { DishRule } from '@/lib/social-choice/enamel';
import type { Point } from '@/lib/social-choice/spatial';

/** How far past the dish the picture reaches, so that nothing goes wrong at its edge */
const MARGIN = 1.04;
const RULES: DishRule[] = ['plurality', 'irv', 'borda', 'condorcet'];
/** Each crowd is counted along this many parallel lines, this far apart, in spreads. Together they hold all but 3 voters in 10,000. */
const LINES = 56;
const STEP = 0.13;

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = 0.5 * position.xy + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/**
 * Counts the crowd gathered round each point. The crowd is cut into parallel
 * lines. Along a line gem i is the nearest on one stretch, whose ends slide
 * evenly from line to line, and the normal law gives the share on it. This is
 * another way of adding up than the one in lib/social-choice/enamel.ts, and
 * the two agree. The lines are laid well askew of every halfway line between
 * two gems, so that no end ever jumps.
 */
const TALLY = /* glsl */ `
  varying vec2 vUv;
  uniform vec2 uReach;
  uniform vec2 uGems[5];
  uniform vec2 uAlong;
  uniform float uSpread;
  uniform int uRule;
  vec2 meet[25];  // where i and j are equally near: at x + y v on line v
  bool ahead[25]; // whether i is the nearer one beyond that
  bool alive[5];
  float got[5];

  /** Share of a normal spread below z */
  float below(float z) {
    float x = abs(z) * 0.70710678, t = 1.0 / (1.0 + 0.3275911 * x);
    float e = 1.0 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-x * x);
    return z < 0.0 ? 0.5 - 0.5 * e : 0.5 + 0.5 * e;
  }
  /** First choices among the gems still in */
  void tally() {
    for (int i = 0; i < 5; i++) got[i] = 0.0;
    for (int k = 0; k < ${LINES}; k++) {
      float v = (float(k) - ${((LINES - 1) / 2).toFixed(1)}) * ${STEP};
      float w = exp(-0.5 * v * v);
      for (int i = 0; i < 5; i++) {
        if (!alive[i]) continue;
        float lo = -9.0, hi = 9.0;
        for (int j = 0; j < 5; j++) {
          if (j == i || !alive[j]) continue;
          float u = meet[i * 5 + j].x + meet[i * 5 + j].y * v;
          if (ahead[i * 5 + j]) lo = max(lo, u); else hi = min(hi, u);
        }
        if (hi > lo) got[i] += w * (below(hi) - below(lo));
      }
    }
  }
  int most() {
    int best = -1;
    for (int i = 0; i < 5; i++) if (alive[i] && (best < 0 || got[i] > got[best])) best = i;
    return best;
  }

  void main() {
    vec2 p = (vUv * 2.0 - 1.0) * uReach;
    vec2 to[5];
    float near[5];
    for (int i = 0; i < 5; i++) {
      to[i] = (uGems[i] - p) / uSpread;
      near[i] = dot(to[i], to[i]);
      alive[i] = true;
      got[i] = 0.0;
    }
    if (uRule < 2) {
      vec2 aside = vec2(-uAlong.y, uAlong.x);
      for (int i = 0; i < 5; i++) for (int j = 0; j < 5; j++) if (i != j) {
        vec2 apart = 2.0 * (to[i] - to[j]);
        float lean = dot(apart, uAlong);
        ahead[i * 5 + j] = lean > 0.0;
        meet[i * 5 + j] = vec2(near[i] - near[j], -dot(apart, aside)) / (abs(lean) < 1e-6 ? 1e-6 : lean);
      }
      tally();
      // Run-off: the last one drops out and the rest are counted again, until one is left
      if (uRule == 1) for (int turn = 0; turn < 4; turn++) {
        int last = -1;
        for (int i = 0; i < 5; i++) if (alive[i] && (last < 0 || got[i] < got[last])) last = i;
        alive[last] = false;
        if (turn < 3) tally();
      }
    } else for (int i = 0; i < 5; i++) for (int j = 0; j < 5; j++) if (i != j) {
      // Two gems split a normal crowd along the line halfway between them
      float share = below((near[j] - near[i]) / (2.0 * max(length(to[i] - to[j]), 1e-6)));
      got[i] += uRule == 2 ? share : share > 0.5 ? 1.0 : 0.0;
    }
    int w = most();
    gl_FragColor = vec4(w == 0, w == 1, w == 2, w == 3);
  }
`;

/**
 * From one picture to the next. Behind the front is exactly the new count and
 * ahead of it exactly the old one. Between them, for show, both are smeared
 * like soft glass, so that the borders round off and flow.
 */
const MELT = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uA, uB, uStamp;
  uniform vec2 uStep;
  uniform float uSince;
  uniform bool uFirst;
  void main() {
    float age = uSince - texture2D(uStamp, vUv).r;
    float soft = smoothstep(-0.5, 0.35, age) * (1.0 - smoothstep(0.5, 2.7, age));
    float wide = 0.85 + 23.0 * soft * soft;
    vec4 sum = vec4(0.0);
    float all = 0.0;
    float stride = max(1.0, wide / 5.0);
    for (int k = -12; k <= 12; k++) {
      float x = float(k) * stride;
      float w = exp(-0.5 * x * x / (wide * wide));
      vec2 at = vUv + uStep * x;
      vec4 c = texture2D(uB, at);
      if (uFirst) c = mix(texture2D(uA, at), c, smoothstep(0.0, 0.9, uSince - texture2D(uStamp, at).r));
      sum += w * c;
      all += w;
    }
    gl_FragColor = sum / all;
  }
`;

/** Points right beside a border: how far off it is, to a fraction of a pixel, and which gem's field they are in */
const EDGE = /* glsl */ `
  uniform sampler2D uField;
  float[5] shares(ivec2 q) {
    vec4 c = texelFetch(uField, clamp(q, ivec2(0), textureSize(uField, 0) - 1), 0);
    return float[5](c.r, c.g, c.b, c.a, 1.0 - c.r - c.g - c.b - c.a);
  }
  void main() {
    ivec2 q = ivec2(gl_FragCoord.xy);
    float[5] c = shares(q);
    int a = 0, b = -1;
    for (int i = 1; i < 5; i++) if (c[i] > c[a]) a = i;
    for (int i = 0; i < 5; i++) if (i != a && (b < 0 || c[i] > c[b])) b = i;
    float[5] e = shares(q + ivec2(1, 0)), w = shares(q - ivec2(1, 0)), n = shares(q + ivec2(0, 1)), s = shares(q - ivec2(0, 1));
    vec2 up = 0.5 * vec2((e[a] - e[b]) - (w[a] - w[b]), (n[a] - n[b]) - (s[a] - s[b]));
    vec2 off = -up * (c[a] - c[b]) / max(dot(up, up), 1e-8);
    if (dot(up, up) < 1e-6 || dot(off, off) > 1.7) off = vec2(200.0);
    gl_FragColor = vec4(off, float(a), 1.0);
  }
`;

/** Pass the nearest border on from neighbour to neighbour, with strides that halve */
const SPREADING = /* glsl */ `
  uniform sampler2D uEdge;
  uniform int uStride;
  void main() {
    ivec2 q = ivec2(gl_FragCoord.xy), size = textureSize(uEdge, 0);
    vec4 best = texelFetch(uEdge, q, 0);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
      ivec2 s = ivec2(x, y) * uStride, at = q + s;
      if (at.x < 0 || at.y < 0 || at.x >= size.x || at.y >= size.y) continue;
      vec2 off = texelFetch(uEdge, at, 0).xy;
      if (off.x > 150.0) continue;
      off += vec2(s);
      if (dot(off, off) < dot(best.xy, best.xy)) best.xy = off;
    }
    gl_FragColor = best;
  }
`;

/** The direction furthest from every halfway line between two gems */
function askew(places: readonly Point[]): number {
  const halfway = places.flatMap((p, i) => places.slice(0, i).map((q) => Math.atan2(q[0] - p[0], p[1] - q[1])));
  let [best, clear] = [0, -1];
  for (let k = 0; k < 90; k++) {
    const t = (k / 90) * Math.PI;
    const least = Math.min(...halfway.map((h) => Math.abs(Math.sin(t - h))));
    if (least > clear) { clear = least; best = t; }
  }
  return best;
}

const STAMPS = 192;

/**
 * The picture on the dish. `map` holds, for each place, the way to the nearest
 * border (in its own pixels) and the number of the gem that wins there.
 * `stamp` holds the moment, after the last change, at which the front arrives.
 */
export function createCount(renderer: THREE.WebGLRenderer, wide: number, shape: Point) {
  const reach = new THREE.Vector2(shape[0] * MARGIN, shape[1] * MARGIN);
  const tall = Math.round((wide * reach.y) / reach.x);
  const target = (type: THREE.TextureDataType, filter: THREE.MagnificationTextureFilter) =>
    new THREE.WebGLRenderTarget(wide, tall, { type, depthBuffer: false, minFilter: filter, magFilter: filter });
  let [before, after] = [0, 1].map(() => target(THREE.UnsignedByteType, THREE.LinearFilter));
  const soft = [0, 1].map(() => target(THREE.HalfFloatType, THREE.LinearFilter));
  let [from, to] = [0, 1].map(() => target(THREE.HalfFloatType, THREE.LinearFilter));

  const stamps = new Uint16Array(STAMPS * STAMPS);
  const stamp = new THREE.DataTexture(stamps, STAMPS, STAMPS, THREE.RedFormat, THREE.HalfFloatType);
  stamp.minFilter = stamp.magFilter = THREE.LinearFilter;

  const material = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
    new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const gems = { value: Array.from({ length: 5 }, () => new THREE.Vector2()) };
  const tally = material(TALLY, { uReach: { value: reach }, uGems: gems, uAlong: { value: new THREE.Vector2(1, 0) }, uSpread: { value: 1 }, uRule: { value: 0 } });
  const melt = material(MELT, { uA: { value: null }, uB: { value: null }, uStamp: { value: stamp }, uStep: { value: new THREE.Vector2() }, uSince: { value: 0 }, uFirst: { value: true } });
  const edge = material(EDGE, { uField: { value: null } });
  const spreading = material(SPREADING, { uEdge: { value: null }, uStride: { value: 1 } });
  const page = screenFiller(tally);
  const scene = new THREE.Scene();
  scene.add(page);
  const eye = new THREE.Camera();
  const paint = (m: THREE.ShaderMaterial, onto: THREE.WebGLRenderTarget) => {
    page.material = m;
    renderer.setRenderTarget(onto);
    renderer.render(scene, eye);
    renderer.setRenderTarget(null);
  };
  let last = 0; // when the front has passed everywhere, and all has set

  return {
    reach, stamp,
    /** One of its pixels, as a length on the dish */
    texel: (2 * reach.x) / wide,
    get map() { return from.texture; },
    /** When the last change is over */
    get last() { return last; },
    count(rule: DishRule, places: readonly Point[], spread: number, fresh: boolean) {
      if (fresh) [before, after] = [after, before];
      gems.value.forEach((v, i) => v.set(...places[i]));
      const t = askew(places);
      tally.uniforms.uAlong.value.set(Math.cos(t), Math.sin(t));
      tally.uniforms.uSpread.value = spread;
      tally.uniforms.uRule.value = RULES.indexOf(rule);
      paint(tally, after);
    },
    /** Set the moment at which the front reaches each place */
    front(arrives: (x: number, y: number) => number) {
      last = 0;
      for (let j = 0; j < STAMPS; j++) for (let i = 0; i < STAMPS; i++) {
        const [x, y] = [((2 * (i + 0.5)) / STAMPS - 1) * reach.x, ((2 * (j + 0.5)) / STAMPS - 1) * reach.y];
        const t = arrives(x, y);
        if ((x / shape[0]) ** 2 + (y / shape[1]) ** 2 < 1.05) last = Math.max(last, t);
        stamps[j * STAMPS + i] = THREE.DataUtils.toHalfFloat(t);
      }
      stamp.needsUpdate = true;
      last += 2.8;
    },
    draw(since: number) {
      const u = melt.uniforms;
      u.uSince.value = since;
      u.uA.value = before.texture;
      u.uB.value = after.texture;
      u.uFirst.value = true;
      u.uStep.value.set(1 / wide, 0);
      paint(melt, soft[0]);
      u.uB.value = soft[0].texture;
      u.uFirst.value = false;
      u.uStep.value.set(0, 1 / tall);
      paint(melt, soft[1]);
      edge.uniforms.uField.value = soft[1].texture;
      paint(edge, from);
      for (const stride of [32, 16, 8, 4, 2, 1, 1]) {
        spreading.uniforms.uEdge.value = from.texture;
        spreading.uniforms.uStride.value = stride;
        paint(spreading, to);
        [from, to] = [to, from];
      }
    },
    dispose() {
      for (const t of [before, after, ...soft, from, to]) t.dispose();
      for (const m of [tally, melt, edge, spreading]) m.dispose();
      stamp.dispose();
      page.geometry.dispose();
    },
  };
}
