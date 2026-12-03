'use client';

import React, { useState } from 'react';
import { Plus, Minus, RotateCcw } from 'lucide-react';

interface Polyhedron {
  id: string;
  name: string;
  vertices: number;
  edges: number;
  faces: number;
  description: string;
  svg: React.ReactNode;
}

const POLYHEDRA: Polyhedron[] = [
  {
    id: 'tetrahedron',
    name: 'Tetrahedron',
    vertices: 4,
    edges: 6,
    faces: 4,
    description: 'The simplest polyhedron with 4 triangular faces',
    svg: (
      <polygon
        points="50,10 20,80 80,80 65,40"
        fill="#60A5FA"
        stroke="#1E40AF"
        strokeWidth="2"
      />
    ),
  },
  {
    id: 'cube',
    name: 'Cube',
    vertices: 8,
    edges: 12,
    faces: 6,
    description: 'A regular hexahedron with 6 square faces',
    svg: (
      <g>
        <rect x="25" y="35" width="40" height="40" fill="#8B5CF6" stroke="#5B21B6" strokeWidth="2" />
        <polygon points="65,35 80,20 80,60 65,75" fill="#A78BFA" stroke="#5B21B6" strokeWidth="2" />
        <polygon points="25,35 40,20 80,20 65,35" fill="#C4B5FD" stroke="#5B21B6" strokeWidth="2" />
      </g>
    ),
  },
  {
    id: 'octahedron',
    name: 'Octahedron',
    vertices: 6,
    edges: 12,
    faces: 8,
    description: 'A polyhedron with 8 triangular faces',
    svg: (
      <g>
        <polygon points="50,15 25,50 75,50" fill="#EC4899" stroke="#BE185D" strokeWidth="2" />
        <polygon points="50,85 25,50 75,50" fill="#F472B6" stroke="#BE185D" strokeWidth="2" />
      </g>
    ),
  },
  {
    id: 'dodecahedron',
    name: 'Dodecahedron',
    vertices: 20,
    edges: 30,
    faces: 12,
    description: 'A polyhedron with 12 pentagonal faces',
    svg: (
      <polygon
        points="50,10 70,30 60,55 40,55 30,30"
        fill="#34D399"
        stroke="#047857"
        strokeWidth="2"
      />
    ),
  },
  {
    id: 'icosahedron',
    name: 'Icosahedron',
    vertices: 12,
    edges: 30,
    faces: 20,
    description: 'A polyhedron with 20 triangular faces',
    svg: (
      <g>
        <polygon points="50,15 30,40 50,50 70,40" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
        <polygon points="50,50 30,60 50,85 70,60" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
      </g>
    ),
  },
];

/**
 * Demo 2: Euler Characteristic Calculator
 * Interactive V - E + F calculator with polyhedra
 */
