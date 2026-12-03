'use client';

interface Application {
  title: string;
  tpms: string;
  description: string;
  details: string;
  color: string;
}

const APPLICATIONS: Application[] = [
  {
    title: 'Butterfly Wing Nanostructure',
    tpms: 'Gyroid',
    description: 'Structural color without pigments',
    details:
      'The scales of many butterfly species (e.g., Callophrys rubi) contain a Gyroid nanostructure ' +
      'at the ~300nm scale. Light diffracting through this periodic lattice produces brilliant ' +
      'iridescent greens and blues — no pigment required. The Gyroid was identified in butterfly ' +
      'wings in 2008 using electron microscopy.',
    color: 'cyan',
  },
  {
    title: 'Block Copolymer Self-Assembly',
    tpms: 'Gyroid',
    description: 'Polymer chains organize into TPMS spontaneously',
    details:
      'When two immiscible polymer blocks are bonded together, they phase-separate at the nanoscale. ' +
      'Under certain volume fractions, the interface between phases adopts the Gyroid geometry. ' +
      'This self-assembly process is used in materials science to create nanoporous membranes, ' +
      'photonic crystals, and battery electrodes.',
    color: 'sky',
  },
  {
    title: 'Bone Trabecular Structure',
    tpms: 'Schwarz P',
    description: 'Optimal strength-to-weight architecture',
    details:
      'The spongy (cancellous) bone inside vertebrae and long bone ends has a structure that ' +
      'approximates triply periodic minimal surfaces. This geometry maximizes mechanical strength ' +
      'while minimizing material use. Biomedical engineers now 3D-print TPMS-shaped titanium ' +
      'implants that promote bone ingrowth because cells recognize the familiar geometry.',
    color: 'cyan',
  },
  {
    title: '3D-Printed Lattice Structures',
    tpms: 'Various',
    description: 'Lightweight engineering with tunable properties',
    details:
      'TPMS lattices are increasingly used in aerospace and automotive engineering. Their smooth, ' +
      'self-supporting geometry is ideal for additive manufacturing. By varying the wall thickness ' +
      'and choice of TPMS, engineers can tune stiffness, permeability, and thermal conductivity. ' +
      'Heat exchangers with TPMS channels achieve 30-40% better thermal performance than ' +
      'conventional designs.',
    color: 'sky',
  },
];

export function NatureApplications({ className = '' }: { className?: string }) {
  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${className}`}>
      {APPLICATIONS.map((app) => (
        <div
          key={app.title}
          className="bg-card rounded-lg p-5 border border-border hover:border-cyan-400 dark:hover:border-cyan-500 transition-colors"
        >
          <div className="flex items-start justify-between mb-2">
            <h4 className="text-sm font-semibold text-foreground">
              {app.title}
            </h4>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/10 text-module">
              {app.tpms}
            </span>
          </div>
          <p className="text-xs font-medium text-module mb-2">
            {app.description}
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {app.details}
          </p>
        </div>
      ))}
    </div>
  );
}
