/** The painting on the porcelain: every flower, wave and band is made of brushstrokes, laid down on a flat sheet */
import * as THREE from 'three';

export type Dot = [number, number];

/** Kinds of stroke: a line from a fine brush, a loaded wash that dries darker at its edge, a broad ground, and wax that keeps the cobalt off */
const LINE = 0;
const WASH = 1;
export const GROUND = 2;
export const WAX = 3;

/** What part of the sheet's height goes to the outside, the band inside the rim, the handles, and the flower on the floor inside */
export const SHEET = { out: 0.58, inner: [0.595, 0.685], strip: [0.7, 0.88], eye: [0.895, 1] } as const;
/** How far below the rim the band inside reaches */
export const INNER = 0.2;
/** How far the flower on the floor reaches from its middle */
export const EYE = 0.32;

export function dice(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How wide a stroke is along its length, as a share of its widest */
export type Swell = (t: number) => number;
const steady: Swell = (t) => Math.min(1, 7 * t + 0.55, 7 * (1 - t) + 0.35);
const pressed: Swell = (t) => Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * t) ** 0.7) ** 0.8;
const tapered: Swell = (t) => (0.25 + 0.75 * Math.min(1, 5 * t)) * (1 - t) ** 0.6;

/**
 * Collects strokes. x and y are lengths on the body: x round it, which comes back to the start after
 * `round`, and y up its side. Each stroke lies over the ones before it, so that petals overlap.
 */
export class Brush {
  private at: number[] = [];
  private brush: number[] = [];
  private ink: number[] = [];
  private index: number[] = [];
  constructor(readonly round: number, readonly rand: () => number) {}

  stroke(points: Dot[], wide: number, ink: number, kind: number, swell: Swell = steady) {
    const n = points.length;
    if (n < 2) return;
    const along = [0];
    for (let i = 1; i < n; i++) along.push(along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const long = along[n - 1] || 1;
    let [lo, hi] = [Infinity, -Infinity];
    for (const [x] of points) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
    const seed = this.rand() * 100;
    // A stroke across the seam is laid on both sides of it
    for (let turn = Math.ceil((-wide - hi) / this.round); turn * this.round + lo - wide < this.round; turn++) {
      const base = this.at.length / 2;
      for (let i = 0; i < n; i++) {
        const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(n - 1, i + 1)]];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
        const t = along[i] / long;
        const w = Math.max(0.0012, wide * swell(t));
        for (const side of [-1, 1]) {
          this.at.push(points[i][0] + turn * this.round + side * nx * (w + 0.003), points[i][1] + side * ny * (w + 0.003));
          this.brush.push(along[i], (side * (w + 0.003)) / w, w, long);
          this.ink.push(ink, kind, seed);
        }
        if (i) this.index.push(base + 2 * i - 2, base + 2 * i - 1, base + 2 * i, base + 2 * i - 1, base + 2 * i + 1, base + 2 * i);
      }
    }
  }
  draw(points: Dot[], wide = 0.004, ink = 0.95, swell: Swell = steady) { this.stroke(points, wide, ink, LINE, swell); }
  fill(points: Dot[], wide: number, ink: number, swell: Swell = pressed) { this.stroke(points, wide, ink, WASH, swell); }

  /** A petal or leaf along a spine: a wash, an outline, and veins */
  petal(spine: Dot[], wide: number, ink = 0.5, veins = 2, swell: Swell = pressed) {
    this.fill(spine, wide, ink, swell);
    const n = spine.length;
    const edge = (side: number, share: number, from = 0, to = 1): Dot[] => spine.map((p, i): Dot => {
      const [a, b] = [spine[Math.max(0, i - 1)], spine[Math.min(n - 1, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = side * share * wide * swell(i / (n - 1));
      return [p[0] - ((b[1] - a[1]) / l) * w, p[1] + ((b[0] - a[0]) / l) * w];
    }).slice(Math.floor(from * (n - 1)), Math.ceil(to * (n - 1)) + 1);
    const fine = Math.min(0.0042, 0.1 * wide + 0.0012);
    this.draw(edge(1, 1), fine, 1);
    this.draw(edge(-1, 1), fine, 1);
    for (let k = 0; k < veins; k++) {
      const s = veins === 1 ? 0 : (k / (veins - 1) - 0.5) * 1.05;
      this.draw(edge(Math.sign(s) || 1, Math.abs(s), 0.1, 0.66 + 0.16 * this.rand()), 0.6 * fine, 0.75, tapered);
    }
  }

  /** Puts the sheet down: once painted, it only has to be looked at */
  paint(renderer: THREE.WebGLRenderer, across: number, down: number, tall: number): THREE.WebGLRenderTarget {
    const sheet = new THREE.WebGLRenderTarget(across, down, {
      format: THREE.RGFormat, type: THREE.UnsignedByteType, generateMipmaps: true, depthBuffer: false,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping,
      anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), samples: 4,
    });
    const scene = new THREE.Scene();
    const camera = new THREE.Camera();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((this.at.length / 2) * 3), 3));
    g.setAttribute('aAt', new THREE.Float32BufferAttribute(this.at, 2));
    g.setAttribute('aBrush', new THREE.Float32BufferAttribute(this.brush, 4));
    g.setAttribute('aInk', new THREE.Float32BufferAttribute(this.ink, 3));
    g.setIndex(this.index);
    const material = new THREE.ShaderMaterial({
      vertexShader: STROKE_VERTEX, fragmentShader: STROKE_FRAGMENT, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uSize: { value: new THREE.Vector2(this.round, tall) } },
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    const [was, clear] = [renderer.getRenderTarget(), renderer.getClearAlpha()];
    renderer.setRenderTarget(sheet);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(was);
    renderer.setClearColor(0x000000, clear);
    g.dispose();
    material.dispose();
    return sheet;
  }
}

