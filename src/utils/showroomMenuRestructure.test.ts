import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PRICE_PER_M2_MAP,
  SHOWROOM_BRANDING,
  WALL_PRICE_PER_M2_MAP,
  calculateShowroomTechnicalBudget,
} from './pricing.ts';

test('SHOWROOM_BRANDING defines PAULAO EPOXI 3D identity and industrial blue / gold accents', () => {
  assert.equal(SHOWROOM_BRANDING.fullTitle, 'PAULAO EPOXI 3D');
  assert.equal(SHOWROOM_BRANDING.showroomSubtitle, 'SHOWROOM & VISUALIZADOR INTERATIVO');
  assert.equal(SHOWROOM_BRANDING.campaignTitle, 'ORDEM DE SERVIÇO / CRONOGRAMA');
  assert.equal(SHOWROOM_BRANDING.accentBlueHex, '#00A2FF');
  assert.equal(SHOWROOM_BRANDING.accentGoldHex, '#D4AF37');
});

test('calculateShowroomTechnicalBudget computes kg resin breakdown and updates live for floor & wall selections at 45 m²', () => {
  const baseCalacattaPaint = calculateShowroomTechnicalBudget(45, 'calacatta', 'paint');
  assert.equal(baseCalacattaPaint.floorAreaM2, 45);
  assert.ok(baseCalacattaPaint.primerKg > 0, 'Primer kg must be positive');
  assert.ok(baseCalacattaPaint.baseResinKg > baseCalacattaPaint.primerKg, 'Base resin kg must exceed primer');
  assert.ok(baseCalacattaPaint.topcoatKg > 0, 'Topcoat kg must be positive');
  assert.equal(
    baseCalacattaPaint.totalResinKg,
    Math.round(
      (baseCalacattaPaint.primerKg +
        baseCalacattaPaint.baseResinKg +
        baseCalacattaPaint.topcoatKg) *
        10
    ) / 10
  );
  assert.equal(
    baseCalacattaPaint.totalCostBRL,
    baseCalacattaPaint.materialsCostBRL + baseCalacattaPaint.laborCostBRL
  );

  // Switching floor from Calacatta Ouro to Kintsugi Gold increases total live
  const kintsugiPaint = calculateShowroomTechnicalBudget(45, 'kintsugi', 'paint');
  assert.ok(kintsugiPaint.totalCostBRL > baseCalacattaPaint.totalCostBRL);

  // Switching wall from Pintura Off-White to Ripado Imbuia increases total live
  const calacattaImbuia = calculateShowroomTechnicalBudget(45, 'calacatta', 'wood-slats-imbuia');
  assert.ok(calacattaImbuia.totalCostBRL > baseCalacattaPaint.totalCostBRL);
  assert.ok(calacattaImbuia.wallMaterialCostBRL > baseCalacattaPaint.wallMaterialCostBRL);

  // Carrara and all requested wall styles exist in pricing maps
  assert.ok(PRICE_PER_M2_MAP.carrara > 0);
  for (const wallId of [
    'wallpaper-3d-geo',
    'wallpaper-3d-waves',
    'wallpaper-3d-modern',
    'wood-slats',
    'wood-slats-imbuia',
    'wood-slats-marupa',
    'cement',
    'architectural-concrete',
    'paint',
    'paint-ice',
    'paint-urban-gray',
  ]) {
    assert.ok(WALL_PRICE_PER_M2_MAP[wallId] > 0, `Missing wall price for ${wallId}`);
  }
});

test('all UI panels remove legacy colorful PORCELANATO header and enforce Showroom vs Campaign separation', () => {
  const portfolioSrc = fs.readFileSync(
    path.resolve('src/components/PortfolioShowcaseBar.tsx'),
    'utf8'
  );
  const campaignSrc = fs.readFileSync(
    path.resolve('src/components/CampaignSidebar.tsx'),
    'utf8'
  );
  const draggableSrc = fs.readFileSync(
    path.resolve('src/components/DraggableMenu.tsx'),
    'utf8'
  );
  const headerNavSrc = fs.readFileSync(
    path.resolve('src/components/HeaderNav.tsx'),
    'utf8'
  );

  // Zero colorful elemental POR-CE / LA-NA / TO titles left in UI panels
  for (const [name, src] of [
    ['PortfolioShowcaseBar', portfolioSrc],
    ['CampaignSidebar', campaignSrc],
    ['DraggableMenu', draggableSrc],
    ['HeaderNav', headerNavSrc],
  ]) {
    assert.doesNotMatch(src, /element-fire/, `${name} still contains legacy element-fire header`);
    assert.doesNotMatch(src, /POR-CE|PORCE<\/span>/, `${name} still contains legacy PORCELANATO split title`);
    assert.match(src, /Ambiente Atual:/, `${name} must display Ambiente Atual identification`);
  }

  // Showroom Configurator has all 3 main tabs and all 4 floor + 4 wall categories
  assert.match(portfolioSrc, /showroom-tab-floor/);
  assert.match(portfolioSrc, /showroom-tab-wall/);
  assert.match(portfolioSrc, /showroom-tab-budget/);
  assert.match(portfolioSrc, /Consumo Estimado de Resina Epóxi/);
  assert.match(portfolioSrc, /Custo Estimado de Materiais/);
  assert.match(portfolioSrc, /Custo Estimado de Mão de Obra/);
  assert.match(portfolioSrc, /Valor Total Estimado/);

  assert.match(draggableSrc, /Marmorizados Nobres/);
  assert.match(draggableSrc, /Monocromáticos & Metalizados/);
  assert.match(draggableSrc, /Efeitos Especiais & 3D/);
  assert.match(draggableSrc, /Granitados & Terrazzo/);
  assert.match(draggableSrc, /Papel de Parede 3D/);
  assert.match(draggableSrc, /Painel Ripado de Madeira/);
  assert.match(draggableSrc, /Cimento Queimado \/ Concreto Arquitetônico/);
  assert.match(draggableSrc, /Pintura Acetinada/);
  assert.match(draggableSrc, /Carrara/);
  assert.match(draggableSrc, /Ripado Freijó/);
  assert.match(draggableSrc, /Ripado Imbuia/);
  assert.match(draggableSrc, /Ripado Marupá/);

  // Campaign Sidebar is "ORDEM DE SERVIÇO / CRONOGRAMA" with locked finish and 5-step checklist
  assert.match(campaignSrc, /campaign-locked-finish-card/);
  assert.match(campaignSrc, /campaign-stage-checklist/);
  assert.match(campaignSrc, /Preparação/);
  assert.match(campaignSrc, /Lixamento/);
  assert.match(campaignSrc, /Mistura/);
  assert.match(campaignSrc, /Aplicação/);
  assert.match(campaignSrc, /Cura/);
  assert.doesNotMatch(
    campaignSrc,
    /campaign-finish-\$\{finish\.id\}/,
    'CampaignSidebar must not expose free color catalog picker'
  );
});
