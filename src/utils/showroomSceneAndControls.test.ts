import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const readSource = (relPath: string) =>
  fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');

test('1. Novo Showroom 3D (Portfólio) usa Sala Ampliada & Cozinha Americana limpa, sem bagunça de obra', () => {
  const showroomSrc = readSource('src/scene/portfolioShowroom.ts');
  const menuShowcaseSrc = readSource('src/scene/menuShowcase.ts');

  assert.match(showroomSrc, /portfolio_modern_showroom/);
  assert.match(showroomSrc, /showroom_american_kitchen/);
  assert.match(showroomSrc, /showroom_panoramic_window/);
  assert.match(showroomSrc, /showroom_perimeter_decor/);
  assert.match(showroomSrc, /buildShowroomEnvMap/);
  assert.match(showroomSrc, /clearcoat:\s*1\.0/);
  assert.match(showroomSrc, /setNightMode:\s*applyLightingMode/);

  // Zero equipamentos de oficina/bagunça de obra no Showroom do Portfólio
  assert.doesNotMatch(showroomSrc, /createPressureWasher3D|orangeShopBucket|jetFanMesh/);

  // Menu Inicial preservado isoladamente em menuStageGroup e Portfólio isolado em portfolioStage
  assert.match(menuShowcaseSrc, /menuStageGroup\.visible = mode === 'menu'/);
  assert.match(menuShowcaseSrc, /portfolioStage\.group\.visible = mode === 'portfolio'/);
  assert.match(menuShowcaseSrc, /setPortfolioNightMode/);
});

test('2. Clima (Chuvoso, Neve, Ventando) removido dos menus e lógica 3D, restando apenas Iluminação Dia / Noite', () => {
  const portfolioBarSrc = readSource('src/components/PortfolioShowcaseBar.tsx');
  const draggableMenuSrc = readSource('src/components/DraggableMenu.tsx');
  const headerNavSrc = readSource('src/components/HeaderNav.tsx');
  const campaignSidebarSrc = readSource('src/components/CampaignSidebar.tsx');
  const roomSrc = readSource('src/scene/room.ts');

  for (const src of [portfolioBarSrc, draggableMenuSrc, headerNavSrc, campaignSidebarSrc]) {
    assert.doesNotMatch(src, /weather-btn-/);
    assert.doesNotMatch(src, /WEATHER_LIST/);
    assert.doesNotMatch(src, /Clima Dinâmico|Clima &amp; Iluminação/);
  }

  // Controles limpos de Iluminação Dia / Noite presentes no Showroom e nos modos de Trabalho
  assert.match(portfolioBarSrc, /showroom-lighting-day-btn/);
  assert.match(portfolioBarSrc, /showroom-lighting-night-btn/);
  assert.match(draggableMenuSrc, /lighting-day-btn/);
  assert.match(draggableMenuSrc, /lighting-night-btn/);
  assert.match(headerNavSrc, /lighting-day-btn/);
  assert.match(headerNavSrc, /lighting-night-btn/);
  assert.match(campaignSidebarSrc, /campaign-lighting-day-btn/);
  assert.match(campaignSidebarSrc, /campaign-lighting-night-btn/);

  // 3D room mantém rainPoints e snowPoints desativados permanentemente
  assert.match(roomSrc, /rainPoints\.visible = false;\s*snowPoints\.visible = false;/);
});

test('3. Função da Porta removida completamente (sem botões na UI, sem hitbox e sem marcador de interação 3D)', () => {
  const draggableMenuSrc = readSource('src/components/DraggableMenu.tsx');
  const headerNavSrc = readSource('src/components/HeaderNav.tsx');
  const roomSrc = readSource('src/scene/room.ts');
  const engineSrc = readSource('src/scene/engine.ts');

  for (const src of [draggableMenuSrc, headerNavSrc]) {
    assert.doesNotMatch(src, /Abrir Porta|Fechar Porta|DoorOpen|DoorClosed|onToggleDoor/);
  }

  // Porta travada fechada e sem hitbox no motor 3D
  assert.match(roomSrc, /isDoorOpen:\s*false,\s*doorOpen01:\s*0/);
  assert.match(roomSrc, /doorHitbox:\s*null/);
  assert.doesNotMatch(engineSrc, /id:\s*'arch_door'/);
  assert.doesNotMatch(engineSrc, /targets\.push\(archState\.doorHitbox\)/);
});

test('4. Barra de câmeras e modo 50/50 Antes & Depois preservados no Showroom', () => {
  const portfolioBarSrc = readSource('src/components/PortfolioShowcaseBar.tsx');
  const engineSrc = readSource('src/scene/engine.ts');

  assert.match(portfolioBarSrc, /Visão Geral/);
  assert.match(portfolioBarSrc, /Brilho Rasante/);
  assert.match(portfolioBarSrc, /Detalhe Veios/);
  assert.match(portfolioBarSrc, /Corte Diagonal/);
  assert.match(portfolioBarSrc, /50\/50 Antes & Depois/);
  assert.match(portfolioBarSrc, /100% Piso Antigo/);
  assert.doesNotMatch(portfolioBarSrc, /100% Oficina/);

  assert.match(engineSrc, /setPortfolioCameraPreset/);
  assert.match(engineSrc, /setPortfolioNightMode/);
});

test('5. Showroom 3D (showroomScene/showroomCamera/showroomControls) totalmente isolado do ambiente de Trabalho e da Sala Ampliada 5.8m', () => {
  const engineSrc = readSource('src/scene/engine.ts');
  const roomSrc = readSource('src/scene/room.ts');

  assert.match(engineSrc, /const showroomScene = new THREE\.Scene\(\)/);
  assert.match(engineSrc, /const showroomCamera = new THREE\.PerspectiveCamera\(/);
  assert.match(engineSrc, /const showroomControls = new OrbitControls\(showroomCamera,\s*renderer\.domElement\)/);
  assert.match(engineSrc, /showroomScene\.add\(menuShowcase\.group\)/);
  assert.doesNotMatch(engineSrc, /scene\.add\(menuShowcase\.group\)/);
  assert.match(engineSrc, /renderer\.render\(showroomScene,\s*showroomCamera\)/);
  assert.match(engineSrc, /smoothMoveShowroomCamera\(/);

  // Sala Ampliada nos modos de Trabalho mantém pé-direito completo de 5.8m e paredes fechadas até o teto
  assert.match(roomSrc, /const livingW = 20\.0;\s*const livingH = 5\.8;\s*const livingD = 15\.0;/);
  assert.match(roomSrc, /livingBackWall\.position\.set\(0,\s*livingH \/ 2,\s*-livingD \/ 2\)/);
  assert.match(roomSrc, /ceilingMain\.position\.set\(0,\s*livingH \+ 0\.11,\s*0\)/);
});
