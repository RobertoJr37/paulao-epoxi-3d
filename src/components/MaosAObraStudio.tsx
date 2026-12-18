import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Eye,
  Hammer,
  Layers,
  Minus,
  Play,
  Plus,
  PowerOff,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import {
  INITIAL_MAOS_A_OBRA_STAGE,
  MAOS_A_OBRA_LESSONS,
  type MaosAObraStageFlags,
} from '../data/maosAObraLessons';

type MaosAObraStepId = (typeof MAOS_A_OBRA_LESSONS)[number]['id'];

const TOTAL_LINES_PER_LESSON = 5;

function createInitialActiveLines(): Record<MaosAObraStepId, number> {
  const initial = {} as Record<MaosAObraStepId, number>;
  for (const lesson of MAOS_A_OBRA_LESSONS) {
    initial[lesson.id] = 0;
  }
  return initial;
}

export interface MaosAObraStudioProps {
  isOpen: boolean;
  onClose: () => void;
}

type CameraPresetId = 'iso' | 'front' | 'top' | 'window';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  theta: number;
  phi: number;
  radius: number;
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'iso', label: 'Isométrica', theta: 0.62, phi: 0.98, radius: 7.4, target: [0, 0.9, -0.3] },
  { id: 'front', label: 'Frontal', theta: 0.0, phi: 1.24, radius: 6.8, target: [0, 1.0, -0.4] },
  { id: 'top', label: 'Piso / Topo', theta: 0.28, phi: 0.48, radius: 7.6, target: [0, 0.2, 0] },
  { id: 'window', label: 'Janela 2D+3D', theta: -0.25, phi: 1.25, radius: 5.4, target: [0, 1.45, -1.8] },
];

