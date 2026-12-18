import type { PortfolioPhotoPreset } from '../types';

export const PORTFOLIO_PHOTO_PRESETS: PortfolioPhotoPreset[] = [
  {
    id: 'sala-estar-moderna',
    label: 'Sala de Estar Moderna',
    roomType: 'living-room',
    beforeImageUrl: '/portfolio/sala_luxuosa.webp',
    maskedForegroundUrl: '/portfolio/sala_luxuosa.webp',
    contactShadowUrl: '/portfolio/sala-estar-shadow.webp',
    cameraFov: 46,
    floorPitchDeg: -14,
    floorY: -1.18,
    floorWidth: 6.4,
    floorDepth: 5.2,
    textureRepeat: [2.4, 2.0],
    envIntensity: 1.35,
  },
  {
    id: 'cozinha-integrada',
    label: 'Cozinha Integrada',
    roomType: 'kitchen',
    beforeImageUrl: '/portfolio/cozinha-integrada-base.webp',
    maskedForegroundUrl: '/portfolio/cozinha-integrada-mask.webp',
    contactShadowUrl: '/portfolio/cozinha-integrada-shadow.webp',
    cameraFov: 48,
    floorPitchDeg: -16,
    floorY: -1.24,
    floorWidth: 5.8,
    floorDepth: 4.8,
    textureRepeat: [2.2, 1.8],
    envIntensity: 1.4,
  },
  {
    id: 'area-gourmet',
    label: 'Área Gourmet',
    roomType: 'gourmet-area',
    beforeImageUrl: '/portfolio/area-gourmet-base.webp',
    maskedForegroundUrl: '/portfolio/area-gourmet-mask.webp',
    contactShadowUrl: '/portfolio/area-gourmet-shadow.webp',
    cameraFov: 50,
    floorPitchDeg: -15,
    floorY: -1.22,
    floorWidth: 6.8,
    floorDepth: 5.6,
    textureRepeat: [2.6, 2.2],
    envIntensity: 1.45,
  },
];

export function getPortfolioPhotoPresetById(id: string): PortfolioPhotoPreset {
  return (
    PORTFOLIO_PHOTO_PRESETS.find((preset) => preset.id === id) ??
    PORTFOLIO_PHOTO_PRESETS[0]
  );
}