export function EulerCalculator() {
  const [selectedPolyhedron, setSelectedPolyhedron] = useState<Polyhedron>(POLYHEDRA[1]);
  const [vertices, setVertices] = useState(selectedPolyhedron.vertices);
  const [edges, setEdges] = useState(selectedPolyhedron.edges);
  const [faces, setFaces] = useState(selectedPolyhedron.faces);

  const chi = vertices - edges + faces;

  const handlePolyhedronChange = (poly: Polyhedron) => {
    setSelectedPolyhedron(poly);
    setVertices(poly.vertices);
    setEdges(poly.edges);
    setFaces(poly.faces);
  };

  const handleReset = () => {
    setVertices(selectedPolyhedron.vertices);
    setEdges(selectedPolyhedron.edges);
    setFaces(selectedPolyhedron.faces);
  };

  const adjustValue = (
    current: number,
    setter: (val: number) => void,
    delta: number,
    min: number = 0,
    max: number = 100
  ) => {
    const newValue = Math.max(min, Math.min(max, current + delta));
    setter(newValue);
  };

  return (
    <div>
      {/* Polyhedron Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a Polyhedron
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {POLYHEDRA.map((poly) => (
            <button
              key={poly.id}
              onClick={() => handlePolyhedronChange(poly)}
              className={`p-3 rounded-lg border-2 transition-all ${
                selectedPolyhedron.id === poly.id
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <svg viewBox="0 0 100 100" className="w-full h-16 mb-2">
                {poly.svg}
              </svg>
              <div className="text-xs font-medium text-foreground">{poly.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border border-primary/30">
        <h4 className="font-semibold text-purple-900 dark:text-purple-200 mb-2">
          {selectedPolyhedron.name}
        </h4>
        <p className="text-sm text-purple-800 dark:text-purple-300">
          {selectedPolyhedron.description}
        </p>
      </div>

      {/* Interactive Controls */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        {/* Vertices */}
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2">
            Vertices (V)
          </div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <button
              onClick={() => adjustValue(vertices, setVertices, -1, 1)}
              className="w-8 h-8 flex items-center justify-center bg-blue-200 hover:bg-blue-300 dark:bg-blue-800 dark:hover:bg-blue-700 rounded transition-colors"
              aria-label="Decrease vertices"
            >
              <Minus className="w-4 h-4 text-blue-900 dark:text-blue-200" />
            </button>
            <div className="text-3xl font-bold text-blue-900 dark:text-blue-200">{vertices}</div>
            <button
              onClick={() => adjustValue(vertices, setVertices, 1, 1)}
              className="w-8 h-8 flex items-center justify-center bg-blue-200 hover:bg-blue-300 dark:bg-blue-800 dark:hover:bg-blue-700 rounded transition-colors"
              aria-label="Increase vertices"
            >
              <Plus className="w-4 h-4 text-blue-900 dark:text-blue-200" />
            </button>
          </div>
        </div>

        {/* Edges */}
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="text-sm font-medium text-green-700 dark:text-green-300 mb-2">
            Edges (E)
          </div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <button
              onClick={() => adjustValue(edges, setEdges, -1, 1)}
              className="w-8 h-8 flex items-center justify-center bg-green-200 hover:bg-green-300 dark:bg-green-800 dark:hover:bg-green-700 rounded transition-colors"
              aria-label="Decrease edges"
            >
              <Minus className="w-4 h-4 text-green-900 dark:text-green-200" />
            </button>
            <div className="text-3xl font-bold text-green-900 dark:text-green-200">{edges}</div>
            <button
              onClick={() => adjustValue(edges, setEdges, 1, 1)}
              className="w-8 h-8 flex items-center justify-center bg-green-200 hover:bg-green-300 dark:bg-green-800 dark:hover:bg-green-700 rounded transition-colors"
              aria-label="Increase edges"
            >
              <Plus className="w-4 h-4 text-green-900 dark:text-green-200" />
            </button>
          </div>
        </div>

        {/* Faces */}
        <div className="p-4 bg-pink-50 dark:bg-pink-900/20 rounded-lg border border-pink-200 dark:border-pink-800">
          <div className="text-sm font-medium text-pink-700 dark:text-pink-300 mb-2">
            Faces (F)
          </div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <button
              onClick={() => adjustValue(faces, setFaces, -1, 1)}
              className="w-8 h-8 flex items-center justify-center bg-pink-200 hover:bg-pink-300 dark:bg-pink-800 dark:hover:bg-pink-700 rounded transition-colors"
              aria-label="Decrease faces"
            >
              <Minus className="w-4 h-4 text-pink-900 dark:text-pink-200" />
            </button>
            <div className="text-3xl font-bold text-pink-900 dark:text-pink-200">{faces}</div>
            <button
              onClick={() => adjustValue(faces, setFaces, 1, 1)}
              className="w-8 h-8 flex items-center justify-center bg-pink-200 hover:bg-pink-300 dark:bg-pink-800 dark:hover:bg-pink-700 rounded transition-colors"
              aria-label="Increase faces"
            >
              <Plus className="w-4 h-4 text-pink-900 dark:text-pink-200" />
            </button>
          </div>
        </div>
      </div>

      {/* Calculation Display */}
      <div className="mb-6 p-6 bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900 dark:to-pink-900 rounded-lg border-2 border-primary/30">
        <div className="text-center">
          <div className="text-sm font-medium text-module mb-2">
            Euler Characteristic
          </div>
          <div className="font-mono text-xl text-purple-900 dark:text-purple-200 mb-4">
            χ = V - E + F = {vertices} - {edges} + {faces}
          </div>
          <div className="text-5xl font-bold text-purple-900 dark:text-purple-100 mb-2">{chi}</div>
          {chi === 2 && (
            <div className="inline-block px-4 py-2 bg-green-500 text-white rounded-full text-sm font-semibold">
              ✓ This is homeomorphic to a sphere!
            </div>
          )}
          {chi === 0 && (
            <div className="inline-block px-4 py-2 bg-blue-500 text-white rounded-full text-sm font-semibold">
              This could be a torus!
            </div>
          )}
          {chi !== 2 && chi !== 0 && (
            <div className="inline-block px-4 py-2 bg-gray-500 text-white rounded-full text-sm font-semibold">
              Custom topology
            </div>
          )}
        </div>
      </div>

      {/* Reset Button */}
      <div className="flex justify-center mb-6">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-foreground font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset to {selectedPolyhedron.name}
        </button>
      </div>

    </div>
  );
}