const STROKE_VERTEX = /* glsl */ `
  attribute vec2 aAt;
  attribute vec4 aBrush;
  attribute vec3 aInk;
  uniform vec2 uSize;
  varying vec2 vAt;
  varying vec4 vBrush;
  varying vec3 vInk;
  void main() {
    vAt = aAt; vBrush = aBrush; vInk = aInk;
    gl_Position = vec4(aAt / uSize * 2.0 - 1.0, 0.0, 1.0);
  }
`;
const STROKE_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying vec4 vBrush; // how far along, how far across (−1 to 1), half width, length
  varying vec3 vInk;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }
  void main() {
    float v = vBrush.y, w = vBrush.z, s = vBrush.x, left = vBrush.w - s;
    // The edge of a stroke wanders a little, as wet ink on biscuit does
    float rough = (noise(vAt * 120.0 + vInk.z) - 0.5) * 0.0014 / w;
    float edge = abs(v) + rough;
    float aa = fwidth(v) * 0.75;
    float inside = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, edge);
    float rim = (1.0 - abs(v)) * w; // distance from the edge
    float d = vInk.x;
    if (vInk.y < 0.5) {
      // Ink runs to the end of a line, and hairs leave streaks
      d *= 0.74 + 0.16 * noise(vec2(s * 60.0, vInk.z)) + 0.1 * noise(vec2(v * 2.5 + vInk.z, s * 25.0));
      d += 0.3 * exp(-left / (2.2 * w)) + 0.12 * exp(-s / (2.0 * w));
    } else if (vInk.y < 1.5) {
      float t = s / vBrush.w;
      float hairs = noise(vec2(v * 7.0 + vInk.z, s * 9.0)) * 0.6 + noise(vec2(v * 17.0 + vInk.z, s * 14.0)) * 0.4;
      d *= 0.42 + 0.5 * pow(1.0 - t, 1.3) + 0.34 * (hairs - 0.5);
      d += vInk.x * (0.4 * exp(-rim / 0.0035) + 0.25 * exp(-left / 0.02));
    } else {
      float cloud = noise(vAt * vec2(7.0, 16.0) + vInk.z) * 0.5 + noise(vAt * vec2(26.0, 60.0)) * 0.3 + noise(vAt * vec2(18.0, 240.0)) * 0.2;
      d *= 0.72 + 0.5 * cloud;
      d += 0.15 * exp(-rim / 0.006);
    }
    // Where the cobalt lies thick it breaks through in dark specks
    d += 0.25 * smoothstep(0.72, 0.9, noise(vAt * 330.0)) * smoothstep(0.45, 1.0, d);
    d = clamp(d, 0.0, 1.0) * inside;
    if (vInk.y < 0.5) gl_FragColor = vec4(0.0, d, 0.0, d);
    else gl_FragColor = vec4(vInk.y < 2.5 ? d : 0.0, 0.0, 0.0, inside);
  }
`;
