import * as THREE from 'three';

export interface FirstPersonMixerHandsUpdateParams {
  mode: 'mixer' | 'bucket';
  leftGripWorld: THREE.Vector3;
  rightGripWorld: THREE.Vector3;
  cameraWorld: THREE.Vector3;
  cameraYawRad: number;
  handPitchDeg: number;
  handYawDeg: number;
  handRollDeg: number;
  fingersCurlPct: number;
  thumbCurlPct: number;
  thumbSpreadDeg: number;
  vibrationActive: boolean;
  elapsedSec: number;
}

type HandSide = 'left' | 'right';

interface ArticulatedFingerRig {
  proximalPivot: THREE.Group;
  distalPivot: THREE.Group;
  curlBiasRad: number;
  splayRad: number;
}

interface ArticulatedThumbRig {
  basePivot: THREE.Group;
  proximalPivot: THREE.Group;
  distalPivot: THREE.Group;
}

interface HandSideRig {
  side: HandSide;
  sideSign: -1 | 1;
  innerSign: -1 | 1;
  handRoot: THREE.Group;
  forearmGroup: THREE.Group;
  wristLocalOffset: THREE.Vector3;
  fingers: ArticulatedFingerRig[];
  thumb: ArticulatedThumbRig;
}

interface FingerSpec {
  name: string;
  xMedial: number;
  yOffset: number;
  zOffset: number;
  proximalLen: number;
  distalLen: number;
  baseRadius: number;
  midRadius: number;
  tipRadius: number;
  curlBiasDeg: number;
  splayDeg: number;
}

const FINGER_SPECS: readonly FingerSpec[] = [
  {
    name: 'index',
    xMedial: 0.0305,
    yOffset: 0.0295,
    zOffset: -0.029,
    proximalLen: 0.041,
    distalLen: 0.036,
    baseRadius: 0.0094,
    midRadius: 0.0085,
    tipRadius: 0.0072,
    curlBiasDeg: -4,
    splayDeg: 4.5,
  },
  {
    name: 'middle',
    xMedial: 0.0105,
    yOffset: 0.031,
    zOffset: -0.032,
    proximalLen: 0.045,
    distalLen: 0.039,
    baseRadius: 0.0097,
    midRadius: 0.0088,
    tipRadius: 0.0074,
    curlBiasDeg: 0,
    splayDeg: 0.5,
  },
  {
    name: 'ring',
    xMedial: -0.010,
    yOffset: 0.0295,
    zOffset: -0.030,
    proximalLen: 0.042,
    distalLen: 0.036,
    baseRadius: 0.0091,
    midRadius: 0.0082,
    tipRadius: 0.0069,
    curlBiasDeg: 3.5,
    splayDeg: -3.5,
  },
  {
    name: 'pinky',
    xMedial: -0.0295,
    yOffset: 0.0268,
    zOffset: -0.0245,
    proximalLen: 0.034,
    distalLen: 0.030,
    baseRadius: 0.008,
    midRadius: 0.0072,
    tipRadius: 0.006,
    curlBiasDeg: 7.5,
    splayDeg: -7.5,
  },
];

const WORLD_UP = new THREE.Vector3(0, 1, 0);
const DEG_TO_RAD = Math.PI / 180;
const FOREARM_LENGTH_M = 0.42;

/**
 * Módulo isolado de mãos com luvas nitrílicas pretas + antebraços articulados
 * em 1ª pessoa (Three.js puro, sem .glb e sem ombro/tronco).
 */
export class FirstPersonMixerHands {
  public readonly group = new THREE.Group();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  private readonly skinMaterial: THREE.MeshStandardMaterial;
  private readonly gloveMaterial: THREE.MeshPhysicalMaterial;
  private readonly cuffRingMaterial: THREE.MeshPhysicalMaterial;

  private readonly leftRig: HandSideRig;
  private readonly rightRig: HandSideRig;

