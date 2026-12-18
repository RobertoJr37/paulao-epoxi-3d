/**
 * Sistema de Drop da Caixa de Ferramentas com Billboard Direcional 4-Way
 * e Interação de Coleta por Proximidade e Colisor 3D.
 */
import * as THREE from 'three';

export type ToolboxViewDirection = 'frente' | 'costas' | 'esquerda' | 'direita';

export interface DroppedToolboxDiagnostics {
  isDropped: boolean;
  position: { x: number; y: number; z: number } | null;
  currentDirection: ToolboxViewDirection | null;
  distanceToPaulao: number;
  isPaulaoNear: boolean;
}

export const CARRIED_TOOLBOX_SCALE = 1.45;

export class DroppedToolboxManager {
  public container: THREE.Group;
  private billboardMesh: THREE.Mesh | null = null;
  private shadowMesh: THREE.Mesh | null = null;
  private interactIndicatorGroup: THREE.Group | null = null;
  private indicatorMat: THREE.SpriteMaterial | null = null;
  private textures: Record<ToolboxViewDirection, THREE.Texture | null> = {
    frente: null,
    costas: null,
    esquerda: null,
    direita: null,
  };
  private isDropped = false;
  private currentDirection: ToolboxViewDirection = 'frente';
  private colliderBox = new THREE.Box3();
  private scene: THREE.Scene | null = null;
  private onCollectCallback: (() => void) | null = null;
  private isPaulaoNear = false;
  private distanceToPaulao = 999;
  private tempCamPos = new THREE.Vector3();
  private preservedScale = new THREE.Vector3(
    CARRIED_TOOLBOX_SCALE,
    CARRIED_TOOLBOX_SCALE,
    CARRIED_TOOLBOX_SCALE
  );

  constructor() {
    this.container = new THREE.Group();
    this.container.name = 'Toolbox_Container';
    this.container.visible = false;
    this.container.scale.copy(this.preservedScale);
    this.loadTextures();
    this.buildMeshes();
  }

