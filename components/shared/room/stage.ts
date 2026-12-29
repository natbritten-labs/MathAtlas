import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { FINISH } from './finish';

/** What a full-screen room can be asked to do. Places are CSS pixels from its top left corner. */
export interface Room {
  /** The finger moved by (dx, dy) and is now at `at`, which the keyboard leaves out */
  drag(dx: number, dy: number, at?: { x: number; y: number }): void;
  tap(x: number, y: number): void;
  hover?(at: { x: number; y: number } | null): void;
  dispose(): void;
}

export interface RoomOptions {
  /** The visitor prefers reduced motion: show the finished picture, and let nothing move by itself */
  calm: boolean;
  /** Put a line of words under the title, until the next tap */
  say(line: string): void;
}

export interface StageOptions extends Pick<RoomOptions, 'calm'> {
  bloom: { strength: number; radius: number; threshold: number };
  /** Drawing buffer pixels per CSS pixel: never more than `max`, and never less than `min` on a slow device */
  sharpness: { max: number; min: number };
  samples?: number;
  /** How much the darkness itself glows, 0 for true black */
  glow?: number;
}

export const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** The parts every room shares: the canvas, the glow, the finish, the clock, and stopping when out of sight */
export function createStage(container: HTMLElement, options: StageOptions) {
  const renderer = createRenderer(container, 420, { antialias: false, powerPreference: 'high-performance' });
  if (!renderer) return null;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 100);
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: options.samples ?? 0 });
  const composer = new EffectComposer(renderer, target);
  const { strength, radius, threshold } = options.bloom;
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), strength, radius, threshold);
  const finish = new ShaderPass(FINISH);
  finish.uniforms.uGlow.value = options.glow ?? 1;
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(finish);

  const { max, min } = options.sharpness;
  let ratio = Math.min(window.devicePixelRatio || 1, max);
  const size = { w: 1, h: 1 };
  let onSize = () => {};
  const resize = () => {
    size.w = Math.max(1, container.clientWidth);
    size.h = Math.max(1, container.clientHeight);
    renderer.setPixelRatio(ratio);
    renderer.setSize(size.w, size.h);
    composer.setPixelRatio(ratio);
    composer.setSize(size.w, size.h);
    camera.aspect = finish.uniforms.uAspect.value = size.w / size.h;
    camera.updateProjectionMatrix();
    onSize();
  };

  let frame = 0;
  let visible = true;
  let stopped = false;
  const sizes = new ResizeObserver(resize);
  // While the room fills the window, the site's floating search button steps aside (globals.css)
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    document.documentElement.toggleAttribute('data-in-room', entry.intersectionRatio > 0.6);
  }, { threshold: [0, 0.6] });

  return {
    renderer, scene, camera, size,
    /** Drawing buffer height in pixels */
    get rows() { return size.h * ratio; },
    /** Start drawing. `step` gets the seconds since the last picture and since the room opened. */
    run(step: (dt: number, clock: number) => void, sized: () => void = () => {}) {
      if (stopped) return;
      onSize = sized;
      let clock = options.calm ? 1e3 : 0;
      let last = performance.now();
      let slow = 0;
      let measured = 0;
      const draw = (now: number) => {
        frame = requestAnimationFrame(draw);
        const real = (now - last) / 1000;
        last = now;
        if (!visible) return;
        const dt = Math.min(real, 0.05);
        clock += dt;
        // If this device cannot keep up, draw fewer pixels
        if (real < 0.3) {
          slow += real;
          if (++measured === 40) {
            if (slow / measured > 0.024 && ratio > min) { ratio = Math.max(min, ratio * 0.8); resize(); }
            slow = measured = 0;
          }
        }
        finish.uniforms.uTime.value = options.calm ? 0 : clock;
        step(dt, clock);
        composer.render(dt);
      };
      sizes.observe(container);
      sight.observe(container);
      resize();
      frame = requestAnimationFrame(draw);
    },
    dispose() {
      stopped = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      document.documentElement.removeAttribute('data-in-room');
      disposeObject3D(scene);
      bloom.dispose();
      finish.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      removeFallback(container);
    },
  };
}

/** One triangle that covers the screen, for rooms whose picture is worked out ray by ray */
export function screenFiller(material: THREE.ShaderMaterial): THREE.Mesh {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

export const SCREEN_VERTEX = /* glsl */ `
  varying vec2 vScreen; // −1 to 1 up the screen, wider or narrower across it
  uniform float uAspect;
  void main() {
    vScreen = vec2(position.x * uAspect, position.y);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
