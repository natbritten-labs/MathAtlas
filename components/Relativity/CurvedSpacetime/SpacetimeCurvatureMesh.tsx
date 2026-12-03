'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface MassPoint {
  id: number;
  position: THREE.Vector3; // x, z on the grid plane
  strength: number;
  mesh: THREE.Mesh;
}

interface Particle {
  id: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  mesh: THREE.Mesh;
  trail: THREE.Vector3[];
  trailLine: THREE.Line | null;
  age: number;
  maxAge: number;
}

type RenderMode = 'wireframe' | 'solid' | 'both';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const GRID_SIZE = 20;
const GRID_SUBDIVISIONS = 40;
const MAX_MASSES = 5;
const MAX_PARTICLES = 10;
const PARTICLE_MAX_AGE = 12;
const TRAIL_MAX_POINTS = 300;
const DEPRESSION_SCALE = 4.0;
const MASS_SPHERE_RADIUS = 0.35;
const PARTICLE_RADIUS = 0.15;

// Colors
const COLOR_FLAT = new THREE.Color(0x3b82f6);       // blue-500
const COLOR_CURVED = new THREE.Color(0xf59e0b);     // amber-500
const COLOR_MASS = new THREE.Color(0xf59e0b);       // amber
const COLOR_PARTICLE = new THREE.Color(0x22d3ee);    // cyan
// COLOR_PARTICLE used for launched particles and their trails

// ---------------------------------------------------------------------------
// Utility: compute gravitational depression at a point
// ---------------------------------------------------------------------------

function computeDepression(
  x: number,
  z: number,
  masses: MassPoint[],
  globalStrength: number,
): number {
  let totalDepression = 0;
  for (const mass of masses) {
    const dx = x - mass.position.x;
    const dz = z - mass.position.z;
    const distSq = dx * dx + dz * dz;
    const dist = Math.sqrt(distSq);
    // Gravitational well: -strength / (dist + softening)
    // Using a Gaussian-ish well for visual appeal
    const softening = 0.6;
    const strength = mass.strength * globalStrength * DEPRESSION_SCALE;
    totalDepression -= strength / (dist + softening);
  }
  return totalDepression;
}

/**
 * Compute the surface normal at (x, z) via finite differences for particle physics.
 */
