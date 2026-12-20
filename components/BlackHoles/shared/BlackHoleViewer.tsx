"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from "@/components/shared/DemoControls";
import { useSinglePointerDrag } from "@/hooks/useSinglePointerDrag";
import { useWheelZoom } from "@/hooks/useWheelZoom";
import {
  DEFAULT_SHADE,
  RAY_STEP,
  renderRows,
  type CameraSettings,
  type ShadeSettings,
  type SkyMode,
} from "@/lib/black-holes/raytrace";
import { shadowAngle } from "@/lib/black-holes/schwarzschild";
import { createGpuTracer, type GpuTracer } from "./gpuTracer";
import { DEG, clamp, fmt, useSimLoop } from "./kit";

/**
 * The ray-traced view of a Schwarzschild black hole. Every pixel follows one light ray backwards
 * from the camera with the Binet equation u″ = −u + 3u² (lib/black-holes/raytrace.ts); on the GPU
 * the same code runs as a fragment shader (lib/black-holes/shader.ts). Without WebGL 2 the CPU
 * tracer fills the picture in a few rows per frame at low resolution.
 *
 * All the controls are in units of the hole's mass M, so the picture is the same for any mass.
 */

export interface ViewerState {
  r: number;
  inclinationDeg: number;
  yawDeg: number;
  pitchDeg: number;
  fovDeg: number;
  disk: boolean;
  beaming: boolean;
  sky: SkyMode;
  /** Temperature of the disk's hottest ring, kelvin. */
  peakT: number;
}

export const MIN_DISTANCE = 2.5;
/** Exposure for the viewer: low enough that the beamed side of the disk does not saturate. */
const VIEW_EXPOSURE = 0.5;
export const MAX_DISTANCE = 200;

const DEFAULT_STATE: ViewerState = {
  r: 30,
  inclinationDeg: 80,
  yawDeg: 0,
  pitchDeg: 0,
  fovDeg: 60,
  disk: false,
  beaming: true,
  sky: "stars",
};

export function viewerCamera(s: ViewerState): CameraSettings {
  return {
    r: s.r,
    inclination: s.inclinationDeg * DEG,
    azimuth: 0,
    yaw: s.yawDeg * DEG,
    pitch: s.pitchDeg * DEG,
    fov: s.fovDeg * DEG,
  };
}

export function viewerShade(s: ViewerState, time: number): ShadeSettings {
  return {
    ...DEFAULT_SHADE,
    disk: { ...DEFAULT_SHADE.disk, on: s.disk },
    beaming: s.beaming,
    sky: s.sky,
    time,
  };
}

const SKY_OPTIONS = [
  { value: "stars" as const, label: "Stars" },
  { value: "grid" as const, label: "Grid" },
  { value: "galaxy" as const, label: "Galaxy" },
];

const FOV_OPTIONS = [
  { value: 45, label: "45°" },
  { value: 60, label: "60°" },
  { value: 90, label: "90°" },
  { value: 120, label: "120°" },
];

// Distance slider position s ∈ [0, 1] on a log scale.
const toSlider = (r: number) =>
  Math.log(r / MIN_DISTANCE) / Math.log(MAX_DISTANCE / MIN_DISTANCE);
const fromSlider = (s: number) =>
  MIN_DISTANCE * (MAX_DISTANCE / MIN_DISTANCE) ** s;

// CPU fallback resolutions, as a fraction of the CSS size: a quick pass, then a sharper one.
const CPU_SCALES = [0.18, 0.36];
const CPU_BUDGET_MS = 12;

export interface BlackHoleViewerProps {
  initial?: Partial<ViewerState>;
  /** Show the disk and beaming switches. */
  diskControls?: boolean;
  /** Height of the picture in CSS pixels on a wide screen; phones get a shorter one. */
  height?: number;
  /** Stats and a callout that react to the view. */
  children?: (
    state: ViewerState,
    renderer: "gpu" | "cpu" | "none",
  ) => React.ReactNode;
  /** Called after each change of the view, for demos that draw beside it. */
  onStateChange?: (state: ViewerState) => void;
}

