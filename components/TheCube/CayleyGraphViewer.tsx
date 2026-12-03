'use client'

import { useState, useMemo, useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Line } from '@react-three/drei';
import * as THREE from 'three';
import { parseNotation } from '@/lib/solver/core/moves';
import {
  generateCayleyGraph,
  getExampleCayleyGraphs,
  getCayleyGraphContent,
  getGraphStatistics,
  describeCayleyGraph,
  type CayleyGraph,
  type CayleyNode,
  type CayleyEdge
} from '@/lib/solver/utils/cayley';
import { Canvas3DFallback } from '@/components/shared/LoadingSpinner';

interface NodeMeshProps {
  node: CayleyNode;
  isHighlighted: boolean;
  onClick: () => void;
}

function NodeMesh({ node, isHighlighted, onClick }: NodeMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (meshRef.current && isHighlighted) {
      meshRef.current.scale.setScalar(1 + Math.sin(Date.now() * 0.005) * 0.2);
    } else if (meshRef.current) {
      meshRef.current.scale.setScalar(1);
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={node.position}
      onClick={onClick}
    >
      <sphereGeometry args={[0.3, 16, 16]} />
      <meshStandardMaterial
        color={isHighlighted ? '#fbbf24' : node.id === 'identity' ? '#10b981' : '#3b82f6'}
        emissive={isHighlighted ? '#f59e0b' : '#000000'}
        emissiveIntensity={isHighlighted ? 0.5 : 0}
      />
    </mesh>
  );
}

interface EdgeLineProps {
  edge: CayleyEdge;
  nodes: CayleyNode[];
}

function EdgeLine({ edge, nodes }: EdgeLineProps) {
  const fromNode = nodes.find(n => n.id === edge.from);
  const toNode = nodes.find(n => n.id === edge.to);

  if (!fromNode || !toNode) return null;

  const points = [
    new THREE.Vector3(...fromNode.position),
    new THREE.Vector3(...toNode.position)
  ];

  return (
    <Line
      points={points}
      color={edge.color}
      lineWidth={2}
      transparent
      opacity={0.6}
    />
  );
}

interface GraphSceneProps {
  graph: CayleyGraph;
  selectedNode: string | null;
  onNodeClick: (nodeId: string) => void;
}

function GraphScene({ graph, selectedNode, onNodeClick }: GraphSceneProps) {
  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={0.8} />
      <pointLight position={[-10, -10, -10]} intensity={0.3} />

      {/* Nodes */}
      {graph.nodes.map((node) => (
        <NodeMesh
          key={node.id}
          node={node}
          isHighlighted={selectedNode === node.id}
          onClick={() => onNodeClick(node.id)}
        />
      ))}

      {/* Edges */}
      {graph.edges.map((edge, i) => (
        <EdgeLine key={i} edge={edge} nodes={graph.nodes} />
      ))}

      {/* Identity label */}
      {graph.nodes.length > 0 && (
        <Text
          position={[graph.nodes[0].position[0], graph.nodes[0].position[1] + 0.7, graph.nodes[0].position[2]]}
          fontSize={0.4}
          color="#10b981"
        >
          e
        </Text>
      )}

      {/* Controls */}
      <OrbitControls
        enableDamping
        dampingFactor={0.05}
        rotateSpeed={0.5}
        zoomSpeed={0.8}
      />
    </>
  );
}

