import { vi } from 'vitest';

/**
 * The one demo-driving helper for the Fourier tests. It reuses the Proof Techniques drivers
 * (every slider to both ends, every option, every button, awkward text) and adds stand-ins for
 * the browser APIs jsdom lacks: a 2D canvas context that records nothing, and a Web Audio
 * context whose nodes do nothing, so sounding demos can be clicked through.
 */
export { driveOptions, driveSliders, exerciseComponent, exerciseDemo, expectFinite, pressButtons, typeIntoInputs } from '../proofs/driveDemo';

/** A 2D context whose every method is a no-op; property reads give back something harmless. */
function fakeContext2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const store: Record<string | symbol, unknown> = { canvas };
  const noop = () => undefined;
  const handler: ProxyHandler<Record<string | symbol, unknown>> = {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop === 'createImageData' || prop === 'getImageData')
        return (w: number | ImageData, h?: number) => {
          const width = typeof w === 'number' ? w : w.width;
          const height = typeof w === 'number' ? (h ?? 1) : w.height;
          return { width, height, data: new Uint8ClampedArray(Math.max(0, width * height * 4)) };
        };
      if (prop === 'measureText') return (text: string) => ({ width: String(text).length * 6 });
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createPattern') return () => ({ addColorStop: noop });
      if (prop === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      return noop;
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    },
  };
  return new Proxy(store, handler) as unknown as CanvasRenderingContext2D;
}

/** A Web Audio node that accepts every call and connects to anything. */
function fakeNode(): Record<string, unknown> {
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  });
  const node: Record<string, unknown> = {
    gain: param(),
    frequency: param(),
    detune: param(),
    Q: param(),
    playbackRate: param(),
    fftSize: 2048,
    frequencyBinCount: 1024,
    smoothingTimeConstant: 0.8,
    buffer: null,
    loop: false,
    onended: null,
    start: vi.fn(),
    stop: vi.fn(),
    disconnect: vi.fn(),
    getFloatTimeDomainData: (a: Float32Array) => a.fill(0),
    getFloatFrequencyData: (a: Float32Array) => a.fill(-100),
    getByteFrequencyData: (a: Uint8Array) => a.fill(0),
    getByteTimeDomainData: (a: Uint8Array) => a.fill(128),
  };
  node.connect = (target: unknown) => target ?? node;
  return node;
}

class FakeAudioContext {
  state = 'running';
  sampleRate = 44100;
  currentTime = 0;
  destination = fakeNode();
  resume = vi.fn(async () => undefined);
  close = vi.fn(async () => {
    this.state = 'closed';
  });
  createGain = () => fakeNode();
  createOscillator = () => fakeNode();
  createBufferSource = () => fakeNode();
  createBiquadFilter = () => fakeNode();
  createAnalyser = () => fakeNode();
  createMediaStreamSource = () => fakeNode();
  createBuffer = (channels: number, length: number, sampleRate: number) => {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { length, sampleRate, numberOfChannels: channels, duration: length / sampleRate, getChannelData: (c: number) => data[c] };
  };
}

/**
 * Install the canvas and audio stand-ins for the current test file. Call it at the top of a
 * test file (outside any test). Restores nothing: each test file runs in its own environment.
 */
export function installBrowserStubs() {
  HTMLCanvasElement.prototype.getContext = function getContext(this: HTMLCanvasElement, kind: string) {
    return kind === '2d' ? fakeContext2d(this) : null;
  } as typeof HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
  (window as unknown as { AudioContext: unknown }).AudioContext = FakeAudioContext;
}
