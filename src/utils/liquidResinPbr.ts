import * as THREE from 'three';

export const RESIN_PBR_CONSTANTS = {
  puddleThicknessM: 0.0028, // 2.8 mm (dentro de 2.5 mm a 3.0 mm)
  roughness: 0.048,
  metalness: 0.0,
  clearcoat: 1.0,
  clearcoatRoughness: 0.025,
  reflectivity: 1.0,
  envMapIntensity: 2.35,
  ior: 1.52,
  opaqueCoverageAlpha: 0.992,
} as const;

export interface ResinTarpBoundsUniform {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  active: boolean;
}

export interface FloorSpreadShaderUniforms {
  uMapTex: { value: THREE.Texture | null };
  uSectorMinMax: { value: THREE.Vector4 };
  uTarpMinXZ: { value: THREE.Vector2 };
  uTarpMaxXZ: { value: THREE.Vector2 };
  uTarpActive: { value: number };
  uThicknessM: { value: number };
  uFreshSurface01: { value: number };
  uTime: { value: number };
  uMeniscusNormalGain: { value: number };
}

export interface PuddleMeniscusUniforms {
  uTarpMinXZ: { value: THREE.Vector2 };
  uTarpMaxXZ: { value: THREE.Vector2 };
  uTarpActive: { value: number };
  uFreshSurface01: { value: number };
  uTime: { value: number };
}

/**
 * Gera cubemap/equiretangular procedural de alto contraste representando:
 * - Teto iluminado com painéis de luz natural suave e sanca quente
 * - Janela ampla panorâmica com esquadrias em alumínio preto (#11151d) e vista diurna clara com céu suave
 * - Paredes bege/creme internas e piso quente para efeito espelho molhado real na resina epóxi
 */
export function createArchitecturalLiquidEnvTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 1. Gradiente teto -> paredes -> piso (contraste equilibrado para reflexo vítreo suave)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 256);
    bgGrad.addColorStop(0.0, '#f4f7fb');
    bgGrad.addColorStop(0.24, '#e5ebf2');
    bgGrad.addColorStop(0.46, '#dad3c7');
    bgGrad.addColorStop(0.64, '#bfb6a7');
    bgGrad.addColorStop(1.0, '#6e6760');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 256);

    // 2. Painéis luminosos de teto e sanca quente (leitura limpa no reflexo espelhado do porcelanato líquido)
    ctx.fillStyle = 'rgba(255, 252, 245, 0.98)';
    ctx.fillRect(36, 16, 130, 22);
    ctx.fillRect(198, 14, 144, 24);
    ctx.fillRect(378, 18, 102, 20);
    ctx.fillStyle = 'rgba(255, 232, 194, 0.72)';
    ctx.fillRect(24, 44, 464, 7);

    // 3. Duas janelas amplas panorâmicas com esquadrias em alumínio preto e horizonte externo suave
    const drawWindowPane = (wx: number, wy: number, ww: number, wh: number) => {
      const skyGrad = ctx.createLinearGradient(0, wy, 0, wy + wh);
      skyGrad.addColorStop(0.0, '#c8e4ff');
      skyGrad.addColorStop(0.5, '#eaf5ff');
      skyGrad.addColorStop(0.82, '#f8fbff');
      skyGrad.addColorStop(1.0, '#dce3ea');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(wx, wy, ww, wh);

      // Silhueta sutil dos prédios externos no terço inferior da janela refletida
      ctx.fillStyle = 'rgba(182, 178, 170, 0.42)';
      ctx.fillRect(wx + ww * 0.06, wy + wh * 0.62, ww * 0.24, wh * 0.38);
      ctx.fillRect(wx + ww * 0.36, wy + wh * 0.54, ww * 0.28, wh * 0.46);
      ctx.fillRect(wx + ww * 0.70, wy + wh * 0.66, ww * 0.22, wh * 0.34);

      // Moldura externa em alumínio preto fosco
      ctx.strokeStyle = '#11151d';
      ctx.lineWidth = 4.5;
      ctx.strokeRect(wx, wy, ww, wh);

      // Montantes verticais e travessa horizontal em alumínio preto
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(wx + ww * 0.34, wy);
      ctx.lineTo(wx + ww * 0.34, wy + wh);
      ctx.moveTo(wx + ww * 0.67, wy);
      ctx.lineTo(wx + ww * 0.67, wy + wh);
      ctx.moveTo(wx, wy + wh * 0.56);
      ctx.lineTo(wx + ww, wy + wh * 0.56);
      ctx.stroke();
    };

    drawWindowPane(54, 58, 132, 82);
    drawWindowPane(294, 54, 152, 86);

    // 4. Faixa sutil de horizonte/rodapé e batente escuro da porta para silhueta próxima
    ctx.fillStyle = 'rgba(28, 32, 38, 0.72)';
    ctx.fillRect(222, 74, 34, 78);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.45)';
    ctx.fillRect(227, 79, 24, 66);
  }

  const envTex = new THREE.CanvasTexture(canvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  envTex.needsUpdate = true;
  return envTex;
}

