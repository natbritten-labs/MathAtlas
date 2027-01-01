import * as THREE from 'three';
import { STROKE_FRAGMENT, STROKE_VERTEX } from './shaders';

const ROOM = 6000;

/** A picture of a square of floor, into which strokes are laid for good. It holds square roots of light, for finer darks. */
export class Chalk {
  readonly target: THREE.WebGLRenderTarget;
  private readonly scene = new THREE.Scene();
  private readonly veil = new THREE.Scene();
  private readonly camera = new THREE.Camera();
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly ends = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * 4), 4);
  private readonly ink = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * 4), 4);
  private readonly strokes: THREE.ShaderMaterial;
  private readonly dim: THREE.ShaderMaterial;
  private readonly sheet = new THREE.PlaneGeometry(2, 2);
  private count = 0;
  private fresh = true;

  constructor(private readonly renderer: THREE.WebGLRenderer, readonly span: number, side: number) {
    this.target = new THREE.WebGLRenderTarget(side, side, {
      depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    });
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3));
    this.geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.geometry.setAttribute('aEnds', this.ends);
    this.geometry.setAttribute('aInk', this.ink);
    for (const a of [this.ends, this.ink]) a.setUsage(THREE.DynamicDrawUsage);
    // The brightest stroke wins, so that a line danced twice stays one line
    this.strokes = new THREE.ShaderMaterial({
      vertexShader: STROKE_VERTEX, fragmentShader: STROKE_FRAGMENT, uniforms: { uSpan: { value: span }, uTexel: { value: (2 * span) / side } },
      depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    });
    const lines = new THREE.Mesh(this.geometry, this.strokes);
    lines.frustumCulled = false;
    this.scene.add(lines);
    this.dim = new THREE.ShaderMaterial({
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uKeep; void main() { gl_FragColor = vec4(vec3(uKeep), 1.0); }',
      uniforms: { uKeep: { value: 1 } }, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    });
    const sheet = new THREE.Mesh(this.sheet, this.dim);
    sheet.frustumCulled = false;
    this.veil.add(sheet);
  }
  private draw(scene: THREE.Scene, clear = false) {
    const { renderer } = this;
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(this.target);
    if (clear) { renderer.setClearColor(0x000000, 1); renderer.clear(); }
    renderer.render(scene, this.camera);
    renderer.setRenderTarget(null);
    renderer.autoClear = auto;
  }
  line(ax: number, ay: number, bx: number, by: number, [r, g, b]: readonly number[], light: number, half: number) {
    if (this.count === ROOM) this.lay();
    this.ends.setXYZW(this.count, ax, ay, bx, by);
    this.ink.setXYZW(this.count++, r * light, g * light, b * light, half);
  }
  /** Draw what has been collected */
  lay() {
    if (this.fresh) { this.fresh = false; this.geometry.instanceCount = 0; this.draw(this.scene, true); }
    if (!this.count) return;
    for (const a of [this.ends, this.ink]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.count * 4); a.needsUpdate = true; }
    this.geometry.instanceCount = this.count;
    this.draw(this.scene);
    this.count = 0;
  }
  /** Older chalk grows softer */
  soften(keep: number) {
    this.lay();
    this.dim.uniforms.uKeep.value = keep;
    this.draw(this.veil);
  }
  dispose() {
    for (const thing of [this.target, this.geometry, this.strokes, this.dim, this.sheet]) thing.dispose();
  }
}
