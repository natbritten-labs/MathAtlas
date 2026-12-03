import * as THREE from 'three';

const FALLBACK_ATTRIBUTE = 'data-webgl-fallback';

/**
 * Create a WebGL renderer and add its canvas to `container`. If the browser
 * cannot give us a WebGL context (it is turned off, the graphics driver is
 * blocklisted, or too many contexts are open), show a short message in the
 * container instead and return null, so the rest of the page keeps working.
 */
export function createRenderer(
  container: HTMLElement,
  height: number,
  parameters: THREE.WebGLRendererParameters = { antialias: true }
): THREE.WebGLRenderer | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer(parameters);
  } catch {
    showFallback(container, height);
    return null;
  }
  container.appendChild(renderer.domElement);
  return renderer;
}

/** Remove the message added by `createRenderer`, for effect cleanup. */
export function removeFallback(container: HTMLElement) {
  container.querySelector(`[${FALLBACK_ATTRIBUTE}]`)?.remove();
}

function showFallback(container: HTMLElement, height: number) {
  removeFallback(container);
  const note = document.createElement('div');
  note.setAttribute(FALLBACK_ATTRIBUTE, '');
  note.setAttribute('role', 'note');
  note.style.cssText = [
    `min-height:${height}px`,
    'display:flex',
    'flex-direction:column',
    'align-items:center',
    'justify-content:center',
    'gap:6px',
    'padding:24px',
    'text-align:center',
    'background:#0a0a1a',
    'color:#94a3b8',
    'font-size:14px',
    'line-height:1.5',
  ].join(';');
  const title = document.createElement('p');
  title.style.cssText = 'color:#e2e8f0;font-weight:600;margin:0';
  title.textContent = 'This 3D view needs WebGL';
  const body = document.createElement('p');
  body.style.cssText = 'margin:0;max-width:28rem';
  body.textContent =
    'Your browser did not give the page a WebGL context. Turning on hardware acceleration in the browser settings, or trying another browser, usually fixes it. The rest of the page works without it.';
  note.append(title, body);
  container.appendChild(note);
}