export function CayleyGraphViewer() {
  const [generatorsInput, setGeneratorsInput] = useState('R2');
  const [selectedExample, setSelectedExample] = useState(0);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [useCustom, setUseCustom] = useState(false);

  const content = useMemo(() => getCayleyGraphContent(), []);
  const examples = useMemo(() => getExampleCayleyGraphs(), []);

  // Generate custom graph or use example
  const graph = useMemo(() => {
    if (useCustom) {
      try {
        const generators = parseNotation(generatorsInput);
        return generateCayleyGraph(generators, 30);
      } catch {
        return examples[0];
      }
    }
    return examples[selectedExample];
  }, [useCustom, generatorsInput, selectedExample, examples]);

  const stats = useMemo(() => getGraphStatistics(graph), [graph]);
  const description = useMemo(() => describeCayleyGraph(graph), [graph]);

  const selectedNodeData = useMemo(
    () => graph.nodes.find(n => n.id === selectedNode),
    [graph, selectedNode]
  );

  return (
    <div className="space-y-8">
      {/* Educational Content */}
      <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-gray-800 dark:to-gray-900 rounded-lg p-6 border-2 border-rose-200 dark:border-rose-800">
        <h3 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">
          {content.title}
        </h3>

        <div className="space-y-4">
          <div>
            <h4 className="font-bold text-rose-700 dark:text-rose-400 mb-2">Definition</h4>
            <p className="text-gray-700 dark:text-gray-300">{content.definition}</p>
          </div>

          <div>
            <h4 className="font-bold text-rose-700 dark:text-rose-400 mb-2">Intuition</h4>
            <p className="text-gray-700 dark:text-gray-300">{content.intuition}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-bold text-rose-700 dark:text-rose-400 mb-2">Examples</h4>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-700 dark:text-gray-300">
                {content.examples.map((example, i) => (
                  <li key={i}>{example}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-rose-700 dark:text-rose-400 mb-2">Key Properties</h4>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-700 dark:text-gray-300">
                {content.properties.map((prop, i) => (
                  <li key={i}>{prop}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Graph Selector */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border-2 border-gray-200 dark:border-gray-700">
        <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          Select a Cayley Graph
        </h3>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setUseCustom(false)}
            className={`px-4 py-2 rounded transition-colors ${
              !useCustom
                ? 'bg-rose-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            Examples
          </button>
          <button
            onClick={() => setUseCustom(true)}
            className={`px-4 py-2 rounded transition-colors ${
              useCustom
                ? 'bg-rose-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            Custom
          </button>
        </div>

        {!useCustom ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {examples.map((ex, i) => (
              <button
                key={i}
                onClick={() => setSelectedExample(i)}
                className={`p-3 rounded border-2 transition-all ${
                  selectedExample === i
                    ? 'bg-rose-100 dark:bg-rose-900/40 border-rose-500 dark:border-rose-600'
                    : 'bg-gray-50 dark:bg-gray-700 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600'
                }`}
              >
                <div className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                  {ex.generators.join(', ')}
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300">
                  {ex.order} nodes
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
              Enter generators (max 30 nodes):
            </label>
            <input
              type="text"
              value={generatorsInput}
              onChange={(e) => setGeneratorsInput(e.target.value)}
              placeholder="R2, R U, etc."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Try: R2, R, R U, R2 U2
            </div>
          </div>
        )}
      </div>

      {/* 3D Visualization */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border-2 border-gray-200 dark:border-gray-700">
        <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          Interactive 3D Cayley Graph
        </h3>

        <div className="bg-rose-50 dark:bg-rose-900/20 p-3 rounded-lg border border-rose-300 dark:border-rose-700 mb-4">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            {description}
          </p>
        </div>

        <div className="h-[500px] bg-gray-900 rounded-lg overflow-hidden mb-4">
          <Suspense fallback={<Canvas3DFallback text="Loading 3D graph..." />}>
            <Canvas camera={{ position: [10, 10, 10], fov: 50 }}>
              <GraphScene
                graph={graph}
                selectedNode={selectedNode}
                onNodeClick={setSelectedNode}
              />
            </Canvas>
          </Suspense>
        </div>

        <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
          <p><strong>Controls:</strong> Click and drag to rotate. Scroll to zoom. Click nodes to select them.</p>
          <p><span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 mr-1.5 align-middle" /><strong>Green node:</strong> Identity element (starting state)</p>
          <p><span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-500 mr-1.5 align-middle" /><strong>Blue nodes:</strong> Other group elements</p>
          <p><span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400 mr-1.5 align-middle" /><strong>Highlighted:</strong> Currently selected node</p>
        </div>
      </div>

      {/* Graph Statistics */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border-2 border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">
            Graph Statistics
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-700 dark:text-gray-300">Nodes (group order):</span>
              <span className="font-mono font-bold text-gray-900 dark:text-white">{stats.nodes}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-700 dark:text-gray-300">Edges:</span>
              <span className="font-mono font-bold text-gray-900 dark:text-white">{stats.edges}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-700 dark:text-gray-300">Diameter:</span>
              <span className="font-mono font-bold text-gray-900 dark:text-white">{stats.diameter}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-700 dark:text-gray-300">Average degree:</span>
              <span className="font-mono font-bold text-gray-900 dark:text-white">{stats.avgDegree.toFixed(1)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-700 dark:text-gray-300">Connected:</span>
              <span className={`font-bold ${stats.isConnected ? 'text-green-600' : 'text-red-600'}`}>
                {stats.isConnected ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
        </div>

        {selectedNodeData && (
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border-2 border-rose-200 dark:border-rose-700">
            <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">
              Selected Node
            </h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-700 dark:text-gray-300">ID:</span>
                <span className="ml-2 font-mono text-gray-900 dark:text-white">{selectedNodeData.id}</span>
              </div>
              <div>
                <span className="text-gray-700 dark:text-gray-300">Sequence from identity:</span>
                <div className="mt-1 font-mono text-sm bg-gray-100 dark:bg-gray-700 p-2 rounded text-gray-900 dark:text-white">
                  {selectedNodeData.moves.length > 0 ? selectedNodeData.moves.join(' ') : '(identity)'}
                </div>
              </div>
              <div>
                <span className="text-gray-700 dark:text-gray-300">Distance from identity:</span>
                <span className="ml-2 font-mono font-bold text-gray-900 dark:text-white">
                  {selectedNodeData.moves.length}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Why it matters */}
      <div className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-gray-800 dark:to-gray-900 rounded-lg p-6 border-2 border-rose-200 dark:border-rose-800">
        <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          Why Cayley Graphs Matter
        </h3>
        <div className="space-y-2 text-gray-700 dark:text-gray-300">
          <p>
            <strong>Visualization:</strong> Cayley graphs make abstract group structure visual and tangible.
            Instead of thinking about &quot;compositions of moves,&quot; we can see paths through a graph!
          </p>
          <p>
            <strong>Optimal Solutions:</strong> The shortest path from identity to any node gives the
            optimal move sequence. Graph algorithms become cube-solving algorithms!
          </p>
          <p>
            <strong>Group Properties:</strong> Graph properties reveal group properties. Diameter = God&apos;s number,
            connectivity = generation, symmetries = automorphisms.
          </p>
          <p>
            <strong>Computer Science:</strong> Cayley graphs appear in cryptography, network design,
            error-correcting codes, and algorithm analysis.
          </p>
        </div>
      </div>
    </div>
  );
}
