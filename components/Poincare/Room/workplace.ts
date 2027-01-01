import * as THREE from 'three';
import { screenFiller } from '@/components/shared/room/stage';
import { lightBehind } from '@/lib/poincare/ball-lens';

/**
 * The workshop is painted once, on the six sides of a cube round the visitor: sharp, for what the glass
 * reflects and bends, and out of focus, for what stands behind it. The bench top is painted once too.
 */

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;

const VERTEX = /* glsl */ `
  varying vec3 vWay;
  void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

/** The middle of the furnace mouth */
export const FURNACE = [-3.2, -1.3, -9.6];

/** Metres from the eye, which stands at the origin 3.1 over the floor. The bench is not painted here. */
const ROOM_FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  ${NOISE}
  const vec3 LOW = vec3(-7.5, -3.1, -10.0), TOP = vec3(8.0, 5.2, 9.0);
  const vec3 FIRE = vec3(${FURNACE.map((v) => v.toFixed(2)).join(', ')});

  float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }

  // Half the width of a vessel at height v from 0 to 1
  float vessel(float kind, float v) {
    if (kind < 0.2) return 0.30 * sqrt(max(0.0, 1.0 - pow(2.0 * v / 0.72 - 1.0, 2.0))) * step(v, 0.72) + (v > 0.62 ? 0.075 + 0.05 * smoothstep(0.86, 1.0, v) : 0.0);
    if (kind < 0.4) return 0.17 + 0.17 * sin(3.0 * v + 0.35) - 0.10 * smoothstep(0.6, 0.85, v) + 0.12 * smoothstep(0.86, 1.0, v);
    if (kind < 0.6) return v < 0.6 ? 0.36 * sqrt(max(0.0, 1.0 - pow(v / 0.3 - 1.0, 2.0))) : 0.0;
    if (kind < 0.8) return mix(0.24, 0.055, smoothstep(0.42, 0.68, v)) + 0.03 * smoothstep(0.93, 0.97, v);
    return 0.12 + 0.26 * v * v;
  }
  vec3 dye(float h) {
    if (h < 0.18) return vec3(0.03, 0.10, 0.95);
    if (h < 0.32) return vec3(0.04, 0.70, 0.46);
    if (h < 0.44) return vec3(0.50, 0.08, 0.85);
    if (h < 0.60) return vec3(1.0, 0.42, 0.05);
    if (h < 0.74) return vec3(0.42, 0.52, 0.50);
    if (h < 0.84) return vec3(0.10, 0.46, 0.72);
    if (h < 0.92) return vec3(0.46, 0.50, 0.10);
    return vec3(0.95, 0.07, 0.14);
  }

  // Shelves of finished glass, each piece its own height and distance from the next, and many in the dark
  vec4 shelf(vec2 p, float wide, float seed) {
    float rows = 3.0, tall = 0.86;
    float row = floor(p.y / tall);
    if (abs(p.x) > wide || row < 0.0 || row >= rows) return vec4(0.0);
    float y = p.y - row * tall;
    float board = step(y, 0.055);
    vec3 c = vec3(0.10, 0.055, 0.026) * (0.5 + noise(vec2(p.x * 3.0, row * 9.0)));
    if (board > 0.0) return vec4(c * 0.22, 1.0);
    float step1 = 0.40, across = p.x + 0.13 * sin(2.9 * p.x + 2.3 * row + seed); // never evenly spaced
    float cell = floor(across / step1);
    float h = hash(vec2(cell + seed, row * 3.1 + seed));
    float lot = hash(vec2(cell * 1.7 + seed, row + 5.0)), share = hash(vec2(cell * 2.9 + 8.0, row * 5.3 + seed));
    float up = 0.20 + 0.55 * lot;
    float x = across - (cell + 0.5 + 0.18 * (h - 0.5)) * step1;
    float v = (y - 0.055) / up;
    if (v > 1.0 || h > 0.78) return vec4(0.0);
    float w = vessel(fract(h * 7.31), v) * (0.42 + 0.34 * share);
    float s = x / max(w, 1e-3);
    if (abs(s) > 1.0) return vec4(0.0);
    vec3 tint = dye(fract(h * 13.7 + row * 0.31));
    // Darker through the thick edges, a bright line down each side, the fire on the left and the window on the right
    float edge = smoothstep(0.62, 0.97, abs(s));
    vec3 g = tint * (0.10 + 0.26 * (1.0 - v) + 0.24 * edge);
    g += vec3(1.0, 0.50, 0.17) * 1.2 * smoothstep(0.10, 0.0, abs(s + 0.62)) * smoothstep(0.02, 0.2, v) * smoothstep(1.0, 0.7, v);
    g += vec3(0.30, 0.50, 1.0) * 0.5 * smoothstep(0.07, 0.0, abs(s - 0.70)) * smoothstep(0.1, 0.3, v) * smoothstep(0.95, 0.6, v);
    g *= 0.10 + 1.75 * share * share;
    // One or two stand where the lamp finds them
    if (share > 0.93) g += (tint * 0.5 + vec3(1.0, 0.85, 0.62)) * 7.0 * smoothstep(0.045, 0.0, length(vec2(x + 0.35 * w, (v - 0.55) * up)));
    return vec4(g, 1.0);
  }

  vec3 panes(vec2 p, vec2 size, vec2 count) {
    vec2 q = p / size;
    if (max(abs(q.x), abs(q.y)) > 1.0) return max(abs(p.x) - size.x, abs(p.y) - size.y) < 0.09 ? vec3(0.012, 0.010, 0.010) : vec3(-1.0);
    vec2 cell = abs(fract((q * 0.5 + 0.5) * count) - 0.5);
    float bar = max(step(0.5 - 0.035 * count.x * 0.5 / size.x, cell.x), step(0.5 - 0.035 * count.y * 0.5 / size.y, cell.y));
    vec3 night = mix(vec3(0.05, 0.11, 0.30), vec3(0.15, 0.30, 0.72), smoothstep(-1.0, 1.0, q.y + 0.35 * fbm(p * 3.0)));
    return mix(night, vec3(0.010, 0.010, 0.014), bar);
  }

  vec3 brick(vec2 p, vec2 size) {
    float row = floor(p.y / size.y);
    vec2 q = vec2(p.x / size.x + 0.5 * mod(row, 2.0), p.y / size.y);
    vec2 f = fract(q);
    float joint = smoothstep(0.0, 0.05, f.x) * smoothstep(1.0, 0.95, f.x) * smoothstep(0.0, 0.12, f.y) * smoothstep(1.0, 0.88, f.y);
    float own = hash(vec2(floor(q.x), row));
    return mix(vec3(0.05, 0.045, 0.04), mix(vec3(0.17, 0.075, 0.045), vec3(0.26, 0.13, 0.08), own) * (0.7 + 0.6 * fbm(p * 9.0)), joint);
  }

  vec3 room(vec3 d) {
    vec3 far = mix(LOW, TOP, step(0.0, d)) / d;
    float t = min(far.x, min(far.y, far.z));
    vec3 p = d * t;
    vec3 n = -sign(d) * step(far, vec3(t));
    vec3 to = FIRE + vec3(0.0, 0.0, 0.7) - p;
    float reach = dot(to, to);
    float fire = max(dot(n, to) / sqrt(reach), 0.0) / (1.0 + 0.8 * reach) + 0.10 / (1.0 + reach);
    vec3 light = vec3(1.0, 0.42, 0.13) * 2.3 * fire + vec3(0.007, 0.008, 0.013);
    vec3 c;
    if (n.z > 0.5) {
      c = brick(p.xy, vec2(0.52, 0.19)) * light;
      vec4 s = shelf(p.xy - vec2(0.75, -2.72), 1.95, 7.0);
      c = mix(c, s.rgb, s.a);
      vec3 w = panes(p.xy - vec2(3.55, -0.22), vec2(0.34, 0.50), vec2(2.0, 3.0));
      if (w.x >= 0.0) c = w * 0.5;
      // The furnace: an iron front round an arched mouth
      vec2 q = p.xy - FIRE.xy;
      float mouth = length(vec2(q.x, max(q.y, 0.0))) - 0.36;
      mouth = max(mouth, -q.y - 0.30);
      float front = box(q - vec2(0.0, 0.05), vec2(0.78, 0.74)) - 0.05;
      if (front < 0.0) c = vec3(0.010, 0.008, 0.007) + vec3(1.0, 0.30, 0.07) * 0.22 * exp(-7.0 * max(mouth, 0.0)) + vec3(0.2, 0.08, 0.03) * smoothstep(0.03, 0.0, abs(front + 0.03));
      if (mouth < 0.0) {
        float deep = clamp(-mouth / 0.30, 0.0, 1.0);
        c = mix(vec3(1.1, 0.20, 0.03), vec3(2.6, 0.92, 0.18), deep) * (0.75 + 0.5 * fbm(q * 7.0));
      }
    } else if (n.z < -0.5) {
      // Behind the visitor: a taller window, which every ball will catch, and more shelves
      c = brick(p.xy, vec2(0.52, 0.19)) * (light * 0.6 + 0.01);
      vec4 s = shelf(p.xy - vec2(3.6, -2.5), 2.4, 11.0);
      c = mix(c, s.rgb * 0.8, s.a);
      vec3 w = panes(p.xy - vec2(-2.1, 1.35), vec2(1.15, 1.75), vec2(3.0, 5.0));
      if (w.x >= 0.0) c = w * 6.5;
    } else if (abs(n.x) > 0.5) {
      c = brick(p.zy, vec2(0.52, 0.19)) * light;
      if (n.x < 0.0) { vec4 s = shelf(p.zy - vec2(-1.0, -2.4), 3.4, 23.0); c = mix(c, s.rgb * 0.8, s.a); }
      // The second furnace, on the left, which lights the glass from the side
      if (n.x > 0.0) {
        float r = length(p.zy - vec2(1.6, -0.5));
        c += vec3(1.0, 0.36, 0.09) * 0.35 / (1.0 + 2.5 * r * r);
        if (r < 0.78) c = mix(vec3(1.7, 0.45, 0.08), vec3(5.0, 2.7, 1.0), smoothstep(0.78, 0.2, r));
      }
    } else if (n.y < 0.0) {
      float beam = smoothstep(0.42, 0.40, abs(fract(p.x / 2.2) - 0.5));
      c = vec3(0.05, 0.03, 0.018) * (0.4 + fbm(vec2(p.x * 6.0, p.z * 0.7))) * mix(1.0, 0.3, beam) * (light + 0.02);
      // The lamp over the bench
      float r = length(p.xz - vec2(-4.19, -4.61));
      c = mix(vec3(9.0, 6.6, 4.1), c, smoothstep(0.46, 0.50, r)) + vec3(0.5, 0.32, 0.17) * 0.10 / (0.2 + r * r);
    } else {
      c = vec3(0.06, 0.05, 0.045) * (0.5 + 0.7 * fbm(p.xz * 2.0)) * (light + 0.02);
    }
    return c;
  }
  void main() {
    // Four looks for each point, so that edges are smooth
    vec3 a = dFdx(vWay), b = dFdy(vWay), c = vec3(0.0);
    for (int i = 0; i < 4; i++) c += room(normalize(vWay + (vec2(0.375, 0.125).x * (i == 0 || i == 3 ? 1.0 : -1.0) * (i < 2 ? 1.0 : 0.34)) * a + (0.375 * (i < 2 ? -0.34 : 1.0) * (i == 0 || i == 2 ? 1.0 : -1.0)) * b));
    gl_FragColor = vec4(c * 0.25, 1.0);
  }
`;