export function BlackHoleViewer({
  initial,
  diskControls = false,
  height = 420,
  children,
  onStateChange,
}: BlackHoleViewerProps) {
  const [state, setState] = useState<ViewerState>({
    ...DEFAULT_STATE,
    ...initial,
  });
  const [renderer, setRenderer] = useState<"gpu" | "cpu" | "none">("none");
  const [flying, setFlying] = useState(false);
  const [spin, setSpin] = useState(true);

  const box = useRef<HTMLDivElement>(null);
  const glCanvas = useRef<HTMLCanvasElement>(null);
  const cpuCanvas = useRef<HTMLCanvasElement>(null);
  const gpu = useRef<GpuTracer | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Render bookkeeping kept out of React state.
  const job = useRef({
    dirty: true,
    lastChange: 0,
    time: 0,
    scale: 0.75,
    sharp: false,
    // CPU progress
    pass: 0,
    row: 0,
    w: 0,
    h: 0,
    image: null as ImageData | null,
  });

  const update = useCallback((patch: Partial<ViewerState>) => {
    setState((s) => {
      const next = { ...s, ...patch };
      next.r = clamp(next.r, MIN_DISTANCE, MAX_DISTANCE);
      next.pitchDeg = clamp(next.pitchDeg, -85, 85);
      next.yawDeg = ((((next.yawDeg + 180) % 360) + 360) % 360) - 180;
      next.inclinationDeg = clamp(next.inclinationDeg, 1, 90);
      return next;
    });
  }, []);

  useEffect(() => {
    const j = job.current;
    j.dirty = true;
    j.sharp = false;
    j.pass = 0;
    j.row = 0;
    j.lastChange = performance.now();
    onStateChange?.(state);
  }, [state, onStateChange]);

  useEffect(() => {
    if (!glCanvas.current) return;
    const tracer = createGpuTracer(glCanvas.current);
    gpu.current = tracer;
    setRenderer(
      tracer ? "gpu" : cpuCanvas.current?.getContext("2d") ? "cpu" : "none",
    );
    return () => {
      tracer?.dispose();
      gpu.current = null;
    };
  }, []);

  const frame = (dt: number) => {
    const j = job.current;
    const s = stateRef.current;
    const el = box.current;
    if (!el) return;
    if (flying) {
      // Fall at a steady fraction of the remaining distance, so the approach looks even on a log scale.
      const next = Math.max(MIN_DISTANCE, s.r * Math.exp(-0.35 * dt));
      if (next <= MIN_DISTANCE + 1e-6) setFlying(false);
      update({ r: next });
    }
    const cssW = el.clientWidth;
    const cssH = el.clientHeight;
    if (!cssW || !cssH) return;
    if (renderer === "gpu" && gpu.current) {
      const spinning = s.disk && spin;
      if (spinning) {
        j.time += dt * 30;
        j.dirty = true;
      }
      const idle =
        performance.now() - j.lastChange > 250 && !spinning && !flying;
      if (!j.dirty && (j.sharp || !idle)) return;
      // Adapt the resolution to the frame rate while moving; draw once at full sharpness when still.
      const maxScale = Math.min(window.devicePixelRatio || 1, 1.5);
      if (!idle) {
        if (dt > 1 / 40) j.scale = Math.max(0.3, j.scale * 0.85);
        else if (dt < 1 / 55) j.scale = Math.min(maxScale, j.scale * 1.05);
      }
      const scale = idle ? maxScale : j.scale;
      const w = Math.max(16, Math.round(cssW * scale));
      const h = Math.max(16, Math.round(cssH * scale));
      gpu.current.render(viewerCamera(s), viewerShade(s, j.time), w, h);
      j.dirty = false;
      j.sharp = idle;
      return;
    }
    if (renderer !== "cpu") return;
    const canvas = cpuCanvas.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (j.pass >= CPU_SCALES.length) return;
    const k = CPU_SCALES[j.pass];
    const w = Math.max(16, Math.round(cssW * k));
    const h = Math.max(12, Math.round(cssH * k));
    if (j.row === 0 || !j.image || j.w !== w || j.h !== h) {
      if (!j.image || j.w !== w || j.h !== h) {
        j.image = new ImageData(w, h);
        if (j.pass === 0) {
          canvas.width = w;
          canvas.height = h;
        }
      }
      j.w = w;
      j.h = h;
      j.row = 0;
    }
    const cam = viewerCamera(s);
    const shade = viewerShade(s, 0);
    const start = performance.now();
    while (j.row < h && performance.now() - start < CPU_BUDGET_MS) {
      renderRows(cam, shade, w, h, j.row, j.row + 1, j.image.data);
      j.row++;
    }
    if (canvas.width === w && canvas.height === h)
      ctx.putImageData(j.image, 0, 0);
    if (j.row >= h) {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        ctx.putImageData(j.image, 0, 0);
      }
      j.pass++;
      j.row = 0;
      j.image = null;
    }
  };

  useSimLoop(frame, renderer !== "none", box);

  const drag = useSinglePointerDrag<
    { x: number; y: number; yaw: number; pitch: number },
    HTMLDivElement
  >({
    onStart: (e) => {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      return {
        x: e.clientX,
        y: e.clientY,
        yaw: stateRef.current.yawDeg,
        pitch: stateRef.current.pitchDeg,
      };
    },
    onMove: (e, d) => {
      const el = box.current;
      if (!el) return;
      const perPx = stateRef.current.fovDeg / Math.max(1, el.clientHeight);
      update({
        yawDeg: d.yaw - (e.clientX - d.x) * perPx,
        pitchDeg: d.pitch + (e.clientY - d.y) * perPx,
      });
    },
  });

  useWheelZoom(box, ({ factor }) => {
    const s = stateRef.current;
    const next = clamp(s.r / factor, MIN_DISTANCE, MAX_DISTANCE);
    if (Math.abs(next - s.r) < 1e-9) return false;
    update({ r: next });
    return true;
  });

  const onKey = (e: React.KeyboardEvent) => {
    const s = stateRef.current;
    const step = e.shiftKey ? 15 : 5;
    const moves: Record<string, Partial<ViewerState>> = {
      ArrowLeft: { yawDeg: s.yawDeg - step },
      ArrowRight: { yawDeg: s.yawDeg + step },
      ArrowUp: { pitchDeg: s.pitchDeg + step },
      ArrowDown: { pitchDeg: s.pitchDeg - step },
      "+": { r: s.r / 1.1 },
      "=": { r: s.r / 1.1 },
      "-": { r: s.r * 1.1 },
    };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    update(m);
  };

  const shadowDeg = (2 * shadowAngle(state.r)) / DEG;
  const looking =
    Math.abs(state.yawDeg) > 0.5 || Math.abs(state.pitchDeg) > 0.5;

  return (
    <DemoFrame>
      <div
        ref={box}
        tabIndex={0}
        data-keyboard-scope
        onKeyDown={onKey}
        {...drag}
        className="relative w-full cursor-grab overflow-hidden rounded-t-xl outline-none focus-visible:ring-2 focus-visible:ring-primary active:cursor-grabbing"
        style={{
          height: `min(${height}px, 75vw)`,
          minHeight: 220,
          background: "#0a0a1a",
          touchAction: "pinch-zoom",
        }}
        role="img"
        aria-label={`Ray-traced view of a black hole from ${fmt(state.r, 1)} M at ${fmt(state.inclinationDeg, 0)}° from the disk's axis. The shadow spans ${fmt(shadowDeg, 1)}°. Drag or use the arrow keys to look around; plus and minus move closer and further.`}
      >
        <canvas
          ref={glCanvas}
          className="absolute inset-0 h-full w-full"
          style={{ display: renderer === "cpu" ? "none" : "block" }}
        />
        <canvas
          ref={cpuCanvas}
          className="absolute inset-0 h-full w-full"
          style={{
            display: renderer === "cpu" ? "block" : "none",
            imageRendering: "auto",
          }}
        />
        {renderer === "none" && (
          <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-slate-400">
            The picture needs a canvas, which this browser did not provide.
          </p>
        )}
      </div>
      <DemoControls>
        <LabeledSlider
          label="Distance from the hole"
          value={toSlider(state.r)}
          displayValue={`${fmt(state.r, state.r < 10 ? 2 : 1)} M`}
          min={0}
          max={1}
          step={0.001}
          onValueChange={(v) => {
            setFlying(false);
            update({ r: fromSlider(v) });
          }}
        />
        {state.disk && (
          <LabeledSlider
            label="Angle from the disk’s axis"
            value={state.inclinationDeg}
            displayValue={`${fmt(state.inclinationDeg, 0)}°`}
            min={1}
            max={90}
            step={1}
            onValueChange={(v) => update({ inclinationDeg: v })}
          />
        )}
        {state.disk && diskControls && (
          <LabeledSlider
            label="Temperature of the hottest ring"
            value={state.peakT}
            displayValue={`${fmt(state.peakT, 0)} K`}
            min={2500}
            max={20000}
            step={100}
            onValueChange={(v) => update({ peakT: v })}
          />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary={!flying}
            onClick={() =>
              flying
                ? setFlying(false)
                : (update({
                    r: state.r <= MIN_DISTANCE + 0.01 ? 60 : state.r,
                    yawDeg: 0,
                    pitchDeg: 0,
                  }),
                  setFlying(true))
            }
          >
            {flying ? "Stop" : "Fly in"}
          </ActionButton>
          <ActionButton
            onClick={() => update({ yawDeg: 0, pitchDeg: 0 })}
            disabled={!looking}
          >
            Face the hole
          </ActionButton>
          <ActionButton onClick={() => update({ yawDeg: 180, pitchDeg: 0 })}>
            Look away
          </ActionButton>
          {diskControls && (
            <>
              <ToggleButton
                pressed={state.disk}
                onPressedChange={(v) => update({ disk: v })}
              >
                Disk
              </ToggleButton>
              <ToggleButton
                pressed={state.beaming}
                onPressedChange={(v) => update({ beaming: v })}
                disabled={!state.disk}
              >
                Redshift and beaming
              </ToggleButton>
              {renderer === "gpu" && (
                <ToggleButton
                  pressed={spin}
                  onPressedChange={setSpin}
                  disabled={!state.disk}
                >
                  Turn the disk
                </ToggleButton>
              )}
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Sky</span>
          <OptionGroup
            aria-label="Sky"
            options={SKY_OPTIONS}
            value={state.sky}
            onValueChange={(v) => update({ sky: v })}
          />
          <span className="text-xs text-muted-foreground">Field of view</span>
          <OptionGroup
            aria-label="Field of view"
            options={FOV_OPTIONS}
            value={state.fovDeg}
            onValueChange={(v) => update({ fovDeg: v })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={`${fmt(state.r, state.r < 10 ? 2 : 1)} M`}
            label="distance (r)"
          />
          <DemoStat
            value={`${fmt(shadowDeg, shadowDeg < 10 ? 2 : 1)}°`}
            label="shadow, edge to edge"
            tone="teal"
          />
          <DemoStat
            value={`${fmt((100 * (1 - Math.cos((shadowDeg * DEG) / 2))) / 2, 1)}%`}
            label="of the whole sky that is black"
          />
          <DemoStat
            value={
              renderer === "gpu" ? "GPU" : renderer === "cpu" ? "CPU" : "—"
            }
            label="traced on"
            tone="amber"
          />
        </div>
        {children?.(state, renderer)}
        <DemoNote>
          Drag the picture (or use the arrow keys after clicking it) to look
          around; scroll, pinch or press + and − to change the distance. Each
          pixel is one light ray traced backwards from a camera held at rest,
          with the Binet equation u″ = −u + 3u² in steps of {RAY_STEP} radians
          round the hole.
          {renderer === "cpu" &&
            " This browser has no WebGL 2, so the picture is traced on the CPU at low resolution and the disk does not turn."}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
