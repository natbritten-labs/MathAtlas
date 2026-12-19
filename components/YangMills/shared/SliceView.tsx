'use client';

import { su2Plaquette, type GaugeLattice } from '@/lib/qft/lattice-gauge';
import { Stage } from './Chart';
import { C, heat } from './palette';

/** A two-dimensional slice of an SU(2) lattice: one square per plaquette, coloured by 1 − ½ Tr U_p. */
export function SliceView({ lat, links, height = 280 }: { lat: GaugeLattice; links: Float64Array; height?: number }) {
  const [nx, ny] = lat.dims;
  return (
    <Stage height={(w) => Math.min(height, ((w - 24) * ny) / nx + 24)} label={`A ${nx} by ${ny} slice of the lattice, coloured by the energy of each plaquette`}>
      {(w, h) => {
        const s = Math.min((w - 24) / nx, (h - 24) / ny);
        const x0 = (w - s * nx) / 2;
        const y0 = (h - s * ny) / 2;
        return Array.from({ length: nx * ny }, (_, site) => {
          const p = su2Plaquette(lat, links, site, 0, 1);
          return (
            <rect key={site} x={x0 + s * (site % nx) + 0.5} y={y0 + s * Math.floor(site / nx) + 0.5} width={s - 1} height={s - 1} rx={2} fill={heat((1 - p) / 1.6)} stroke={C.faint} strokeWidth={0.5} />
          );
        });
      }}
    </Stage>
  );
}

/** The key to the colours of SliceView. */
export function HeatKey() {
  return (
    <div className="flex items-center gap-2 px-4 py-2 text-xs text-slate-300" style={{ background: C.background }}>
      <span>smooth</span>
      <span className="h-2 w-28 rounded" style={{ background: `linear-gradient(90deg, ${heat(0)}, ${heat(0.5)}, ${heat(1)})` }} />
      <span>twisted</span>
    </div>
  );
}
