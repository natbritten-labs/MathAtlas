'use client';

import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { GameOfLife } from '@/components/Fractals/CellularAutomata/GameOfLife';

export default function CellularAutomataPage() {
  return (
    <FractalsPageLayout slug="cellular-automata">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Complexity from Simple Rules
        </h2>
        <p className="text-foreground/80">
          A grid of cells, each alive or dead, and a few rules about neighbors. From that comes a
          whole universe of gliders, oscillators, and machines.
        </p>
      </section>

      {/* Game of Life Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Conway&apos;s Game of Life
        </h2>
        <p className="text-foreground/80 mb-6">
          Click and drag to draw your own cells and watch them evolve. Load the &quot;Glider
          Gun&quot; to see a machine that fires an endless stream of gliders.
        </p>
        <GameOfLife initialPattern="gliderGun" />
        <DeepDive title="Complexity from Simple Rules" accentColor="teal">
          <p>
            <strong>Cellular automata</strong> are computational systems where a grid
            of cells evolves according to simple local rules. Despite their simplicity,
            they can produce incredibly complex, lifelike behavior - including patterns
            that are Turing complete (capable of universal computation).
          </p>
          <p>
            The most famous example is <strong>Conway&apos;s Game of Life</strong>,
            invented by mathematician John Conway in 1970. With just a handful of rules, it
            creates a universe of gliders, spaceships, and self-replicating machines.
          </p>
        </DeepDive>
        <DeepDive title="The Rules" accentColor="teal">
          <p>
            Each cell is either alive or dead. Every step, each cell counts its 8
            neighbors and applies these rules:
          </p>
          <p>
            <strong>Birth:</strong> A dead cell with <strong>exactly 3</strong> live neighbors
            becomes alive.
          </p>
          <p>
            <strong>Survival:</strong> A live cell with <strong>2 or 3</strong> neighbors stays
            alive.
          </p>
          <p>
            <strong>Underpopulation:</strong> A live cell with <strong>fewer than 2</strong>{' '}
            neighbors dies (loneliness).
          </p>
          <p>
            <strong>Overpopulation:</strong> A live cell with <strong>more than 3</strong>{' '}
            neighbors dies (overcrowding).
          </p>
        </DeepDive>
        <DeepDive title="Famous Patterns" accentColor="teal">
          <p>
            <strong>Glider:</strong> The simplest spaceship - it moves diagonally across the grid
            forever.
          </p>
          <p>
            <strong>Glider Gun:</strong> Discovered by Bill Gosper in 1970. It shoots out new
            gliders indefinitely.
          </p>
          <p>
            <strong>Pulsar:</strong> A period-3 oscillator that pulses in a symmetric pattern.
          </p>
        </DeepDive>
        <DeepDive title="Why Is This Significant?" accentColor="teal">
          <p>
            The Game of Life is <strong>Turing complete</strong> - it can compute
            anything a computer can compute. People have built working computers,
            digital clocks, and even a Game of Life simulation running inside Game
            of Life!
          </p>
          <p>
            This demonstrates a profound idea: immense complexity and even
            intelligence can emerge from incredibly simple rules. It suggests that
            the complexity of life itself might arise from simple physical laws
            iterated over billions of years.
          </p>
        </DeepDive>
      </section>
    </FractalsPageLayout>
  );
}
