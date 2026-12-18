import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

// #region Draco Decoder Paths Estritamente Locais (Same-Origin / Zero-CDN / CSP-Safe)
const rawBaseUrl =
  typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
    ? import.meta.env.BASE_URL
    : './';
const normalizedBaseUrl = rawBaseUrl.endsWith('/') ? rawBaseUrl : `${rawBaseUrl}/`;

export const DRACO_DECODER_LOCAL_PRIMARY = `${normalizedBaseUrl}draco/gltf/`;
export const DRACO_DECODER_LOCAL_RELATIVE = './draco/gltf/';
export const DRACO_DECODER_LOCAL_ROOT = '/draco/gltf/';

function resolveStrictLocalDracoDecoderPath(candidatePath?: string): string {
  const trimmed = typeof candidatePath === 'string' ? candidatePath.trim() : '';
  if (!trimmed) {
    return DRACO_DECODER_LOCAL_PRIMARY;
  }
  // Bloqueia qualquer URL externa ou protocol-relative para evitar bloqueios de CSP/iframe/offline
  if (/^(https?:)?\/\//i.test(trimmed)) {
    return DRACO_DECODER_LOCAL_PRIMARY;
  }
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

function getLocalDracoFallbackPaths(): string[] {
  const paths: string[] = [DRACO_DECODER_LOCAL_PRIMARY];
  if (!paths.includes(DRACO_DECODER_LOCAL_RELATIVE)) {
    paths.push(DRACO_DECODER_LOCAL_RELATIVE);
  }
  if (!paths.includes(DRACO_DECODER_LOCAL_ROOT)) {
    paths.push(DRACO_DECODER_LOCAL_ROOT);
  }
  return paths;
}
// #endregion

let sharedPrimaryDracoLoader: DRACOLoader | null = null;
let webpSupportChecked = false;

function checkWebpSupportOnce(): void {
  if (webpSupportChecked || typeof document === 'undefined') return;
  webpSupportChecked = true;
  try {
    const canvas = document.createElement('canvas');
    if (canvas.getContext && canvas.getContext('2d')) {
      const supported = canvas.toDataURL('image/webp').startsWith('data:image/webp');
      if (!supported) {
        console.warn(
          '[GLTFLoader] Este navegador não reportou suporte nativo a texturas EXT_texture_webp.'
        );
      }
    }
  } catch {
    // Ignora em ambientes headless/restritos
  }
}

// #region Configuracao Local do DRACOLoader & Fallback Limpo para GLTFLoader Padrao
export function getSharedDracoLoader(): DRACOLoader {
  if (!sharedPrimaryDracoLoader) {
    const draco = new DRACOLoader();
    draco.setCrossOrigin('anonymous');
    draco.setDecoderPath(resolveStrictLocalDracoDecoderPath(DRACO_DECODER_LOCAL_PRIMARY));
    sharedPrimaryDracoLoader = draco;
  }
  return sharedPrimaryDracoLoader;
}

export function createConfiguredGLTFLoader(options?: {
  decoderPath?: string;
  decoderType?: 'wasm' | 'js';
  isolatedDraco?: boolean;
  disableDraco?: boolean;
}): { loader: GLTFLoader; disposeTempDraco?: () => void } {
  checkWebpSupportOnce();
  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');

  if (options?.disableDraco) {
    return { loader };
  }

  try {
    if (options?.isolatedDraco || options?.decoderPath || options?.decoderType) {
      const draco = new DRACOLoader();
      draco.setCrossOrigin('anonymous');
      draco.setDecoderPath(resolveStrictLocalDracoDecoderPath(options.decoderPath));
      if (options.decoderType) {
        draco.setDecoderConfig({ type: options.decoderType });
      }
      loader.setDRACOLoader(draco);
      return {
        loader,
        disposeTempDraco: () => {
          try {
            draco.dispose();
          } catch {
            // noop
          }
        },
      };
    }

    loader.setDRACOLoader(getSharedDracoLoader());
  } catch (dracoInitErr) {
    console.warn(
      '[GLTFLoader] DRACOLoader local indisponível; utilizando GLTFLoader padrão:',
      dracoInitErr
    );
  }
  return { loader };
}
// #endregion

function describeGlbError(err: unknown): string {
  if (err instanceof Error) return err.message || String(err);
  if (typeof err === 'string') return err;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

function isLikelyDracoOrDecoderError(message: string): boolean {
  return /(draco|wasm|decoder|khr_draco_mesh_compression|worker|instantiate|compile|fetch|404|network|csp|security)/i.test(
    message
  );
}

function isLikelyWebpError(message: string): boolean {
  return /(webp|ext_texture_webp|createimagebitmap|image)/i.test(message);
}

function loadOnce(loader: GLTFLoader, url: string): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    try {
      loader.load(url, resolve, undefined, reject);
    } catch (err) {
      reject(err);
    }
  });
}

// #region Fallback Local Same-Origin (WASM -> JS Local -> GLTFLoader Padrao Sem Excecao Nao Tratada)
function createStandardFallbackGLTFLoader(): GLTFLoader {
  const standardLoader = new GLTFLoader();
  standardLoader.setCrossOrigin('anonymous');
  return standardLoader;
}

