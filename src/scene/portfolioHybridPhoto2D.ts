import * as THREE from 'three';
import { PORTFOLIO_PHOTO_PRESETS } from './portfolioPhotoPresets';
import type { PortfolioPhotoPreset } from '../types';

const BACKDROP_DISTANCE = 12.0;
const OVERLAY_DISTANCE = 0.85;

const FOREGROUND_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FOREGROUND_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uBeforeMap;
  uniform sampler2D uMaskedMap;
  uniform float uSplitRatio;

  varying vec2 vUv;

  void main() {
    vec4 beforeTexel = texture2D(uBeforeMap, vUv);
    vec4 maskedTexel = texture2D(uMaskedMap, vUv);

    if (vUv.x < uSplitRatio) {
      gl_FragColor = vec4(beforeTexel.rgb, 1.0);
    } else {
      if (maskedTexel.a <= 0.002) {
        discard;
      }
      gl_FragColor = maskedTexel;
    }

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class PortfolioHybridPhoto2D {
  public readonly group = new THREE.Group();

  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly epoxyFloorMat: THREE.MeshPhysicalMaterial;
  private readonly textureLoader = new THREE.TextureLoader();

  private readonly unitPlaneGeo = new THREE.PlaneGeometry(1, 1);
  private floorGeo: THREE.PlaneGeometry;
  private contactShadowGeo: THREE.PlaneGeometry;

  private readonly backdropMat: THREE.MeshBasicMaterial;
  private readonly contactShadowMat: THREE.MeshBasicMaterial;
  private readonly foregroundShaderMat: THREE.ShaderMaterial;

  public readonly backdropMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  public readonly floorMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshPhysicalMaterial>;
  public readonly contactShadowMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  public readonly foregroundOverlayMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  private currentPreset: PortfolioPhotoPreset = PORTFOLIO_PHOTO_PRESETS[0];
  private beforeTexture: THREE.Texture | null = null;
  private maskedTexture: THREE.Texture | null = null;
  private contactShadowTexture: THREE.Texture | null = null;
  private pmremRenderTarget: THREE.WebGLRenderTarget | null = null;

  private readonly savedCameraState = {
    position: new THREE.Vector3(),
    quaternion: new THREE.Quaternion(),
    fov: 50,
    zoom: 1,
    hasSaved: false,
  };

  private readonly _forward = new THREE.Vector3();

  constructor(
    renderer: THREE.WebGLRenderer,
    camera: THREE.PerspectiveCamera,
    sharedFloorMaterial: THREE.MeshPhysicalMaterial
  ) {
    this.renderer = renderer;
    this.camera = camera;
    this.epoxyFloorMat = sharedFloorMaterial;

    this.group.name = 'PortfolioHybridPhoto2DGroup';
    this.group.visible = false;

    const initialPreset = this.currentPreset;

    // Camada 0: Plano de fundo opaco (serve para Antes/Depois e refração real de transmission > 0)
    this.backdropMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: false,
      depthWrite: false,
      depthTest: false,
    });
    this.backdropMesh = new THREE.Mesh(this.unitPlaneGeo, this.backdropMat);
    this.backdropMesh.name = 'HybridPhotoBackdropLayer0';
    this.backdropMesh.renderOrder = 0;
    this.backdropMesh.frustumCulled = false;
    this.group.add(this.backdropMesh);

    // Camada 1: Piso 3D com material PBR compartilhado (dimensionado para cobrir toda a área visível sem vazios)
    const initialFloorCoverage = this.computeFloorCoverage(initialPreset);
    this.floorGeo = this.createScaledUvPlaneGeometry(
      initialFloorCoverage.width,
      initialFloorCoverage.depth,
      initialPreset.floorWidth,
      initialPreset.floorDepth
    );
    this.floorMesh = new THREE.Mesh(this.floorGeo, this.epoxyFloorMat);
    this.floorMesh.name = 'HybridPhotoFloorLayer1';
    this.floorMesh.renderOrder = 1;
    this.floorMesh.receiveShadow = true;
    this.floorMesh.frustumCulled = false;
    this.group.add(this.floorMesh);

    // Camada 2: Sombra de contato suave em MultiplyBlending logo acima do piso
    this.contactShadowTexture = this.createProceduralContactShadowTexture();
    this.contactShadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTexture,
      blending: THREE.MultiplyBlending,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.contactShadowGeo = new THREE.PlaneGeometry(
      initialFloorCoverage.width,
      initialFloorCoverage.depth,
      1,
      1
    );
    this.contactShadowMesh = new THREE.Mesh(this.contactShadowGeo, this.contactShadowMat);
    this.contactShadowMesh.name = 'HybridPhotoContactShadowLayer2';
    this.contactShadowMesh.renderOrder = 2;
    this.contactShadowMesh.frustumCulled = false;
    this.group.add(this.contactShadowMesh);

    // Camada 3: Overlay foreground recortado + comparador Antes/Depois via ShaderMaterial
    const placeholderBefore = this.createProceduralPhotoTexture(initialPreset, false);
    const placeholderMasked = this.createProceduralPhotoTexture(initialPreset, true);
    this.beforeTexture = placeholderBefore;
    this.maskedTexture = placeholderMasked;
    this.backdropMat.map = placeholderBefore;

    this.foregroundShaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uBeforeMap: { value: placeholderBefore },
        uMaskedMap: { value: placeholderMasked },
        uSplitRatio: { value: 0.0 },
      },
      vertexShader: FOREGROUND_VERTEX_SHADER,
      fragmentShader: FOREGROUND_FRAGMENT_SHADER,
      transparent: true,
      blending: THREE.NormalBlending,
      premultipliedAlpha: false,
      depthTest: false,
      depthWrite: false,
    });

    this.foregroundOverlayMesh = new THREE.Mesh(
      this.unitPlaneGeo,
      this.foregroundShaderMat
    );
    this.foregroundOverlayMesh.name = 'HybridPhotoForegroundOverlayLayer3';
    this.foregroundOverlayMesh.renderOrder = 10;
    this.foregroundOverlayMesh.frustumCulled = false;
    this.group.add(this.foregroundOverlayMesh);

    this.applyFloorTransform(initialPreset, initialFloorCoverage);
    this.syncFrustumPlanes();
  }

  public setVisible(visible: boolean): void {
    const wasVisible = this.group.visible;
    this.group.visible = visible;

    if (visible) {
      if (!wasVisible) {
        this.savedCameraState.position.copy(this.camera.position);
        this.savedCameraState.quaternion.copy(this.camera.quaternion);
        this.savedCameraState.fov = this.camera.fov;
        this.savedCameraState.zoom = this.camera.zoom;
        this.savedCameraState.hasSaved = true;
      }
      this.applyCalibratedCamera(this.currentPreset);
      this.syncFrustumPlanes();
    } else if (wasVisible && this.savedCameraState.hasSaved) {
      this.camera.position.copy(this.savedCameraState.position);
      this.camera.quaternion.copy(this.savedCameraState.quaternion);
      this.camera.fov = this.savedCameraState.fov;
      this.camera.zoom = this.savedCameraState.zoom;
      this.camera.updateProjectionMatrix();
      this.camera.updateMatrixWorld();
    }
  }

  public async loadPreset(preset: PortfolioPhotoPreset): Promise<void> {
    this.currentPreset = preset;

    const coverage = this.computeFloorCoverage(preset);
    this.rebuildFloorGeometry(preset, coverage.width, coverage.depth);
    this.applyFloorTransform(preset, coverage);

    if (this.group.visible) {
      this.applyCalibratedCamera(preset);
    }

    const [beforeTex, maskedTex, shadowTex] = await Promise.all([
      this.loadTextureWithFallback(preset.beforeImageUrl, () =>
        this.createProceduralPhotoTexture(preset, false)
      ),
      this.loadTextureWithFallback(preset.maskedForegroundUrl, () =>
        this.createProceduralPhotoTexture(preset, true)
      ),
      preset.contactShadowUrl
        ? this.loadTextureWithFallback(preset.contactShadowUrl, () =>
            this.createProceduralContactShadowTexture()
          )
        : Promise.resolve(this.createProceduralContactShadowTexture()),
    ]);

    if (this.beforeTexture && this.beforeTexture !== beforeTex) {
      this.beforeTexture.dispose();
    }
    if (this.maskedTexture && this.maskedTexture !== maskedTex) {
      this.maskedTexture.dispose();
    }
    if (this.contactShadowTexture && this.contactShadowTexture !== shadowTex) {
      this.contactShadowTexture.dispose();
    }

    this.beforeTexture = beforeTex;
    this.maskedTexture = maskedTex;
    this.contactShadowTexture = shadowTex;

    this.backdropMat.map = beforeTex;
    this.backdropMat.needsUpdate = true;

    this.contactShadowMat.map = shadowTex;
    this.contactShadowMat.needsUpdate = true;

    this.foregroundShaderMat.uniforms.uBeforeMap.value = beforeTex;
    this.foregroundShaderMat.uniforms.uMaskedMap.value = maskedTex;

    // Gera envMap estático uma única vez por troca de preset via PMREMGenerator
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    pmremGenerator.compileEquirectangularShader();
    const nextEnvTarget = pmremGenerator.fromEquirectangular(beforeTex);
    pmremGenerator.dispose();

    if (this.pmremRenderTarget) {
      this.pmremRenderTarget.dispose();
    }
    this.pmremRenderTarget = nextEnvTarget;

    this.epoxyFloorMat.envMap = nextEnvTarget.texture;
    this.epoxyFloorMat.envMapIntensity = preset.envIntensity;

    // Ajusta textureRepeat nas texturas ativas de epoxyFloorMat
    const [repeatX, repeatY] = preset.textureRepeat;
    const activeMaps: Array<THREE.Texture | null | undefined> = [
      this.epoxyFloorMat.map,
      this.epoxyFloorMat.roughnessMap,
      this.epoxyFloorMat.bumpMap,
      this.epoxyFloorMat.normalMap,
    ];

    for (const tex of activeMaps) {
      if (tex) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
      }
    }

    this.syncFrustumPlanes();
  }

  public setSplitRatio(ratio: number): void {
    const clamped = THREE.MathUtils.clamp(ratio, 0.0, 1.0);
    this.foregroundShaderMat.uniforms.uSplitRatio.value = clamped;
  }

  public syncFrustumPlanes(): void {
    this.camera.updateMatrixWorld();
    this.camera.getWorldDirection(this._forward);

    const halfFovRad = THREE.MathUtils.degToRad(this.camera.fov * 0.5);
    const zoom = this.camera.zoom > 0 ? this.camera.zoom : 1;
    const tanHalfFov = Math.tan(halfFovRad) / zoom;
    const aspect = this.camera.aspect > 0 ? this.camera.aspect : 16 / 9;
    const imageAspect = this.getActiveImageAspect(aspect);
    const overscan = 1.01;

    const computeCoverSize = (distance: number): [number, number] => {
      const frustumHeight = 2.0 * distance * tanHalfFov * overscan;
      const frustumWidth = frustumHeight * aspect;
      if (aspect >= imageAspect) {
        return [frustumWidth, frustumWidth / imageAspect];
      }
      return [frustumHeight * imageAspect, frustumHeight];
    };

    // Posiciona e escala Camada 0 (backdropMesh)
    const [backdropWidth, backdropHeight] = computeCoverSize(BACKDROP_DISTANCE);
    this.backdropMesh.position
      .copy(this.camera.position)
      .addScaledVector(this._forward, BACKDROP_DISTANCE);
    this.backdropMesh.quaternion.copy(this.camera.quaternion);
    this.backdropMesh.scale.set(backdropWidth, backdropHeight, 1.0);

    // Posiciona e escala Camada 3 (foregroundOverlayMesh)
    const [overlayWidth, overlayHeight] = computeCoverSize(OVERLAY_DISTANCE);
    this.foregroundOverlayMesh.position
      .copy(this.camera.position)
      .addScaledVector(this._forward, OVERLAY_DISTANCE);
    this.foregroundOverlayMesh.quaternion.copy(this.camera.quaternion);
    this.foregroundOverlayMesh.scale.set(overlayWidth, overlayHeight, 1.0);
  }

  public dispose(): void {
    this.unitPlaneGeo.dispose();
    this.floorGeo.dispose();
    this.contactShadowGeo.dispose();

    this.backdropMat.dispose();
    this.contactShadowMat.dispose();
    this.foregroundShaderMat.dispose();

    if (this.beforeTexture) {
      this.beforeTexture.dispose();
      this.beforeTexture = null;
    }
    if (this.maskedTexture) {
      this.maskedTexture.dispose();
      this.maskedTexture = null;
    }
    if (this.contactShadowTexture) {
      this.contactShadowTexture.dispose();
      this.contactShadowTexture = null;
    }
    if (this.pmremRenderTarget) {
      if (this.epoxyFloorMat.envMap === this.pmremRenderTarget.texture) {
        this.epoxyFloorMat.envMap = null;
      }
      this.pmremRenderTarget.dispose();
      this.pmremRenderTarget = null;
    }
  }

  private applyCalibratedCamera(preset: PortfolioPhotoPreset): void {
    this.camera.position.set(0, 0, 3.6);
    this.camera.lookAt(0, 0, 0);
    this.camera.fov = preset.cameraFov;
    this.camera.zoom = 1;
    if (this.camera.far <= BACKDROP_DISTANCE + 1) {
      this.camera.far = BACKDROP_DISTANCE + 10;
    }
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  private getActiveImageAspect(fallbackAspect: number): number {
    const tex = this.maskedTexture ?? this.beforeTexture;
    const img = tex?.image as { width?: number; height?: number } | undefined;
    if (
      img &&
      typeof img.width === 'number' &&
      typeof img.height === 'number' &&
      img.width > 0 &&
      img.height > 0
    ) {
      return img.width / img.height;
    }
    return fallbackAspect;
  }

  private computeFloorCoverage(preset: PortfolioPhotoPreset): {
    width: number;
    depth: number;
    centerLy: number;
    rotationX: number;
  } {
    const camZ = 3.6;
    const pitchRad = Math.abs(THREE.MathUtils.degToRad(preset.floorPitchDeg));
    const rotationX = -Math.PI * 0.5 + pitchRad;

    const cosRot = Math.cos(rotationX);
    const sinRot = Math.sin(rotationX);

    const effFovDeg = Math.max(preset.cameraFov, this.camera.fov || 0, 60);
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(effFovDeg * 0.5));
    const maxAspect = Math.max(this.camera.aspect || 16 / 9, 2.6);

    const nearDz = Math.max(this.camera.near + 0.25, 0.35);
    const nearLy = (camZ - nearDz) / sinRot;

    const targetSlope = 0.12 * tanHalfFov;
    const denom = cosRot + targetSlope * sinRot;
    const farLy =
      denom > 1e-4
        ? (targetSlope * camZ - preset.floorY) / denom
        : preset.floorDepth * 1.5;

    const farDz = camZ - farLy * sinRot;
    const requiredWidth = 2.0 * Math.max(farDz, 1.0) * tanHalfFov * maxAspect * 1.15;

    const depth = Math.max(preset.floorDepth, farLy - nearLy);
    const width = Math.max(preset.floorWidth, requiredWidth);
    const centerLy = 0.5 * (farLy + nearLy);

    return { width, depth, centerLy, rotationX };
  }

  private createScaledUvPlaneGeometry(
    width: number,
    depth: number,
    baseWidth: number,
    baseDepth: number
  ): THREE.PlaneGeometry {
    const geo = new THREE.PlaneGeometry(width, depth, 1, 1);
    const uvScaleX = baseWidth > 0 ? width / baseWidth : 1;
    const uvScaleY = baseDepth > 0 ? depth / baseDepth : 1;
    const uvAttr = geo.attributes.uv;
    if (uvAttr) {
      for (let i = 0; i < uvAttr.count; i++) {
        const u = (uvAttr.getX(i) - 0.5) * uvScaleX + 0.5;
        const v = (uvAttr.getY(i) - 0.5) * uvScaleY + 0.5;
        uvAttr.setXY(i, u, v);
      }
      uvAttr.needsUpdate = true;
    }
    return geo;
  }

  private applyFloorTransform(
    preset: PortfolioPhotoPreset,
    coverage: { centerLy: number; rotationX: number }
  ): void {
    const posY = preset.floorY + coverage.centerLy * Math.cos(coverage.rotationX);
    const posZ = coverage.centerLy * Math.sin(coverage.rotationX);

    this.floorMesh.position.set(0, posY, posZ);
    this.floorMesh.rotation.set(coverage.rotationX, 0, 0);

    this.contactShadowMesh.position.set(0, posY + 0.002, posZ);
    this.contactShadowMesh.rotation.set(coverage.rotationX, 0, 0);
  }

  private rebuildFloorGeometry(
    preset: PortfolioPhotoPreset,
    width: number,
    depth: number
  ): void {
    const nextFloorGeo = this.createScaledUvPlaneGeometry(
      width,
      depth,
      preset.floorWidth,
      preset.floorDepth
    );
    const nextShadowGeo = new THREE.PlaneGeometry(width, depth, 1, 1);

    this.floorMesh.geometry = nextFloorGeo;
    this.contactShadowMesh.geometry = nextShadowGeo;

    this.floorGeo.dispose();
    this.contactShadowGeo.dispose();

    this.floorGeo = nextFloorGeo;
    this.contactShadowGeo = nextShadowGeo;
  }

  private loadTextureWithFallback(
    url: string,
    createFallback: () => THREE.CanvasTexture
  ): Promise<THREE.Texture> {
    return new Promise((resolve) => {
      this.textureLoader.load(
        url,
        (loadedTex) => {
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.wrapS = THREE.ClampToEdgeWrapping;
          loadedTex.wrapT = THREE.ClampToEdgeWrapping;
          loadedTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
          resolve(loadedTex);
        },
        undefined,
        () => {
          const fallbackTex = createFallback();
          fallbackTex.colorSpace = THREE.SRGBColorSpace;
          fallbackTex.wrapS = THREE.ClampToEdgeWrapping;
          fallbackTex.wrapT = THREE.ClampToEdgeWrapping;
          fallbackTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
          resolve(fallbackTex);
        }
      );
    });
  }

  private createProceduralContactShadowTexture(): THREE.CanvasTexture {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      // Base neutra branca (neutra para MultiplyBlending)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);

      // Sombra radial suave nas bordas/rodapés para ancorar o piso 3D na foto
      const radial = ctx.createRadialGradient(
        size * 0.5,
        size * 0.54,
        size * 0.16,
        size * 0.5,
        size * 0.5,
        size * 0.52
      );
      radial.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      radial.addColorStop(0.68, 'rgba(232, 228, 222, 1.0)');
      radial.addColorStop(0.88, 'rgba(176, 170, 162, 1.0)');
      radial.addColorStop(1.0, 'rgba(120, 114, 106, 1.0)');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, size, size);

      // Sombra de contato linear no horizonte / rodapé de fundo
      const topShadow = ctx.createLinearGradient(0, 0, 0, size * 0.28);
      topShadow.addColorStop(0.0, 'rgba(105, 100, 94, 0.72)');
      topShadow.addColorStop(0.5, 'rgba(180, 175, 168, 0.25)');
      topShadow.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      ctx.fillStyle = topShadow;
      ctx.fillRect(0, 0, size, size * 0.28);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }

  private createProceduralPhotoTexture(
    preset: PortfolioPhotoPreset,
    maskedFloor: boolean
  ): THREE.CanvasTexture {
    const width = 1024;
    const height = 640;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      const isKitchen = preset.id.includes('cozinha');
      const isGourmet = preset.id.includes('gourmet');

      const horizonY = Math.round(height * 0.56);

      // Parede superior e iluminação arquitetônica
      const wallGrad = ctx.createLinearGradient(0, 0, width, horizonY);
      if (isKitchen) {
        wallGrad.addColorStop(0.0, '#e8ece9');
        wallGrad.addColorStop(0.5, '#d6ddd8');
        wallGrad.addColorStop(1.0, '#bfc8c2');
      } else if (isGourmet) {
        wallGrad.addColorStop(0.0, '#e6dfd5');
        wallGrad.addColorStop(0.5, '#d4c8b8');
        wallGrad.addColorStop(1.0, '#b8a996');
      } else {
        wallGrad.addColorStop(0.0, '#efeae2');
        wallGrad.addColorStop(0.5, '#dfd7cb');
        wallGrad.addColorStop(1.0, '#c8beaf');
      }
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, width, horizonY);

      // Janela / abertura lateral para gerar reflexos naturais ricos no PMREM
      const winGrad = ctx.createLinearGradient(width * 0.08, height * 0.08, width * 0.34, horizonY * 0.9);
      winGrad.addColorStop(0.0, '#ffffff');
      winGrad.addColorStop(0.6, '#f4f8ff');
      winGrad.addColorStop(1.0, '#dbe6f2');
      ctx.fillStyle = winGrad;
      ctx.fillRect(width * 0.08, height * 0.08, width * 0.24, horizonY * 0.76);

      // Rodapé arquitetônico na linha do horizonte
      ctx.fillStyle = '#8b8277';
      ctx.fillRect(0, horizonY - 10, width, 10);

      if (!maskedFloor) {
        // Piso original "Antes" (cerâmica antiga com rejunte aparente)
        const floorGrad = ctx.createLinearGradient(0, horizonY, 0, height);
        floorGrad.addColorStop(0.0, '#9e978d');
        floorGrad.addColorStop(1.0, '#787167');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, horizonY, width, height - horizonY);

        ctx.strokeStyle = 'rgba(55, 50, 45, 0.38)';
        ctx.lineWidth = 2;
        const rows = 6;
        for (let r = 1; r < rows; r++) {
          const t = r / rows;
          const y = horizonY + Math.pow(t, 1.35) * (height - horizonY);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        const cols = 10;
        for (let c = 0; c <= cols; c++) {
          const topX = (c / cols) * width;
          const bottomX = (c / cols - 0.5) * width * 1.45 + width * 0.5;
          ctx.beginPath();
          ctx.moveTo(topX, horizonY);
          ctx.lineTo(bottomX, height);
          ctx.stroke();
        }
      } else {
        // Recorte transparente na área do piso para revelar o piso 3D EpóxiPro
        ctx.clearRect(0, horizonY, width, height - horizonY);
      }

      // Silhueta de mobiliário em primeiro plano (permanece opaca na frente do piso 3D)
      ctx.fillStyle = isKitchen ? '#2f3633' : isGourmet ? '#3b322b' : '#35302b';
      ctx.fillRect(width * 0.68, horizonY - 75, width * 0.24, 115);
      ctx.fillStyle = '#574e45';
      ctx.fillRect(width * 0.70, horizonY - 68, width * 0.20, 62);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }
}
