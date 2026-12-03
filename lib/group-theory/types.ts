/**
 * Type definitions for Visual Group Theory module
 */

export interface GroupDef {
  name: string;
  shortName: string;
  order: number;
  generators: number[][]; // Permutation arrays
  elements?: number[][];
  isAbelian: boolean;
  isCyclic: boolean;
  description: string;
}

export interface CayleyDiagramNode {
  id: number;
  label: string;
  x: number;
  y: number;
  element: number[];
}

export interface CayleyDiagramEdge {
  from: number;
  to: number;
  generator: number; // index into generators array
  label: string;
}

export interface CayleyDiagram {
  nodes: CayleyDiagramNode[];
  edges: CayleyDiagramEdge[];
  generators: { label: string; color: string }[];
}

export interface CosetPartition {
  subgroupIndices: number[];
  cosets: number[][]; // each coset is array of element indices
  colors: string[];
  isNormal: boolean;
}
