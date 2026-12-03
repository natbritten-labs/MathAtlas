'use client';

import React, { useState } from 'react';

interface MaterialsData {
  id: string;
  materialType: string;
  knotStructure: string;
  description: string;
  synthesis: string;
  properties: string[];
  applications: string;
  example: string;
}

const MATERIALS_DATA: MaterialsData[] = [
  {
    id: 'trefoil-molecule',
    materialType: 'Molecular Trefoil Knot',
    knotStructure: 'Trefoil (3₁)',
    description: 'Synthetic molecule in shape of trefoil knot - first synthesized in 1989',
    synthesis:
      'Template-directed synthesis using metal ion coordination and ring-closing reactions',
    properties: ['Rigid knotted structure', 'Chiral', 'Stable topology'],
    applications: 'Molecular machines, chiral catalysts, drug delivery systems',
    example: 'Sauvage et al. (1989) - Nobel Prize in Chemistry 2016!',
  },
  {
    id: 'figure-eight-molecule',
    materialType: 'Molecular Figure-Eight',
    knotStructure: 'Figure-Eight (4₁)',
    description: 'More complex molecular knot with 4 crossings',
    synthesis: 'Multi-step synthesis using transition metal templates and click chemistry',
    properties: ['Higher complexity', 'Achiral', 'Enhanced stability'],
    applications: 'Materials with unique mechanical properties, molecular recognition',
    example: 'Leigh group synthesized figure-eight knot in peptide chains (2020)',
  },
  {
    id: 'pentafoil-molecule',
    materialType: 'Pentafoil Knot',
    knotStructure: 'Cinquefoil (5₁)',
    description: 'Highly complex 5-crossing molecular knot',
    synthesis: 'Advanced template synthesis, pushing limits of synthetic chemistry',
    properties: ['Exceptional rigidity', 'Chiral', 'Complex topology'],
    applications: 'Study of topological chirality effects on reactivity',
    example: 'Sauvage group - showing how topology affects molecular properties',
  },
  {
    id: 'catenane',
    materialType: 'Molecular Catenane',
    knotStructure: 'Hopf Link, Higher Links',
    description: 'Interlocked molecular rings - linked but not knotted',
    synthesis:
      'Template synthesis, statistical threading, active metal template approach',
    properties: ['Mechanically bonded', 'Switchable', 'Bistable'],
    applications:
      'Molecular switches, motors, information storage, artificial muscles',
    example: 'Sauvage synthesized first catenane (1983) - Nobel Prize work',
  },
  {
    id: 'rotaxane',
    materialType: 'Rotaxane',
    knotStructure: 'Ring threaded on axle',
    description: 'Macrocycle threaded onto a rod with bulky stoppers',
    synthesis: 'Threading followed by stoppering, or clipping around axle',
    properties: ['Mechanical bond', 'Controllable motion', 'Switchable'],
    applications:
      'Molecular shuttles, switches, logic gates, artificial muscles',
    example: 'Stoddart group - molecular machines based on rotaxanes (Nobel 2016)',
  },
  {
    id: 'polymer-knots',
    materialType: 'Polymer Chain Knots',
    knotStructure: 'Statistical knots, Various types',
    description:
      'Long polymer chains that statistically form knots during formation or in solution',
    synthesis: 'Occurs naturally in long polymers, probability increases with length',
    properties: ['Affects viscosity', 'Changes mechanical properties', 'Random topology'],
    applications:
      'Understanding DNA behavior, material strength, polymer melt dynamics',
    example:
      'Polymer chains longer than ~300 segments almost certainly contain knots (de Gennes)',
  },
];

export function MaterialsScienceApplications() {
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialsData>(
    MATERIALS_DATA[0]
  );

  return (
    <>
      {/* Material Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Material/Structure
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {MATERIALS_DATA.map((material) => (
            <button
              key={material.id}
              onClick={() => setSelectedMaterial(material)}
              className={`p-3 rounded-lg border-2 transition-all text-left ${
                selectedMaterial.id === material.id
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <div className="text-xs font-semibold text-foreground line-clamp-2">
                {material.materialType}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Material Display */}
      <div className="mb-6 p-6 bg-cyan-50 dark:bg-cyan-900/20 rounded-lg border border-cyan-200 dark:border-cyan-800">
        <div className="text-center mb-4">
          <div className="text-sm font-medium text-cyan-700 dark:text-cyan-300 mb-2">
            Topological Material
          </div>
          <div className="text-3xl font-bold text-cyan-900 dark:text-cyan-100 mb-2">
            {selectedMaterial.materialType}
          </div>
          <div className="text-lg font-semibold text-cyan-800 dark:text-cyan-200 mb-4">
            Topology: {selectedMaterial.knotStructure}
          </div>
          <div className="text-sm text-cyan-800 dark:text-cyan-300">
            {selectedMaterial.description}
          </div>
        </div>
      </div>

      {/* Properties Grid */}
      <div className="mb-6 grid md:grid-cols-2 gap-4">
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <h4 className="font-semibold text-green-900 dark:text-green-200 mb-2">
            Synthesis Method
          </h4>
          <p className="text-sm text-green-800 dark:text-green-300">
            {selectedMaterial.synthesis}
          </p>
        </div>

        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
            Applications
          </h4>
          <p className="text-sm text-blue-800 dark:text-blue-300">
            {selectedMaterial.applications}
          </p>
        </div>
      </div>

      {/* Properties */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-foreground/80 mb-3">
          Material Properties
        </h4>
        <div className="flex flex-wrap gap-2">
          {selectedMaterial.properties.map((property, index) => (
            <span
              key={index}
              className="px-3 py-1 bg-cyan-100 dark:bg-cyan-900/30 text-cyan-800 dark:text-cyan-200 rounded-full text-sm font-medium"
            >
              {property}
            </span>
          ))}
        </div>
      </div>

      {/* Comparison Table */}
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full">
          <thead className="bg-cyan-100 dark:bg-cyan-900/30">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-cyan-900 dark:text-cyan-200">
                Structure
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-cyan-900 dark:text-cyan-200">
                Topology
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-cyan-900 dark:text-cyan-200">
                Key Property
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-cyan-900 dark:text-cyan-200">
                Application
              </th>
            </tr>
          </thead>
          <tbody>
            {MATERIALS_DATA.map((material, index) => (
              <tr
                key={material.id}
                className={`border-t border-border ${
                  index % 2 === 0 ? 'bg-card' : 'bg-muted'
                }`}
              >
                <td className="px-4 py-3 font-medium text-foreground text-sm">
                  {material.materialType}
                </td>
                <td className="px-4 py-3 text-sm text-foreground/80">
                  {material.knotStructure}
                </td>
                <td className="px-4 py-3 text-sm text-foreground/80">
                  {material.properties[0]}
                </td>
                <td className="px-4 py-3 text-sm text-foreground/80">
                  {material.applications.split(',')[0]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