function computeSurfaceGradient(
  x: number,
  z: number,
  masses: MassPoint[],
  globalStrength: number,
): { dx: number; dz: number } {
  const h = 0.05;
  const yPx = computeDepression(x + h, z, masses, globalStrength);
  const yMx = computeDepression(x - h, z, masses, globalStrength);
  const yPz = computeDepression(x, z + h, masses, globalStrength);
  const yMz = computeDepression(x, z - h, masses, globalStrength);
  return {
    dx: (yPx - yMx) / (2 * h),
    dz: (yPz - yMz) / (2 * h),
  };
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function SpacetimeCurvatureMesh() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number>(0);

  // Grid meshes
  const wireframeMeshRef = useRef<THREE.LineSegments | null>(null);
  const solidMeshRef = useRef<THREE.Mesh | null>(null);
  const gridGeometryRef = useRef<THREE.PlaneGeometry | null>(null);

  // Interaction state
  const massesRef = useRef<MassPoint[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const nextMassIdRef = useRef(0);
  const nextParticleIdRef = useRef(0);
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());
  const draggedMassRef = useRef<MassPoint | null>(null);
  const isDraggingRef = useRef(false);
  const mouseDownPosRef = useRef(new THREE.Vector2());

  // Launch mode state
  const launchStartRef = useRef<THREE.Vector3 | null>(null);
  const launchMarkerRef = useRef<THREE.Mesh | null>(null);
  const launchLineRef = useRef<THREE.Line | null>(null);

  // React state for UI
  const [massCount, setMassCount] = useState(0);
  const [massStrength, setMassStrength] = useState(1.0);
  const [launchMode, setLaunchMode] = useState(false);
  const [renderMode, setRenderMode] = useState<RenderMode>('both');
  const [particleCount, setParticleCount] = useState(0);
  const [launchStep, setLaunchStep] = useState<'start' | 'direction'>('start');

  // Refs for mutable values used in animation loop
  const massStrengthRef = useRef(massStrength);
  const launchModeRef = useRef(launchMode);
  const renderModeRef = useRef(renderMode);
  const launchStepRef = useRef(launchStep);

  useEffect(() => { massStrengthRef.current = massStrength; }, [massStrength]);
  useEffect(() => { launchModeRef.current = launchMode; }, [launchMode]);
  useEffect(() => { renderModeRef.current = renderMode; }, [renderMode]);
  useEffect(() => { launchStepRef.current = launchStep; }, [launchStep]);

  // ---------------------------------------------------------------------------
  // Deform the grid based on current masses
  // ---------------------------------------------------------------------------
  const updateGridDeformation = useCallback(() => {
    const geometry = gridGeometryRef.current;
    if (!geometry) return;

    const positionAttr = geometry.getAttribute('position');
    const colorAttr = geometry.getAttribute('color');
    const masses = massesRef.current;
    const globalStrength = massStrengthRef.current;

    for (let i = 0; i < positionAttr.count; i++) {
      // Original XZ position (plane was created in XZ)
      const x = positionAttr.getX(i);
      const z = positionAttr.getZ(i);

      const depression = computeDepression(x, z, masses, globalStrength);
      positionAttr.setY(i, depression);

      // Color based on depression depth
      const t = Math.min(1, Math.abs(depression) / (DEPRESSION_SCALE * 1.5));
      const color = new THREE.Color().copy(COLOR_FLAT).lerp(COLOR_CURVED, t);
      colorAttr.setXYZ(i, color.r, color.g, color.b);
    }

    positionAttr.needsUpdate = true;
    colorAttr.needsUpdate = true;
    geometry.computeVertexNormals();
  }, []);

  // ---------------------------------------------------------------------------
  // Raycasting: find grid intersection point from mouse
  // ---------------------------------------------------------------------------
  const getGridIntersection = useCallback((event: MouseEvent): THREE.Vector3 | null => {
    const container = containerRef.current;
    const camera = cameraRef.current;
    const solidMesh = solidMeshRef.current;
    if (!container || !camera || !solidMesh) return null;

    const rect = container.getBoundingClientRect();
    mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycasterRef.current.setFromCamera(mouseRef.current, camera);

    // Raycast against a flat invisible plane for placement (more reliable than curved mesh)
    const planeHelper = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const intersection = new THREE.Vector3();
    raycasterRef.current.ray.intersectPlane(planeHelper, intersection);

    if (intersection) {
      const halfSize = GRID_SIZE / 2;
      if (
        Math.abs(intersection.x) <= halfSize &&
        Math.abs(intersection.z) <= halfSize
      ) {
        return intersection;
      }
    }
    return null;
  }, []);

  // ---------------------------------------------------------------------------
  // Find mass near a click position
  // ---------------------------------------------------------------------------
  const findMassAtPosition = useCallback((point: THREE.Vector3): MassPoint | null => {
    const masses = massesRef.current;
    let closest: MassPoint | null = null;
    let closestDist = MASS_SPHERE_RADIUS * 2.5;

    for (const mass of masses) {
      const dx = point.x - mass.position.x;
      const dz = point.z - mass.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < closestDist) {
        closestDist = dist;
        closest = mass;
      }
    }
    return closest;
  }, []);

  // ---------------------------------------------------------------------------
  // Add a mass
  // ---------------------------------------------------------------------------
  const addMass = useCallback((position: THREE.Vector3) => {
    const scene = sceneRef.current;
    if (!scene || massesRef.current.length >= MAX_MASSES) return;

    const geometry = new THREE.SphereGeometry(MASS_SPHERE_RADIUS, 24, 24);
    const material = new THREE.MeshPhongMaterial({
      color: COLOR_MASS,
      emissive: COLOR_MASS,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(geometry, material);
    const depression = computeDepression(
      position.x,
      position.z,
      massesRef.current,
      massStrengthRef.current,
    );
    mesh.position.set(position.x, depression, position.z);
    scene.add(mesh);

    const mass: MassPoint = {
      id: nextMassIdRef.current++,
      position: new THREE.Vector3(position.x, 0, position.z),
      strength: 1.0,
      mesh,
    };
    massesRef.current.push(mass);
    setMassCount(massesRef.current.length);
    updateGridDeformation();
  }, [updateGridDeformation]);

  // ---------------------------------------------------------------------------
  // Remove a mass
  // ---------------------------------------------------------------------------
  const removeMass = useCallback((mass: MassPoint) => {
    const scene = sceneRef.current;
    if (!scene) return;

    scene.remove(mass.mesh);
    mass.mesh.geometry.dispose();
    (mass.mesh.material as THREE.Material).dispose();

    massesRef.current = massesRef.current.filter((m) => m.id !== mass.id);
    setMassCount(massesRef.current.length);
    updateGridDeformation();
  }, [updateGridDeformation]);

  // ---------------------------------------------------------------------------
  // Launch a particle
  // ---------------------------------------------------------------------------
  const launchParticle = useCallback((start: THREE.Vector3, direction: THREE.Vector3) => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (particlesRef.current.length >= MAX_PARTICLES) {
      // Remove oldest particle
      const oldest = particlesRef.current.shift()!;
      scene.remove(oldest.mesh);
      oldest.mesh.geometry.dispose();
      (oldest.mesh.material as THREE.Material).dispose();
      if (oldest.trailLine) {
        scene.remove(oldest.trailLine);
        oldest.trailLine.geometry.dispose();
        (oldest.trailLine.material as THREE.Material).dispose();
      }
    }

    const geometry = new THREE.SphereGeometry(PARTICLE_RADIUS, 16, 16);
    const material = new THREE.MeshPhongMaterial({
      color: COLOR_PARTICLE,
      emissive: COLOR_PARTICLE,
      emissiveIntensity: 0.8,
    });
    const mesh = new THREE.Mesh(geometry, material);
    const yPos = computeDepression(
      start.x,
      start.z,
      massesRef.current,
      massStrengthRef.current,
    );
    mesh.position.set(start.x, yPos, start.z);
    scene.add(mesh);

    // Normalize direction and scale for initial velocity
    const vel = direction.clone().normalize().multiplyScalar(3.0);

    const particle: Particle = {
      id: nextParticleIdRef.current++,
      position: new THREE.Vector3(start.x, yPos, start.z),
      velocity: new THREE.Vector3(vel.x, 0, vel.z),
      mesh,
      trail: [mesh.position.clone()],
      trailLine: null,
      age: 0,
      maxAge: PARTICLE_MAX_AGE,
    };
    particlesRef.current.push(particle);
    setParticleCount(particlesRef.current.length);
  }, []);

  // ---------------------------------------------------------------------------
  // Update particles each frame
  // ---------------------------------------------------------------------------
  const updateParticles = useCallback((dt: number) => {
    const scene = sceneRef.current;
    if (!scene) return;

    const masses = massesRef.current;
    const globalStrength = massStrengthRef.current;
    const toRemove: number[] = [];

    for (const particle of particlesRef.current) {
      particle.age += dt;
      if (particle.age > particle.maxAge) {
        toRemove.push(particle.id);
        continue;
      }

      // Compute surface gradient at particle position -> gravitational force
      const grad = computeSurfaceGradient(
        particle.position.x,
        particle.position.z,
        masses,
        globalStrength,
      );

      // The "force" comes from the slope of the surface (like a ball rolling)
      const forceMagnitude = 6.0;
      particle.velocity.x -= grad.dx * forceMagnitude * dt;
      particle.velocity.z -= grad.dz * forceMagnitude * dt;

      // Light damping
      particle.velocity.multiplyScalar(1 - 0.1 * dt);

      // Update position
      particle.position.x += particle.velocity.x * dt;
      particle.position.z += particle.velocity.z * dt;

      // Clamp to grid bounds
      const halfSize = GRID_SIZE / 2;
      if (
        Math.abs(particle.position.x) > halfSize ||
        Math.abs(particle.position.z) > halfSize
      ) {
        toRemove.push(particle.id);
        continue;
      }

      // Set Y to follow the curved surface
      const yPos = computeDepression(
        particle.position.x,
        particle.position.z,
        masses,
        globalStrength,
      );
      particle.position.y = yPos;
      particle.mesh.position.copy(particle.position);

      // Update trail
      particle.trail.push(particle.position.clone());
      if (particle.trail.length > TRAIL_MAX_POINTS) {
        particle.trail.shift();
      }

      // Update or create trail line
      if (particle.trail.length >= 2) {
        const trailGeometry = new THREE.BufferGeometry().setFromPoints(particle.trail);

        // Fading trail colors
        const colors = new Float32Array(particle.trail.length * 3);
        for (let i = 0; i < particle.trail.length; i++) {
          const alpha = i / particle.trail.length;
          colors[i * 3] = COLOR_PARTICLE.r * alpha;
          colors[i * 3 + 1] = COLOR_PARTICLE.g * alpha;
          colors[i * 3 + 2] = COLOR_PARTICLE.b * alpha;
        }
        trailGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

        if (particle.trailLine) {
          particle.trailLine.geometry.dispose();
          particle.trailLine.geometry = trailGeometry;
        } else {
          const trailMaterial = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.7,
          });
          particle.trailLine = new THREE.Line(trailGeometry, trailMaterial);
          scene.add(particle.trailLine);
        }
      }
    }

    // Remove expired particles
    for (const id of toRemove) {
      const idx = particlesRef.current.findIndex((p) => p.id === id);
      if (idx >= 0) {
        const p = particlesRef.current[idx];
        scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        if (p.trailLine) {
          scene.remove(p.trailLine);
          p.trailLine.geometry.dispose();
          (p.trailLine.material as THREE.Material).dispose();
        }
        particlesRef.current.splice(idx, 1);
      }
    }

    if (toRemove.length > 0) {
      setParticleCount(particlesRef.current.length);
    }
  }, []);

  // ---------------------------------------------------------------------------
  // Update mass positions on the curved surface
  // ---------------------------------------------------------------------------
  const updateMassPositions = useCallback(() => {
    for (const mass of massesRef.current) {
      const depression = computeDepression(
        mass.position.x,
        mass.position.z,
        massesRef.current,
        massStrengthRef.current,
      );
      mass.mesh.position.set(mass.position.x, depression + MASS_SPHERE_RADIUS * 0.5, mass.position.z);
    }
  }, []);

  // ---------------------------------------------------------------------------
  // Clear all masses
  // ---------------------------------------------------------------------------
  const clearMasses = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    for (const mass of massesRef.current) {
      scene.remove(mass.mesh);
      mass.mesh.geometry.dispose();
      (mass.mesh.material as THREE.Material).dispose();
    }
    massesRef.current = [];
    setMassCount(0);
    updateGridDeformation();
  }, [updateGridDeformation]);

  // ---------------------------------------------------------------------------
  // Clear all particles
  // ---------------------------------------------------------------------------
  const clearParticles = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    for (const p of particlesRef.current) {
      scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
      if (p.trailLine) {
        scene.remove(p.trailLine);
        p.trailLine.geometry.dispose();
        (p.trailLine.material as THREE.Material).dispose();
      }
    }
    particlesRef.current = [];
    setParticleCount(0);
  }, []);

  // ---------------------------------------------------------------------------
  // Clean up launch mode visuals
  // ---------------------------------------------------------------------------
  const cleanupLaunchVisuals = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (launchMarkerRef.current) {
      scene.remove(launchMarkerRef.current);
      launchMarkerRef.current.geometry.dispose();
      (launchMarkerRef.current.material as THREE.Material).dispose();
      launchMarkerRef.current = null;
    }
    if (launchLineRef.current) {
      scene.remove(launchLineRef.current);
      launchLineRef.current.geometry.dispose();
      (launchLineRef.current.material as THREE.Material).dispose();
      launchLineRef.current = null;
    }
    launchStartRef.current = null;
    setLaunchStep('start');
  }, []);

  // ---------------------------------------------------------------------------
  // Setup the Three.js scene
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // --- Renderer ---
    const width = container.clientWidth;
    const height = 500;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x0a0a1a);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // --- Scene ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    scene.fog = new THREE.FogExp2(0x0a0a1a, 0.02);
    sceneRef.current = scene;

    // --- Camera ---
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(12, 14, 16);
    camera.lookAt(0, -2, 0);
    cameraRef.current = camera;

    // --- Controls ---
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, -2, 0);
    controls.minDistance = 8;
    controls.maxDistance = 60;
    controls.maxPolarAngle = Math.PI * 0.48;
    controlsRef.current = controls;

    // --- Lighting ---
    const ambientLight = new THREE.AmbientLight(0x404060, 0.6);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.7);
    dirLight1.position.set(10, 20, 10);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x6366f1, 0.3);
    dirLight2.position.set(-10, 15, -10);
    scene.add(dirLight2);

    // --- Grid Geometry ---
    // Create a PlaneGeometry in the XZ plane
    const geometry = new THREE.PlaneGeometry(
      GRID_SIZE,
      GRID_SIZE,
      GRID_SUBDIVISIONS,
      GRID_SUBDIVISIONS,
    );
    // Rotate from XY to XZ plane
    geometry.rotateX(-Math.PI / 2);

    // Add vertex colors
    const vertexCount = geometry.getAttribute('position').count;
    const colors = new Float32Array(vertexCount * 3);
    for (let i = 0; i < vertexCount; i++) {
      colors[i * 3] = COLOR_FLAT.r;
      colors[i * 3 + 1] = COLOR_FLAT.g;
      colors[i * 3 + 2] = COLOR_FLAT.b;
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    gridGeometryRef.current = geometry;

    // --- Wireframe mesh ---
    const wireframeEdges = new THREE.WireframeGeometry(geometry);
    const wireframeMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
    });
    const wireframeMesh = new THREE.LineSegments(wireframeEdges, wireframeMaterial);
    scene.add(wireframeMesh);
    wireframeMeshRef.current = wireframeMesh;

    // --- Solid mesh ---
    const solidMaterial = new THREE.MeshPhongMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.3,
      shininess: 40,
      specular: new THREE.Color(0x222244),
    });
    const solidMesh = new THREE.Mesh(geometry, solidMaterial);
    scene.add(solidMesh);
    solidMeshRef.current = solidMesh;

    // --- Subtle grid edge border ---
    const halfSize = GRID_SIZE / 2;
    const borderPoints = [
      new THREE.Vector3(-halfSize, 0, -halfSize),
      new THREE.Vector3(halfSize, 0, -halfSize),
      new THREE.Vector3(halfSize, 0, halfSize),
      new THREE.Vector3(-halfSize, 0, halfSize),
      new THREE.Vector3(-halfSize, 0, -halfSize),
    ];
    const borderGeometry = new THREE.BufferGeometry().setFromPoints(borderPoints);
    const borderMaterial = new THREE.LineBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.4,
    });
    const borderLine = new THREE.Line(borderGeometry, borderMaterial);
    scene.add(borderLine);

    // --- Mouse interaction ---
    const onMouseDown = (event: MouseEvent) => {
      mouseDownPosRef.current.set(event.clientX, event.clientY);

      if (launchModeRef.current) {
        // Launch mode: handled in mouseUp
        return;
      }

      // Check if clicking on a mass for drag
      const point = getGridIntersection(event);
      if (point) {
        const mass = findMassAtPosition(point);
        if (mass) {
          draggedMassRef.current = mass;
          isDraggingRef.current = false; // will become true on move
          controls.enabled = false;
        }
      }
    };

    const onMouseMove = (event: MouseEvent) => {
      if (draggedMassRef.current) {
        isDraggingRef.current = true;
        const point = getGridIntersection(event);
        if (point) {
          draggedMassRef.current.position.x = point.x;
          draggedMassRef.current.position.z = point.z;
          updateGridDeformation();
          updateMassPositions();
        }
      }

      // Update launch direction preview line
      if (launchModeRef.current && launchStartRef.current && launchStepRef.current === 'direction') {
        const point = getGridIntersection(event);
        if (point && sceneRef.current) {
          const start = launchStartRef.current;
          const linePoints = [
            start.clone(),
            new THREE.Vector3(point.x, 0, point.z),
          ];
          if (launchLineRef.current) {
            launchLineRef.current.geometry.dispose();
            launchLineRef.current.geometry = new THREE.BufferGeometry().setFromPoints(linePoints);
          } else {
            const lineGeom = new THREE.BufferGeometry().setFromPoints(linePoints);
            const lineMat = new THREE.LineBasicMaterial({
              color: COLOR_PARTICLE,
              transparent: true,
              opacity: 0.8,
            });
            launchLineRef.current = new THREE.Line(lineGeom, lineMat);
            sceneRef.current.add(launchLineRef.current);
          }
        }
      }
    };

    const onMouseUp = (event: MouseEvent) => {
      const moveDistance = mouseDownPosRef.current.distanceTo(
        new THREE.Vector2(event.clientX, event.clientY),
      );
      const wasClick = moveDistance < 5;

      if (draggedMassRef.current) {
        if (wasClick && !isDraggingRef.current) {
          // It was a click on a mass, not a drag -> remove it
          removeMass(draggedMassRef.current);
        }
        draggedMassRef.current = null;
        isDraggingRef.current = false;
        controls.enabled = true;
        return;
      }

      if (!wasClick) return;

      const point = getGridIntersection(event);
      if (!point) return;

      if (launchModeRef.current) {
        if (launchStepRef.current === 'start') {
          // First click: set launch start position
          launchStartRef.current = new THREE.Vector3(point.x, 0, point.z);
          setLaunchStep('direction');

          // Create visual marker at start
          if (sceneRef.current) {
            const markerGeom = new THREE.SphereGeometry(PARTICLE_RADIUS * 1.2, 16, 16);
            const markerMat = new THREE.MeshPhongMaterial({
              color: COLOR_PARTICLE,
              emissive: COLOR_PARTICLE,
              emissiveIntensity: 0.6,
              transparent: true,
              opacity: 0.7,
            });
            const marker = new THREE.Mesh(markerGeom, markerMat);
            marker.position.set(point.x, 0.2, point.z);
            sceneRef.current.add(marker);
            launchMarkerRef.current = marker;
          }
        } else {
          // Second click: set direction and launch
          if (launchStartRef.current) {
            const direction = new THREE.Vector3(
              point.x - launchStartRef.current.x,
              0,
              point.z - launchStartRef.current.z,
            );
            if (direction.length() > 0.3) {
              launchParticle(launchStartRef.current, direction);
            }
          }
          cleanupLaunchVisuals();
        }
      } else {
        // Normal mode: place or remove mass
        const existingMass = findMassAtPosition(point);
        if (existingMass) {
          removeMass(existingMass);
        } else {
          addMass(point);
        }
      }
    };

    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('mouseup', onMouseUp);

    // --- Animation Loop ---
    let lastTime = performance.now();

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05); // cap dt
      lastTime = now;

      // Update render mode visibility
      const mode = renderModeRef.current;
      if (wireframeMeshRef.current) {
        wireframeMeshRef.current.visible = mode === 'wireframe' || mode === 'both';
      }
      if (solidMeshRef.current) {
        solidMeshRef.current.visible = mode === 'solid' || mode === 'both';
      }

      // Update wireframe geometry to match deformed grid
      if (wireframeMeshRef.current && gridGeometryRef.current) {
        const wireframeEdges = new THREE.WireframeGeometry(gridGeometryRef.current);
        wireframeMeshRef.current.geometry.dispose();
        wireframeMeshRef.current.geometry = wireframeEdges;
      }

      // Update particles
      updateParticles(dt);

      // Animate mass spheres (subtle pulse)
      for (const mass of massesRef.current) {
        const t = now * 0.003;
        const pulse = 1 + 0.05 * Math.sin(t + mass.id * 2);
        mass.mesh.scale.setScalar(pulse);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    frameRef.current = requestAnimationFrame(animate);

    // --- Resize Handler ---
    const handleResize = () => {
      const newWidth = container.clientWidth;
      const newHeight = 500;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };
    window.addEventListener('resize', handleResize);

    // --- Cleanup ---
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameRef.current);

      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('mouseup', onMouseUp);

      // Dispose masses
      for (const mass of massesRef.current) {
        scene.remove(mass.mesh);
        mass.mesh.geometry.dispose();
        (mass.mesh.material as THREE.Material).dispose();
      }
      massesRef.current = [];

      // Dispose particles
      for (const p of particlesRef.current) {
        scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        if (p.trailLine) {
          scene.remove(p.trailLine);
          p.trailLine.geometry.dispose();
          (p.trailLine.material as THREE.Material).dispose();
        }
      }
      particlesRef.current = [];

      // Dispose launch visuals
      if (launchMarkerRef.current) {
        scene.remove(launchMarkerRef.current);
        launchMarkerRef.current.geometry.dispose();
        (launchMarkerRef.current.material as THREE.Material).dispose();
      }
      if (launchLineRef.current) {
        scene.remove(launchLineRef.current);
        launchLineRef.current.geometry.dispose();
        (launchLineRef.current.material as THREE.Material).dispose();
      }

      // Dispose scene objects
      controls.dispose();
      geometry.dispose();
      wireframeMaterial.dispose();
      solidMaterial.dispose();
      borderGeometry.dispose();
      borderMaterial.dispose();
      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [
    getGridIntersection,
    findMassAtPosition,
    addMass,
    removeMass,
    launchParticle,
    cleanupLaunchVisuals,
    updateGridDeformation,
    updateMassPositions,
    updateParticles,
  ]);

  // ---------------------------------------------------------------------------
  // Sync grid deformation when mass strength changes
  // ---------------------------------------------------------------------------
  useEffect(() => {
    updateGridDeformation();
    updateMassPositions();
  }, [massStrength, updateGridDeformation, updateMassPositions]);

  // ---------------------------------------------------------------------------
  // Handle launch mode toggle — clean up visuals when turning off
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!launchMode) {
      cleanupLaunchVisuals();
    }
  }, [launchMode, cleanupLaunchVisuals]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="bg-[#0a0a1a] rounded-lg border border-gray-800 overflow-hidden">
      {/* 3D Viewport */}
      <div
        ref={containerRef}
        className="w-full relative"
        style={{ height: 500, cursor: launchMode ? 'crosshair' : 'grab' }}
      >
        {/* Overlay: status info */}
        <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm rounded px-3 py-2 text-xs space-y-1 pointer-events-none">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-amber-500" />
            <span className="text-amber-400">Masses: {massCount}/{MAX_MASSES}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-cyan-400" />
            <span className="text-cyan-400">Particles: {particleCount}</span>
          </div>
          {launchMode && (
            <div className="text-cyan-300 mt-1">
              {launchStep === 'start'
                ? 'Click to set start position'
                : 'Click to set direction & launch'}
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm rounded px-3 py-2 text-xs space-y-1 pointer-events-none">
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 bg-blue-500 rounded" />
            <span className="text-blue-400">Flat spacetime</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 bg-amber-500 rounded" />
            <span className="text-amber-400">Curved spacetime</span>
          </div>
        </div>
      </div>

      {/* Controls Panel */}
      <div className="p-4 border-t border-gray-800 space-y-4 bg-gray-950">
        {/* Info display */}
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-amber-500">
            Grid: {GRID_SUBDIVISIONS}x{GRID_SUBDIVISIONS}
          </span>
          <span className="text-gray-400">
            Strength: {massStrength.toFixed(1)}x
          </span>
          <span className="text-gray-400">
            Mode: {renderMode}
          </span>
        </div>

        {/* Controls grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Mass strength slider */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Mass Strength: {massStrength.toFixed(1)}
            </label>
            <RangeInput
              min={0.2}
              max={3.0}
              step={0.1}
              value={massStrength}
              onChange={(e) => setMassStrength(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-600 mt-0.5">
              <span>0.2</span>
              <span>3.0</span>
            </div>
          </div>

          {/* Render mode */}
          <div>
            <span className="block text-sm font-medium text-gray-300 mb-1">
              Render Mode
            </span>
            <div className="flex gap-2">
              {(['wireframe', 'solid', 'both'] as RenderMode[]).map((mode) => (
                <ToggleButton
                  pressed={renderMode === mode}
                  onPressedChange={() => setRenderMode(mode)}
                  size="default"
                  key={mode}
                >
                  {mode}
                </ToggleButton>
              ))}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2">
          <ToggleButton
            pressed={launchMode}
            onPressedChange={() => {
              setLaunchMode(!launchMode);
            }}
            tone="cyan"
            size="default"
          >
            {launchMode ? 'Exit Launch Mode' : 'Launch Particle'}
          </ToggleButton>

          <ActionButton onClick={clearMasses} size="default">
            Clear Masses
          </ActionButton>

          <ActionButton onClick={clearParticles} size="default">
            Clear Particles
          </ActionButton>

          <ActionButton
            onClick={() => {
              clearMasses();
              clearParticles();
              cleanupLaunchVisuals();
              setLaunchMode(false);
              setMassStrength(1.0);
              setRenderMode('both');
            }}
            size="default"
          >
            Reset All
          </ActionButton>
        </div>

        {/* Instructions */}
        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Click</strong> on the grid to place
          masses (up to {MAX_MASSES}). Click a mass to remove it, or drag to
          reposition. Enable <strong className="text-gray-400">Launch Particle</strong> mode
          to fire geodesic test particles: click once for the start position, then click
          again to set the direction. Particles roll along the curved surface toward
          gravitational wells, leaving fading cyan trails.
        </p>
      </div>
    </div>
  );
}
