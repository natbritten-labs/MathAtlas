'use client';

import { FluidsPageLayout } from '@/components/Fluids/FluidsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { WindTunnel } from '@/components/Fluids/Applications/WindTunnel';
import { WeatherPatterns } from '@/components/Fluids/Applications/WeatherPatterns';
import { BioFluidDynamics } from '@/components/Fluids/Applications/BioFluidDynamics';

export default function ApplicationsPage() {
  return (
    <FluidsPageLayout slug="applications">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          From Equations to the Real World
        </h2>
        <p className="text-foreground/80">
          The same equations shape a car&apos;s body, a hurricane&apos;s spiral, and the blood in
          your arteries. Try three of them here.
        </p>
      </section>

      {/* Demo 1: Wind Tunnel */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Wind Tunnel Simulation
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between shapes and change the wind speed. Notice how the streamlined airfoil
          leaves a narrow wake and far less drag than the blunt flat plate.
        </p>
        <WindTunnel />
        <DeepDive title="From Equations to the Real World" accentColor="blue">
          <p>
            Everything we have built up &mdash; velocity fields, the Navier-Stokes
            equations, boundary layers, turbulence &mdash; finds its payoff in
            real-world engineering and science. Computational Fluid Dynamics (CFD)
            numerically solves the governing equations on complex geometries, and its
            applications span virtually every field: aerospace engineers design
            low-drag aircraft, biomedical engineers model blood flow through
            arteries, climate scientists simulate global atmospheric circulation, and
            sports engineers optimize equipment from swim suits to racing cars.
          </p>
          <p>
            The demos below give you a hands-on taste of three very different
            application areas. Each one is a simplified 2D model, but the core
            physics &mdash; pressure gradients, viscous forces, continuity, and the
            Coriolis effect &mdash; are the same principles that drive
            billion-dollar simulations on supercomputers.
          </p>
        </DeepDive>
        <DeepDive title="Wind Tunnel Simulation" accentColor="blue">
          <p>
            A wind tunnel is the classic tool for studying aerodynamic drag and
            flow separation. Tracer particles flow from left to right around a
            central body. For a circle, the velocity field uses the exact
            potential-flow solution (uniform flow + doublet). For other shapes,
            particles are repelled from the body surface. Behind the object, a
            turbulent <strong>wake</strong> forms where flow speed drops and
            chaotic mixing occurs &mdash; this is the primary source of
            pressure drag.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Weather Patterns */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Weather Patterns &amp; the Coriolis Effect
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle between low and high pressure to see the spiral reverse, then raise the
          rotation rate and watch the air stop flowing straight in and start circling.
        </p>
        <WeatherPatterns />
        <DeepDive title="Weather Patterns & the Coriolis Effect" accentColor="blue">
          <p>
            On a rotating planet, air moving toward a low-pressure center is
            deflected to the right (in the Northern Hemisphere) by the{' '}
            <strong>Coriolis force</strong>. The result is cyclonic rotation:
            counterclockwise around a low, clockwise around a high. At low
            Coriolis values, the pressure gradient force dominates and air flows
            straight inward. At high values, the Coriolis deflection nearly
            balances the pressure gradient, producing circular{' '}
            <strong>geostrophic flow</strong> &mdash; the basis of large-scale
            weather prediction.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Bio Fluid Dynamics */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Blood Flow &amp; Arterial Stenosis
        </h2>
        <p className="text-foreground/80 mb-4">
          Narrow the artery and watch the blood speed up through the constriction while the
          pressure drops, then churn into turbulence just downstream.
        </p>
        <BioFluidDynamics />
        <DeepDive title="Blood Flow & Arterial Stenosis" accentColor="blue">
          <p>
            The cardiovascular system is a pressurized pipe network, and the same
            continuity equation that governs rivers and pipes applies to arteries.
            When plaque narrows a vessel (<strong>stenosis</strong>), the
            cross-sectional area decreases and the continuity equation{' '}
            <code className="bg-gray-100 dark:bg-gray-700/50 px-1 rounded text-xs">
              A&#8321;v&#8321; = A&#8322;v&#8322;
            </code>{' '}
            requires the blood to accelerate through the constriction. By
            Bernoulli&apos;s principle, this increase in velocity comes at the
            expense of pressure &mdash; creating a pressure drop across the
            stenosis.
          </p>
          <p>
            Downstream of the stenosis, the sudden expansion triggers turbulence,
            elevated wall shear stress, and energy dissipation. In clinical
            terms, stenosis above 60&ndash;70% is considered hemodynamically
            significant and is a major risk factor for heart attack and stroke.
          </p>
        </DeepDive>
        <DeepDive title="Career Connections" accentColor="blue">
          <p>
            The fluid dynamics principles you have explored in this module form the
            foundation of several exciting career paths:
          </p>
          <ul className="space-y-2">
            <li>
              <strong>Aerospace Engineering</strong> &mdash; Design aircraft,
              rockets, and drones. CFD is used daily to optimize lift-to-drag
              ratios, predict heat loads during re-entry, and simulate jet engine
              combustion.
            </li>
            <li>
              <strong>Biomedical Engineering</strong> &mdash; Model blood flow to
              plan surgeries, design artificial heart valves, and develop drug
              delivery systems. Hemodynamic simulations help cardiologists assess
              stenosis severity without invasive procedures.
            </li>
            <li>
              <strong>Climate Science</strong> &mdash; Build global circulation
              models that predict weather and long-term climate trends. The Coriolis
              effect, buoyancy-driven convection, and turbulent mixing are central
              to every weather forecast and climate projection.
            </li>
            <li>
              <strong>Sports Engineering</strong> &mdash; Optimize swimsuit
              textures, cycling helmets, golf ball dimples, and racing car
              bodywork. Even small reductions in drag can mean the difference
              between a gold medal and fourth place.
            </li>
          </ul>
        </DeepDive>
      </section>
    </FluidsPageLayout>
  );
}