export function createFloorSpreadShaderUniforms(
  mapTex: THREE.Texture | null
): FloorSpreadShaderUniforms {
  return {
    uMapTex: { value: mapTex },
    uSectorMinMax: { value: new THREE.Vector4(-5, 5, -5, 5) },
    uTarpMinXZ: { value: new THREE.Vector2(999, 999) },
    uTarpMaxXZ: { value: new THREE.Vector2(999, 999) },
    uTarpActive: { value: 0 },
    uThicknessM: { value: RESIN_PBR_CONSTANTS.puddleThicknessM },
    uFreshSurface01: { value: 1 },
    uTime: { value: 0 },
    uMeniscusNormalGain: { value: 3.4 },
  };
}

export function createPuddleMeniscusUniforms(): PuddleMeniscusUniforms {
  return {
    uTarpMinXZ: { value: new THREE.Vector2(999, 999) },
    uTarpMaxXZ: { value: new THREE.Vector2(999, 999) },
    uTarpActive: { value: 0 },
    uFreshSurface01: { value: 1 },
    uTime: { value: 0 },
  };
}

/**
 * Injeta menisco físico 3D (~2.8mm), corpo opaco cobridor (sem aspecto água com sabão),
 * borda arredondada com realce especular + micro-sombra de contato, micro-bolhas frescas
 * (que somem após rolo fura-bolhas/rodo) e respeito orgânico à borda da lona preta.
 */
