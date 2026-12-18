import * as THREE from 'three';
import { useRef, useEffect } from 'react';

export interface RenderCallbackState {
  clock: THREE.Clock;
  camera: THREE.Camera;
}

export type RenderCallback = (state: RenderCallbackState, delta: number) => void;

const defaultCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
defaultCamera.position.set(0, 1.6, 5.0);
defaultCamera.lookAt(0, 0, 0);

const defaultClock = new THREE.Clock();

export function useThree(): { camera: THREE.Camera } {
  if (typeof window !== 'undefined') {
    const simCam = (window as unknown as { __SIM_DEBUG__?: { camera?: THREE.Camera } }).__SIM_DEBUG__?.camera;
    if (simCam) return { camera: simCam };
  }
  return { camera: defaultCamera };
}

export function useFrame(callback: RenderCallback): void {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let rafId = 0;
    const loop = () => {
      const dt = Math.min(Math.max(defaultClock.getDelta(), 0.001), 0.1);
      const cam =
        (window as unknown as { __SIM_DEBUG__?: { camera?: THREE.Camera } }).__SIM_DEBUG__?.camera ||
        defaultCamera;
      cbRef.current({ clock: defaultClock, camera: cam }, dt);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);
}