const SOFT_FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  uniform samplerCube uRoom;
  void main() {
    vec3 d = normalize(vWay);
    vec3 a = normalize(cross(d, abs(d.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0))), b = cross(d, a);
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 160; i++) {
      float r = sqrt((float(i) + 0.5) / 160.0) * 0.0095, t = 2.39996 * float(i);
      sum += textureLod(uRoom, d + r * (cos(t) * a + sin(t) * b), 1.0).rgb;
    }
    gl_FragColor = vec4(sum / 160.0, 1.0);
  }
`;

/** Half the width and depth of the painted bench */
export const BENCH = { wide: 7, deep: 4 };

/** Colour, and in alpha the height */
const BENCH_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  ${NOISE}
  void main() {
    vec2 p = vScreen * vec2(${BENCH.wide.toFixed(1)}, ${BENCH.deep.toFixed(1)});
    // Oak, in long boards
    float board = floor(p.y / 0.74 + 0.37), across = fract(p.y / 0.74 + 0.37);
    float own = hash(vec2(board, 3.0));
    vec2 g = vec2(p.x * 0.55 + own * 31.0, p.y * 5.2 + own * 17.0);
    g.y += 1.4 * fbm(vec2(p.x * 0.45 + own * 9.0, p.y * 1.3));
    float rings = 0.5 + 0.5 * sin(6.2832 * (g.y + 1.6 * fbm(g * vec2(1.0, 0.7))));
    float fibre = noise(vec2(p.x * 3.0 + own * 50.0, p.y * 95.0));
    float pores = smoothstep(0.70, 0.95, noise(vec2(p.x * 7.0 + own * 80.0, p.y * 150.0)));
    vec3 wood = mix(vec3(0.115, 0.050, 0.022), vec3(0.285, 0.145, 0.066), 0.55 * rings + 0.45 * fibre) * (0.75 + 0.5 * own);
    wood *= 1.0 - 0.55 * pores;
    wood *= 0.62 + 0.6 * fbm(p * 1.3 + 4.0);
    float scorch = smoothstep(0.60, 0.72, fbm(p * 1.9 + 21.0));
    wood *= 1.0 - 0.72 * scorch;
    float gap = smoothstep(0.0, 0.022, across) * smoothstep(1.0, 0.978, across);
    wood *= mix(0.08, 1.0, gap);
    float height = 0.5 + 0.10 * rings + 0.08 * fibre - 0.14 * pores - 0.5 * (1.0 - gap);
    gl_FragColor = vec4(wood, height);
  }
`;