// Pre-allocated math helpers (Zero GC in render loop)
const _vec3A = new THREE.Vector3();
const _colorDaySky = new THREE.Color(0x93c5fd);
const _colorNightSky = new THREE.Color(0x071024);
const _colorDaySun = new THREE.Color(0xfff4d6);
const _colorNightMoon = new THREE.Color(0x93c5fd);
const _colorDayHemiSky = new THREE.Color(0xdbeafe);
const _colorNightHemiSky = new THREE.Color(0x1e3a8a);
const _colorDayHemiGround = new THREE.Color(0x475569);
const _colorNightHemiGround = new THREE.Color(0x090d16);

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') as WebGL2RenderingContext | null;
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createCeramicTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7e5e4';
  ctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const tileSize = size / tiles;
  for (let row = 0; row < tiles; row++) {
    for (let col = 0; col < tiles; col++) {
      const shade = 228 + ((row * 7 + col * 11) % 14);
      ctx.fillStyle = `rgb(${shade}, ${shade - 3}, ${shade - 7})`;
      ctx.fillRect(col * tileSize + 4, row * tileSize + 4, tileSize - 8, tileSize - 8);

      // Subtle ceramic speckle
      for (let i = 0; i < 24; i++) {
        const px = col * tileSize + 8 + ((i * 53 + row * 19) % (tileSize - 16));
        const py = row * tileSize + 8 + ((i * 97 + col * 29) % (tileSize - 16));
        ctx.fillStyle = i % 2 === 0 ? 'rgba(120,113,108,0.12)' : 'rgba(255,255,255,0.22)';
        ctx.fillRect(px, py, 2, 2);
      }
    }
  }

  // Dark grout lines
  ctx.strokeStyle = '#57534e';
  ctx.lineWidth = 6;
  for (let i = 0; i <= tiles; i++) {
    const pos = i * tileSize;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2.4);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createEpoxyTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#082f49');
  grad.addColorStop(0.35, '#0369a1');
  grad.addColorStop(0.68, '#0284c7');
  grad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Liquid metallic swirls
  for (let i = 0; i < 16; i++) {
    const x = (i * 79) % size;
    const y = (i * 113) % size;
    const r = 70 + (i % 5) * 35;
    const rg = ctx.createRadialGradient(x, y, 6, x, y, r);
    if (i % 3 === 0) {
      rg.addColorStop(0, 'rgba(224, 242, 254, 0.35)');
      rg.addColorStop(0.5, 'rgba(56, 189, 248, 0.16)');
      rg.addColorStop(1, 'rgba(12, 74, 110, 0)');
    } else if (i % 3 === 1) {
      rg.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
      rg.addColorStop(0.4, 'rgba(217, 119, 6, 0.1)');
      rg.addColorStop(1, 'rgba(8, 47, 73, 0)');
    } else {
      rg.addColorStop(0, 'rgba(14, 165, 233, 0.28)');
      rg.addColorStop(1, 'rgba(3, 105, 161, 0)');
    }
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine resin veins
  ctx.lineCap = 'round';
  for (let v = 0; v < 9; v++) {
    ctx.strokeStyle = v % 2 === 0 ? 'rgba(240, 249, 255, 0.28)' : 'rgba(253, 224, 71, 0.22)';
    ctx.lineWidth = 2 + (v % 3);
    ctx.beginPath();
    const startY = (v * 62) % size;
    ctx.moveTo(0, startY);
    ctx.bezierCurveTo(
      size * 0.3,
      startY + (v % 2 === 0 ? 55 : -55),
      size * 0.7,
      startY + (v % 2 === 0 ? -45 : 45),
      size,
      (startY + 30) % size
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#92400e';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    const tone = 110 + Math.floor(Math.sin(y * 0.18) * 18);
    ctx.fillStyle = `rgba(${tone + 35}, ${Math.floor(tone * 0.55)}, 18, 0.32)`;
    ctx.fillRect(0, y, size, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createLandscapeTexture(isNight: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  if (isNight) {
    skyGrad.addColorStop(0, '#020617');
    skyGrad.addColorStop(0.55, '#0f172a');
    skyGrad.addColorStop(1, '#1e3a8a');
  } else {
    skyGrad.addColorStop(0, '#0284c7');
    skyGrad.addColorStop(0.55, '#7dd3fc');
    skyGrad.addColorStop(1, '#e0f2fe');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  if (isNight) {
    // Stars + moon
    for (let i = 0; i < 45; i++) {
      const sx = (i * 97 + 23) % w;
      const sy = (i * 53 + 11) % Math.floor(h * 0.55);
      const r = i % 4 === 0 ? 1.8 : 1.0;
      ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.22, 22, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Sun + clouds
    const sunGrad = ctx.createRadialGradient(w * 0.78, h * 0.22, 6, w * 0.78, h * 0.22, 52);
    sunGrad.addColorStop(0, 'rgba(254, 249, 195, 1)');
    sunGrad.addColorStop(0.4, 'rgba(253, 224, 71, 0.5)');
    sunGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.22, 52, 0, Math.PI * 2);
    ctx.fill();

    const drawCloud = (cx: number, cy: number, scale: number) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.arc(cx, cy, 18 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 18 * scale, cy - 6 * scale, 22 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 38 * scale, cy, 17 * scale, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud(78, 66, 1.0);
    drawCloud(225, 52, 0.85);
    drawCloud(355, 86, 0.7);
  }

  // Distant horizon hills
  ctx.fillStyle = isNight ? '#0f172a' : '#64748b';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.quadraticCurveTo(w * 0.25, h * 0.54, w * 0.52, h * 0.68);
  ctx.quadraticCurveTo(w * 0.78, h * 0.56, w, h * 0.7);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Foreground meadow
  ctx.fillStyle = isNight ? '#064e3b' : '#15803d';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.76);
  ctx.quadraticCurveTo(w * 0.35, h * 0.7, w * 0.7, h * 0.76);
  ctx.quadraticCurveTo(w * 0.88, h * 0.79, w, h * 0.75);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rg = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  rg.addColorStop(0, 'rgba(2, 6, 23, 0.52)');
  rg.addColorStop(0.6, 'rgba(2, 6, 23, 0.22)');
  rg.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function normalizeFacingToRadians(facing: MaosAObraStageFlags['paulaoFacing']): number {
  return facing === 'back' ? Math.PI : 0;
}

export const MaosAObraStudio: React.FC<MaosAObraStudioProps> = ({ isOpen, onClose }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [stage, setStage] = useState<MaosAObraStageFlags>(() => ({ ...INITIAL_MAOS_A_OBRA_STAGE }));
  const [activeLinesByLesson, setActiveLinesByLesson] = useState<Record<MaosAObraStepId, number>>(
    createInitialActiveLines
  );
  const [executedLevels, setExecutedLevels] = useState<Set<number>>(() => new Set());
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('iso');

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<MaosAObraStageFlags>(stage);
  const cameraTargetPresetRef = useRef<CameraPreset>(CAMERA_PRESETS[0]);
  const manualOrbitRef = useRef({
    theta: CAMERA_PRESETS[0].theta,
    phi: CAMERA_PRESETS[0].phi,
    radius: CAMERA_PRESETS[0].radius,
    dirty: false,
  });

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  // Escape key closes overlay
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleResetStage = useCallback(() => {
    setStage({ ...INITIAL_MAOS_A_OBRA_STAGE });
    setActiveLinesByLesson(createInitialActiveLines());
    setExecutedLevels(new Set());
    const iso = CAMERA_PRESETS[0];
    cameraTargetPresetRef.current = iso;
    manualOrbitRef.current = {
      theta: iso.theta,
      phi: iso.phi,
      radius: iso.radius,
      dirty: true,
    };
    setCameraPreset('iso');
  }, []);

  const handleSelectCameraPreset = useCallback((presetId: CameraPresetId) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId) ?? CAMERA_PRESETS[0];
    setCameraPreset(preset.id);
    cameraTargetPresetRef.current = preset;
    manualOrbitRef.current = {
      theta: preset.theta,
      phi: preset.phi,
      radius: preset.radius,
      dirty: true,
    };
  }, []);

  const applyStagePatch = useCallback(
    (patch: Partial<MaosAObraStageFlags>, markLevelComplete?: { idx: number; done: boolean }) => {
      setStage((prev) => ({ ...prev, ...patch }));
      if (markLevelComplete) {
        setExecutedLevels((prev) => {
          const has = prev.has(markLevelComplete.idx);
          if (markLevelComplete.done && has) return prev;
          if (!markLevelComplete.done && !has) return prev;
          const next = new Set(prev);
          if (markLevelComplete.done) {
            next.add(markLevelComplete.idx);
          } else {
            next.delete(markLevelComplete.idx);
          }
          return next;
        });
      }
    },
    []
  );

  const setLessonActiveLines = useCallback(
    (lessonIdx: number, nextCountRaw: number, explicitPatch?: Partial<MaosAObraStageFlags>) => {
      const lesson = MAOS_A_OBRA_LESSONS[lessonIdx];
      if (!lesson) return;
      const nextCount = Math.max(0, Math.min(TOTAL_LINES_PER_LESSON, nextCountRaw));
      const prevCount = activeLinesByLesson[lesson.id] ?? 0;

      setActiveLinesByLesson((prev) => ({
        ...prev,
        [lesson.id]: nextCount,
      }));

      setStage((prevStage) => {
        let patch: Partial<MaosAObraStageFlags> = {};

        if (lessonIdx === 0) {
          if (nextCount < 3) {
            patch = { hasFloor: false, floorMode: 'ceramic' };
          } else if (nextCount === 3) {
            patch = { hasFloor: true, floorMode: 'ceramic' };
          } else {
            patch = {
              hasFloor: true,
              floorMode: prevCount < 4 ? 'epoxy' : prevStage.floorMode,
            };
          }
        } else if (lessonIdx === 1) {
          if (nextCount === 0) {
            patch = { hasFurniture: false, furnitureX: 0 };
          } else if (nextCount < 4) {
            patch = { hasFurniture: false };
          } else {
            patch = { hasFurniture: true };
          }
        } else if (lessonIdx === 2) {
          if (nextCount < 4) {
            patch = { isNight: false };
          } else {
            patch = {
              isNight: prevCount < 4 ? true : prevStage.isNight,
            };
          }
        } else if (lessonIdx === 3) {
          if (nextCount < 2) {
            patch = { hasHybridWindow: false, windAnimation: false, birdsAnimation: false };
          } else if (nextCount === 2) {
            patch = { hasHybridWindow: true, windAnimation: false, birdsAnimation: false };
          } else if (nextCount === 3) {
            patch = {
              hasHybridWindow: true,
              windAnimation: prevCount < 3 ? true : prevStage.windAnimation,
              birdsAnimation: false,
            };
          } else {
            patch = {
              hasHybridWindow: true,
              windAnimation: prevCount < 3 ? true : prevStage.windAnimation,
              birdsAnimation: prevCount < 4 ? true : prevStage.birdsAnimation,
            };
          }
        } else {
          if (nextCount < 2) {
            patch = { hasPaulaoRig: false, paulaoWalking: false, paulaoFacing: 'front' };
          } else if (nextCount === 2) {
            patch = { hasPaulaoRig: true, paulaoWalking: false };
          } else {
            patch = {
              hasPaulaoRig: true,
              paulaoWalking: prevCount < 3 ? true : prevStage.paulaoWalking,
            };
          }
        }

        return { ...prevStage, ...patch, ...explicitPatch };
      });

      setExecutedLevels((prev) => {
        const isDone = nextCount >= TOTAL_LINES_PER_LESSON;
        const has = prev.has(lessonIdx);
        if (isDone === has) return prev;
        const next = new Set(prev);
        if (isDone) {
          next.add(lessonIdx);
        } else {
          next.delete(lessonIdx);
        }
        return next;
      });
    },
    [activeLinesByLesson]
  );


  // Three.js Live Stage Lifecycle (Zero VRAM Leaks)
  useEffect(() => {
    if (!isOpen) return;
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const disposables: {
      geometries: THREE.BufferGeometry[];
      materials: THREE.Material[];
      textures: THREE.Texture[];
    } = { geometries: [], materials: [], textures: [] };

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposables.textures.push(t);
      return t;
    };

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initialW = Math.max(container.clientWidth, 320);
    const initialH = Math.max(container.clientHeight, 260);
    renderer.setSize(initialW, initialH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgColor = _colorDaySky.clone();
    scene.background = bgColor;
    const fog = new THREE.FogExp2(0x93c5fd, 0.02);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();
    trackTex(envRT.texture);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const camera = new THREE.PerspectiveCamera(45, initialW / initialH, 0.1, 100);

    // Lighting Rig
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.38);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x475569, 0.9);
    hemiLight.position.set(0, 12, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff4d6, 2.0);
    dirLight.position.set(6, 9, 5);
    dirLight.castShadow = !isSoftwareGl;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 26;
    dirLight.shadow.camera.left = -6;
    dirLight.shadow.camera.right = 6;
    dirLight.shadow.camera.top = 6;
    dirLight.shadow.camera.bottom = -6;
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.normalBias = 0.02;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.45);
    rimLight.position.set(-5, 4, -5);
    scene.add(rimLight);

    // Base Empty Stage: GridHelper
    const gridHelper = new THREE.GridHelper(10, 10, 0x38bdf8, 0x1e293b);
    scene.add(gridHelper);

    const contactShadowTex = trackTex(createContactShadowTexture());

    // =========================================================================
    // NIVEL 1: PISO PROCEDURAL (CERÂMICA vs. EPÓXI VÍTREO)
    // =========================================================================
    const ceramicTex = trackTex(createCeramicTexture(maxAnisotropy));
    const epoxyTex = trackTex(createEpoxyTexture(maxAnisotropy));

    const floorSlabGeo = trackGeo(new THREE.BoxGeometry(7.2, 0.08, 5.6));
    const floorEdgeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75, metalness: 0.1 })
    );
    const ceramicMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: ceramicTex,
        roughness: 0.58,
        metalness: 0.04,
      })
    );
    const epoxyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: epoxyTex,
        roughness: 0.06,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        ior: 1.52,
        reflectivity: 0.92,
        envMapIntensity: 1.4,
      })
    );

    const floorGroup = new THREE.Group();
    floorGroup.visible = false;
    const floorSlabMesh = new THREE.Mesh(floorSlabGeo, floorEdgeMat);
    floorSlabMesh.position.y = -0.035;
    floorSlabMesh.receiveShadow = true;
    floorGroup.add(floorSlabMesh);

    const floorSurfaceGeo = trackGeo(new THREE.PlaneGeometry(7.2, 5.6));
    const floorSurfaceMesh = new THREE.Mesh(floorSurfaceGeo, ceramicMat);
    floorSurfaceMesh.rotation.x = -Math.PI / 2;
    floorSurfaceMesh.position.y = 0.01;
    floorSurfaceMesh.receiveShadow = true;
    floorGroup.add(floorSurfaceMesh);
    scene.add(floorGroup);

    // =========================================================================
    // NIVEL 2: BANCADA ESTILIZADA + BALDE DE RESINA (furnitureX)
    // =========================================================================
    const woodTex = trackTex(createWoodTexture(maxAnisotropy));
    const furnitureGroup = new THREE.Group();
    furnitureGroup.visible = false;
    furnitureGroup.position.set(0, 0.01, -0.95);

    const benchTopMat = trackMat(
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.5, metalness: 0.05 })
    );
    const steelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.28, metalness: 0.85 })
    );
    const rubberMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9, metalness: 0.0 })
    );

    const benchTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.08, 0.86)), benchTopMat);
    benchTop.position.y = 0.86;
    benchTop.castShadow = true;
    benchTop.receiveShadow = true;
    furnitureGroup.add(benchTop);

    const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 0.06, 0.78)), steelMat);
    apron.position.y = 0.8;
    apron.castShadow = true;
    furnitureGroup.add(apron);

    const lowerShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.04, 0.66)), steelMat);
    lowerShelf.position.y = 0.26;
    lowerShelf.castShadow = true;
    lowerShelf.receiveShadow = true;
    furnitureGroup.add(lowerShelf);

    const legGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.82, 12));
    const footGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.048, 0.03, 12));
    const legOffsets: [number, number][] = [
      [-0.76, -0.34],
      [0.76, -0.34],
      [-0.76, 0.34],
      [0.76, 0.34],
    ];
    for (const [lx, lz] of legOffsets) {
      const leg = new THREE.Mesh(legGeo, steelMat);
      leg.position.set(lx, 0.41, lz);
      leg.castShadow = true;
      furnitureGroup.add(leg);

      const foot = new THREE.Mesh(footGeo, rubberMat);
      foot.position.set(lx, 0.015, lz);
      furnitureGroup.add(foot);
    }

    // Balde de Resina sobre a bancada
    const bucketGroup = new THREE.Group();
    bucketGroup.position.set(0.32, 0.9, 0.04);
    const bucketBodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.05 })
    );
    const bucketStripeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.15 })
    );
    const bucketRimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.8 })
    );
    const liquidResinMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        roughness: 0.05,
        metalness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
      })
    );

    const bucketBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.34, 20)),
      bucketBodyMat
    );
    bucketBody.position.y = 0.17;
    bucketBody.castShadow = true;
    bucketGroup.add(bucketBody);

    const bucketStripe = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.163, 0.155, 0.13, 20)),
      bucketStripeMat
    );
    bucketStripe.position.y = 0.19;
    bucketGroup.add(bucketStripe);

    const bucketRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.16, 0.012, 8, 24)),
      bucketRimMat
    );
    bucketRim.rotation.x = Math.PI / 2;
    bucketRim.position.y = 0.34;
    bucketGroup.add(bucketRim);

    const resinPool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.148, 20)), liquidResinMat);
    resinPool.rotation.x = -Math.PI / 2;
    resinPool.position.y = 0.325;
    bucketGroup.add(resinPool);

    furnitureGroup.add(bucketGroup);

    // Espátula metálica ao lado do balde
    const spatulaBlade = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.008, 0.2)),
      bucketRimMat
    );
    spatulaBlade.position.set(-0.32, 0.905, 0.08);
    spatulaBlade.rotation.y = 0.35;
    furnitureGroup.add(spatulaBlade);

    const benchShadow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.15, 1.25)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.65,
        })
      )
    );
    benchShadow.rotation.x = -Math.PI / 2;
    benchShadow.position.y = 0.008;
    furnitureGroup.add(benchShadow);

    scene.add(furnitureGroup);

    // =========================================================================
    // NIVEL 4: JANELA HÍBRIDA (PAREDE + PAISAGEM 2D + ÁRVORES + PÁSSAROS)
    // =========================================================================
    const hybridWindowGroup = new THREE.Group();
    hybridWindowGroup.visible = false;

    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85, metalness: 0.02 })
    );
    const frameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.4 })
    );
    const glassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.16,
        roughness: 0.08,
        clearcoat: 1.0,
        depthWrite: false,
      })
    );

    const wallZ = -2.72;
    // Bottom wall (y: 0..0.95)
    const wallBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.95, 0.16)), wallMat);
    wallBottom.position.set(0, 0.475, wallZ);
    wallBottom.receiveShadow = true;
    wallBottom.castShadow = true;
    hybridWindowGroup.add(wallBottom);

    // Top lintel (y: 2.40..3.05)
    const wallTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.65, 0.16)), wallMat);
    wallTop.position.set(0, 2.725, wallZ);
    wallTop.receiveShadow = true;
    wallTop.castShadow = true;
    hybridWindowGroup.add(wallTop);

    // Left wall (x: -3.6..-1.25, y: 0.95..2.40)
    const wallLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 1.45, 0.16)), wallMat);
    wallLeft.position.set(-2.425, 1.675, wallZ);
    wallLeft.receiveShadow = true;
    wallLeft.castShadow = true;
    hybridWindowGroup.add(wallLeft);

    // Right wall (x: 1.25..3.6, y: 0.95..2.40)
    const wallRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 1.45, 0.16)), wallMat);
    wallRight.position.set(2.425, 1.675, wallZ);
    wallRight.receiveShadow = true;
    wallRight.castShadow = true;
    hybridWindowGroup.add(wallRight);

    // Window frame & sill
    const sill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.68, 0.06, 0.26)), frameMat);
    sill.position.set(0, 0.96, wallZ);
    hybridWindowGroup.add(sill);

    const topFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.06, 0.2)), frameMat);
    topFrame.position.set(0, 2.39, wallZ);
    hybridWindowGroup.add(topFrame);

    const leftFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.45, 0.2)), frameMat);
    leftFrame.position.set(-1.24, 1.675, wallZ);
    hybridWindowGroup.add(leftFrame);

    const rightFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.45, 0.2)), frameMat);
    rightFrame.position.set(1.24, 1.675, wallZ);
    hybridWindowGroup.add(rightFrame);

    const centerMullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 1.4, 0.14)), frameMat);
    centerMullion.position.set(0, 1.675, wallZ);
    hybridWindowGroup.add(centerMullion);

    const glassPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.44, 1.4)), glassMat);
    glassPane.position.set(0, 1.675, wallZ);
    hybridWindowGroup.add(glassPane);

    // 2D Procedural Landscape Plane behind window
    const dayLandscapeTex = trackTex(createLandscapeTexture(false, maxAnisotropy));
    const nightLandscapeTex = trackTex(createLandscapeTexture(true, maxAnisotropy));
    const landscapeMat = trackMat(new THREE.MeshBasicMaterial({ map: dayLandscapeTex }));
    const landscapePlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(4.0, 2.35)),
      landscapeMat
    );
    landscapePlane.position.set(0, 1.65, -3.45);
    hybridWindowGroup.add(landscapePlane);

    // 2D Tiltable Trees outside window (windAnimation)
    const trunkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x78350f, side: THREE.DoubleSide }));
    const foliageMat1 = trackMat(new THREE.MeshBasicMaterial({ color: 0x16a34a, side: THREE.DoubleSide }));
    const foliageMat2 = trackMat(new THREE.MeshBasicMaterial({ color: 0x15803d, side: THREE.DoubleSide }));
    const treePivots: { group: THREE.Group; phase: number; swayAmp: number }[] = [];

    const treeConfigs = [
      { x: -0.92, y: 0.72, z: -3.12, scale: 0.92, phase: 0.0 },
      { x: 0.78, y: 0.7, z: -3.18, scale: 1.05, phase: 1.4 },
      { x: -0.18, y: 0.74, z: -3.25, scale: 0.78, phase: 2.6 },
    ];
    for (const cfg of treeConfigs) {
      const tGroup = new THREE.Group();
      tGroup.position.set(cfg.x, cfg.y, cfg.z);
      tGroup.scale.setScalar(cfg.scale);

      const trunk = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.08, 0.45)), trunkMat);
      trunk.position.y = 0.22;
      tGroup.add(trunk);

      const crownA = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.28, 12)), foliageMat1);
      crownA.position.set(0, 0.56, 0.01);
      tGroup.add(crownA);

      const crownB = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.22, 12)), foliageMat2);
      crownB.position.set(0.11, 0.48, 0.02);
      tGroup.add(crownB);

      const crownC = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.2, 12)), foliageMat2);
      crownC.position.set(-0.11, 0.46, 0.02);
      tGroup.add(crownC);

      hybridWindowGroup.add(tGroup);
      treePivots.push({ group: tGroup, phase: cfg.phase, swayAmp: 0.095 });
    }

    // Bird silhouettes crossing window (birdsAnimation)
    const birdMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
    const birdWingGeo = trackGeo(new THREE.PlaneGeometry(0.11, 0.032));
    const birds: {
      root: THREE.Group;
      leftWing: THREE.Mesh;
      rightWing: THREE.Mesh;
      speed: number;
      baseY: number;
      offset: number;
    }[] = [];

    for (let i = 0; i < 3; i++) {
      const bRoot = new THREE.Group();
      bRoot.position.set(-1.3 + i * 0.7, 1.7 + i * 0.16, -3.02 - i * 0.04);

      const lw = new THREE.Mesh(birdWingGeo, birdMat);
      lw.position.x = -0.05;
      bRoot.add(lw);

      const rw = new THREE.Mesh(birdWingGeo, birdMat);
      rw.position.x = 0.05;
      bRoot.add(rw);

      hybridWindowGroup.add(bRoot);
      birds.push({
        root: bRoot,
        leftWing: lw,
        rightWing: rw,
        speed: 0.48 + i * 0.14,
        baseY: 1.62 + i * 0.18,
        offset: i * 1.15,
      });
    }

    scene.add(hybridWindowGroup);

    // =========================================================================
    // NIVEL 5: BONECO ARTICULADO DO PAULÃO (hasPaulaoRig / Walking / Facing)
    // =========================================================================
    const paulaoGroup = new THREE.Group();
    paulaoGroup.visible = false;
    paulaoGroup.position.set(0, 0.01, 0.95);

    const skinMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe6ad85, roughness: 0.65, metalness: 0.02 })
    );
    const denimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.78, metalness: 0.04 })
    );
    const shirtMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72, metalness: 0.04 })
    );
    const bootMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.55, metalness: 0.12 })
    );
    const gloveMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.08 })
    );
    const hardHatMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf59e0b,
        roughness: 0.2,
        metalness: 0.05,
        clearcoat: 0.85,
      })
    );
    const mustacheMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.8 })
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 })
    );

    const paulaoRigBody = new THREE.Group();
    paulaoGroup.add(paulaoRigBody);

    // Legs (pivoted at hip y = 0.66)
    const buildLeg = (xOffset: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(xOffset, 0.66, 0);

      const pant = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.085, 0.075, 0.5, 12)),
        denimMat
      );
      pant.position.y = -0.25;
      pant.castShadow = true;
      legPivot.add(pant);

      const bootUpper = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 0.12, 0.22)),
        bootMat
      );
      bootUpper.position.set(0, -0.58, 0.03);
      bootUpper.castShadow = true;
      legPivot.add(bootUpper);

      const bootSole = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.15, 0.03, 0.24)),
        rubberMat
      );
      bootSole.position.set(0, -0.645, 0.03);
      legPivot.add(bootSole);

      return legPivot;
    };

    const leftLegPivot = buildLeg(-0.11);
    const rightLegPivot = buildLeg(0.11);
    paulaoRigBody.add(leftLegPivot, rightLegPivot);

    // Pelvis / Torso
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.66, 0);
    paulaoRigBody.add(torsoGroup);

    const pelvis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.14, 0.22)), denimMat);
    pelvis.position.y = 0.06;
    pelvis.castShadow = true;
    torsoGroup.add(pelvis);

    const chest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.42, 0.24)), shirtMat);
    chest.position.y = 0.34;
    chest.castShadow = true;
    torsoGroup.add(chest);

    const overallsBib = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.3, 0.255)),
      denimMat
    );
    overallsBib.position.y = 0.25;
    torsoGroup.add(overallsBib);

    const buttonL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10)), brassMat);
    buttonL.rotation.x = Math.PI / 2;
    buttonL.position.set(-0.09, 0.36, 0.13);
    const buttonR = buttonL.clone();
    buttonR.position.x = 0.09;
    torsoGroup.add(buttonL, buttonR);

    // Arms (pivoted at shoulders)
    const buildArm = (xOffset: number, withTool: boolean) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(xOffset, 0.5, 0);

      const sleeve = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.062, 0.056, 0.18, 10)),
        shirtMat
      );
      sleeve.position.y = -0.08;
      sleeve.castShadow = true;
      armPivot.add(sleeve);

      const forearm = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.05, 0.045, 0.22, 10)),
        skinMat
      );
      forearm.position.y = -0.27;
      forearm.castShadow = true;
      armPivot.add(forearm);

      const glove = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.058, 12, 10)), gloveMat);
      glove.position.y = -0.4;
      armPivot.add(glove);

      if (withTool) {
        const handle = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.52, 8)),
          benchTopMat
        );
        handle.rotation.x = Math.PI / 2.6;
        handle.position.set(0, -0.42, 0.18);
        armPivot.add(handle);

        const squeegeeBlade = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.32, 0.06, 0.025)),
          bucketStripeMat
        );
        squeegeeBlade.position.set(0, -0.5, 0.4);
        armPivot.add(squeegeeBlade);
      }

      return armPivot;
    };

    const leftArmPivot = buildArm(-0.27, false);
    const rightArmPivot = buildArm(0.27, true);
    torsoGroup.add(leftArmPivot, rightArmPivot);

    // Head + Hard Hat
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.62, 0);
    torsoGroup.add(headPivot);

    const headMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 18, 16)), skinMat);
    headMesh.position.y = 0.13;
    headMesh.castShadow = true;
    headPivot.add(headMesh);

    const eyeGeo = trackGeo(new THREE.SphereGeometry(0.022, 8, 8));
    const eyeL = new THREE.Mesh(eyeGeo, mustacheMat);
    eyeL.position.set(-0.055, 0.15, 0.145);
    const eyeR = new THREE.Mesh(eyeGeo, mustacheMat);
    eyeR.position.set(0.055, 0.15, 0.145);
    headPivot.add(eyeL, eyeR);

    const mustache = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, 0.032, 0.04)),
      mustacheMat
    );
    mustache.position.set(0, 0.09, 0.155);
    headPivot.add(mustache);

    // Hard Hat Dome + Brim + Ridge
    const hatDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.182, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
      hardHatMat
    );
    hatDome.position.y = 0.21;
    hatDome.castShadow = true;
    headPivot.add(hatDome);

    const hatBrim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.215, 0.22, 0.022, 20)),
      hardHatMat
    );
    hatBrim.position.set(0, 0.21, 0.02);
    headPivot.add(hatBrim);

    const hatRidge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.045, 0.04, 0.24)),
      hardHatMat
    );
    hatRidge.position.y = 0.38;
    headPivot.add(hatRidge);

    const paulaoShadow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.75, 0.75)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.6,
        })
      )
    );
    paulaoShadow.rotation.x = -Math.PI / 2;
    paulaoShadow.position.y = 0.008;
    paulaoGroup.add(paulaoShadow);

    scene.add(paulaoGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // =========================================================================
    // POINTER DRAG CAMERA CONTROLS (Lightweight, zero external OrbitControls)
    // =========================================================================
    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;

    const currentOrbit = {
      theta: CAMERA_PRESETS[0].theta,
      phi: CAMERA_PRESETS[0].phi,
      radius: CAMERA_PRESETS[0].radius,
      target: new THREE.Vector3(...CAMERA_PRESETS[0].target),
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;

      manualOrbitRef.current.theta -= dx * 0.0075;
      manualOrbitRef.current.phi = THREE.MathUtils.clamp(
        manualOrbitRef.current.phi - dy * 0.006,
        0.28,
        1.48
      );
      manualOrbitRef.current.dirty = true;
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture already released
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      manualOrbitRef.current.radius = THREE.MathUtils.clamp(
        manualOrbitRef.current.radius + e.deltaY * 0.004,
        3.5,
        12.5
      );
      manualOrbitRef.current.dirty = true;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    // Responsive resize
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // =========================================================================
    // ANIMATION LOOP (Software WebGL Paced + Zero GC)
    // =========================================================================
    const clock = new THREE.Clock();
    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;
    let nightBlend = stageRef.current.isNight ? 1 : 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        timeoutId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          timeoutId = window.setTimeout(cb, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;
      const s = stageRef.current;

      // Smooth Camera Damping
      const preset = cameraTargetPresetRef.current;
      const targetOrbit = manualOrbitRef.current;
      currentOrbit.theta = THREE.MathUtils.damp(currentOrbit.theta, targetOrbit.theta, 7.5, dt);
      currentOrbit.phi = THREE.MathUtils.damp(currentOrbit.phi, targetOrbit.phi, 7.5, dt);
      currentOrbit.radius = THREE.MathUtils.damp(currentOrbit.radius, targetOrbit.radius, 7.5, dt);
      _vec3A.set(preset.target[0], preset.target[1], preset.target[2]);
      currentOrbit.target.lerp(_vec3A, 1 - Math.exp(-7.5 * dt));

      const sinPhi = Math.sin(currentOrbit.phi);
      camera.position.set(
        currentOrbit.target.x + currentOrbit.radius * sinPhi * Math.sin(currentOrbit.theta),
        currentOrbit.target.y + currentOrbit.radius * Math.cos(currentOrbit.phi),
        currentOrbit.target.z + currentOrbit.radius * sinPhi * Math.cos(currentOrbit.theta)
      );
      camera.lookAt(currentOrbit.target);

      // Nivel 1: Piso (Cerâmica vs Epóxi)
      floorGroup.visible = Boolean(s.hasFloor);
      if (s.hasFloor) {
        const targetMat = s.floorMode === 'epoxy' ? epoxyMat : ceramicMat;
        if (floorSurfaceMesh.material !== targetMat) {
          floorSurfaceMesh.material = targetMat;
        }
      }

      // Nivel 2: Bancada + Balde + X
      furnitureGroup.visible = Boolean(s.hasFurniture);
      if (s.hasFurniture) {
        const targetX = typeof s.furnitureX === 'number' ? s.furnitureX : 0;
        furnitureGroup.position.x = THREE.MathUtils.damp(furnitureGroup.position.x, targetX, 8, dt);
      }

      // Nivel 3: Dia / Noite
      const targetNight = s.isNight ? 1 : 0;
      nightBlend = THREE.MathUtils.damp(nightBlend, targetNight, 5.5, dt);
      bgColor.copy(_colorDaySky).lerp(_colorNightSky, nightBlend);
      scene.background = bgColor;
      fog.color.copy(bgColor);

      dirLight.color.copy(_colorDaySun).lerp(_colorNightMoon, nightBlend);
      dirLight.intensity = THREE.MathUtils.lerp(2.05, 0.72, nightBlend);
      dirLight.position.set(
        THREE.MathUtils.lerp(6, -5, nightBlend),
        THREE.MathUtils.lerp(9, 8.5, nightBlend),
        THREE.MathUtils.lerp(5, -4, nightBlend)
      );
      hemiLight.color.copy(_colorDayHemiSky).lerp(_colorNightHemiSky, nightBlend);
      hemiLight.groundColor.copy(_colorDayHemiGround).lerp(_colorNightHemiGround, nightBlend);
      hemiLight.intensity = THREE.MathUtils.lerp(0.92, 0.42, nightBlend);
      ambientLight.intensity = THREE.MathUtils.lerp(0.38, 0.24, nightBlend);

      // Nivel 4: Janela Híbrida + Paisagem 2D + Vento + Pássaros
      hybridWindowGroup.visible = Boolean(s.hasHybridWindow);
      if (s.hasHybridWindow) {
        const targetLandscape = s.isNight ? nightLandscapeTex : dayLandscapeTex;
        if (landscapeMat.map !== targetLandscape) {
          landscapeMat.map = targetLandscape;
          landscapeMat.needsUpdate = true;
        }

        for (const tp of treePivots) {
          const targetRot = s.windAnimation
            ? Math.sin(elapsed * 2.2 + tp.phase) * tp.swayAmp
            : 0;
          tp.group.rotation.z = THREE.MathUtils.damp(tp.group.rotation.z, targetRot, 6, dt);
        }

        for (const b of birds) {
          b.root.visible = Boolean(s.birdsAnimation);
          if (s.birdsAnimation) {
            const span = 2.8;
            const travel = ((elapsed * b.speed + b.offset) % span) - span / 2;
            b.root.position.x = travel;
            b.root.position.y = b.baseY + Math.sin(elapsed * 2.4 + b.offset) * 0.08;
            const flap = Math.sin(elapsed * 11 + b.offset * 3) * 0.48;
            b.leftWing.rotation.z = flap;
            b.rightWing.rotation.z = -flap;
          }
        }
      }

      // Nivel 5: Rig do Paulão (Caminhada + Orientação)
      paulaoGroup.visible = Boolean(s.hasPaulaoRig);
      if (s.hasPaulaoRig) {
        const targetFacingRad = normalizeFacingToRadians(s.paulaoFacing);
        paulaoGroup.rotation.y = THREE.MathUtils.damp(
          paulaoGroup.rotation.y,
          targetFacingRad,
          8,
          dt
        );

        if (s.paulaoWalking) {
          const walkPhase = elapsed * 6.5;
          const swing = Math.sin(walkPhase) * 0.52;
          leftLegPivot.rotation.x = swing;
          rightLegPivot.rotation.x = -swing;
          leftArmPivot.rotation.x = -swing * 0.78;
          rightArmPivot.rotation.x = swing * 0.65 - 0.15;
          paulaoRigBody.position.y = Math.abs(Math.sin(walkPhase)) * 0.045;
          torsoGroup.rotation.y = Math.sin(walkPhase) * 0.08;
        } else {
          leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, 0, 8, dt);
          rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, 0, 8, dt);
          leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, 0, 8, dt);
          rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -0.1, 8, dt);
          paulaoRigBody.position.y = THREE.MathUtils.damp(paulaoRigBody.position.y, 0, 8, dt);
          torsoGroup.rotation.y = THREE.MathUtils.damp(torsoGroup.rotation.y, 0, 8, dt);
          headPivot.rotation.y = Math.sin(elapsed * 1.1) * 0.06;
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    // Complete VRAM & Event Cleanup on Unmount
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);

      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();

      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) {
            m.dispose();
          }
        }
      });

      for (const g of disposables.geometries) g.dispose();
      for (const m of disposables.materials) m.dispose();
      for (const t of disposables.textures) t.dispose();
      envRT.dispose();

      scene.environment = null;
      scene.background = null;
      scene.fog = null;
      scene.clear();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isOpen]);

  const currentLesson = MAOS_A_OBRA_LESSONS[activeIndex] ?? MAOS_A_OBRA_LESSONS[0];
  const currentActiveLines = activeLinesByLesson[currentLesson.id] ?? 0;

  const updateFloorModeLive = useCallback(
    (mode: 'ceramic' | 'epoxy') => {
      if (activeIndex === 0 && currentActiveLines < 4) {
        setLessonActiveLines(0, 4, { hasFloor: true, floorMode: mode });
      } else {
        applyStagePatch({ hasFloor: true, floorMode: mode });
      }
    },
    [activeIndex, applyStagePatch, currentActiveLines, setLessonActiveLines]
  );

  const updateFurnitureXLive = useCallback(
    (rawX: number) => {
      const clampedX = Math.round(Math.max(-2.0, Math.min(2.0, rawX)) * 20) / 20;
      if (activeIndex === 1 && currentActiveLines < 5) {
        setLessonActiveLines(1, 5, { hasFurniture: true, furnitureX: clampedX });
      } else {
        applyStagePatch({ hasFurniture: true, furnitureX: clampedX });
      }
    },
    [activeIndex, applyStagePatch, currentActiveLines, setLessonActiveLines]
  );

  const updateIsNightLive = useCallback(
    (night: boolean) => {
      if (activeIndex === 2 && currentActiveLines < 4) {
        setLessonActiveLines(2, 4, { isNight: night });
      } else {
        applyStagePatch({ isNight: night });
      }
    },
    [activeIndex, applyStagePatch, currentActiveLines, setLessonActiveLines]
  );

  const updateWindowWindLive = useCallback(
    (wind: boolean) => {
      if (activeIndex === 3 && currentActiveLines < 3) {
        setLessonActiveLines(3, 3, { hasHybridWindow: true, windAnimation: wind });
      } else {
        applyStagePatch({ hasHybridWindow: true, windAnimation: wind });
      }
    },
    [activeIndex, applyStagePatch, currentActiveLines, setLessonActiveLines]
  );

  const updateWindowBirdsLive = useCallback(
    (birds: boolean) => {
      if (activeIndex === 3 && currentActiveLines < 4) {
        setLessonActiveLines(3, 4, { hasHybridWindow: true, birdsAnimation: birds });
      } else {
        applyStagePatch({ hasHybridWindow: true, birdsAnimation: birds });
      }
    },
    [activeIndex, applyStagePatch, currentActiveLines, setLessonActiveLines]
  );

  const updatePaulaoWalkingLive = useCallback(
    (walking: boolean) => {
      if (activeIndex === 4 && currentActiveLines < 3) {
        setLessonActiveLines(4, 3, { hasPaulaoRig: true, paulaoWalking: walking });
      } else {
        applyStagePatch({ hasPaulaoRig: true, paulaoWalking: walking });
      }
    },
    [activeIndex, applyStagePatch, currentActiveLines, setLessonActiveLines]
  );

  const updatePaulaoFacingLive = useCallback(
    (facing: 'front' | 'back') => {
      if (activeIndex === 4 && currentActiveLines < 4) {
        setLessonActiveLines(4, 4, { hasPaulaoRig: true, paulaoFacing: facing });
      } else {
        applyStagePatch({ hasPaulaoRig: true, paulaoFacing: facing });
      }
    },
    [activeIndex, applyStagePatch, currentActiveLines, setLessonActiveLines]
  );

  const lessonCodeLines = useMemo(() => {
    const furnitureXVal = Number(stage.furnitureX ?? 0);
    const furnitureXStr = `${furnitureXVal >= 0 ? '+' : ''}${furnitureXVal.toFixed(2)}`;

    switch (activeIndex) {
      case 0:
        return [
          {
            commented: 'const pisoGeo = new THREE.PlaneGeometry(7.2, 5.6);',
            explanation: 'Define a malha retangular do piso com 7,2 m de largura por 5,6 m de profundidade.',
            renderActive: () => (
              <span>
                <span className="text-sky-400">const</span>{' '}
                <span className="text-slate-100">pisoGeo</span>{' '}
                <span className="text-slate-400">=</span>{' '}
                <span className="text-sky-400">new</span>{' '}
                <span className="text-amber-300">THREE.PlaneGeometry</span>
                <span className="text-slate-400">(</span>
                <span className="text-emerald-300">7.2</span>
                <span className="text-slate-400">, </span>
                <span className="text-emerald-300">5.6</span>
                <span className="text-slate-400">);</span>
              </span>
            ),
          },
          {
            commented: 'const texBase = criarTexturaCeramicaRejunte();',
            explanation: 'Desenha os rejuntes e pigmentos proceduralmente em um Canvas 2D na GPU.',
            renderActive: () => (
              <span>
                <span className="text-sky-400">const</span>{' '}
                <span className="text-slate-100">texBase</span>{' '}
                <span className="text-slate-400">=</span>{' '}
                <span className="text-amber-300">criarTexturaCeramicaRejunte</span>
                <span className="text-slate-400">();</span>
              </span>
            ),
          },
          {
            commented: 'const piso = new THREE.Mesh(pisoGeo, matCeramica);',
            explanation: 'Cria o objeto Mesh e materializa a cerâmica opaca (roughness 0.58) no palco.',
            renderActive: () => (
              <span>
                <span className="text-sky-400">const</span>{' '}
                <span className="text-slate-100">piso</span>{' '}
                <span className="text-slate-400">=</span>{' '}
                <span className="text-sky-400">new</span>{' '}
                <span className="text-amber-300">THREE.Mesh</span>
                <span className="text-slate-400">(pisoGeo, matCeramica);</span>
              </span>
            ),
          },
          {
            commented: `piso.material = "${stage.floorMode}";`,
            explanation: 'Alterna o material ao vivo entre Cerâmica fosca e Epóxi Vítreo (clearcoat 1.0).',
            renderActive: () => (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <span className="text-slate-100">piso.material</span>
                <span className="text-slate-400">=</span>
                <span
                  className="inline-flex items-center rounded border border-slate-700 bg-slate-900/95 p-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => updateFloorModeLive('ceramic')}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                      stage.floorMode === 'ceramic'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    &quot;ceramic&quot;
                  </button>
                  <span className="px-1 text-slate-600">|</span>
                  <button
                    type="button"
                    onClick={() => updateFloorModeLive('epoxy')}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                      stage.floorMode === 'epoxy'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    &quot;epoxy&quot;
                  </button>
                </span>
                <span className="text-slate-400">;</span>
              </span>
            ),
          },
          {
            commented: 'scene.add(piso); // Piso pronto com sombras',
            explanation: 'Insere o piso no grafo da cena para receber sombras projetadas dos objetos.',
            renderActive: () => (
              <span>
                <span className="text-slate-100">scene.</span>
                <span className="text-amber-300">add</span>
                <span className="text-slate-400">(piso);</span>{' '}
                <span className="text-slate-500">// Piso pronto</span>
              </span>
            ),
          },
        ];

      case 1:
        return [
          {
            commented: 'const bancada = new THREE.Group();',
            explanation: 'Instancia um grupo pai para mover tampo, estrutura e ferramentas em bloco.',
            renderActive: () => (
              <span>
                <span className="text-sky-400">const</span>{' '}
                <span className="text-slate-100">bancada</span>{' '}
                <span className="text-slate-400">=</span>{' '}
                <span className="text-sky-400">new</span>{' '}
                <span className="text-amber-300">THREE.Group</span>
                <span className="text-slate-400">();</span>
              </span>
            ),
          },
          {
            commented: 'bancada.add(tampoMadeira, pesTubulares);',
            explanation: 'Anexa o tampo de madeira procedural e os quatro pés metálicos ao grupo.',
            renderActive: () => (
              <span>
                <span className="text-slate-100">bancada.</span>
                <span className="text-amber-300">add</span>
                <span className="text-slate-400">(tampoMadeira, pesTubulares);</span>
              </span>
            ),
          },
          {
            commented: 'bancada.add(baldeResina, espatula);',
            explanation: 'Posiciona o balde de resina líquida brilhante e a espátula sobre o tampo.',
            renderActive: () => (
              <span>
                <span className="text-slate-100">bancada.</span>
                <span className="text-amber-300">add</span>
                <span className="text-slate-400">(baldeResina, espatula);</span>
              </span>
            ),
          },
          {
            commented: 'scene.add(bancada); // Nasce no palco 3D',
            explanation: 'Materializa a bancada completa com sombra de contato no palco 3D.',
            renderActive: () => (
              <span>
                <span className="text-slate-100">scene.</span>
                <span className="text-amber-300">add</span>
                <span className="text-slate-400">(bancada);</span>{' '}
                <span className="text-slate-500">// Bancada visível</span>
              </span>
            ),
          },
          {
            commented: `bancada.position.x = ${furnitureXStr}; // metros`,
            explanation: 'Desloca todo o THREE.Group no eixo X com amortecimento suave (damp).',
            renderActive: () => (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <span className="text-slate-100">bancada.position.x</span>
                <span className="text-slate-400">=</span>
                <span
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900/95 px-1.5 py-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    aria-label="Mover bancada para esquerda"
                    onClick={() => updateFurnitureXLive(furnitureXVal - 0.25)}
                    className="rounded bg-slate-800 p-0.5 text-slate-300 transition hover:bg-sky-500 hover:text-slate-950"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="min-w-[48px] text-center tabular-nums text-[11px] font-bold text-sky-300">
                    {furnitureXStr}
                  </span>
                  <button
                    type="button"
                    aria-label="Mover bancada para direita"
                    onClick={() => updateFurnitureXLive(furnitureXVal + 0.25)}
                    className="rounded bg-slate-800 p-0.5 text-slate-300 transition hover:bg-sky-500 hover:text-slate-950"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </span>
                <span className="text-slate-400">;</span>
              </span>
            ),
          },
        ];

      case 2:
        return [
          {
            commented: 'scene.background = new THREE.Color(0x93c5fd);',
            explanation: 'Define a cor inicial do céu diurno e sincroniza com a névoa exponencial.',
            renderActive: () => (
              <span>
                <span className="text-slate-100">scene.background</span>{' '}
                <span className="text-slate-400">=</span>{' '}
                <span className="text-sky-400">new</span>{' '}
                <span className="text-amber-300">THREE.Color</span>
                <span className="text-slate-400">(</span>
                <span className="text-emerald-300">
                  {stage.isNight ? '0x071024' : '0x93c5fd'}
                </span>
                <span className="text-slate-400">);</span>
              </span>
            ),
          },
          {
            commented: 'const sol = new THREE.DirectionalLight(0xfff4d6, 2.05);',
            explanation: 'Luz principal que projeta sombras nítidas da bancada e do Paulão.',
            renderActive: () => (
              <span>
                <span className="text-sky-400">const</span>{' '}
                <span className="text-slate-100">sol</span>{' '}
                <span className="text-slate-400">=</span>{' '}
                <span className="text-sky-400">new</span>{' '}
                <span className="text-amber-300">THREE.DirectionalLight</span>
                <span className="text-slate-400">(</span>
                <span className="text-emerald-300">
                  {stage.isNight ? '0x93c5fd, 0.72' : '0xfff4d6, 2.05'}
                </span>
                <span className="text-slate-400">);</span>
              </span>
            ),
          },
          {
            commented: 'const hemi = new THREE.HemisphereLight(0xdbeafe, 0x475569);',
            explanation: 'Simula a luz difusa rebatida entre a abóbada do céu e o chão.',
            renderActive: () => (
              <span>
                <span className="text-sky-400">const</span>{' '}
                <span className="text-slate-100">hemi</span>{' '}
                <span className="text-slate-400">=</span>{' '}
                <span className="text-sky-400">new</span>{' '}
                <span className="text-amber-300">THREE.HemisphereLight</span>
                <span className="text-slate-400">(0xdbeafe, 0x475569);</span>
              </span>
            ),
          },
          {
            commented: `clima.isNight = ${String(Boolean(stage.isNight))};`,
            explanation: 'Alterna ao vivo entre iluminação solar quente e luar azulado noturno.',
            renderActive: () => (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <span className="text-slate-100">clima.isNight</span>
                <span className="text-slate-400">=</span>
                <span
                  className="inline-flex items-center rounded border border-slate-700 bg-slate-900/95 p-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => updateIsNightLive(false)}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                      !stage.isNight
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    false
                  </button>
                  <span className="px-1 text-slate-600">|</span>
                  <button
                    type="button"
                    onClick={() => updateIsNightLive(true)}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                      stage.isNight
                        ? 'bg-indigo-400 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    true
                  </button>
                </span>
                <span className="text-slate-400">;</span>
              </span>
            ),
          },
          {
            commented: 'skyColor.lerp(targetSky, nightBlend);',
            explanation: 'Interpola cor, ângulo e intensidade suavemente a cada quadro sem cortes bruscos.',
            renderActive: () => (
              <span>
                <span className="text-slate-100">skyColor.</span>
                <span className="text-amber-300">lerp</span>
                <span className="text-slate-400">(targetSky, nightBlend);</span>
              </span>
            ),
          },
        ];

      case 3:
        return [
          {
            commented: 'const parede = buildWallWithWindowFrame();',
            explanation: 'Constrói a parede com vão central, peitoril metálico e vidro translúcido.',
            renderActive: () => (
              <span>
                <span className="text-sky-400">const</span>{' '}
                <span className="text-slate-100">parede</span>{' '}
                <span className="text-slate-400">=</span>{' '}
                <span className="text-amber-300">buildWallWithWindowFrame</span>
                <span className="text-slate-400">();</span>
              </span>
            ),
          },
          {
            commented: 'janela.add(paisagem2D, arvores2D);',
            explanation: 'Posiciona a paisagem procedural 2D atrás do vidro, criando profundidade híbrida.',
            renderActive: () => (
              <span>
                <span className="text-slate-100">janela.</span>
                <span className="text-amber-300">add</span>
                <span className="text-slate-400">(paisagem2D, arvores2D);</span>
              </span>
            ),
          },
          {
            commented: `janela.vento = ${String(Boolean(stage.windAnimation))};`,
            explanation: 'Aplica oscilação senoidal Math.sin(tempo) nos pivôs das árvores 2D.',
            renderActive: () => (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <span className="text-slate-100">janela.vento</span>
                <span className="text-slate-400">=</span>
                <span
                  className="inline-flex items-center rounded border border-slate-700 bg-slate-900/95 p-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => updateWindowWindLive(false)}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                      !stage.windAnimation
                        ? 'bg-slate-200 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    false
                  </button>
                  <span className="px-1 text-slate-600">|</span>
                  <button
                    type="button"
                    onClick={() => updateWindowWindLive(true)}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                      stage.windAnimation
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    true
                  </button>
                </span>
                <span className="text-slate-400">;</span>
              </span>
            ),
          },
          {
            commented: `janela.passaros = ${String(Boolean(stage.birdsAnimation))};`,
            explanation: 'Anima silhuetas de pássaros batendo asas e cruzando o enquadramento.',
            renderActive: () => (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <span className="text-slate-100">janela.passaros</span>
                <span className="text-slate-400">=</span>
                <span
                  className="inline-flex items-center rounded border border-slate-700 bg-slate-900/95 p-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => updateWindowBirdsLive(false)}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                      !stage.birdsAnimation
                        ? 'bg-slate-200 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    false
                  </button>
                  <span className="px-1 text-slate-600">|</span>
                  <button
                    type="button"
                    onClick={() => updateWindowBirdsLive(true)}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                      stage.birdsAnimation
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    true
                  </button>
                </span>
                <span className="text-slate-400">;</span>
              </span>
            ),
          },
          {
            commented: 'scene.add(janelaGrupo); // Cena híbrida 2D+3D',
            explanation: 'Integra a janela 3D e os planos animados 2D ao mesmo ciclo de renderização.',
            renderActive: () => (
              <span>
                <span className="text-slate-100">scene.</span>
                <span className="text-amber-300">add</span>
                <span className="text-slate-400">(janelaGrupo);</span>{' '}
                <span className="text-slate-500">// Híbrido ativo</span>
              </span>
            ),
          },
        ];

      case 4:
      default:
        return [
          {
            commented: 'const paulao = new THREE.Group();',
            explanation: 'Cria o nó raiz do personagem para controlar posição e rotação global.',
            renderActive: () => (
              <span>
                <span className="text-sky-400">const</span>{' '}
                <span className="text-slate-100">paulao</span>{' '}
                <span className="text-slate-400">=</span>{' '}
                <span className="text-sky-400">new</span>{' '}
                <span className="text-amber-300">THREE.Group</span>
                <span className="text-slate-400">();</span>
              </span>
            ),
          },
          {
            commented: 'paulao.add(torso, pernasPivot, bracosPivot, capacete);',
            explanation: 'Monta o boneco articulado com pivôs independentes e rodo aplicador de epóxi.',
            renderActive: () => (
              <span>
                <span className="text-slate-100">paulao.</span>
                <span className="text-amber-300">add</span>
                <span className="text-slate-400">(torso, pernasPivot, bracosPivot);</span>
              </span>
            ),
          },
          {
            commented: `paulao.caminhando = ${String(Boolean(stage.paulaoWalking))};`,
            explanation: 'Liga o ciclo senoidal oposto entre pernas e braços simulando caminhada.',
            renderActive: () => (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <span className="text-slate-100">paulao.caminhando</span>
                <span className="text-slate-400">=</span>
                <span
                  className="inline-flex items-center rounded border border-slate-700 bg-slate-900/95 p-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => updatePaulaoWalkingLive(false)}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                      !stage.paulaoWalking
                        ? 'bg-slate-200 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    false
                  </button>
                  <span className="px-1 text-slate-600">|</span>
                  <button
                    type="button"
                    onClick={() => updatePaulaoWalkingLive(true)}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                      stage.paulaoWalking
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    true
                  </button>
                </span>
                <span className="text-slate-400">;</span>
              </span>
            ),
          },
          {
            commented: `paulao.direcao = "${stage.paulaoFacing}";`,
            explanation: 'Rotaciona o eixo Y entre frente (0 rad) e costas (π rad = 180°).',
            renderActive: () => (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <span className="text-slate-100">paulao.direcao</span>
                <span className="text-slate-400">=</span>
                <span
                  className="inline-flex items-center rounded border border-slate-700 bg-slate-900/95 p-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => updatePaulaoFacingLive('front')}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                      stage.paulaoFacing === 'front'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    &quot;front&quot;
                  </button>
                  <span className="px-1 text-slate-600">|</span>
                  <button
                    type="button"
                    onClick={() => updatePaulaoFacingLive('back')}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                      stage.paulaoFacing === 'back'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    &quot;back&quot;
                  </button>
                </span>
                <span className="text-slate-400">;</span>
              </span>
            ),
          },
          {
            commented: 'scene.add(paulao); // Mestre pronto para aplicar epóxi',
            explanation: 'Finaliza o rig articulado do Paulão no palco 3D pronto para a obra.',
            renderActive: () => (
              <span>
                <span className="text-slate-100">scene.</span>
                <span className="text-amber-300">add</span>
                <span className="text-slate-400">(paulao);</span>{' '}
                <span className="text-slate-500">// Rig ativo</span>
              </span>
            ),
          },
        ];
    }
  }, [
    activeIndex,
    stage.birdsAnimation,
    stage.floorMode,
    stage.furnitureX,
    stage.isNight,
    stage.paulaoFacing,
    stage.paulaoWalking,
    stage.windAnimation,
    updateFloorModeLive,
    updateFurnitureXLive,
    updateIsNightLive,
    updatePaulaoFacingLive,
    updatePaulaoWalkingLive,
    updateWindowBirdsLive,
    updateWindowWindLive,
  ]);

  const activeExplanation =
    currentActiveLines > 0
      ? lessonCodeLines[currentActiveLines - 1]?.explanation ?? ''
      : 'Clique em "ATIVAR PRÓXIMA LINHA (+1)" ou em qualquer linha comentada // para construir este nível passo a passo.';

  if (!isOpen) return null;

  const furnitureXValue = Number(stage.furnitureX ?? 0);
  const furnitureXLabel = `${furnitureXValue >= 0 ? '+' : ''}${furnitureXValue.toFixed(2)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#060911] text-slate-100 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Mãos à Obra - Como o Jogo é Construído"
    >
      {/* CABEÇALHO FIXO */}
      <header className="shrink-0 border-b border-slate-800/90 bg-[#0a0f1c] px-4 py-3 md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-500/35 bg-amber-500/15 text-amber-400">
              <Hammer className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-epoxi-display text-base font-bold tracking-wide text-white md:text-lg">
                MÃOS À OBRA <span className="text-sky-400">•</span> Como o Jogo é Construído
              </h1>
              <p className="font-epoxi-mono text-xs text-slate-400">
                Passo {activeIndex + 1} de {MAOS_A_OBRA_LESSONS.length} • Arquitetura Three.js em Tempo Real
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetStage}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-500/50 hover:bg-slate-800 hover:text-amber-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Resetar Palco
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar ao Menu
            </button>
          </div>
        </div>

        {/* BARRA DE NAVEGAÇÃO RÁPIDA PELOS 5 NÍVEIS */}
        <nav
          aria-label="Níveis Mãos à Obra"
          className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5"
        >
          {MAOS_A_OBRA_LESSONS.map((lesson, idx) => {
            const isActive = idx === activeIndex;
            const isDone = executedLevels.has(idx);
            const lessonLines = activeLinesByLesson[lesson.id] ?? 0;
            return (
              <button
                key={lesson.id ?? idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`group flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition ${
                  isActive
                    ? 'border-sky-400/70 bg-sky-500/15 text-white'
                    : isDone
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-slate-200 hover:border-emerald-400/60'
                    : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-epoxi-mono text-[11px] font-bold text-sky-400 tabular-nums">
                      0{idx + 1}
                    </span>
                    <span className="truncate text-xs font-semibold">{lesson.titulo}</span>
                  </div>
                  <span className="mt-0.5 block font-epoxi-mono text-[10px] tracking-wider text-slate-400 tabular-nums">
                    {lesson.difficulty} · {lessonLines}/{TOTAL_LINES_PER_LESSON} linhas
                  </span>
                </div>
                {isDone && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* CORPO DIVIDIDO EM 2 COLUNAS RESPONSIVAS */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* COLUNA ESQUERDA — PALCO 3D AO VIVO */}
        <section className="relative flex min-h-[320px] flex-col border-b border-slate-800 bg-[#050811] lg:col-span-7 lg:border-r lg:border-b-0">
          {/* Top-left info bar (static, solid/rgba without backdrop-blur over WebGL) */}
          <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2">
            <div className="rounded-md border border-slate-700/80 bg-[#0a0f1c]/90 px-2.5 py-1 text-[11px] font-medium text-slate-300">
              <span className="font-epoxi-mono text-sky-400">PALCO 3D</span> • Arraste para girar • Scroll para zoom
            </div>
          </div>

          {/* Dedicated WebGL container */}
          <div ref={canvasMountRef} className="relative flex-1 w-full h-full overflow-hidden" />

          {/* Bottom compact camera angle bar */}
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#0a0f1c]/95 p-1.5 shadow-xl">
            <span className="hidden items-center gap-1 px-2 font-epoxi-mono text-[10px] uppercase tracking-wider text-slate-400 sm:inline-flex">
              <Eye className="h-3 w-3 text-sky-400" /> Câmera
            </span>
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectCameraPreset(preset.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition whitespace-nowrap shrink-0 ${
                  cameraPreset === preset.id
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        {/* COLUNA DIREITA — CONSTRUTOR DE CÓDIGO LINHA POR LINHA + CÓDIGO VIVO */}
        <aside className="epoxi-scroll flex min-h-0 flex-col justify-between overflow-y-auto bg-[#0b1120] p-4 md:p-5 lg:col-span-5">
          <div className="space-y-4">
            {/* Cabeçalho da Lição */}
            <div className="border-b border-slate-800 pb-3.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-epoxi-mono font-semibold text-sky-400">
                  <Layers className="h-3.5 w-3.5" /> Nível 0{activeIndex + 1} · {currentLesson?.difficulty ?? 'Interativo'}
                </span>
                <span className="font-epoxi-mono text-amber-400 tabular-nums">
                  {currentActiveLines}/{TOTAL_LINES_PER_LESSON} linhas ativas
                </span>
              </div>
              <h2 className="mt-1.5 font-epoxi-display text-lg font-bold text-white">
                {currentLesson?.titulo}
              </h2>
              {currentLesson?.subtitulo && (
                <p className="mt-1 text-sm leading-relaxed text-slate-300">
                  {currentLesson.subtitulo}
                </p>
              )}
            </div>

            {/* Editor Didático Linha por Linha */}
            <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#050811]">
              {/* Barra Superior do Editor: Ações Passo a Passo */}
              <div className="border-b border-slate-800 bg-[#0a101f] p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={currentActiveLines >= TOTAL_LINES_PER_LESSON}
                    onClick={() => setLessonActiveLines(activeIndex, currentActiveLines + 1)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:cursor-default disabled:bg-emerald-500/20 disabled:text-emerald-300 whitespace-nowrap"
                  >
                    {currentActiveLines >= TOTAL_LINES_PER_LESSON ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        Nível Concluído (5/5)
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 shrink-0" />
                        ATIVAR PRÓXIMA LINHA (+1)
                      </>
                    )}
                  </button>

                  {currentActiveLines < TOTAL_LINES_PER_LESSON && (
                    <button
                      type="button"
                      onClick={() => setLessonActiveLines(activeIndex, TOTAL_LINES_PER_LESSON)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25 hover:text-white whitespace-nowrap shrink-0"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Executar tudo
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={currentActiveLines === 0}
                    onClick={() => setLessonActiveLines(activeIndex, 0)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0"
                  >
                    <PowerOff className="h-3.5 w-3.5" />
                    Desativar nível
                  </button>
                </div>

                {/* Barra de Progresso das 5 Linhas */}
                <div className="mt-2.5 grid grid-cols-5 gap-1.5" aria-hidden="true">
                  {Array.from({ length: TOTAL_LINES_PER_LESSON }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`h-1.5 rounded-full transition-colors ${
                        idx < currentActiveLines
                          ? 'bg-emerald-400'
                          : idx === currentActiveLines
                          ? 'bg-amber-400/70'
                          : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Barra de Título do Arquivo */}
              <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#070c18] px-3.5 py-2">
                <span className="flex items-center gap-1.5 font-epoxi-mono text-[11px] font-semibold text-sky-400">
                  <Code2 className="h-3.5 w-3.5" /> nivel-0{activeIndex + 1}.ts
                </span>
                <span className="font-epoxi-mono text-[11px] text-slate-400">
                  Clique numa linha para ativar até ela
                </span>
              </div>

              {/* Linhas de Código Interativas (Do // Comentado ao Ativo) */}
              <div className="divide-y divide-slate-900/90 p-2 font-epoxi-mono text-xs">
                {lessonCodeLines.map((line, idx) => {
                  const isActive = idx < currentActiveLines;
                  const isNext = idx === currentActiveLines;
                  return (
                    <div
                      key={idx}
                      role="button"
                      tabIndex={0}
                      onClick={() => setLessonActiveLines(activeIndex, idx + 1)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setLessonActiveLines(activeIndex, idx + 1);
                        }
                      }}
                      title={
                        isActive
                          ? `Linha ${idx + 1} ativa — clique para ajustar até aqui`
                          : `Clique para ativar até a linha ${idx + 1}`
                      }
                      className={`group flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2.5 transition ${
                        isActive
                          ? 'bg-slate-900/75 text-slate-100 hover:bg-slate-900'
                          : isNext
                          ? 'border border-dashed border-amber-500/45 bg-amber-500/[0.04] text-slate-400 hover:border-amber-400/75 hover:bg-amber-500/[0.08]'
                          : 'bg-transparent text-slate-500 opacity-65 hover:bg-slate-900/40 hover:opacity-95'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-5 shrink-0 text-right tabular-nums text-[11px] ${
                          isActive
                            ? 'font-bold text-emerald-400'
                            : isNext
                            ? 'font-bold text-amber-400'
                            : 'text-slate-600'
                        }`}
                      >
                        0{idx + 1}
                      </span>

                      <div className="min-w-0 flex-1 leading-relaxed break-words">
                        {isActive ? (
                          line.renderActive()
                        ) : (
                          <span className="italic text-slate-500">
                            <span className="text-slate-600">// </span>
                            {line.commented}
                          </span>
                        )}
                      </div>

                      <span className="mt-0.5 shrink-0 text-[10px] font-semibold">
                        {isActive ? (
                          <span className="text-emerald-400">ATIVO</span>
                        ) : isNext ? (
                          <span className="text-amber-400">+1</span>
                        ) : (
                          <span className="text-slate-600 opacity-0 transition group-hover:opacity-100">
                            ATIVAR
                          </span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Explicação Contextual da Linha Recém-Ativada */}
              <div className="border-t border-slate-800/80 bg-[#080e1c] px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
                <span className="font-epoxi-mono font-semibold text-amber-400">
                  {currentActiveLines > 0 ? `Linha 0${currentActiveLines}: ` : 'Dica: '}
                </span>
                {activeExplanation}
              </div>

              {/* BARRA INTEGRADA DE CÓDIGO VIVO (Inline Code Tokens Editáveis) */}
              <div className="border-t border-sky-500/30 bg-[#091224] p-3.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-epoxi-mono text-[11px] font-bold uppercase tracking-wider text-sky-300">
                    <Terminal className="h-3.5 w-3.5 text-sky-400" />
                    Código Vivo
                  </span>
                  <span className="font-epoxi-mono text-[10px] text-slate-400">
                    Clique nos valores para alterar o 3D ao vivo
                  </span>
                </div>

                <div className="space-y-2 rounded-lg border border-slate-800 bg-[#050811] px-3 py-2.5 font-epoxi-mono text-xs">
                  {activeIndex === 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sky-300">piso.material</span>
                      <span className="text-slate-400">=</span>
                      <span className="text-slate-500">[</span>
                      <button
                        type="button"
                        onClick={() => updateFloorModeLive('ceramic')}
                        className={`rounded px-2 py-1 text-xs font-semibold transition ${
                          stage.hasFloor && stage.floorMode === 'ceramic'
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        &quot;ceramic&quot;
                      </button>
                      <span className="text-slate-600">|</span>
                      <button
                        type="button"
                        onClick={() => updateFloorModeLive('epoxy')}
                        className={`rounded px-2 py-1 text-xs font-semibold transition ${
                          stage.hasFloor && stage.floorMode === 'epoxy'
                            ? 'bg-sky-400 text-slate-950'
                            : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        &quot;epoxy&quot;
                      </button>
                      <span className="text-slate-500">]</span>
                    </div>
                  )}

                  {activeIndex === 1 && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sky-300">bancada.position.x</span>
                        <span className="text-slate-400">=</span>
                        <span className="text-slate-500">[</span>
                        <span className="text-slate-500">-2.0</span>
                        <button
                          type="button"
                          aria-label="Diminuir posição X da bancada"
                          onClick={() => updateFurnitureXLive(furnitureXValue - 0.25)}
                          className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-slate-200 transition hover:border-sky-400 hover:bg-sky-500 hover:text-slate-950"
                        >
                          -
                        </button>
                        <span className="min-w-[54px] text-center font-bold text-sky-300 tabular-nums">
                          {furnitureXLabel}
                        </span>
                        <button
                          type="button"
                          aria-label="Aumentar posição X da bancada"
                          onClick={() => updateFurnitureXLive(furnitureXValue + 0.25)}
                          className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-slate-200 transition hover:border-sky-400 hover:bg-sky-500 hover:text-slate-950"
                        >
                          +
                        </button>
                        <span className="text-slate-500">+2.0</span>
                        <span className="text-slate-500">]</span>
                      </div>
                      <input
                        type="range"
                        aria-label="Coordenada X da bancada em metros"
                        min={-2.0}
                        max={2.0}
                        step={0.05}
                        value={Math.max(-2.0, Math.min(2.0, furnitureXValue))}
                        onChange={(e) => updateFurnitureXLive(parseFloat(e.target.value))}
                        className="w-full accent-sky-400"
                      />
                    </div>
                  )}

                  {activeIndex === 2 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sky-300">clima.isNight</span>
                      <span className="text-slate-400">=</span>
                      <span className="text-slate-500">[</span>
                      <button
                        type="button"
                        onClick={() => updateIsNightLive(false)}
                        className={`rounded px-2 py-1 text-xs font-semibold transition ${
                          !stage.isNight
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        false
                      </button>
                      <span className="text-slate-600">|</span>
                      <button
                        type="button"
                        onClick={() => updateIsNightLive(true)}
                        className={`rounded px-2 py-1 text-xs font-semibold transition ${
                          stage.isNight
                            ? 'bg-indigo-400 text-slate-950'
                            : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        true
                      </button>
                      <span className="text-slate-500">]</span>
                    </div>
                  )}

                  {activeIndex === 3 && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sky-300">janela.vento</span>
                        <span className="text-slate-400">=</span>
                        <span className="text-slate-500">[</span>
                        <button
                          type="button"
                          onClick={() => updateWindowWindLive(false)}
                          className={`rounded px-2 py-0.5 text-xs font-semibold transition ${
                            !stage.windAnimation
                              ? 'bg-slate-200 text-slate-950'
                              : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          false
                        </button>
                        <span className="text-slate-600">|</span>
                        <button
                          type="button"
                          onClick={() => updateWindowWindLive(true)}
                          className={`rounded px-2 py-0.5 text-xs font-semibold transition ${
                            stage.windAnimation
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          true
                        </button>
                        <span className="text-slate-500">]</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sky-300">janela.passaros</span>
                        <span className="text-slate-400">=</span>
                        <span className="text-slate-500">[</span>
                        <button
                          type="button"
                          onClick={() => updateWindowBirdsLive(false)}
                          className={`rounded px-2 py-0.5 text-xs font-semibold transition ${
                            !stage.birdsAnimation
                              ? 'bg-slate-200 text-slate-950'
                              : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          false
                        </button>
                        <span className="text-slate-600">|</span>
                        <button
                          type="button"
                          onClick={() => updateWindowBirdsLive(true)}
                          className={`rounded px-2 py-0.5 text-xs font-semibold transition ${
                            stage.birdsAnimation
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          true
                        </button>
                        <span className="text-slate-500">]</span>
                      </div>
                    </div>
                  )}

                  {activeIndex === 4 && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sky-300">paulao.caminhando</span>
                        <span className="text-slate-400">=</span>
                        <span className="text-slate-500">[</span>
                        <button
                          type="button"
                          onClick={() => updatePaulaoWalkingLive(false)}
                          className={`rounded px-2 py-0.5 text-xs font-semibold transition ${
                            !stage.paulaoWalking
                              ? 'bg-slate-200 text-slate-950'
                              : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          false
                        </button>
                        <span className="text-slate-600">|</span>
                        <button
                          type="button"
                          onClick={() => updatePaulaoWalkingLive(true)}
                          className={`rounded px-2 py-0.5 text-xs font-semibold transition ${
                            stage.paulaoWalking
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          true
                        </button>
                        <span className="text-slate-500">]</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sky-300">paulao.direcao</span>
                        <span className="text-slate-400">=</span>
                        <span className="text-slate-500">[</span>
                        <button
                          type="button"
                          onClick={() => updatePaulaoFacingLive('front')}
                          className={`rounded px-2 py-0.5 text-xs font-semibold transition ${
                            stage.paulaoFacing === 'front'
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          &quot;front&quot;
                        </button>
                        <span className="text-slate-600">|</span>
                        <button
                          type="button"
                          onClick={() => updatePaulaoFacingLive('back')}
                          className={`rounded px-2 py-0.5 text-xs font-semibold transition ${
                            stage.paulaoFacing === 'back'
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          &quot;back&quot;
                        </button>
                        <span className="text-slate-500">]</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Rodapé de Navegação Anterior / Próximo */}
          <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-500 disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronLeft className="h-4 w-4" />
              Anterior
            </button>

            <span className="font-epoxi-mono text-xs text-slate-400 tabular-nums">
              {executedLevels.size}/{MAOS_A_OBRA_LESSONS.length} níveis concluídos
            </span>

            <button
              type="button"
              disabled={activeIndex >= MAOS_A_OBRA_LESSONS.length - 1}
              onClick={() =>
                setActiveIndex((i) => Math.min(MAOS_A_OBRA_LESSONS.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/20 px-3.5 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/30 disabled:opacity-40 disabled:pointer-events-none"
            >
              Próximo
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default MaosAObraStudio;
