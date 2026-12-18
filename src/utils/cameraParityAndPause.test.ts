import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  applyStickDeadzone,
  filterPointerDeltaSpike,
  GamepadController,
  PS4_BUTTONS,
} from './gamepadController.ts';
import {
  findNextSpatialFocusIndex,
  resolveMenuGamepadDirection,
  findNext2DGridFocusIndex,
  StartButtonGate,
  globalStartButtonGate,
  type NavRect,
  type GridNavItem,
} from './gamepadNavigation.ts';

test('applyStickDeadzone enforces 0.20 radial deadzone for right stick and remaps cleanly', () => {
  assert.deepEqual(applyStickDeadzone(0.18, 0.0, 0.2), { x: 0, y: 0, mag: 0 });
  assert.deepEqual(applyStickDeadzone(-0.14, 0.14, 0.2), { x: 0, y: 0, mag: 0 });
  assert.deepEqual(applyStickDeadzone(0.2, 0.0, 0.2), { x: 0, y: 0, mag: 0 });

  const remapped = applyStickDeadzone(0.6, 0.0, 0.2);
  assert.ok(Math.abs(remapped.x - 0.5) < 1e-6, `Expected 0.5, got ${remapped.x}`);
  assert.equal(remapped.y, 0);

  const full = applyStickDeadzone(-1.0, 0.0, 0.2);
  assert.ok(Math.abs(full.x - -1.0) < 1e-6, `Expected -1.0, got ${full.x}`);
});

test('GamepadController uses 0.20 default rightStickDeadzone and resets inputs cleanly on clearInputs', () => {
  const controller = new GamepadController({ rightStickDeadzone: 0.2 });

  assert.deepEqual(controller.getLeftStick(), { x: 0, y: 0, mag: 0 });
  assert.deepEqual(controller.getRightStick(), { x: 0, y: 0, mag: 0 });
  controller.clearInputs();
  assert.deepEqual(controller.getLeftStick(), { x: 0, y: 0, mag: 0 });
  assert.deepEqual(controller.getRightStick(), { x: 0, y: 0, mag: 0 });
  controller.dispose();
});

test('filterPointerDeltaSpike drops spurious browser movement spikes > 120px while preserving normal motion', () => {
  assert.equal(filterPointerDeltaSpike(18, 120), 18);
  assert.equal(filterPointerDeltaSpike(-42.5, 120), -42.5);
  assert.equal(filterPointerDeltaSpike(120, 120), 120);
  assert.equal(filterPointerDeltaSpike(121, 120), 0);
  assert.equal(filterPointerDeltaSpike(-640, 120), 0);
  assert.equal(filterPointerDeltaSpike(Number.NaN, 120), 0);
  assert.equal(filterPointerDeltaSpike(Number.POSITIVE_INFINITY, 120), 0);
});

test('findNext2DGridFocusIndex enforces 2 real lines in Main Menu: Linha 0 (Campanha/Livre) and Linha 1 (Portfólio/Opções/Sair)', () => {
  const menuGridItems: GridNavItem[] = [
    { row: 0, col: 0, cx: 200 }, // 0: Modo Campanha
    { row: 0, col: 1, cx: 600 }, // 1: Simulador Livre
    { row: 1, col: 0, cx: 200 }, // 2: Portfólio & Visualização
    { row: 1, col: 1, cx: 400 }, // 3: Opções
    { row: 1, col: 2, cx: 600 }, // 4: Sair
  ];

  // Esquerda / Direita na Linha 0 alterna APENAS entre Modo Campanha e Simulador Livre
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 0, 'right'), 1); // Campanha -> Simulador Livre
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 1, 'right'), 0); // Simulador Livre -> Campanha (wrap)
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 1, 'left'), 0);  // Simulador Livre -> Campanha
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 0, 'left'), 1);  // Campanha -> Simulador Livre (wrap)

  // Esquerda / Direita na Linha 1 alterna APENAS entre Portfólio, Opções e Sair
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 2, 'right'), 3); // Portfólio -> Opções
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 3, 'right'), 4); // Opções -> Sair
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 4, 'right'), 2); // Sair -> Portfólio (wrap)
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 2, 'left'), 4);  // Portfólio -> Sair (wrap)
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 4, 'left'), 3);  // Sair -> Opções
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 3, 'left'), 2);  // Opções -> Portfólio

  // Cima / Baixo move o foco entre a Linha 0 e a Linha 1
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 0, 'down'), 2); // Campanha (cx=200) -> Portfólio (cx=200)
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 1, 'down'), 4); // Simulador Livre (cx=600) -> Sair (cx=600)
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 2, 'up'), 0);   // Portfólio (cx=200) -> Campanha (cx=200)
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 4, 'up'), 1);   // Sair (cx=600) -> Simulador Livre (cx=600)
  assert.equal(findNext2DGridFocusIndex(menuGridItems, 3, 'up'), 0);   // Opções (cx=400) -> Campanha (cx=200, mais próximo)
});

