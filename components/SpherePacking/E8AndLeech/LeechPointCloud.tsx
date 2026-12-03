'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  leechMinimalVectors,
  LEECH_KISSING_NUMBER,
  LEECH_DIMENSION,
  LEECH_SCALE,
  LEECH_SHAPES,
} from '@/lib/sphere-packing/leech';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * All 196,560 minimal vectors of the Leech lattice, rotating in twenty-four
 * dimensions.
 *
 * Same trick as the E8 view, scaled up: each point carries its 24 coordinates
 * as six vec4 attributes, and six mat4 uniforms hold the 24 -> 3 projection.
 * The CPU only rebuilds a 3x24 matrix each frame; the GPU does the 14 million
 * multiply-adds that would otherwise stall the main thread.
 */

/**
 * How far the cloud is spread on screen.
 *
 * The attributes are signed bytes flagged normalised, so the shader sees each
 * coordinate divided by 127. Multiplying that back out, and folding in the
 * lattice's own 1/root-8 scaling, puts the cloud at the same size it would be
 * with plain float coordinates and a scale of 9.
 */
const PROJECTION_SCALE = 9 * 127 * LEECH_SCALE;

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 p0; attribute vec4 p1; attribute vec4 p2;
  attribute vec4 p3; attribute vec4 p4; attribute vec4 p5;
  attribute float shape;

  // Rows 0-2 of each matrix carry the projection for four coordinates each.
  uniform mat4 m0; uniform mat4 m1; uniform mat4 m2;
  uniform mat4 m3; uniform mat4 m4; uniform mat4 m5;
  uniform float pointScale;
  uniform vec3 shapeFilter; // per-shape visibility, 0 or 1

  varying float vShape;
  varying float vDepth;
  varying float vVisible;

  void main() {
    vec3 p = (m0 * p0).xyz + (m1 * p1).xyz + (m2 * p2).xyz
           + (m3 * p3).xyz + (m4 * p4).xyz + (m5 * p5).xyz;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float visible = shape < 0.5 ? shapeFilter.x
                  : (shape < 1.5 ? shapeFilter.y : shapeFilter.z);

    // Clamped hard. Unclamped perspective scaling makes points near the camera
    // hundreds of pixels across, and at 196,560 of them — additively blended,
    // so nothing is rejected early — that is billions of fragments per frame
    // and the tab locks up. A few pixels each is both fast and correct: at this
    // count the cloud reads as a surface, not as individual dots.
    gl_PointSize = clamp(pointScale * (260.0 / -mv.z), 1.0, 4.0) * visible;

    vShape = shape;
    vDepth = -mv.z;
    vVisible = visible;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying float vShape;
  varying float vDepth;
  varying float vVisible;

  void main() {
    if (vVisible < 0.5) discard;

    vec2 uv = gl_PointCoord - vec2(0.5);
    float r = length(uv);
    if (r > 0.5) discard;
    float alpha = smoothstep(0.5, 0.1, r);

    // Amber for the 1,104 (±42) vectors, cyan for the 97,152 octad vectors,
    // violet for the 98,304 built straight from Golay codewords.
    vec3 c;
    if (vShape < 0.5)      c = vec3(0.98, 0.75, 0.30);
    else if (vShape < 1.5) c = vec3(0.35, 0.85, 0.95);
    else                   c = vec3(0.62, 0.42, 0.98);

    float fade = clamp(14.0 / vDepth, 0.12, 1.0);
    gl_FragColor = vec4(c, alpha * fade * 0.85);
  }
`;

export function LeechPointCloud() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [ready, setReady] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [visibleShapes, setVisibleShapes] = useState<[boolean, boolean, boolean]>([
    true,
    true,
    true,
  ]);

  const speedRef = useRef(speed);
  const shapesRef = useRef(visibleShapes);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { shapesRef.current = visibleShapes; }, [visibleShapes]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let cleanup: (() => void) | null = null;

    // Building 196,560 vectors takes long enough to drop frames, so hand the
    // browser a paint first and show the loading state.
    const build = () => {
      if (disposed) return;

      const vectors = leechMinimalVectors();

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x040409);

      const width = container.clientWidth || 700;
      const height = 540;

      const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 400);
      camera.position.set(0, 0, 11);

      const renderer = new THREE.WebGLRenderer({ antialias: false });
      // Capped below the usual 2: this scene is fill-rate bound, and a retina
      // buffer quadruples the fragment count for 196,560 additively blended
      // points. The cloud is a mass of small dots, so the extra resolution buys
      // almost nothing visually.
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(width, height);
      container.appendChild(renderer.domElement);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minDistance = 5;
      controls.maxDistance = 40;

      // ---- Attributes: 24 coordinates as six vec4s ----
      const N = LEECH_KISSING_NUMBER;
      // Coordinates are integers in [-4, 4], so they go to the GPU as
      // normalised bytes rather than floats: 4.7 MB of attributes instead of
      // 19 MB, which is the difference between a visible hitch on arrival and
      // none. The shader receives each value divided by 127, and the
      // projection scale below multiplies that factor back out.
      const chunks: Int8Array[] = Array.from({ length: 6 }, () => new Int8Array(N * 4));
      const shape = new Int8Array(N);

      for (let i = 0; i < N; i++) {
        const base = i * LEECH_DIMENSION;
        let nonZero = 0;
        for (let k = 0; k < LEECH_DIMENSION; k++) {
          const value = vectors[base + k];
          chunks[(k / 4) | 0][i * 4 + (k % 4)] = value;
          if (value !== 0) nonZero++;
        }
        shape[i] = nonZero === 2 ? 0 : nonZero === 8 ? 1 : 2;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      chunks.forEach((chunk, i) => {
        geo.setAttribute(`p${i}`, new THREE.BufferAttribute(chunk, 4, true));
      });
      geo.setAttribute('shape', new THREE.BufferAttribute(shape, 1));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 12);

      const matrices = Array.from({ length: 6 }, () => new THREE.Matrix4());
      const uniforms: Record<string, { value: unknown }> = {
        pointScale: { value: 0.85 },
        shapeFilter: { value: new THREE.Vector3(1, 1, 1) },
      };
      matrices.forEach((m, i) => {
        uniforms[`m${i}`] = { value: m };
      });

      const material = new THREE.ShaderMaterial({
        uniforms: uniforms as never,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const points = new THREE.Points(geo, material);
      scene.add(points);

      // ---- The 24 -> 3 projection ----
      // Three orthonormal directions in R^24, rebuilt each frame by rotating a
      // fixed frame through several coordinate planes at incommensurable rates.
      const rows: number[][] = [
        new Array(24).fill(0),
        new Array(24).fill(0),
        new Array(24).fill(0),
      ];

      const writeMatrices = (scale: number) => {
        for (let block = 0; block < 6; block++) {
          const o = block * 4;
          matrices[block].set(
            rows[0][o] * scale, rows[0][o + 1] * scale, rows[0][o + 2] * scale, rows[0][o + 3] * scale,
            rows[1][o] * scale, rows[1][o + 1] * scale, rows[1][o + 2] * scale, rows[1][o + 3] * scale,
            rows[2][o] * scale, rows[2][o + 1] * scale, rows[2][o + 2] * scale, rows[2][o + 3] * scale,
            0, 0, 0, 1,
          );
        }
      };

      // Each projection row spreads its weight over all 24 coordinates with a
      // different frequency, so no coordinate is privileged and the cloud
      // keeps its 24-dimensional symmetry on screen.
      const updateRows = (t: number) => {
        for (let r = 0; r < 3; r++) {
          let norm = 0;
          for (let k = 0; k < 24; k++) {
            const phase = (2 * Math.PI * k) / 24;
            const value =
              Math.cos(phase * (r + 1) + t * (0.19 + 0.07 * r)) +
              0.6 * Math.cos(phase * (r + 4) - t * (0.11 + 0.05 * r));
            rows[r][k] = value;
            norm += value * value;
          }
          norm = Math.sqrt(norm) || 1;
          for (let k = 0; k < 24; k++) rows[r][k] /= norm;
        }

        // Gram–Schmidt, so the three directions stay orthonormal and the cloud
        // never shears.
        const dotRows = (a: number[], b: number[]) => {
          let s = 0;
          for (let k = 0; k < 24; k++) s += a[k] * b[k];
          return s;
        };
        const d01 = dotRows(rows[0], rows[1]);
        for (let k = 0; k < 24; k++) rows[1][k] -= d01 * rows[0][k];
        let n1 = Math.sqrt(dotRows(rows[1], rows[1])) || 1;
        for (let k = 0; k < 24; k++) rows[1][k] /= n1;

        const d02 = dotRows(rows[0], rows[2]);
        const d12 = dotRows(rows[1], rows[2]);
        for (let k = 0; k < 24; k++) {
          rows[2][k] -= d02 * rows[0][k] + d12 * rows[1][k];
        }
        n1 = Math.sqrt(dotRows(rows[2], rows[2])) || 1;
        for (let k = 0; k < 24; k++) rows[2][k] /= n1;
      };

      let elapsed = 0;
      const clock = new THREE.Clock();
      const filter = uniforms.shapeFilter.value as THREE.Vector3;

      const animate = () => {
        animRef.current = requestAnimationFrame(animate);
        elapsed += clock.getDelta() * speedRef.current;

        updateRows(elapsed);
        writeMatrices(PROJECTION_SCALE);

        const [a, b, c] = shapesRef.current;
        filter.set(a ? 1 : 0, b ? 1 : 0, c ? 1 : 0);

        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      const handleResize = () => {
        const w = container.clientWidth || 700;
        camera.aspect = w / height;
        camera.updateProjectionMatrix();
        renderer.setSize(w, height);
      };
      window.addEventListener('resize', handleResize);

      setReady(true);

      cleanup = () => {
        cancelAnimationFrame(animRef.current);
        window.removeEventListener('resize', handleResize);
        controls.dispose();
        geo.dispose();
        material.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    };

    const handle = window.setTimeout(build, 40);

    return () => {
      disposed = true;
      window.clearTimeout(handle);
      if (cleanup) cleanup();
    };
  }, []);

  const toggleShape = (index: 0 | 1 | 2) => {
    setVisibleShapes((prev) => {
      const next: [boolean, boolean, boolean] = [...prev] as [boolean, boolean, boolean];
      next[index] = !next[index];
      return next;
    });
  };

  const shapeColors = ['bg-amber-400', 'bg-cyan-400', 'bg-violet-400'];

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div className="relative">
        <div ref={containerRef} className="w-full" style={{ height: 540 }} />
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-400">
            Constructing 196,560 vectors from the Golay code…
          </div>
        )}
      </div>

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex flex-wrap gap-2">
          {LEECH_SHAPES.map((s, i) => (
            <ToggleButton
              pressed={visibleShapes[i]}
              onPressedChange={() => toggleShape(i as 0 | 1 | 2)}
              key={s.name}
              className="gap-2"
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${shapeColors[i]} ${
                  visibleShapes[i] ? '' : 'opacity-25'
                }`}
              />
              <span className="font-mono">{s.name}</span>
              <span className="text-muted-foreground">
                {s.count.toLocaleString()}
              </span>
            </ToggleButton>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs text-muted-foreground w-16 shrink-0">
            Speed
          </label>
          <RangeInput
            min={0}
            max={2.5}
            step={0.05}
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="text-xs font-mono text-muted-foreground w-10 text-right">
            {speed.toFixed(2)}×
          </span>
        </div>

        <p className="text-xs text-muted-foreground pt-1">
          Every point is a lattice vector touching the sphere at the origin.
          There are <span className="font-mono text-module">196,560</span> of
          them, and Odlyzko and Sloane proved in 1979 that no arrangement in 24
          dimensions can do better. Drag to orbit; the cloud itself is turning
          in twenty-four dimensions.
        </p>
      </div>
    </div>
  );
}