  // Scratch math helpers pré-alocados (zero GC no loop por frame)
  private readonly scratchCamFwd = new THREE.Vector3();
  private readonly scratchCamRight = new THREE.Vector3();
  private readonly scratchCamBack = new THREE.Vector3();
  private readonly scratchGripPos = new THREE.Vector3();
  private readonly scratchWristWorld = new THREE.Vector3();
  private readonly scratchVirtualElbow = new THREE.Vector3();
  private readonly scratchForearmDir = new THREE.Vector3();
  private readonly scratchHandDorsalUp = new THREE.Vector3();
  private readonly scratchHintUp = new THREE.Vector3();
  private readonly scratchAxisX = new THREE.Vector3();
  private readonly scratchAxisY = new THREE.Vector3();
  private readonly scratchBasisMat = new THREE.Matrix4();
  private readonly scratchBaseQuat = new THREE.Quaternion();
  private readonly scratchOffsetQuat = new THREE.Quaternion();
  private readonly scratchOffsetEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor() {
    this.group.name = 'fp_mixer_hands_root';
    this.group.visible = false;
    this.group.frustumCulled = false;

    // Pele do antebraço marrom-quente fiel ao Paulão
    this.skinMaterial = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x6a4128,
        roughness: 0.62,
        metalness: 0.02,
      })
    );

    // Luvas nitrílicas pretas com brilho acetinado de borracha
    this.gloveMaterial = this.trackMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0x16181c,
        roughness: 0.36,
        metalness: 0.06,
        clearcoat: 0.28,
        clearcoatRoughness: 0.32,
      })
    );

    // Anel elástico enrolado do punho da luva nitrílica
    this.cuffRingMaterial = this.trackMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0x111317,
        roughness: 0.30,
        metalness: 0.08,
        clearcoat: 0.36,
        clearcoatRoughness: 0.28,
      })
    );

    this.leftRig = this.buildSideRig('left');
    this.rightRig = this.buildSideRig('right');

    this.group.add(
      this.leftRig.handRoot,
      this.leftRig.forearmGroup,
      this.rightRig.handRoot,
      this.rightRig.forearmGroup
    );
  }

  public setVisible(visible: boolean): void {
    this.group.visible = Boolean(visible);
  }

  public update(params: FirstPersonMixerHandsUpdateParams): void {
    const {
      mode,
      leftGripWorld,
      rightGripWorld,
      cameraWorld,
      cameraYawRad,
      handPitchDeg,
      handYawDeg,
      handRollDeg,
      fingersCurlPct,
      thumbCurlPct,
      thumbSpreadDeg,
      vibrationActive,
      elapsedSec,
    } = params;

    // Base horizontal da câmera:
    // cameraYawRad = atan2(camDir.x, camDir.z) -> camFwd = (sin(yaw), 0, cos(yaw))
    const sinYaw = Math.sin(cameraYawRad);
    const cosYaw = Math.cos(cameraYawRad);
    this.scratchCamFwd.set(sinYaw, 0, cosYaw);
    // camRight = cross(camFwd, WORLD_UP) = (-cos(yaw), 0, sin(yaw))
    this.scratchCamRight.set(-cosYaw, 0, sinYaw);
    this.scratchCamBack.copy(this.scratchCamFwd).negate();

    // Base direita-alinhada para as mãos:
    // local +X = camRight, local +Y = WORLD_UP (dorso), local -Z = camFwd (pontas dos dedos)
    this.scratchBasisMat.makeBasis(this.scratchCamRight, WORLD_UP, this.scratchCamBack);
    this.scratchBaseQuat.setFromRotationMatrix(this.scratchBasisMat);

    const fingersCurl01 = THREE.MathUtils.clamp(fingersCurlPct / 100, 0, 1);
    const thumbCurl01 = THREE.MathUtils.clamp(thumbCurlPct / 100, 0, 1);
    const thumbSpreadRad = THREE.MathUtils.clamp(thumbSpreadDeg, -60, 60) * DEG_TO_RAD;

    this.updateSide(
      this.leftRig,
      mode,
      leftGripWorld,
      cameraWorld,
      handPitchDeg,
      handYawDeg,
      handRollDeg,
      fingersCurl01,
      thumbCurl01,
      thumbSpreadRad,
      vibrationActive,
      elapsedSec
    );

    this.updateSide(
      this.rightRig,
      mode,
      rightGripWorld,
      cameraWorld,
      handPitchDeg,
      handYawDeg,
      handRollDeg,
      fingersCurl01,
      thumbCurl01,
      thumbSpreadRad,
      vibrationActive,
      elapsedSec
    );
  }

  public dispose(): void {
    for (const geo of this.geometries) {
      geo.dispose();
    }
    this.geometries.length = 0;

    for (const mat of this.materials) {
      mat.dispose();
    }
    this.materials.length = 0;

    this.group.clear();
  }

  private trackGeometry<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.push(geo);
    return geo;
  }

  private trackMaterial<T extends THREE.Material>(mat: T): T {
    this.materials.push(mat);
    return mat;
  }

  private createMesh(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    name: string
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  private buildSideRig(side: HandSide): HandSideRig {
    const sideSign: -1 | 1 = side === 'left' ? -1 : 1;
    // Lado medial/interno da mão (onde ficam polegar e indicador)
    const innerSign: -1 | 1 = side === 'left' ? 1 : -1;

    const handRoot = new THREE.Group();
    handRoot.name = `fp_hand_${side}`;
    handRoot.frustumCulled = false;

    const wristLocalOffset = new THREE.Vector3(0, 0.0285, 0.066);

    // 1. Palma e dorso anatômicos com luva nitrílica
    this.buildAnatomicalPalm(handRoot, side, innerSign, wristLocalOffset);

    // 2. Quatro dedos articulados (indicador, médio, anelar e mínimo — 2 falanges cada)
    const fingers: ArticulatedFingerRig[] = [];
    for (const spec of FINGER_SPECS) {
      const fingerRig = this.buildArticulatedFinger(handRoot, side, innerSign, spec);
      fingers.push(fingerRig);
    }

    // 3. Polegar opositor articulado (2 falanges pivotadas na lateral interna da palma)
    const thumb = this.buildArticulatedThumb(handRoot, side, innerSign);

    // 4. Antebraço anatômico (0.42 m) + punho e anel elástico da luva nitrílica
    const forearmGroup = this.buildForearmAndCuff(side);

    return {
      side,
      sideSign,
      innerSign,
      handRoot,
      forearmGroup,
      wristLocalOffset,
      fingers,
      thumb,
    };
  }

  private buildAnatomicalPalm(
    handRoot: THREE.Group,
    side: HandSide,
    innerSign: -1 | 1,
    wristLocalOffset: THREE.Vector3
  ): void {
    // Corpo principal metacarpal arredondado (ExtrudeGeometry com bevel suave e winding CCW garantido em ambos os lados)
    const palmShape = new THREE.Shape();
    // Em coordenadas 2D do shape: X = largura (+X = direita local, -X = esquerda local), Y = comprimento (+Y = pulso, -Y = nós dos dedos)
    const halfKnuckleW = 0.041;
    const halfWristW = 0.031;
    const leftEdgeYKnuckle = innerSign > 0 ? -0.022 : -0.015;
    const rightEdgeYKnuckle = innerSign > 0 ? -0.015 : -0.022;
    const leftBulgeX = innerSign > 0 ? -halfKnuckleW - 0.004 : -halfKnuckleW - 0.005;
    const rightBulgeX = innerSign > 0 ? halfKnuckleW + 0.005 : halfKnuckleW + 0.004;
    const knucklePeakX = innerSign * 0.006;

    // Percurso estritamente anti-horário (CCW) no plano XY:
    // canto inferior-esquerdo (knuckle) -> frente (knuckles) -> canto inferior-direito -> pulso-direito -> arco do pulso -> pulso-esquerdo
    palmShape.moveTo(-halfKnuckleW, leftEdgeYKnuckle);
    palmShape.quadraticCurveTo(knucklePeakX, -0.033, halfKnuckleW, rightEdgeYKnuckle);
    palmShape.quadraticCurveTo(rightBulgeX, 0.018, halfWristW, 0.052);
    palmShape.quadraticCurveTo(0, 0.060, -halfWristW, 0.052);
    palmShape.quadraticCurveTo(leftBulgeX, 0.018, -halfKnuckleW, leftEdgeYKnuckle);

    const palmExtrudeGeo = this.trackGeometry(
      new THREE.ExtrudeGeometry(palmShape, {
        depth: 0.011,
        bevelEnabled: true,
        bevelThickness: 0.0075,
        bevelSize: 0.007,
        bevelSegments: 4,
        curveSegments: 14,
      })
    );
    // Extrude ocorre ao longo de +Z; rotaciona +90° em X para que o plano da palma fique em XZ e a espessura em Y
    palmExtrudeGeo.rotateX(Math.PI / 2);

    const palmMesh = this.createMesh(palmExtrudeGeo, this.gloveMaterial, `fp_palm_${side}`);
    palmMesh.position.set(0, 0.0365, 0.002);
    handRoot.add(palmMesh);

    // Dorso convexo suave (dá volume anatômico realista visto de cima em 1ª pessoa)
    const dorsumGeo = this.trackGeometry(new THREE.SphereGeometry(0.043, 18, 14));
    const dorsumMesh = this.createMesh(dorsumGeo, this.gloveMaterial, `fp_dorsum_${side}`);
    dorsumMesh.scale.set(1.04, 0.34, 1.12);
    dorsumMesh.position.set(innerSign * 0.002, 0.0355, 0.013);
    handRoot.add(dorsumMesh);

    // Eminência tenar (almofada muscular da base do polegar)
    const thenarGeo = this.trackGeometry(new THREE.SphereGeometry(0.022, 14, 12));
    const thenarMesh = this.createMesh(thenarGeo, this.gloveMaterial, `fp_thenar_${side}`);
    thenarMesh.scale.set(0.95, 0.72, 1.38);
    thenarMesh.position.set(innerSign * 0.028, 0.0245, 0.021);
    thenarMesh.rotation.y = innerSign * -0.26;
    handRoot.add(thenarMesh);

    // Eminência hipotenar (borda lateral do dedo mínimo)
    const hypothenarGeo = this.trackGeometry(new THREE.SphereGeometry(0.018, 14, 10));
    const hypothenarMesh = this.createMesh(
      hypothenarGeo,
      this.gloveMaterial,
      `fp_hypothenar_${side}`
    );
    hypothenarMesh.scale.set(0.82, 0.68, 1.55);
    hypothenarMesh.position.set(-innerSign * 0.031, 0.0255, 0.022);
    handRoot.add(hypothenarMesh);

    // Esfera carpal do pulso centrada exatamente no wristLocalOffset (articulação contínua sem fresta)
    const carpalGeo = this.trackGeometry(new THREE.SphereGeometry(0.034, 16, 12));
    const carpalMesh = this.createMesh(carpalGeo, this.gloveMaterial, `fp_carpal_${side}`);
    carpalMesh.scale.set(1.02, 0.74, 0.92);
    carpalMesh.position.copy(wristLocalOffset);
    handRoot.add(carpalMesh);
  }

  private buildPhalanxGeometry(
    length: number,
    baseRadius: number,
    endRadius: number,
    roundedTip: boolean
  ): THREE.BufferGeometry {
    const profile: THREE.Vector2[] = [
      new THREE.Vector2(0.0001, -baseRadius * 0.35),
      new THREE.Vector2(baseRadius * 0.82, -baseRadius * 0.22),
      new THREE.Vector2(baseRadius, 0.0),
      new THREE.Vector2(THREE.MathUtils.lerp(baseRadius, endRadius, 0.32) * 0.96, length * 0.34),
      new THREE.Vector2(THREE.MathUtils.lerp(baseRadius, endRadius, 0.68) * 0.98, length * 0.7),
      new THREE.Vector2(endRadius, length * 0.92),
    ];

    if (roundedTip) {
      profile.push(
        new THREE.Vector2(endRadius * 0.84, length * 0.99),
        new THREE.Vector2(endRadius * 0.52, length + endRadius * 0.42),
        new THREE.Vector2(0.0001, length + endRadius * 0.56)
      );
    } else {
      profile.push(
        new THREE.Vector2(endRadius * 0.85, length + endRadius * 0.22),
        new THREE.Vector2(0.0001, length + endRadius * 0.35)
      );
    }

    const geo = new THREE.LatheGeometry(profile, 14);
    // Converte eixo longitudinal +Y -> -Z (sentido da mão rumo às pontas dos dedos)
    geo.rotateX(-Math.PI / 2);
    return this.trackGeometry(geo);
  }

  private buildArticulatedFinger(
    handRoot: THREE.Group,
    side: HandSide,
    innerSign: -1 | 1,
    spec: FingerSpec
  ): ArticulatedFingerRig {
    // Nó do metacarpo (MCP) fixo na borda frontal da palma
    const knuckleGeo = this.trackGeometry(new THREE.SphereGeometry(spec.baseRadius * 1.12, 12, 10));
    const knuckleMesh = this.createMesh(
      knuckleGeo,
      this.gloveMaterial,
      `fp_knuckle_${side}_${spec.name}`
    );
    knuckleMesh.scale.set(1.06, 0.94, 1.0);
    knuckleMesh.position.set(innerSign * spec.xMedial, spec.yOffset, spec.zOffset);
    handRoot.add(knuckleMesh);

    // Pivô proximal (MCP)
    const proximalPivot = new THREE.Group();
    proximalPivot.name = `fp_finger_prox_${side}_${spec.name}`;
    proximalPivot.position.set(innerSign * spec.xMedial, spec.yOffset, spec.zOffset);
    proximalPivot.frustumCulled = false;
    handRoot.add(proximalPivot);

    const proxGeo = this.buildPhalanxGeometry(
      spec.proximalLen,
      spec.baseRadius,
      spec.midRadius,
      false
    );
    const proxMesh = this.createMesh(
      proxGeo,
      this.gloveMaterial,
      `fp_finger_prox_mesh_${side}_${spec.name}`
    );
    proximalPivot.add(proxMesh);

    // Junta intermediária (PIP)
    const pipJointGeo = this.trackGeometry(new THREE.SphereGeometry(spec.midRadius * 1.02, 12, 10));
    const pipJointMesh = this.createMesh(
      pipJointGeo,
      this.gloveMaterial,
      `fp_finger_pip_${side}_${spec.name}`
    );
    pipJointMesh.position.set(0, 0, -spec.proximalLen);
    proximalPivot.add(pipJointMesh);

    // Pivô distal (PIP -> ponta do dedo)
    const distalPivot = new THREE.Group();
    distalPivot.name = `fp_finger_dist_${side}_${spec.name}`;
    distalPivot.position.set(0, 0, -spec.proximalLen);
    distalPivot.frustumCulled = false;
    proximalPivot.add(distalPivot);

    const distGeo = this.buildPhalanxGeometry(
      spec.distalLen,
      spec.midRadius * 0.98,
      spec.tipRadius,
      true
    );
    const distMesh = this.createMesh(
      distGeo,
      this.gloveMaterial,
      `fp_finger_dist_mesh_${side}_${spec.name}`
    );
    distalPivot.add(distMesh);

    return {
      proximalPivot,
      distalPivot,
      curlBiasRad: spec.curlBiasDeg * DEG_TO_RAD,
      splayRad: spec.splayDeg * DEG_TO_RAD,
    };
  }

  private buildArticulatedThumb(
    handRoot: THREE.Group,
    side: HandSide,
    innerSign: -1 | 1
  ): ArticulatedThumbRig {
    const basePivot = new THREE.Group();
    basePivot.name = `fp_thumb_base_${side}`;
    basePivot.position.set(innerSign * 0.041, 0.023, 0.016);
    basePivot.frustumCulled = false;
    handRoot.add(basePivot);

    // Articulação CMC/MCP na lateral interna da palma
    const thumbBaseJointGeo = this.trackGeometry(new THREE.SphereGeometry(0.0125, 12, 10));
    const thumbBaseJoint = this.createMesh(
      thumbBaseJointGeo,
      this.gloveMaterial,
      `fp_thumb_joint0_${side}`
    );
    basePivot.add(thumbBaseJoint);

    const proximalPivot = new THREE.Group();
    proximalPivot.name = `fp_thumb_prox_${side}`;
    proximalPivot.frustumCulled = false;
    basePivot.add(proximalPivot);

    const thumbProxLen = 0.036;
    const thumbDistLen = 0.031;

    const thumbProxGeo = this.buildPhalanxGeometry(thumbProxLen, 0.0114, 0.0102, false);
    const thumbProxMesh = this.createMesh(
      thumbProxGeo,
      this.gloveMaterial,
      `fp_thumb_prox_mesh_${side}`
    );
    proximalPivot.add(thumbProxMesh);

    const ipJointGeo = this.trackGeometry(new THREE.SphereGeometry(0.0104, 12, 10));
    const ipJointMesh = this.createMesh(ipJointGeo, this.gloveMaterial, `fp_thumb_ip_${side}`);
    ipJointMesh.position.set(0, 0, -thumbProxLen);
    proximalPivot.add(ipJointMesh);

    const distalPivot = new THREE.Group();
    distalPivot.name = `fp_thumb_dist_${side}`;
    distalPivot.position.set(0, 0, -thumbProxLen);
    distalPivot.frustumCulled = false;
    proximalPivot.add(distalPivot);

    const thumbDistGeo = this.buildPhalanxGeometry(thumbDistLen, 0.0099, 0.0082, true);
    const thumbDistMesh = this.createMesh(
      thumbDistGeo,
      this.gloveMaterial,
      `fp_thumb_dist_mesh_${side}`
    );
    distalPivot.add(thumbDistMesh);

    return {
      basePivot,
      proximalPivot,
      distalPivot,
    };
  }

  private buildForearmAndCuff(side: HandSide): THREE.Group {
    const forearmGroup = new THREE.Group();
    forearmGroup.name = `fp_forearm_${side}`;
    forearmGroup.frustumCulled = false;

    // 1. Manga do punho da luva nitrílica envolvendo o pulso (z = -0.008 até z = +0.072)
    const sleevePoints: THREE.Vector2[] = [
      new THREE.Vector2(0.0315, -0.008),
      new THREE.Vector2(0.0338, 0.008),
      new THREE.Vector2(0.0322, 0.022), // vinco sutil de dobra do pulso
      new THREE.Vector2(0.0342, 0.042),
      new THREE.Vector2(0.0358, 0.064),
      new THREE.Vector2(0.0368, 0.072),
      new THREE.Vector2(0.0325, 0.072),
    ];
    const sleeveGeo = this.trackGeometry(new THREE.LatheGeometry(sleevePoints, 24));
    // Eixo +Y -> +Z (do punho rumo ao cotovelo virtual fora da tela)
    sleeveGeo.rotateX(Math.PI / 2);
    sleeveGeo.scale(1.06, 0.78, 1.0);
    sleeveGeo.computeVertexNormals();
    const sleeveMesh = this.createMesh(sleeveGeo, this.gloveMaterial, `fp_glove_sleeve_${side}`);
    forearmGroup.add(sleeveMesh);

    // 2. Anel elástico enrolado preto da borda da luva nitrílica
    const cuffRingGeo = this.trackGeometry(new THREE.TorusGeometry(0.0358, 0.0042, 12, 28));
    cuffRingGeo.scale(1.06, 0.79, 1.0);
    cuffRingGeo.computeVertexNormals();
    const cuffRingMesh = this.createMesh(
      cuffRingGeo,
      this.cuffRingMaterial,
      `fp_glove_cuff_ring_${side}`
    );
    cuffRingMesh.position.set(0, 0, 0.072);
    forearmGroup.add(cuffRingMesh);

    // 3. Antebraço cilíndrico/cônico suave anatômico (0.42 m de comprimento, pele marrom-quente do Paulão)
    const forearmPoints: THREE.Vector2[] = [
      new THREE.Vector2(0.0001, 0.0),
      new THREE.Vector2(0.0295, 0.004),
      new THREE.Vector2(0.0318, 0.055),
      new THREE.Vector2(0.0338, 0.074), // logo após o elástico da luva
      new THREE.Vector2(0.0365, 0.125),
      new THREE.Vector2(0.0415, 0.195),
      new THREE.Vector2(0.0462, 0.275), // volume muscular do antebraço
      new THREE.Vector2(0.0472, 0.345),
      new THREE.Vector2(0.0450, 0.405),
      new THREE.Vector2(0.0390, FOREARM_LENGTH_M),
      new THREE.Vector2(0.0001, FOREARM_LENGTH_M),
    ];
    const forearmGeo = this.trackGeometry(new THREE.LatheGeometry(forearmPoints, 24));
    // Eixo +Y -> +Z (do punho z=0 até z=0.42 m em direção ao cotovelo fora da tela)
    forearmGeo.rotateX(Math.PI / 2);
    // Seção ligeiramente oval para anatomia natural de rádio/ulna
    forearmGeo.scale(1.07, 0.86, 1.0);
    forearmGeo.computeVertexNormals();

    const forearmMesh = this.createMesh(
      forearmGeo,
      this.skinMaterial,
      `fp_forearm_skin_${side}`
    );
    forearmGroup.add(forearmMesh);

    return forearmGroup;
  }

  private updateSide(
    rig: HandSideRig,
    mode: 'mixer' | 'bucket',
    gripWorld: THREE.Vector3,
    cameraWorld: THREE.Vector3,
    handPitchDeg: number,
    handYawDeg: number,
    handRollDeg: number,
    fingersCurl01: number,
    thumbCurl01: number,
    thumbSpreadRad: number,
    vibrationActive: boolean,
    elapsedSec: number
  ): void {
    const { sideSign, innerSign, handRoot, forearmGroup } = rig;

    // 1. Posição direta no ponto de pegada (100% travada sem IK que perca alcance) + micro-vibração realista
    this.scratchGripPos.copy(gripWorld);
    if (vibrationActive) {
      const phase = sideSign < 0 ? 0.0 : 0.48;
      const vx =
        (Math.sin(elapsedSec * 58.0 + phase) * 0.65 +
          Math.sin(elapsedSec * 97.0 + phase * 1.7) * 0.35) *
        0.0022;
      const vy =
        (Math.cos(elapsedSec * 64.0 + phase * 1.3) * 0.6 +
          Math.sin(elapsedSec * 111.0 + phase) * 0.4) *
        0.0018;
      const vz =
        (Math.sin(elapsedSec * 52.0 + phase * 0.8) * 0.65 +
          Math.cos(elapsedSec * 89.0 + phase * 1.4) * 0.35) *
        0.0020;
      this.scratchGripPos.x += vx;
      this.scratchGripPos.y += vy;
      this.scratchGripPos.z += vz;
    }
    handRoot.position.copy(this.scratchGripPos);

    // 2. Orientação natural antebraço -> alça + rotações calibráveis espelhadas (yaw e roll)
    const basePitchDeg = mode === 'bucket' ? -14 : -18;
    const baseYawDeg = mode === 'bucket' ? 20 : 12;
    const baseRollDeg = mode === 'bucket' ? -66 : -12;

    const totalPitchRad = (basePitchDeg + handPitchDeg) * DEG_TO_RAD;
    const totalYawRad = sideSign * (baseYawDeg + handYawDeg) * DEG_TO_RAD;
    const totalRollRad = sideSign * (baseRollDeg + handRollDeg) * DEG_TO_RAD;

    this.scratchOffsetEuler.set(totalPitchRad, totalYawRad, totalRollRad, 'YXZ');
    this.scratchOffsetQuat.setFromEuler(this.scratchOffsetEuler);
    handRoot.quaternion.copy(this.scratchBaseQuat).multiply(this.scratchOffsetQuat);

    // 3. Curvatura dos 4 dedos articulados (0% esticado -> 100% abraçando firmemente o cabo cilíndrico)
    const baseProxCurlRad = fingersCurl01 * 78 * DEG_TO_RAD;
    const baseDistCurlRad = fingersCurl01 * 76 * DEG_TO_RAD;

    for (let i = 0; i < rig.fingers.length; i++) {
      const finger = rig.fingers[i];
      const proxAngle = -(baseProxCurlRad + finger.curlBiasRad * fingersCurl01);
      const distAngle = -(baseDistCurlRad + finger.curlBiasRad * 0.85 * fingersCurl01);
      // Pequena abertura anatômica quando esticados, convergindo firmemente ao fechar sobre o cabo
      const dynamicSplay = -innerSign * finger.splayRad * (1 - fingersCurl01 * 0.68);
      finger.proximalPivot.rotation.set(proxAngle, dynamicSplay, 0);
      finger.distalPivot.rotation.set(distAngle, 0, 0);
    }

    // 4. Articulação do polegar opositor (abertura lateral + curvatura independente em 2 falanges)
    // Abertura positiva abre o polegar medialmente (para fora da palma rumo ao centro)
    const baseThumbAbductionRad = 22 * DEG_TO_RAD;
    const thumbYaw = sideSign * (baseThumbAbductionRad + thumbSpreadRad);
    const thumbOppositionRoll = innerSign * (0.58 + thumbCurl01 * 0.34);
    const thumbBasePitch = -0.14 - thumbCurl01 * 0.16;
    rig.thumb.basePivot.rotation.set(thumbBasePitch, thumbYaw, thumbOppositionRoll);

    const thumbProxCurl = -(thumbCurl01 * 0.72);
    const thumbDistCurl = -(thumbCurl01 * 0.86);
    rig.thumb.proximalPivot.rotation.set(thumbProxCurl, 0, 0);
    rig.thumb.distalPivot.rotation.set(thumbDistCurl, 0, 0);

    // 5. Posição mundial do punho e direcionamento dinâmico do antebraço até o cotovelo virtual fora da tela
    this.scratchWristWorld
      .copy(rig.wristLocalOffset)
      .applyQuaternion(handRoot.quaternion)
      .add(handRoot.position);

    // Ponto virtual de cotovelo/ombro atrás, abaixo e aberto lateralmente em relação à câmera
    const elbowBack = mode === 'bucket' ? 0.20 : 0.18;
    const elbowLateral = mode === 'bucket' ? 0.36 : 0.34;
    const elbowDown = mode === 'bucket' ? 0.44 : 0.42;

    this.scratchVirtualElbow
      .copy(cameraWorld)
      .addScaledVector(this.scratchCamFwd, -elbowBack)
      .addScaledVector(this.scratchCamRight, sideSign * elbowLateral)
      .addScaledVector(WORLD_UP, -elbowDown);

    this.scratchForearmDir.subVectors(this.scratchVirtualElbow, this.scratchWristWorld);
    if (this.scratchForearmDir.lengthSq() < 1e-6) {
      this.scratchForearmDir.copy(this.scratchCamBack);
    } else {
      this.scratchForearmDir.normalize();
    }

    // Alinha o eixo dorsal (+Y) do antebraço combinando o dorso da mão e a vertical do mundo
    this.scratchHandDorsalUp.set(0, 1, 0).applyQuaternion(handRoot.quaternion);
    this.scratchHintUp
      .copy(this.scratchHandDorsalUp)
      .multiplyScalar(0.55)
      .addScaledVector(WORLD_UP, 0.45);
    if (this.scratchHintUp.lengthSq() < 1e-5) {
      this.scratchHintUp.copy(WORLD_UP);
    } else {
      this.scratchHintUp.normalize();
    }

    // Evita degeneração se o antebraço ficar quase colinear com hintUp
    if (Math.abs(this.scratchHintUp.dot(this.scratchForearmDir)) > 0.985) {
      this.scratchHintUp.copy(this.scratchCamFwd);
    }

    // Base ortonormal direita para forearmGroup (+Z = do punho ao cotovelo virtual)
    this.scratchAxisX.crossVectors(this.scratchHintUp, this.scratchForearmDir).normalize();
    this.scratchAxisY.crossVectors(this.scratchForearmDir, this.scratchAxisX).normalize();

    this.scratchBasisMat.makeBasis(this.scratchAxisX, this.scratchAxisY, this.scratchForearmDir);
    forearmGroup.position.copy(this.scratchWristWorld);
    forearmGroup.quaternion.setFromRotationMatrix(this.scratchBasisMat);
  }
}