export function createWorkplace(renderer: THREE.WebGLRenderer, small: boolean) {
  const shell = new THREE.BoxGeometry(2, 2, 2);
  const scene = new THREE.Scene();
  const walls = new THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>(shell);
  scene.add(walls);
  const kept: { dispose(): void }[] = [shell];
  const paint = (size: number, mipmaps: boolean, fragmentShader: string, uniforms: Record<string, THREE.IUniform> = {}) => {
    const target = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: mipmaps, minFilter: mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter });
    const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, side: THREE.BackSide, depthWrite: false });
    walls.material = material;
    new THREE.CubeCamera(0.1, 10, target).update(renderer, scene);
    material.dispose();
    kept.push(target);
    return target.texture;
  };
  const sharp = paint(small ? 1024 : 1536, true, ROOM_FRAGMENT);
  const soft = paint(small ? 384 : 512, false, SOFT_FRAGMENT, { uRoom: { value: sharp } });

  const bench = new THREE.WebGLRenderTarget(small ? 1536 : 3072, small ? 1024 : 2048, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, depthBuffer: false });
  const boards = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vScreen; void main() { vScreen = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: BENCH_FRAGMENT, depthTest: false });
  const sheet = screenFiller(boards);
  const flat = new THREE.Scene();
  flat.add(sheet);
  renderer.setRenderTarget(bench);
  renderer.render(flat, new THREE.Camera());
  renderer.setRenderTarget(null);
  boards.dispose();
  sheet.geometry.dispose();
  kept.push(bench);

  // Light through a ball, for three colours that glass bends a little differently
  const [columns, rows] = [224, 96];
  const colours = [1.5, 1.512, 1.53].map((index) => lightBehind(index, columns, rows, CAUSTIC.wide, CAUSTIC.far, 4000));
  const texels = new Float32Array(4 * columns * rows);
  for (let i = 0; i < columns * rows; i++) { for (let c = 0; c < 3; c++) texels[4 * i + c] = Math.min(14, colours[c][i]); texels[4 * i + 3] = 1; }
  const half = Uint16Array.from(texels, THREE.DataUtils.toHalfFloat);
  const caustic = new THREE.DataTexture(half, columns, rows, THREE.RGBAFormat, THREE.HalfFloatType);
  caustic.minFilter = caustic.magFilter = THREE.LinearFilter;
  caustic.needsUpdate = true;
  kept.push(caustic);
  return { sharp, soft, bench: bench.texture, caustic, dispose() { for (const k of kept) k.dispose(); } };
}

/** How much of the space behind a ball the table of its light covers, in radii */
export const CAUSTIC = { wide: 2.6, far: 5 };