  private applyCrispTextureSettings(tex: THREE.Texture) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 16;
    tex.needsUpdate = true;
  }

  private loadTextures() {
    if (typeof document === 'undefined') return;
    const loader = new THREE.TextureLoader();
    const sources: Record<ToolboxViewDirection, string> = {
      frente: '/caixa_frente.png',
      costas: '/caixa_costas.png',
      esquerda: '/caixa_esquerda.png',
      direita: '/caixa_direita.png',
    };

    (Object.keys(sources) as ToolboxViewDirection[]).forEach((dir) => {
      loader.load(
        sources[dir],
        (tex) => {
          this.applyCrispTextureSettings(tex);
          this.textures[dir] = tex;
          if (this.currentDirection === dir && this.billboardMesh) {
            (this.billboardMesh.material as THREE.MeshBasicMaterial).map = tex;
            (this.billboardMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
          }
        },
        undefined,
        () => {
          // Fallback se necessário
          const fallbackMap: Record<ToolboxViewDirection, string> = {
            frente: '/assets/aistudio/caixa_costas__4__67c46f24.png',
            costas: '/assets/aistudio/caixa_costas__1__1c28d8ec.png',
            esquerda: '/assets/aistudio/caixa_costas__3__cf0657f0.png',
            direita: '/assets/aistudio/caixa_costas__2__5e062285.png',
          };
          loader.load(fallbackMap[dir], (tex) => {
            this.applyCrispTextureSettings(tex);
            this.textures[dir] = tex;
            if (this.currentDirection === dir && this.billboardMesh) {
              (this.billboardMesh.material as THREE.MeshBasicMaterial).map = tex;
              (this.billboardMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
            }
          });
        }
      );
    });
  }

  private buildMeshes() {
    const boxW = 0.68;
    const boxH = 0.68;

    // 1. Sombra de contato suave no chão
    const shadowGeo = new THREE.PlaneGeometry(0.65, 0.42);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.set(0, 0.004, 0);
    this.shadowMesh.visible = false;
    this.container.add(this.shadowMesh);

    // 2. Plano Billboard da Caixa mantido oculto (apenas a caixa 3D oficial da bancada/obra é exibida)
    const planeGeo = new THREE.PlaneGeometry(boxW, boxH);
    const planeMat = new THREE.MeshBasicMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.billboardMesh = new THREE.Mesh(planeGeo, planeMat);
    this.billboardMesh.name = 'Toolbox_BillboardSprite';
    this.billboardMesh.position.set(0, boxH * 0.5 - 0.05, 0);
    this.billboardMesh.visible = false;
    this.container.add(this.billboardMesh);

    // 3. Indicador Flutuante de Coleta "[E] Pegar Caixa"
    this.interactIndicatorGroup = new THREE.Group();
    this.interactIndicatorGroup.position.set(0, boxH + 0.12, 0);

    const canvas =
      typeof document !== 'undefined'
        ? document.createElement('canvas')
        : ({ width: 256, height: 64, getContext: () => null } as unknown as HTMLCanvasElement);
    if (canvas && typeof canvas.getContext === 'function') {
      canvas.width = 256;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(8, 8, 240, 48, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🧰 [E] Pegar Caixa', 128, 32);
      }
    }
    const indicatorTex = new THREE.CanvasTexture(canvas);
    this.applyCrispTextureSettings(indicatorTex);
    this.indicatorMat = new THREE.SpriteMaterial({
      map: indicatorTex,
      transparent: true,
      depthTest: false,
    });
    const indicatorSprite = new THREE.Sprite(this.indicatorMat);
    indicatorSprite.scale.set(0.68, 0.17, 1);
    this.interactIndicatorGroup.add(indicatorSprite);
    this.interactIndicatorGroup.visible = false;
    this.container.add(this.interactIndicatorGroup);
  }

  public attachToScene(scene: THREE.Scene) {
    this.scene = scene;
    if (!scene.getObjectByName('Toolbox_Container')) {
      scene.add(this.container);
    }
  }

  /**
   * Larga a caixa de ferramentas no chão preservando a escala carregada e aplicando a posição final calculada
   */
  public dropAt(x: number, y: number, z: number, carriedScale?: THREE.Vector3) {
    this.isDropped = true;

    if (carriedScale) {
      this.preservedScale.copy(carriedScale);
    }
    // Preserva explicitamente a escala do estado carregado (evitando reset para 1,1,1)
    this.container.scale.copy(this.preservedScale);
    this.container.position.set(x, y, z);
    this.container.visible = true;

    // Atualiza colisor AABB proporcional à escala no mundo
    const halfExtentXZ = 0.28 * this.preservedScale.x;
    const heightY = 0.7 * this.preservedScale.y;
    this.colliderBox.min.set(x - halfExtentXZ, y, z - halfExtentXZ);
    this.colliderBox.max.set(x + halfExtentXZ, y + heightY, z + halfExtentXZ);

    this.publishDiagnostics();
  }

  /**
   * Remove a caixa do chão e notifica a coleta
   */
  public collect(): boolean {
    if (!this.isDropped) return false;
    this.isDropped = false;
    this.container.visible = false;
    if (this.interactIndicatorGroup) {
      this.interactIndicatorGroup.visible = false;
    }
    this.onCollectCallback?.();
    this.publishDiagnostics();
    return true;
  }

  public setOnCollect(cb: () => void) {
    this.onCollectCallback = cb;
  }

  public getIsDropped(): boolean {
    return this.isDropped;
  }

  public getCollider(): THREE.Box3 | null {
    return this.isDropped ? this.colliderBox : null;
  }

  public getPosition(): THREE.Vector3 {
    return this.container.position;
  }

  public isNearPaulao(): boolean {
    return this.isPaulaoNear;
  }

  /**
   * Rastreia a câmera em 360° e calcula a direção relativa (frente, costas, esquerda, direita).
   * Atualiza a textura correspondente e a orientação do billboard.
   */
  public update(camera: THREE.Camera, paulaoPosition: THREE.Vector3, animTimeSec = 0) {
    if (!this.isDropped || !this.billboardMesh) return;

    // 1. Distância até o Paulão e raio de interação (1.4m)
    const boxPos = this.container.position;
    this.distanceToPaulao = Math.hypot(
      paulaoPosition.x - boxPos.x,
      paulaoPosition.z - boxPos.z
    );
    this.isPaulaoNear = this.distanceToPaulao <= 1.45;

    // 2. Sem ícones/badges flutuantes sobre objetos 3D no cenário
    if (this.interactIndicatorGroup) {
      this.interactIndicatorGroup.visible = false;
    }

    // 3. Rastreamento do ângulo da câmera em relação à caixa (plano XZ horizontal)
    camera.getWorldPosition(this.tempCamPos);
    const dx = this.tempCamPos.x - boxPos.x;
    const dz = this.tempCamPos.z - boxPos.z;
    const angleToCam = Math.atan2(dx, dz);

    // O billboard sempre gira para encarar a câmera
    this.billboardMesh.rotation.y = angleToCam;

    // 4. Seleção Direcional 4-Way Billboard:
    // A caixa é orientada com sua frente virada para +Z (para a câmera padrão frontal).
    // angleToCam mede a direção do vetor (box -> camera).
    let dir: ToolboxViewDirection = 'frente';
    const absAngle = Math.abs(angleToCam);

    if (absAngle <= Math.PI * 0.25) {
      // Câmera posicionada na frente (+Z)
      dir = 'frente';
    } else if (absAngle >= Math.PI * 0.75) {
      // Câmera posicionada atrás (-Z)
      dir = 'costas';
    } else if (angleToCam > Math.PI * 0.25 && angleToCam < Math.PI * 0.75) {
      // Câmera posicionada à direita (+X)
      dir = 'direita';
    } else {
      // Câmera posicionada à esquerda (-X)
      dir = 'esquerda';
    }

    if (this.currentDirection !== dir) {
      this.currentDirection = dir;
      const targetTex = this.textures[dir];
      if (targetTex) {
        const mat = this.billboardMesh.material as THREE.MeshBasicMaterial;
        mat.map = targetTex;
        mat.needsUpdate = true;
      }
    }

    this.publishDiagnostics();
  }

  public getDiagnostics(): DroppedToolboxDiagnostics {
    return {
      isDropped: this.isDropped,
      position: this.isDropped
        ? {
            x: Number(this.container.position.x.toFixed(2)),
            y: Number(this.container.position.y.toFixed(2)),
            z: Number(this.container.position.z.toFixed(2)),
          }
        : null,
      currentDirection: this.isDropped ? this.currentDirection : null,
      distanceToPaulao: Number(this.distanceToPaulao.toFixed(2)),
      isPaulaoNear: this.isPaulaoNear,
    };
  }

  private publishDiagnostics() {
    if (typeof window === 'undefined') return;
    (window as unknown as { __droppedToolboxState?: DroppedToolboxDiagnostics }).__droppedToolboxState =
      this.getDiagnostics();
  }

  public destroy() {
    if (this.scene && this.container.parent) {
      this.container.parent.remove(this.container);
    }
  }
}