export function applyFloorSpreadResinShader(
  mat: THREE.MeshPhysicalMaterial,
  uniforms: FloorSpreadShaderUniforms
): void {
  mat.customProgramCacheKey = () => 'epoxy_floor_spread_meniscus_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMapTex = uniforms.uMapTex;
    shader.uniforms.uSectorMinMax = uniforms.uSectorMinMax;
    shader.uniforms.uTarpMinXZ = uniforms.uTarpMinXZ;
    shader.uniforms.uTarpMaxXZ = uniforms.uTarpMaxXZ;
    shader.uniforms.uTarpActive = uniforms.uTarpActive;
    shader.uniforms.uThicknessM = uniforms.uThicknessM;
    shader.uniforms.uFreshSurface01 = uniforms.uFreshSurface01;
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uMeniscusNormalGain = uniforms.uMeniscusNormalGain;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform sampler2D uMapTex;
uniform vec4 uSectorMinMax;
uniform float uThicknessM;
varying vec2 vResinUv;
varying vec2 vResinWorldXZ;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vResinUv = uv;
vResinWorldXZ = vec2(
  mix(uSectorMinMax.x, uSectorMinMax.y, uv.x),
  mix(uSectorMinMax.z, uSectorMinMax.w, 1.0 - uv.y)
);
float vRawAlpha = texture2D(uMapTex, uv).a;
float vPlateau = smoothstep(0.05, 0.36, vRawAlpha);
float vMeniscusLip = exp(-pow((vRawAlpha - 0.38) / 0.16, 2.0)) * 0.00042;
transformed.z += vPlateau * uThicknessM + vMeniscusLip;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform sampler2D uMapTex;
uniform vec2 uTarpMinXZ;
uniform vec2 uTarpMaxXZ;
uniform float uTarpActive;
uniform float uFreshSurface01;
uniform float uTime;
uniform float uMeniscusNormalGain;
varying vec2 vResinUv;
varying vec2 vResinWorldXZ;

float resinHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float computeTarpExclusionMask(vec2 wxz) {
  if (uTarpActive < 0.5) return 1.0;
  float warpX = sin(wxz.y * 8.4) * 0.022 + cos(wxz.y * 15.2) * 0.011;
  float warpZ = cos(wxz.x * 9.1) * 0.022 + sin(wxz.x * 14.3) * 0.011;
  vec2 dMin = (wxz + vec2(warpX, warpZ)) - uTarpMinXZ;
  vec2 dMax = uTarpMaxXZ - (wxz + vec2(warpX, warpZ));
  float sdInside = min(min(dMin.x, dMax.x), min(dMin.y, dMax.y));
  return smoothstep(-0.045, 0.045, -sdInside);
}`
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
  vec4 sampledMap = texture2D(map, vMapUv);
  float tarpMask = computeTarpExclusionMask(vResinWorldXZ);
  float rawMaskAlpha = sampledMap.a * tarpMask;
  if (rawMaskAlpha < 0.03) discard;

  // Corpo denso e opaco que cobre 100% do rejunte e cerâmica antiga abaixo mantendo a cor fiel do pigmento
  float opaqueBodyAlpha = smoothstep(0.06, 0.24, rawMaskAlpha);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * sampledMap.rgb, 0.14);

  // Micro-sombra sutil de contato sob a borda do menisco (2.5-3mm)
  float outerLipAO = smoothstep(0.03, 0.14, rawMaskAlpha) * (1.0 - smoothstep(0.14, 0.34, rawMaskAlpha));
  diffuseColor.rgb *= (1.0 - outerLipAO * 0.20);

  // Micro-bolhas discretas na superfície fresca que desaparecem com o rolo fura-bolhas (sem esbranquiçar pigmentos escuros)
  if (uFreshSurface01 > 0.02 && rawMaskAlpha > 0.42) {
    vec2 cellUv = vResinWorldXZ * 9.5;
    vec2 cellId = floor(cellUv);
    vec2 cellF = fract(cellUv) - 0.5;
    float rnd = resinHash21(cellId);
    if (rnd > 0.72) {
      vec2 jitter = vec2(resinHash21(cellId + 7.1), resinHash21(cellId + 19.3)) - 0.5;
      float dBub = length(cellF - jitter * 0.46);
      float rBub = 0.045 + 0.038 * resinHash21(cellId + 31.7);
      float bubbleRing = smoothstep(rBub, rBub - 0.015, abs(dBub - rBub));
      float bubbleSpec = smoothstep(rBub * 0.55, 0.0, length(cellF - jitter * 0.46 - vec2(-rBub * 0.35, rBub * 0.35)));
      float bubbleVis = (bubbleRing * 0.10 + bubbleSpec * 0.18) * uFreshSurface01 * smoothstep(0.42, 0.65, rawMaskAlpha);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85), clamp(bubbleVis, 0.0, 0.14));
    }
  }

  diffuseColor.a *= clamp(opaqueBodyAlpha * 1.008, 0.0, 1.0);
#endif`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
{
  vec2 texStep = vec2(1.0 / 512.0);
  float tarpM = computeTarpExclusionMask(vResinWorldXZ);
  float aL = texture2D(uMapTex, vResinUv - vec2(texStep.x, 0.0)).a * tarpM;
  float aR = texture2D(uMapTex, vResinUv + vec2(texStep.x, 0.0)).a * tarpM;
  float aU = texture2D(uMapTex, vResinUv - vec2(0.0, texStep.y)).a * tarpM;
  float aD = texture2D(uMapTex, vResinUv + vec2(0.0, texStep.y)).a * tarpM;
  float aC = texture2D(uMapTex, vResinUv).a * tarpM;
  float rimZone = smoothstep(0.04, 0.16, aC) * (1.0 - smoothstep(0.28, 0.68, aC));
  vec2 mGrad = vec2(aR - aL, aD - aU) * uMeniscusNormalGain * (0.35 + rimZone * 1.45);
  // Ondulação leve de nivelamento apenas enquanto a resina está fresca
  float rippleAmp = 0.008 * uFreshSurface01 * smoothstep(0.35, 0.70, aC);
  float rx = cos(vResinWorldXZ.x * 16.0 + uTime * 1.2) * rippleAmp;
  float rz = sin(vResinWorldXZ.y * 16.0 - uTime * 1.1) * rippleAmp;
  normal = normalize(normal + vec3(mGrad.x + rx, 0.0, mGrad.y + rz));
}`
      );
  };
  mat.needsUpdate = true;
}

/**
 * Adiciona respeito orgânico à lona + micro-ondulações e micro-bolhas frescas na poça 3D imediata
 * (eliminando recorte reto contra a lona e sumindo quando o rodo/rolo nivela a superfície).
 */
export function applyPuddleMeniscusDetailShader(
  mat: THREE.MeshPhysicalMaterial,
  uniforms: PuddleMeniscusUniforms
): void {
  mat.customProgramCacheKey = () => 'epoxy_puddle_meniscus_v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTarpMinXZ = uniforms.uTarpMinXZ;
    shader.uniforms.uTarpMaxXZ = uniforms.uTarpMaxXZ;
    shader.uniforms.uTarpActive = uniforms.uTarpActive;
    shader.uniforms.uFreshSurface01 = uniforms.uFreshSurface01;
    shader.uniforms.uTime = uniforms.uTime;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vPuddleWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vPuddleWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec2 uTarpMinXZ;
uniform vec2 uTarpMaxXZ;
uniform float uTarpActive;
uniform float uFreshSurface01;
uniform float uTime;
varying vec3 vPuddleWorldPos;

float puddleHash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float computePuddleTarpMask(vec2 wxz) {
  if (uTarpActive < 0.5) return 1.0;
  float warpX = sin(wxz.y * 9.0) * 0.02 + cos(wxz.y * 16.0) * 0.01;
  float warpZ = cos(wxz.x * 9.5) * 0.02 + sin(wxz.x * 15.0) * 0.01;
  vec2 dMin = (wxz + vec2(warpX, warpZ)) - uTarpMinXZ;
  vec2 dMax = uTarpMaxXZ - (wxz + vec2(warpX, warpZ));
  float sdInside = min(min(dMin.x, dMax.x), min(dMin.y, dMax.y));
  return smoothstep(-0.04, 0.04, -sdInside);
}`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float pTarpMask = computePuddleTarpMask(vPuddleWorldPos.xz);
if (pTarpMask < 0.08) discard;
if (uFreshSurface01 > 0.02) {
  vec2 cellUv = vPuddleWorldPos.xz * 48.0;
  vec2 cellId = floor(cellUv);
  vec2 cellF = fract(cellUv) - 0.5;
  float rnd = puddleHash21(cellId);
  if (rnd > 0.91) {
    vec2 jit = vec2(puddleHash21(cellId + 5.2), puddleHash21(cellId + 13.7)) - 0.5;
    float dB = length(cellF - jit * 0.48);
    float rB = 0.032 + 0.022 * puddleHash21(cellId + 29.1);
    float pinSpec = smoothstep(rB, 0.0, dB);
    float vis = pinSpec * 0.18 * uFreshSurface01;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), clamp(vis, 0.0, 0.18));
  }
}`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
if (uFreshSurface01 > 0.01) {
  float amp = 0.0065 * uFreshSurface01;
  float nx = cos(vPuddleWorldPos.x * 18.0 + uTime * 1.4) * amp;
  float nz = sin(vPuddleWorldPos.z * 18.0 - uTime * 1.2) * amp;
  normal = normalize(normal + vec3(nx, 0.0, nz));
}`
      );
  };
  mat.needsUpdate = true;
}
