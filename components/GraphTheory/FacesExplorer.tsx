'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
}

interface Edge {
  source: string;
  target: string;
}

interface Face {
  id: string;
  name: string;
  vertices: string[]; // Ordered vertices forming the face boundary
  color: string;
  isOuter: boolean;
}

interface GraphPreset {
  name: string;
  vertices: Vertex[];
  edges: Edge[];
  faces: Face[];
}

const FACE_COLORS = [
  'rgba(239, 68, 68, 0.3)',   // red
  'rgba(59, 130, 246, 0.3)',  // blue
  'rgba(34, 197, 94, 0.3)',   // green
  'rgba(245, 158, 11, 0.3)',  // amber
  'rgba(139, 92, 246, 0.3)',  // violet
  'rgba(236, 72, 153, 0.3)',  // pink
];

/**
 * Demo 4: Faces Explorer
 * Explore faces in planar graphs
 */
export function FacesExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const presets: GraphPreset[] = [
    {
      name: 'Triangle',
      vertices: [
        { id: 'a', x: 200, y: 50, label: 'A' },
        { id: 'b', x: 320, y: 200, label: 'B' },
        { id: 'c', x: 80, y: 200, label: 'C' },
      ],
      edges: [
        { source: 'a', target: 'b' },
        { source: 'b', target: 'c' },
        { source: 'c', target: 'a' },
      ],
      faces: [
        { id: 'f1', name: 'Inner', vertices: ['a', 'b', 'c'], color: FACE_COLORS[0], isOuter: false },
        { id: 'f2', name: 'Outer', vertices: ['a', 'c', 'b'], color: FACE_COLORS[1], isOuter: true },
      ],
    },
    {
      name: 'Square',
      vertices: [
        { id: 'a', x: 100, y: 60, label: 'A' },
        { id: 'b', x: 300, y: 60, label: 'B' },
        { id: 'c', x: 300, y: 220, label: 'C' },
        { id: 'd', x: 100, y: 220, label: 'D' },
      ],
      edges: [
        { source: 'a', target: 'b' },
        { source: 'b', target: 'c' },
        { source: 'c', target: 'd' },
        { source: 'd', target: 'a' },
      ],
      faces: [
        { id: 'f1', name: 'Inner', vertices: ['a', 'b', 'c', 'd'], color: FACE_COLORS[0], isOuter: false },
        { id: 'f2', name: 'Outer', vertices: ['a', 'd', 'c', 'b'], color: FACE_COLORS[1], isOuter: true },
      ],
    },
    {
      name: 'Square with Diagonal',
      vertices: [
        { id: 'a', x: 100, y: 60, label: 'A' },
        { id: 'b', x: 300, y: 60, label: 'B' },
        { id: 'c', x: 300, y: 220, label: 'C' },
        { id: 'd', x: 100, y: 220, label: 'D' },
      ],
      edges: [
        { source: 'a', target: 'b' },
        { source: 'b', target: 'c' },
        { source: 'c', target: 'd' },
        { source: 'd', target: 'a' },
        { source: 'a', target: 'c' },
      ],
      faces: [
        { id: 'f1', name: 'Upper', vertices: ['a', 'b', 'c'], color: FACE_COLORS[0], isOuter: false },
        { id: 'f2', name: 'Lower', vertices: ['a', 'c', 'd'], color: FACE_COLORS[2], isOuter: false },
        { id: 'f3', name: 'Outer', vertices: ['a', 'd', 'c', 'b'], color: FACE_COLORS[1], isOuter: true },
      ],
    },
    {
      name: 'K4 (Tetrahedron)',
      vertices: [
        { id: 'a', x: 200, y: 40, label: 'A' },
        { id: 'b', x: 320, y: 150, label: 'B' },
        { id: 'c', x: 200, y: 230, label: 'C' },
        { id: 'd', x: 80, y: 150, label: 'D' },
      ],
      edges: [
        { source: 'a', target: 'b' },
        { source: 'a', target: 'c' },
        { source: 'a', target: 'd' },
        { source: 'b', target: 'c' },
        { source: 'b', target: 'd' },
        { source: 'c', target: 'd' },
      ],
      faces: [
        { id: 'f1', name: 'Top', vertices: ['a', 'b', 'd'], color: FACE_COLORS[0], isOuter: false },
        { id: 'f2', name: 'Right', vertices: ['a', 'c', 'b'], color: FACE_COLORS[2], isOuter: false },
        { id: 'f3', name: 'Left', vertices: ['a', 'd', 'c'], color: FACE_COLORS[3], isOuter: false },
        { id: 'f4', name: 'Outer', vertices: ['b', 'c', 'd'], color: FACE_COLORS[1], isOuter: true },
      ],
    },
  ];

  const [currentPreset, setCurrentPreset] = useState(0);
  const [vertices, setVertices] = useState<Vertex[]>(presets[0].vertices);
  const [edges, setEdges] = useState<Edge[]>(presets[0].edges);
  const [faces, setFaces] = useState<Face[]>(presets[0].faces);
  const [selectedFace, setSelectedFace] = useState<string | null>(null);
  const [hoveredFace, setHoveredFace] = useState<string | null>(null);

  const canvasWidth = 400;
  const canvasHeight = 280;
  const vertexRadius = 20;

  // Load preset
  const loadPreset = (index: number) => {
    setCurrentPreset(index);
    setVertices(presets[index].vertices);
    setEdges(presets[index].edges);
    setFaces(presets[index].faces);
    setSelectedFace(null);
    setHoveredFace(null);
  };

  // Get face degree (number of edges on boundary)
  const getFaceDegree = useCallback(
    (face: Face): number => {
      return face.vertices.length;
    },
    []
  );

  // Calculate centroid of a face for click detection
  const getFaceCentroid = useCallback(
    (face: Face): { x: number; y: number } => {
      let sumX = 0;
      let sumY = 0;
      face.vertices.forEach((vId) => {
        const v = vertices.find((vertex) => vertex.id === vId);
        if (v) {
          sumX += v.x;
          sumY += v.y;
        }
      });
      return {
        x: sumX / face.vertices.length,
        y: sumY / face.vertices.length,
      };
    },
    [vertices]
  );

  // Check if point is inside a polygon (for face selection)
  const isPointInFace = useCallback(
    (x: number, y: number, face: Face): boolean => {
      if (face.isOuter) return false; // Can't click outer face

      const points = face.vertices
        .map((vId) => vertices.find((v) => v.id === vId))
        .filter((v) => v !== undefined) as Vertex[];

      if (points.length < 3) return false;

      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const xi = points[i].x;
        const yi = points[i].y;
        const xj = points[j].x;
        const yj = points[j].y;

        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
          inside = !inside;
        }
      }
      return inside;
    },
    [vertices]
  );

  // Find face at position
  const findFaceAt = useCallback(
    (x: number, y: number): Face | undefined => {
      return faces.find((f) => !f.isOuter && isPointInFace(x, y, f));
    },
    [faces, isPointInFace]
  );

  // Handle canvas click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const face = findFaceAt(x, y);
    if (face) {
      setSelectedFace(selectedFace === face.id ? null : face.id);
    } else {
      setSelectedFace(null);
    }
  };

  // Handle mouse move for hover effect
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const face = findFaceAt(x, y);
    setHoveredFace(face?.id || null);
  };

  // Reset
  const handleReset = () => {
    loadPreset(currentPreset);
  };

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw faces (excluding outer face)
    faces.forEach((face) => {
      if (face.isOuter) return;

      const points = face.vertices
        .map((vId) => vertices.find((v) => v.id === vId))
        .filter((v) => v !== undefined) as Vertex[];

      if (points.length < 3) return;

      const isSelected = face.id === selectedFace;
      const isHovered = face.id === hoveredFace;

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      points.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.closePath();

      // Fill face
      if (isSelected) {
        ctx.fillStyle = face.color.replace('0.3', '0.6');
      } else if (isHovered) {
        ctx.fillStyle = face.color.replace('0.3', '0.4');
      } else {
        ctx.fillStyle = face.color;
      }
      ctx.fill();

      // Draw face label at centroid
      const centroid = getFaceCentroid(face);
      ctx.fillStyle = '#374151';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(face.name, centroid.x, centroid.y);
    });

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#F43F5E';
      ctx.fill();
      ctx.strokeStyle = '#BE123C';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges, faces, selectedFace, hoveredFace, getFaceCentroid]);

  const V = vertices.length;
  const E = edges.length;
  const F = faces.length;
  const sumFaceDegrees = faces.reduce((sum, f) => sum + getFaceDegree(f), 0);
  const selectedFaceData = faces.find((f) => f.id === selectedFace);

  return (
    <div>
      {/* Preset Selector */}
      <div className="flex flex-wrap gap-2 mb-6 justify-center">
        {presets.map((preset, i) => (
          <ToggleButton
            pressed={currentPreset === i}
            onPressedChange={() => loadPreset(i)}
            tone="rose"
            size="default"
            key={i}
          >
            {preset.name}
          </ToggleButton>
        ))}
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg p-3 border-2 border-rose-200 dark:border-rose-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onClick={handleCanvasClick}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoveredFace(null)}
            className="cursor-pointer bg-card rounded w-full"
            aria-label="Faces explorer"
          />
        </div>
        <p className="text-xs text-center text-muted-foreground mt-2">
          Click on colored regions to select faces
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-rose-600 dark:text-rose-400">{V}</div>
          <div className="text-xs text-muted-foreground">Vertices</div>
        </div>
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-rose-600 dark:text-rose-400">{E}</div>
          <div className="text-xs text-muted-foreground">Edges</div>
        </div>
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-rose-600 dark:text-rose-400">{F}</div>
          <div className="text-xs text-muted-foreground">Faces</div>
        </div>
        <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {V - E + F}
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-300">V-E+F</div>
        </div>
      </div>

      {/* Selected Face Info */}
      {selectedFaceData && (
        <div className="p-4 bg-rose-50 dark:bg-rose-900/30 rounded-lg border border-rose-200 dark:border-rose-800 mb-6">
          <h4 className="font-semibold text-rose-900 dark:text-rose-200 mb-2">
            Selected: {selectedFaceData.name} Face
          </h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Boundary vertices: </span>
              <span className="font-mono text-rose-700 dark:text-rose-300">
                {selectedFaceData.vertices
                  .map((vId) => vertices.find((v) => v.id === vId)?.label)
                  .join(' → ')}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Face degree: </span>
              <span className="font-bold text-rose-700 dark:text-rose-300">
                {getFaceDegree(selectedFaceData)}
              </span>
              <span className="text-muted-foreground"> edges</span>
            </div>
          </div>
        </div>
      )}

      {/* Face List */}
      <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg mb-6">
        <h4 className="font-semibold text-foreground mb-3">All Faces</h4>
        <div className="space-y-2">
          {faces.map((face) => (
            <div
              key={face.id}
              className={`flex items-center justify-between p-2 rounded ${
                face.id === selectedFace
                  ? 'bg-rose-100 dark:bg-rose-900/40'
                  : 'bg-white dark:bg-gray-600'
              }`}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: face.color.replace('0.3', '0.8') }}
                />
                <span className="font-medium text-foreground">
                  {face.name}
                  {face.isOuter && ' (unbounded)'}
                </span>
              </div>
              <span className="text-sm text-muted-foreground">
                degree: {getFaceDegree(face)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-500">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Sum of face degrees:</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">{sumFaceDegrees}</span>
          </div>
          <div className="flex justify-between text-sm mt-1">
            <span className="text-muted-foreground">2 × Edges:</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">{2 * E}</span>
          </div>
          {sumFaceDegrees === 2 * E && (
            <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-2">
              ✓ Handshaking lemma for faces: Σ deg(f) = 2|E|
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex justify-center">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>
    </div>
  );
}
