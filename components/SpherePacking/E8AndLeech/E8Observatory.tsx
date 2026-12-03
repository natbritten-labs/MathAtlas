'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  e8Roots,
  e8MinimalEdges,
  planeRotation,
  matMul,
  coxeterPlaneBasis,
} from '@/lib/sphere-packing/e8';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * The 240 roots of E8, rotating in eight dimensions and projected to three.
 *
 * The projection happens in the vertex shader: each vertex carries its full
 * 8D position as two vec4 attributes, and a 3x8 matrix uniform maps it down.
 * That keeps the rotation genuinely eight-dimensional at 60fps instead of
 * animating a precomputed 3D shadow.
 */

type ViewMode = 'rotating' | 'coxeter';

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 pos8a;   // coordinates 0-3
  attribute vec4 pos8b;   // coordinates 4-7
  attribute float family; // 0 = integer root, 1 = half-integer root

  // Rows 0-2 of each matrix hold the 8D -> 3D map: projA covers coordinates
  // 0-3 and projB covers 4-7. Multiplying matrix * vector (rather than
  // indexing columns) is what makes Three's row-major set() line up here.
  uniform mat4 projA;
  uniform mat4 projB;
  uniform float pointScale;

  varying float vFamily;
  varying float vDepth;

  void main() {
    vec3 p = (projA * pos8a).xyz + (projB * pos8b).xyz;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    // Sized to read as 240 distinct roots. Additive blending means an
    // oversized point does not just look soft, it saturates: at the original
    // scale each root spanned hundreds of pixels and the whole canvas washed
    // out to solid white. The clamp bounds it if a root swings near the camera.
    gl_PointSize = clamp(pointScale * (300.0 / -mv.z), 4.0, 26.0);

    vFamily = family;
    vDepth = -mv.z;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying float vFamily;
  varying float vDepth;

  void main() {
    // Round, soft-edged points.
    vec2 uv = gl_PointCoord - vec2(0.5);
    float r = length(uv);
    if (r > 0.5) discard;
    float alpha = smoothstep(0.5, 0.15, r);

    // Violet for the 112 integer roots, cyan for the 128 half-integer roots.
    vec3 integerColor = vec3(0.65, 0.45, 0.98);
    vec3 halfColor    = vec3(0.35, 0.85, 0.95);
    vec3 color = mix(integerColor, halfColor, vFamily);

    // Nearer points burn brighter.
    float fade = clamp(18.0 / vDepth, 0.25, 1.6);
    gl_FragColor = vec4(color * fade, alpha);
  }
`;

const EDGE_VERTEX_SHADER = /* glsl */ `
  attribute vec4 pos8a;
  attribute vec4 pos8b;

  uniform mat4 projA;
  uniform mat4 projB;

  varying float vDepth;

  void main() {
    vec3 p = (projA * pos8a).xyz + (projB * pos8b).xyz;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vDepth = -mv.z;
  }
`;

const EDGE_FRAGMENT_SHADER = /* glsl */ `
  uniform float opacity;
  varying float vDepth;

  void main() {
    float fade = clamp(16.0 / vDepth, 0.1, 1.0);
    gl_FragColor = vec4(0.55, 0.42, 0.95, opacity * fade);
  }
`;

export function E8Observatory() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [viewMode, setViewMode] = useState<ViewMode>('rotating');
  const [showEdges, setShowEdges] = useState(true);
  const [speed, setSpeed] = useState(1);

  const viewModeRef = useRef(viewMode);
  const showEdgesRef = useRef(showEdges);
  const speedRef = useRef(speed);

  useEffect(() => { viewModeRef.current = viewMode; }, [viewMode]);
  useEffect(() => { showEdgesRef.current = showEdges; }, [showEdges]);
  useEffect(() => { speedRef.current = speed; }, [speed]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const roots = e8Roots();
    const edges = e8MinimalEdges(roots);

    // ---- Scene ----
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);

    const width = container.clientWidth || 700;
    const height = 520;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(0, 0, 9);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 24;

    // ---- Shared uniforms: the 8D -> 3D projection, as two mat4s ----
    const projA = new THREE.Matrix4();
    const projB = new THREE.Matrix4();
    const uniforms = {
      projA: { value: projA },
      projB: { value: projB },
      pointScale: { value: 0.32 },
    };
    const edgeUniforms = {
      projA: { value: projA },
      projB: { value: projB },
      opacity: { value: 0.22 },
    };

    // ---- Points: 240 roots ----
    const pointGeo = new THREE.BufferGeometry();
    const posA = new Float32Array(240 * 4);
    const posB = new Float32Array(240 * 4);
    const family = new Float32Array(240);
    roots.forEach((r, i) => {
      for (let k = 0; k < 4; k++) {
        posA[i * 4 + k] = r[k];
        posB[i * 4 + k] = r[k + 4];
      }
      family[i] = Number.isInteger(r[0]) && Number.isInteger(r[1]) ? 0 : 1;
    });
    // Three.js still needs a `position` attribute to compute draw counts.
    pointGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(240 * 3), 3));
    pointGeo.setAttribute('pos8a', new THREE.BufferAttribute(posA, 4));
    pointGeo.setAttribute('pos8b', new THREE.BufferAttribute(posB, 4));
    pointGeo.setAttribute('family', new THREE.BufferAttribute(family, 1));
    pointGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 6);

    const pointMat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(pointGeo, pointMat);
    scene.add(points);

    // ---- Lines: 6720 minimal-distance pairs ----
    const edgeGeo = new THREE.BufferGeometry();
    const edgeA = new Float32Array(edges.length * 2 * 4);
    const edgeB = new Float32Array(edges.length * 2 * 4);
    edges.forEach(([a, b], i) => {
      for (let k = 0; k < 4; k++) {
        edgeA[i * 8 + k] = roots[a][k];
        edgeB[i * 8 + k] = roots[a][k + 4];
        edgeA[i * 8 + 4 + k] = roots[b][k];
        edgeB[i * 8 + 4 + k] = roots[b][k + 4];
      }
    });
    edgeGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(edges.length * 2 * 3), 3),
    );
    edgeGeo.setAttribute('pos8a', new THREE.BufferAttribute(edgeA, 4));
    edgeGeo.setAttribute('pos8b', new THREE.BufferAttribute(edgeB, 4));
    edgeGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 6);

    const edgeMat = new THREE.ShaderMaterial({
      uniforms: edgeUniforms,
      vertexShader: EDGE_VERTEX_SHADER,
      fragmentShader: EDGE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const lines = new THREE.LineSegments(edgeGeo, edgeMat);
    scene.add(lines);

    // ---- The 8D -> 3D map ----
    // Rows u, v, w of an 8x3 matrix, written into the two mat4 uniforms.
    const setProjection = (u: number[], v: number[], w: number[]) => {
      // Matrix4.set takes row-major arguments; we only use the first 3 rows.
      projA.set(
        u[0], u[1], u[2], u[3],
        v[0], v[1], v[2], v[3],
        w[0], w[1], w[2], w[3],
        0, 0, 0, 1,
      );
      projB.set(
        u[4], u[5], u[6], u[7],
        v[4], v[5], v[6], v[7],
        w[4], w[5], w[6], w[7],
        0, 0, 0, 1,
      );
    };

    const coxeter = coxeterPlaneBasis();
    // A third direction, orthogonal to the Coxeter plane, so the famous flat
    // ring picture can be tilted slightly rather than seen exactly edge-on.
    const coxeterNormal = (() => {
      const candidate = [0, 0, 0, 0, 0, 0, 0, 1];
      const du = candidate.reduce((s, x, i) => s + x * coxeter.u[i], 0);
      const dv = candidate.reduce((s, x, i) => s + x * coxeter.v[i], 0);
      const w = candidate.map((x, i) => x - du * coxeter.u[i] - dv * coxeter.v[i]);
      const n = Math.hypot(...w);
      return w.map((x) => x / n);
    })();

    let elapsed = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      elapsed += clock.getDelta() * speedRef.current;

      if (viewModeRef.current === 'coxeter') {
        // Hold the Coxeter plane view, drifting only in the third direction so
        // the eight rings of 30 stay legible.
        setProjection(
          coxeter.u.map((x) => x * 3.2),
          coxeter.v.map((x) => x * 3.2),
          coxeterNormal.map((x) => x * 0.9 * Math.sin(elapsed * 0.25)),
        );
      } else {
        // Compose rotations in four disjoint coordinate planes with
        // incommensurable rates, so the motion never repeats.
        let m = planeRotation(0, 1, elapsed * 0.31);
        m = matMul(m, planeRotation(2, 3, elapsed * 0.23));
        m = matMul(m, planeRotation(4, 5, elapsed * 0.17));
        m = matMul(m, planeRotation(6, 7, elapsed * 0.13));
        // Also mix across the pairs, otherwise the four planes stay independent.
        m = matMul(m, planeRotation(1, 4, elapsed * 0.09));
        m = matMul(m, planeRotation(3, 6, elapsed * 0.07));

        // Take three rows of the rotation as the projection directions.
        setProjection(
          m[0].map((x) => x * 3.2),
          m[1].map((x) => x * 3.2),
          m[2].map((x) => x * 3.2),
        );
      }

      lines.visible = showEdgesRef.current;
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

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      pointGeo.dispose();
      pointMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div ref={containerRef} className="w-full" style={{ height: 520 }} />

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex flex-wrap gap-2">
          <ToggleButton
            pressed={viewMode === 'rotating'}
            onPressedChange={() => setViewMode('rotating')}
          >
            Rotate in 8D
          </ToggleButton>
          <ToggleButton
            pressed={viewMode === 'coxeter'}
            onPressedChange={() => setViewMode('coxeter')}
          >
            Coxeter plane
          </ToggleButton>
          <ToggleButton pressed={showEdges} onPressedChange={() => setShowEdges((s) => !s)}>
            {showEdges ? 'Hide' : 'Show'} 6,720 edges
          </ToggleButton>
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

        <div className="grid grid-cols-3 gap-3 pt-1">
          <div className="text-center">
            <div className="text-lg font-bold text-module font-mono">240</div>
            <div className="text-[10px] text-muted-foreground">roots</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-violet-500 dark:text-violet-300 font-mono">112</div>
            <div className="text-[10px] text-muted-foreground">
              integer <span className="inline-block w-2 h-2 rounded-full bg-violet-400 align-middle" />
            </div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-cyan-500 dark:text-cyan-300 font-mono">128</div>
            <div className="text-[10px] text-muted-foreground">
              half-integer <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 align-middle" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