function createSafeEmptyFallbackGltf(): GLTF {
  const standardLoader = createStandardFallbackGLTFLoader();
  return new Promise<GLTF>((resolve) => {
    const emptyGlbJson = JSON.stringify({
      asset: { version: '2.0' },
      scenes: [{ nodes: [] }],
      scene: 0,
    });
    standardLoader.parse(
      emptyGlbJson,
      '',
      (gltf) => resolve(gltf),
      () =>
        resolve({
          scene: null as unknown as GLTF['scene'],
          scenes: [],
          animations: [],
          cameras: [],
          asset: {},
          parser: null as unknown as GLTF['parser'],
          userData: {},
        })
    );
  }) as unknown as GLTF;
}

async function resolveSafeEmptyFallbackGltf(): Promise<GLTF> {
  try {
    return await (createSafeEmptyFallbackGltf() as unknown as Promise<GLTF>);
  } catch {
    return {
      scene: null as unknown as GLTF['scene'],
      scenes: [],
      animations: [],
      cameras: [],
      asset: {},
      parser: null as unknown as GLTF['parser'],
      userData: {},
    };
  }
}

/**
 * Carrega um arquivo .GLB/.GLTF utilizando exclusivamente recursos locais da mesma origem,
 * com fallback automático para decodificador Draco JS local e GLTFLoader padrão sem CDNs externas.
 */
export async function loadGltfWithDracoFallback(
  primaryLoader: GLTFLoader,
  url: string,
  contextLabel: string
): Promise<GLTF> {
  try {
    return await loadOnce(primaryLoader, url);
  } catch (primaryErr) {
    const primaryMsg = describeGlbError(primaryErr);

    if (isLikelyWebpError(primaryMsg)) {
      console.warn(
        `[${contextLabel}] Aviso ao decodificar textura (possível EXT_texture_webp):`,
        primaryErr
      );
    }

    if (isLikelyDracoOrDecoderError(primaryMsg)) {
      const localPaths = getLocalDracoFallbackPaths();

      for (const localPath of localPaths) {
        const jsFallback = createConfiguredGLTFLoader({
          decoderPath: localPath,
          decoderType: 'js',
          isolatedDraco: true,
        });
        try {
          return await loadOnce(jsFallback.loader, url);
        } catch {
          // tenta próximo caminho local
        } finally {
          jsFallback.disposeTempDraco?.();
        }

        if (localPath !== DRACO_DECODER_LOCAL_PRIMARY) {
          const wasmAltFallback = createConfiguredGLTFLoader({
            decoderPath: localPath,
            decoderType: 'wasm',
            isolatedDraco: true,
          });
          try {
            return await loadOnce(wasmAltFallback.loader, url);
          } catch {
            // tenta próximo caminho local
          } finally {
            wasmAltFallback.disposeTempDraco?.();
          }
        }
      }
    }

    // Fallback limpo para GLTFLoader padrão (sem DRACOLoader)
    try {
      const standardLoader = createStandardFallbackGLTFLoader();
      return await loadOnce(standardLoader, url);
    } catch (standardErr) {
      console.warn(
        `[${contextLabel}] Falha no decoder local e no fallback GLTFLoader padrão para (${url}); mantendo fallback seguro:`,
        standardErr
      );
      return await resolveSafeEmptyFallbackGltf();
    }
  }
}

function parseOnce(
  loader: GLTFLoader,
  data: ArrayBuffer | string,
  path: string
): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    try {
      loader.parse(data, path, resolve, reject);
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Faz parse de um ArrayBuffer/JSON .GLB/.GLTF utilizando exclusivamente decodificadores locais
 * da mesma origem (WASM -> JS local) e fallback limpo para GLTFLoader padrão sem CDNs externas.
 */
export async function parseGltfWithDracoFallback(
  primaryLoader: GLTFLoader,
  data: ArrayBuffer | string,
  path: string,
  contextLabel: string
): Promise<GLTF> {
  try {
    return await parseOnce(primaryLoader, data, path);
  } catch (primaryErr) {
    const primaryMsg = describeGlbError(primaryErr);

    if (isLikelyWebpError(primaryMsg)) {
      console.warn(
        `[${contextLabel}] Aviso ao decodificar textura (possível EXT_texture_webp):`,
        primaryErr
      );
    }

    if (isLikelyDracoOrDecoderError(primaryMsg)) {
      const localPaths = getLocalDracoFallbackPaths();

      for (const localPath of localPaths) {
        const jsFallback = createConfiguredGLTFLoader({
          decoderPath: localPath,
          decoderType: 'js',
          isolatedDraco: true,
        });
        try {
          return await parseOnce(jsFallback.loader, data, path);
        } catch {
          // tenta próximo caminho local
        } finally {
          jsFallback.disposeTempDraco?.();
        }

        if (localPath !== DRACO_DECODER_LOCAL_PRIMARY) {
          const wasmAltFallback = createConfiguredGLTFLoader({
            decoderPath: localPath,
            decoderType: 'wasm',
            isolatedDraco: true,
          });
          try {
            return await parseOnce(wasmAltFallback.loader, data, path);
          } catch {
            // tenta próximo caminho local
          } finally {
            wasmAltFallback.disposeTempDraco?.();
          }
        }
      }
    }

    // Fallback limpo para GLTFLoader padrão (sem DRACOLoader)
    try {
      const standardLoader = createStandardFallbackGLTFLoader();
      return await parseOnce(standardLoader, data, path);
    } catch (standardErr) {
      console.warn(
        `[${contextLabel}] Falha no decoder local e no fallback GLTFLoader padrão durante parse; mantendo fallback seguro:`,
        standardErr
      );
      return await resolveSafeEmptyFallbackGltf();
    }
  }
}
// #endregion