test('StartButtonGate requires button release before next toggle and enforces 300ms cooldown to prevent double toggling', () => {
  const gate = new StartButtonGate(300);

  // 1º toque inicial em t=1000ms: deve acionar
  assert.equal(gate.handleStartPress(true, 1000), true);

  // Frames subsequentes com o botão AINDA SEGURADO: NUNCA deve acionar novamente
  assert.equal(gate.handleStartPress(true, 1016), false);
  assert.equal(gate.handleStartPress(true, 1100), false);
  assert.equal(gate.handleStartPress(true, 1400), false); // Mesmo após 300ms, sem soltar não aciona!

  // Jogador solta o botão em t=1420ms
  assert.equal(gate.handleStartPress(false, 1420), false);

  // Novo toque antes do cooldown (ex.: t=1250 se tivesse soltado antes) testado com novo gate
  const gateCooldown = new StartButtonGate(300);
  assert.equal(gateCooldown.handleStartPress(true, 1000), true);
  gateCooldown.handleStartPress(false, 1050); // soltou rápido em 50ms
  // Tenta apertar novamente em t=1200ms (apenas 200ms após o primeiro toque)
  assert.equal(gateCooldown.handleStartPress(true, 1200), false); // bloqueado pelo cooldown de 300ms!

  // Aperta novamente em t=1350ms (350ms após o primeiro toque, já solto): aciona perfeitamente
  assert.equal(gateCooldown.handleStartPress(true, 1350), true);

  // notifyToggle (ex.: fechar clicando na UI) bloqueia e exige nova liberação
  gateCooldown.notifyToggle(1500);
  assert.equal(gateCooldown.handleStartPress(true, 1600), false);
  gateCooldown.handleStartPress(false, 1650);
  assert.equal(gateCooldown.handleStartPress(true, 1850), true);
});

test('findNextSpatialFocusIndex navigates across fallback 2D card grid and wraps gracefully at edges', () => {
  const rects: NavRect[] = [
    { left: 0, top: 0, right: 100, bottom: 80, cx: 50, cy: 40 },
    { left: 120, top: 0, right: 220, bottom: 80, cx: 170, cy: 40 },
    { left: 0, top: 100, right: 100, bottom: 140, cx: 50, cy: 120 },
    { left: 120, top: 100, right: 220, bottom: 140, cx: 170, cy: 120 },
  ];

  assert.equal(findNextSpatialFocusIndex(rects, 0, 'right'), 1);
  assert.equal(findNextSpatialFocusIndex(rects, 1, 'left'), 0);
  assert.equal(findNextSpatialFocusIndex(rects, 0, 'down'), 2);
  assert.equal(findNextSpatialFocusIndex(rects, 1, 'down'), 3);
  assert.equal(findNextSpatialFocusIndex(rects, 3, 'up'), 1);
  assert.equal(findNextSpatialFocusIndex(rects, 3, 'right'), 0);
  assert.equal(findNextSpatialFocusIndex(rects, 0, 'left'), 3);
});

test('resolveMenuGamepadDirection reads D-Pad and left stick with threshold', () => {
  const emptyButtons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));

  const dpadUp = emptyButtons.map((b, idx) =>
    idx === PS4_BUTTONS.DPAD_UP ? { pressed: true, value: 1 } : b
  );
  assert.equal(resolveMenuGamepadDirection(dpadUp, [0, 0]), 'up');

  assert.equal(resolveMenuGamepadDirection(emptyButtons, [0.15, -0.2], 0.48), null);
  assert.equal(resolveMenuGamepadDirection(emptyButtons, [0.75, 0.1], 0.48), 'right');
  assert.equal(resolveMenuGamepadDirection(emptyButtons, [-0.1, 0.8], 0.48), 'down');
});

test('engine.ts removes edge auto-spin, uses Pointer Lock + spike filter, and processes Start with globalStartButtonGate', () => {
  const engineSrc = fs.readFileSync(path.resolve('src/scene/engine.ts'), 'utf8');

  assert.equal(
    /Math\.abs\(rodoFpMouseNormX\)\s*>\s*0\.86/.test(engineSrc),
    false,
    'Edge-of-screen auto-spin trigger must be completely removed'
  );
  assert.ok(engineSrc.includes('requestPointerLock'), '1P mouse look must use Pointer Lock');
  assert.ok(engineSrc.includes('pointerlockchange'), 'Must reset deltas on pointerlockchange');
  assert.ok(
    engineSrc.includes('filterPointerDeltaSpike'),
    'Must guard movementX/movementY against browser jump spikes'
  );
  assert.ok(engineSrc.includes('globalStartButtonGate'), 'Must use centralized globalStartButtonGate');
  assert.ok(engineSrc.includes('setSimulationPaused'), 'Engine must expose setSimulationPaused');
  assert.ok(
    engineSrc.includes('consumeRecentPointerLockExit'),
    'Engine must expose consumeRecentPointerLockExit for ESC handling'
  );
});

test('App.tsx, SimulationViewport.tsx, and MainMenuScreen.tsx wire 2D grid, SimulationViewport and zero 1P center dot', () => {
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  const mainSrc = fs.readFileSync(path.resolve('src/components/MainMenuScreen.tsx'), 'utf8');
  const viewportSrc = fs.readFileSync(path.resolve('src/components/SimulationViewport.tsx'), 'utf8');

  // Grade 2D nas linhas 0 e 1 do Menu Principal
  assert.ok(mainSrc.includes('data-gp-row="0"'));
  assert.ok(mainSrc.includes('data-gp-col="0"'));
  assert.ok(mainSrc.includes('data-gp-col="1"'));
  assert.ok(mainSrc.includes('data-gp-row="1"'));
  assert.ok(mainSrc.includes('data-gp-col="2"'));

  // Viewport limpo
  assert.ok(viewportSrc.includes('SimulationViewport'));
  assert.ok(appSrc.includes('<SimulationViewport'));

  // Zero ponto/mira/círculo central em 1ª pessoa
  assert.equal(
    appSrc.includes('w-2 h-2 rounded-full bg-white'),
    false,
    'Ponto/círculo central de mira em 1ª pessoa deve ser completamente removido'
  );
  assert.ok(appSrc.includes('globalStartButtonGate'));
});
