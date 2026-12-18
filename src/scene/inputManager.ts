/**
 * UnifiedInputManager — Módulo Unificado de Entrada Zero-GC
 * 
 * Disciplina Zero-GC para 60fps estáveis em mobile e desktop:
 * - ZERO alocações (`new`, literais de objetos `{}`, arrays `[]`, closures) dentro
 *   do loop de frame (`update`, `pollGamepad`, `clearFrameEdges`).
 * - Estado mutável único e pré-alocado (`UnifiedInputState`), reutilizado a cada frame.
 * - Suporta simultaneamente:
 *   1. PC: Teclado + Mouse com Pointer Lock e filtragem de saltos.
 *   2. PlayStation Gamepad: DualShock 4 / DualSense / Padrão via Web Gamepad API.
 *   3. Mobile Touch: Camada touch direta (joystick virtual, arraste de câmera, botões e hotbar).
 * - Lógica edge-triggered precisa para toques rápidos (< 0.4s / < 0.2s) vs. segurar contínuo.
 * - Remapeamento PC salvo em `localStorage` preservado de forma pré-alocada sem GC.
 * - Travas estritas da Bancada 2:1 e bloqueios de Caixa (□ e D-Pad ▲) mantidos intactos.
 */

export type ActiveInputDevice = 'pc' | 'ps4' | 'touch';

export interface UnifiedInputState {
  // Movimento e Câmera
  moveX: number; // -1..1 (lateral / strafe)
  moveZ: number; // -1..1 (frente / trás: -1 frente, +1 trás)
  lookYawDelta: number; // delta horizontal da câmera (radianos ou px)
  lookPitchDelta: number; // delta vertical da câmera (radianos ou px)
  sprintHeld: boolean; // Corrida (Shift / L3 / touch sprint)
  strafeHeld: boolean; // Modo Strafe travado (Alt / R segurado / R1 segurado)
  toggleCameraViewPressed: boolean; // Alternar 1ª/3ª pessoa (KeyV no PC / R3 no PS4 / Touch)

  // Ações Unificadas (Borda Edge-Triggered e Contínuo)
  interactPressed: boolean; // Interagir (KeyE no PC / Cruz ✕ no PS4 / Touch)
  useHeld: boolean; // Usar ferramenta mantido (Clique Esq. ou Espaço / Gatilho R2 / Touch)
  useAnalog: number; // Valor analógico contínuo 0..1 (Gatilho R2 do PS4 ou 0/1 digital)
  usePressed: boolean; // Pulso edge-triggered de acionar ferramenta (Clique Esq / Space / R2 / Touch)
  stowTapPressed: boolean; // Toque rápido < 0.4s (KeyQ no PC / Círculo ○ no PS4 / Touch)
  dropOrExitHoldPressed: boolean; // Segurar >= 0.4s em Q ou toque Esc no PC / segurar >= 0.4s em Círculo ○
  dropOrHolsterPressed: boolean; // Soltar / Desengatar Equipamento (KeyF, KeyG, KeyQ / Círculo ○ / Touch)
  toggleSpikedShoesPressed: boolean; // Calçar/Tirar Sapato Prego (KeyC no PC / D-Pad ▼ no PS4 / Touch)
  pauseMenuPressed: boolean; // Pausa / Menu da Obra (Escape no PC / Options no PS4 / Touch)
  carryTogglePressed: boolean; // Alternar transporte pesado (R toque < 0.2s / R1 toque < 0.2s / Touch)
  pressureCyclePressed: boolean; // Regular pressão/leque Vapo (F no PC)

  // Hotbar e Modais
  hotbarSelectIndex: number; // Seleção direta de slot (-1 se inativo, 0..4 para slots 1..5)
  hotbarCycleDelta: -1 | 0 | 1; // Ciclar hotbar (-1 esquerda, +1 direita via D-Pad ◄/►)
  toggleToolboxPressed: boolean; // Abrir/Fechar Maleta de Ferramentas (KeyI no PC / △ Triângulo no PS4)
  togglePhonePressed: boolean; // Abrir/Fechar Celular (Tab no PC)

  // Fonte Ativa
  activeDevice: ActiveInputDevice;
}

export interface UnifiedInputManagerOptions {
  domElement?: HTMLElement | null;
  deadzoneLeft?: number;
  deadzoneRight?: number;
  deadzoneTrigger?: number;
  gamepadOrbitYawSpeed?: number;
  gamepadOrbitPitchSpeed?: number;
  onDeviceChange?: (device: ActiveInputDevice) => void;
  onGamepadConnectionChange?: (connected: boolean, id?: string, isPS4?: boolean) => void;
}

// Botões padrão do Gamepad DualShock 4 / DualSense
export const PS4_BUTTON_INDEX = {
  CROSS: 0,
  CIRCLE: 1,
  SQUARE: 2,
  TRIANGLE: 3,
  L1: 4,
  R1: 5,
  L2: 6,
  R2: 7,
  SHARE: 8,
  OPTIONS: 9,
  L3: 10,
  R3: 11,
  DPAD_UP: 12,
  DPAD_DOWN: 13,
  DPAD_LEFT: 14,
  DPAD_RIGHT: 15,
  PS: 16,
  TOUCHPAD: 17,
} as const;

export class UnifiedInputManager {
  // Limiares de tempo para toque rápido vs. segurar
  public static readonly STOW_HOLD_THRESHOLD_SEC = 0.4;
  public static readonly R1_HOLD_THRESHOLD_SEC = 0.2;

  // Estado mutável pré-alocado e exposto
  public readonly state: UnifiedInputState = {
    moveX: 0,
    moveZ: 0,
    lookYawDelta: 0,
    lookPitchDelta: 0,
    sprintHeld: false,
    strafeHeld: false,
    toggleCameraViewPressed: false,
    interactPressed: false,
    useHeld: false,
    useAnalog: 0,
    usePressed: false,
    stowTapPressed: false,
    dropOrExitHoldPressed: false,
    dropOrHolsterPressed: false,
    toggleSpikedShoesPressed: false,
    pauseMenuPressed: false,
    carryTogglePressed: false,
    pressureCyclePressed: false,
    hotbarSelectIndex: -1,
    hotbarCycleDelta: 0,
    toggleToolboxPressed: false,
    togglePhonePressed: false,
    activeDevice: 'pc',
  };

  // Configurações
  private targetDomElement: HTMLElement | null = null;
  private deadzoneLeft: number = 0.15;
  private deadzoneRight: number = 0.20;
  private deadzoneTrigger: number = 0.05;
  private gamepadOrbitYawSpeed: number = 2.25;
  private gamepadOrbitPitchSpeed: number = 1.55;
  private onDeviceChangeCallback?: (device: ActiveInputDevice) => void;
  private onGamepadConnectionChangeCallback?: (connected: boolean, id?: string, isPS4?: boolean) => void;

  // Timers internos de Segurar (Edge-Triggered)
  private stowHoldSec: number = 0;
  private stowIsHolding: boolean = false;
  private stowDropDispatched: boolean = false;

  private r1HoldSec: number = 0;
  private r1IsHolding: boolean = false;
  private r1StrafeActive: boolean = false;

  // Estado de Uso Anterior para detecção de borda (Zero-GC)
  private prevUseHeld: boolean = false;

  // Configuração de Remapeamento de Teclas do PC salva em localStorage (Strings pré-alocadas)
  private keyBindInteract: string = 'KeyE';
  private keyBindUse: string = 'KeyX';
  private keyBindUseSecondary: string = 'Space';
  private keyBindStow: string = 'KeyQ';
  private keyBindDropF: string = 'KeyF';
  private keyBindDropG: string = 'KeyG';
  private keyBindCamera: string = 'KeyV';
  private keyBindSpikedShoes: string = 'KeyC';
  private keyBindSlot1: string = 'Digit1';
  private keyBindSlot2: string = 'Digit2';
  private keyBindSlot3: string = 'Digit3';
  private keyBindSlot4: string = 'Digit4';
  private keyBindSlot5: string = 'Digit5';
  private keyBindPause: string = 'Escape';

  // Estado do Teclado PC (Primitivos pré-alocados)
  private keyW: boolean = false;
  private keyA: boolean = false;
  private keyS: boolean = false;
  private keyD: boolean = false;
  private keyArrowUp: boolean = false;
  private keyArrowDown: boolean = false;
  private keyArrowLeft: boolean = false;
  private keyArrowRight: boolean = false;
  private keyShift: boolean = false;
  private keySpace: boolean = false;
  private keyAlt: boolean = false;

  // Timers específicos do PC para Q, R e Alt
  private pcKeyQDown: boolean = false;
  private pcKeyQHoldSec: number = 0;
  private pcKeyQDropDispatched: boolean = false;

  private pcKeyRDown: boolean = false;
  private pcKeyRHoldSec: number = 0;
  private pcKeyRStrafeActive: boolean = false;

  private pcKeyAltDown: boolean = false;
  private pcKeyAltHoldSec: number = 0;
  private pcKeyAltStrafeActive: boolean = false;

  // Mouse e Pointer Lock do PC
  private pointerLeftDown: boolean = false;
  private mouseYawAccum: number = 0;
  private mousePitchAccum: number = 0;

  // Gamepad PlayStation (Buffers fixos sem GC)
  private padConnected: boolean = false;
  private padIsPS4: boolean = false;
  private padId: string | null = null;
  private padIndex: number | null = null;
  private readonly padButtonsHeld: Uint8Array = new Uint8Array(24);
  private readonly padButtonsPrev: Uint8Array = new Uint8Array(24);
  private readonly padButtonValues: Float32Array = new Float32Array(24);

  private padStickLeftX: number = 0;
  private padStickLeftY: number = 0;
  private padStickLeftMag: number = 0;

  private padStickRightX: number = 0;
  private padStickRightY: number = 0;
  private padStickRightMag: number = 0;

  private padCircleHoldSec: number = 0;
  private padCircleDropDispatched: boolean = false;

  private padR1HoldSec: number = 0;
  private padR1StrafeActive: boolean = false;

  // Camada Touch Mobile (Primitivos pré-alocados mutados diretamente)
  private touchMoveX: number = 0;
  private touchMoveZ: number = 0;
  private touchSprintHeld: boolean = false;
  private touchLookYawAccum: number = 0;
  private touchLookPitchAccum: number = 0;
  private touchUseHeld: boolean = false;
  private touchUseAnalog: number = 0;
  private touchStowDown: boolean = false;
  private touchStowHoldSec: number = 0;
  private touchStowDropDispatched: boolean = false;
  private touchStrafeHeld: boolean = false;

  // Handlers de eventos DOM pré-vinculados (Zero alocação em runtime)
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundBlur: () => void;
  private boundGamepadConnected: (e: GamepadEvent) => void;
  private boundGamepadDisconnected: (e: GamepadEvent) => void;
  private boundStorageChange: (e: StorageEvent) => void;
  private isAttached: boolean = false;

  constructor(options: UnifiedInputManagerOptions = {}) {
    this.deadzoneLeft = typeof options.deadzoneLeft === 'number' ? options.deadzoneLeft : 0.15;
    this.deadzoneRight = typeof options.deadzoneRight === 'number' ? options.deadzoneRight : 0.20;
    this.deadzoneTrigger = typeof options.deadzoneTrigger === 'number' ? options.deadzoneTrigger : 0.05;
    this.gamepadOrbitYawSpeed = typeof options.gamepadOrbitYawSpeed === 'number' ? options.gamepadOrbitYawSpeed : 2.25;
    this.gamepadOrbitPitchSpeed = typeof options.gamepadOrbitPitchSpeed === 'number' ? options.gamepadOrbitPitchSpeed : 1.55;
    this.onDeviceChangeCallback = options.onDeviceChange;
    this.onGamepadConnectionChangeCallback = options.onGamepadConnectionChange;

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerUp = this.handlePointerUp.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundBlur = this.handleBlur.bind(this);
    this.boundGamepadConnected = this.handleGamepadConnectedEvent.bind(this);
    this.boundGamepadDisconnected = this.handleGamepadDisconnectedEvent.bind(this);
    this.boundStorageChange = this.handleStorageChange.bind(this);

    this.loadKeyBindingsFromStorage();

    if (options.domElement) {
      this.attach(options.domElement);
    }
  }

  // =========================================================================
  // REMAPEAMENTO DE TECLAS PC VIA LOCALSTORAGE (PRESERVADO ZERO-GC NO LOOP)
  // =========================================================================

  public loadKeyBindingsFromStorage(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const raw = window.localStorage.getItem('epoxipro_key_bindings');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;

      if (parsed.interact?.key) this.keyBindInteract = String(parsed.interact.key);
      if (parsed.action_use?.key) this.keyBindUse = String(parsed.action_use.key);
      if (parsed.action_use?.secondaryKey) this.keyBindUseSecondary = String(parsed.action_use.secondaryKey);
      if (parsed.stow_tool?.key) this.keyBindStow = String(parsed.stow_tool.key);
      if (parsed.camera_view?.key) this.keyBindCamera = String(parsed.camera_view.key);
      if (parsed.phone?.key) this.keyBindSpikedShoes = String(parsed.phone.key);
      if (parsed.slot_1?.key) this.keyBindSlot1 = String(parsed.slot_1.key);
      if (parsed.slot_2?.key) this.keyBindSlot2 = String(parsed.slot_2.key);
      if (parsed.slot_3?.key) this.keyBindSlot3 = String(parsed.slot_3.key);
      if (parsed.slot_4?.key) this.keyBindSlot4 = String(parsed.slot_4.key);
      if (parsed.slot_5?.key) this.keyBindSlot5 = String(parsed.slot_5.key);
    } catch {
      // Preserva padrões em caso de corrupção ou indisponibilidade de storage
    }
  }

  private handleStorageChange(e: StorageEvent): void {
    if (e.key === 'epoxipro_key_bindings') {
      this.loadKeyBindingsFromStorage();
    }
  }

  // =========================================================================
  // CICLO DE VIDA E ATTACHMENT
  // =========================================================================

  public attach(domElement?: HTMLElement | null): void {
    if (this.isAttached) {
      this.detach();
    }
    this.targetDomElement = domElement ?? null;

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.boundKeyDown, { passive: false });
      window.addEventListener('keyup', this.boundKeyUp, { passive: false });
      window.addEventListener('blur', this.boundBlur);
      window.addEventListener('gamepadconnected', this.boundGamepadConnected);
      window.addEventListener('gamepaddisconnected', this.boundGamepadDisconnected);
      window.addEventListener('storage', this.boundStorageChange);

      const target = this.targetDomElement || window;
      target.addEventListener('pointerdown', this.boundPointerDown as EventListener, { passive: true });
      window.addEventListener('pointerup', this.boundPointerUp, { passive: true });
      window.addEventListener('pointermove', this.boundPointerMove, { passive: true });

      this.loadKeyBindingsFromStorage();
      this.detectInitialGamepad();
    }

    this.isAttached = true;
  }

  public detach(): void {
    if (!this.isAttached) return;

    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.boundKeyDown);
      window.removeEventListener('keyup', this.boundKeyUp);
      window.removeEventListener('blur', this.boundBlur);
      window.removeEventListener('gamepadconnected', this.boundGamepadConnected);
      window.removeEventListener('gamepaddisconnected', this.boundGamepadDisconnected);
      window.removeEventListener('storage', this.boundStorageChange);

      const target = this.targetDomElement || window;
      target.removeEventListener('pointerdown', this.boundPointerDown as EventListener);
      window.removeEventListener('pointerup', this.boundPointerUp);
      window.removeEventListener('pointermove', this.boundPointerMove);
    }

    this.isAttached = false;
    this.reset();
  }

  public dispose(): void {
    this.detach();
  }

  public setTargetElement(element: HTMLElement | null): void {
    const wasAttached = this.isAttached;
    if (wasAttached) {
      this.detach();
    }
    this.targetDomElement = element;
    if (wasAttached) {
      this.attach(element);
    }
  }

  // =========================================================================
  // MÉTODOS PÚBLICOS DA CAMADA TOUCH (ZERO-GC, SEM ALOCAÇÕES)
  // =========================================================================

  public setTouchMove(x: number, z: number, sprint?: boolean): void {
    this.setActiveDevice('touch');
    this.touchMoveX = Number.isFinite(x) ? x : 0;
    this.touchMoveZ = Number.isFinite(z) ? z : 0;
    if (typeof sprint === 'boolean') {
      this.touchSprintHeld = sprint;
    }
  }

  public addTouchLook(yaw: number, pitch: number): void {
    this.setActiveDevice('touch');
    if (Number.isFinite(yaw)) {
      this.touchLookYawAccum += yaw;
    }
    if (Number.isFinite(pitch)) {
      this.touchLookPitchAccum += pitch;
    }
  }

  public setTouchUse(held: boolean, analog: number = 1): void {
    this.setActiveDevice('touch');
    if (held && !this.touchUseHeld) {
      this.state.usePressed = true;
    }
    this.touchUseHeld = held;
    this.touchUseAnalog = held ? (Number.isFinite(analog) ? Math.max(0, Math.min(1, analog)) : 1) : 0;
  }

  public triggerTouchInteract(): void {
    this.setActiveDevice('touch');
    this.state.interactPressed = true;
  }

  public setTouchStow(held: boolean): void {
    this.setActiveDevice('touch');
    if (held) {
      if (!this.touchStowDown) {
        this.touchStowDown = true;
        this.touchStowHoldSec = 0;
        this.touchStowDropDispatched = false;
      }
    } else {
      if (this.touchStowDown) {
        if (!this.touchStowDropDispatched && this.touchStowHoldSec < UnifiedInputManager.STOW_HOLD_THRESHOLD_SEC) {
          this.state.stowTapPressed = true;
          this.state.dropOrHolsterPressed = true;
        }
        this.touchStowDown = false;
        this.touchStowHoldSec = 0;
        this.touchStowDropDispatched = false;
      }
    }
  }

  public triggerTouchHotbar(slotIndex: number): void {
    this.setActiveDevice('touch');
    if (slotIndex >= 0 && slotIndex <= 4) {
      this.state.hotbarSelectIndex = slotIndex;
    }
  }

  public triggerTouchCarryToggle(): void {
    this.setActiveDevice('touch');
    this.state.carryTogglePressed = true;
  }

  public triggerTouchPressureCycle(): void {
    this.setActiveDevice('touch');
    this.state.pressureCyclePressed = true;
  }

  // 5. Câmera 1ª / 3ª Pessoa: Touch trigger
  public toggleCameraViewTriggered(): void {
    this.setActiveDevice('touch');
    this.state.toggleCameraViewPressed = true;
  }

  public triggerTouchToggleCameraView(): void {
    this.toggleCameraViewTriggered();
  }

  // 4. Calçar / Tirar Sapato Prego: Touch trigger
  public toggleSpikedShoesTriggered(): void {
    this.setActiveDevice('touch');
    this.state.toggleSpikedShoesPressed = true;
  }

  public triggerTouchToggleSpikedShoes(): void {
    this.toggleSpikedShoesTriggered();
  }

  // 6. Soltar / Desengatar Equipamento: Touch trigger
  public dropOrHolsterTriggered(): void {
    this.setActiveDevice('touch');
    this.state.dropOrHolsterPressed = true;
    this.state.dropOrExitHoldPressed = true;
    this.state.stowTapPressed = true;
  }

  public triggerTouchDropOrExit(): void {
    this.dropOrHolsterTriggered();
  }

  public triggerTouchStowTap(): void {
    this.dropOrHolsterTriggered();
  }

  // 7. Pausa / Menu da Obra: Touch trigger
  public pauseMenuTriggered(): void {
    this.setActiveDevice('touch');
    this.state.pauseMenuPressed = true;
  }

  public triggerTouchPauseMenu(): void {
    this.pauseMenuTriggered();
  }

  public triggerTouchToggleToolbox(): void {
    this.setActiveDevice('touch');
    this.state.toggleToolboxPressed = true;
  }

  public triggerTouchTogglePhone(): void {
    this.setActiveDevice('touch');
    this.state.togglePhonePressed = true;
  }

  public setTouchStrafe(held: boolean): void {
    this.setActiveDevice('touch');
    this.touchStrafeHeld = held;
  }

  // =========================================================================
  // UPDATE PRINCIPAL POR FRAME (ZERO ALOCAÇÃO)
  // =========================================================================

  /**
   * Atualiza todo o estado unificado para o frame corrente.
   * Chamar 1x por frame no início da iteração da cena (dt em segundos).
   */
  public update(dt: number): void {
    const safeDt = dt > 0 && dt < 0.2 ? dt : 0.016667;

    // 1. Atualiza leitura de Gamepad PlayStation
    this.pollGamepad(safeDt);

    // 2. Atualiza Timers de Toque Rápido vs Segurar
    this.updateHoldTimers(safeDt);

    // 3. Agrega Eixos de Movimento (moveX, moveZ)
    this.aggregateMovementAxes();

    // 4. Agrega Câmera e Olhar (lookYawDelta, lookPitchDelta)
    this.aggregateLookDeltas(safeDt);

    // 5. Agrega Estados Contínuos (sprint, strafe, useHeld, useAnalog, usePressed)
    this.aggregateContinuousActions();
  }

  /**
   * Zera flags de borda (edge-triggered) e acumuladores de delta ao final do frame.
   * Chamar 1x por frame no encerramento da iteração da cena.
   */
  public clearFrameEdges(): void {
    // Ações de pulso único (single-frame pulse)
    this.state.toggleCameraViewPressed = false;
    this.state.toggleSpikedShoesPressed = false;
    this.state.interactPressed = false;
    this.state.usePressed = false;
    this.state.stowTapPressed = false;
    this.state.dropOrExitHoldPressed = false;
    this.state.dropOrHolsterPressed = false;
    this.state.pauseMenuPressed = false;
    this.state.carryTogglePressed = false;
    this.state.pressureCyclePressed = false;
    this.state.toggleToolboxPressed = false;
    this.state.togglePhonePressed = false;

    // Deltas de frame e seleções transitórias
    this.state.lookYawDelta = 0;
    this.state.lookPitchDelta = 0;
    this.state.hotbarSelectIndex = -1;
    this.state.hotbarCycleDelta = 0;

    // Acumuladores de ponteiro e touch limpos para o próximo ciclo
    this.mouseYawAccum = 0;
    this.mousePitchAccum = 0;
    this.touchLookYawAccum = 0;
    this.touchLookPitchAccum = 0;
  }

  /**
   * Limpa integralmente todos os estados de teclas, botões e acumuladores.
   */
  public reset(): void {
    this.keyW = false;
    this.keyA = false;
    this.keyS = false;
    this.keyD = false;
    this.keyArrowUp = false;
    this.keyArrowDown = false;
    this.keyArrowLeft = false;
    this.keyArrowRight = false;
    this.keyShift = false;
    this.keySpace = false;
    this.keyAlt = false;

    this.pcKeyQDown = false;
    this.pcKeyQHoldSec = 0;
    this.pcKeyQDropDispatched = false;

    this.pcKeyRDown = false;
    this.pcKeyRHoldSec = 0;
    this.pcKeyRStrafeActive = false;

    this.pcKeyAltDown = false;
    this.pcKeyAltHoldSec = 0;
    this.pcKeyAltStrafeActive = false;

    this.pointerLeftDown = false;
    this.prevUseHeld = false;
    this.mouseYawAccum = 0;
    this.mousePitchAccum = 0;

    this.padButtonsHeld.fill(0);
    this.padButtonsPrev.fill(0);
    this.padButtonValues.fill(0);
    this.padStickLeftX = 0;
    this.padStickLeftY = 0;
    this.padStickLeftMag = 0;
    this.padStickRightX = 0;
    this.padStickRightY = 0;
    this.padStickRightMag = 0;
    this.padCircleHoldSec = 0;
    this.padCircleDropDispatched = false;
    this.padR1HoldSec = 0;
    this.padR1StrafeActive = false;

    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprintHeld = false;
    this.touchLookYawAccum = 0;
    this.touchLookPitchAccum = 0;
    this.touchUseHeld = false;
    this.touchUseAnalog = 0;
    this.touchStowDown = false;
    this.touchStowHoldSec = 0;
    this.touchStowDropDispatched = false;
    this.touchStrafeHeld = false;

    this.stowHoldSec = 0;
    this.stowIsHolding = false;
    this.stowDropDispatched = false;
    this.r1HoldSec = 0;
    this.r1IsHolding = false;
    this.r1StrafeActive = false;

    this.state.moveX = 0;
    this.state.moveZ = 0;
    this.state.lookYawDelta = 0;
    this.state.lookPitchDelta = 0;
    this.state.sprintHeld = false;
    this.state.strafeHeld = false;
    this.state.toggleCameraViewPressed = false;
    this.state.toggleSpikedShoesPressed = false;
    this.state.interactPressed = false;
    this.state.useHeld = false;
    this.state.useAnalog = 0;
    this.state.usePressed = false;
    this.state.stowTapPressed = false;
    this.state.dropOrExitHoldPressed = false;
    this.state.dropOrHolsterPressed = false;
    this.state.pauseMenuPressed = false;
    this.state.carryTogglePressed = false;
    this.state.pressureCyclePressed = false;
    this.state.hotbarSelectIndex = -1;
    this.state.hotbarCycleDelta = 0;
    this.state.toggleToolboxPressed = false;
    this.state.togglePhonePressed = false;
  }

  // =========================================================================
  // LEITURA DO GAMEPAD PLAYSTATION (ZERO-GC)
  // =========================================================================

  public pollGamepad(dt: number): void {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return;
    }

    const pads = navigator.getGamepads();
    if (!pads) return;

    let gp: Gamepad | null = null;
    if (this.padIndex !== null && pads[this.padIndex]?.connected) {
      gp = pads[this.padIndex];
    } else {
      for (let i = 0; i < pads.length; i++) {
        const p = pads[i];
        if (p && p.connected) {
          gp = p;
          this.padIndex = i;
          break;
        }
      }
    }

    if (!gp || !gp.connected) {
      if (this.padConnected) {
        this.handleDisconnectPad();
      }
      return;
    }

    if (!this.padConnected) {
      this.handleConnectPad(gp);
    }

    // Salva botões do frame anterior para detecção de borda
    for (let i = 0; i < 20; i++) {
      this.padButtonsPrev[i] = this.padButtonsHeld[i];
    }

    // Leitura dos botões e gatilhos analógicos
    const numButtons = Math.min(20, gp.buttons.length);
    let padHasActiveInput = false;

    for (let i = 0; i < numButtons; i++) {
      const b = gp.buttons[i];
      const val = b ? b.value : 0;
      this.padButtonValues[i] = Number.isFinite(val) ? val : 0;
      const isPressed = Boolean(b && (b.pressed || val > 0.25));
      this.padButtonsHeld[i] = isPressed ? 1 : 0;

      if (isPressed) {
        padHasActiveInput = true;
      }
    }

    // Leitura dos Analógicos com Deadzone Radial Zero-GC
    this.computeRadialDeadzone(
      gp.axes[0] ?? 0,
      gp.axes[1] ?? 0,
      this.deadzoneLeft,
      true // analógico esquerdo
    );

    this.computeRadialDeadzone(
      gp.axes[2] ?? 0,
      gp.axes[3] ?? 0,
      this.deadzoneRight,
      false // analógico direito
    );

    if (this.padStickLeftMag > 0.05 || this.padStickRightMag > 0.05) {
      padHasActiveInput = true;
    }

    if (padHasActiveInput) {
      this.setActiveDevice('ps4');
    }

    // =========================================================================
    // PROCESSAMENTO DE GATILHOS UNIFICADOS DO GAMEPAD PS4
    // =========================================================================

    // 3. Interagir / Caixa / Balança: ✕ (Cruz - Botão 0)
    if (this.padButtonsHeld[PS4_BUTTON_INDEX.CROSS] && !this.padButtonsPrev[PS4_BUTTON_INDEX.CROSS]) {
      this.state.interactPressed = true;
    }

    // 6. Soltar / Desengatar Equipamento: ○ (Círculo/Bola - Botão 1)
    if (this.padButtonsHeld[PS4_BUTTON_INDEX.CIRCLE] && !this.padButtonsPrev[PS4_BUTTON_INDEX.CIRCLE]) {
      this.state.dropOrHolsterPressed = true;
    }
    const isCircleDown = Boolean(this.padButtonsHeld[PS4_BUTTON_INDEX.CIRCLE]);
    if (isCircleDown) {
      this.padCircleHoldSec += dt;
      if (this.padCircleHoldSec >= UnifiedInputManager.STOW_HOLD_THRESHOLD_SEC && !this.padCircleDropDispatched) {
        this.state.dropOrExitHoldPressed = true;
        this.state.dropOrHolsterPressed = true;
        this.padCircleDropDispatched = true;
      }
    } else {
      if (this.padButtonsPrev[PS4_BUTTON_INDEX.CIRCLE]) {
        // Acabou de soltar o Círculo
        if (!this.padCircleDropDispatched && this.padCircleHoldSec < UnifiedInputManager.STOW_HOLD_THRESHOLD_SEC) {
          this.state.stowTapPressed = true;
          this.state.dropOrHolsterPressed = true;
        }
      }
      this.padCircleHoldSec = 0;
      this.padCircleDropDispatched = false;
    }

    // 3. TRAVAS DA CAIXA DE FERRAMENTAS:
    // □ (Quadrado - Botão 2): BLOQUEADO para abertura de Caixa de Ferramentas
    // D-Pad ▲ (Botão 12): BLOQUEADO para abertura de Caixa de Ferramentas
    // (Abertura exclusiva via △ Triângulo fora da Bancada 2:1 ou ✕ focado na Maleta 3D)
    if (this.padButtonsHeld[PS4_BUTTON_INDEX.TRIANGLE] && !this.padButtonsPrev[PS4_BUTTON_INDEX.TRIANGLE]) {
      this.state.toggleToolboxPressed = true;
    }

    // 1. MANTER L1 (Botão 4) LIVRE: Não associar a troca de slot ou ações para não conflitar com a WAP
    // (L1 permanece 100% desvinculado no InputManager)

    // R1 (Botão 5): Toque rápido (<0.2s) Carregar vs. Segurar (>=0.2s) Modo Strafe
    const isR1Down = Boolean(this.padButtonsHeld[PS4_BUTTON_INDEX.R1]);
    if (isR1Down) {
      this.padR1HoldSec += dt;
      if (this.padR1HoldSec >= UnifiedInputManager.R1_HOLD_THRESHOLD_SEC) {
        this.padR1StrafeActive = true;
      }
    } else {
      if (this.padButtonsPrev[PS4_BUTTON_INDEX.R1]) {
        // Acabou de soltar o R1
        if (!this.padR1StrafeActive && this.padR1HoldSec < UnifiedInputManager.R1_HOLD_THRESHOLD_SEC) {
          this.state.carryTogglePressed = true;
        }
      }
      this.padR1HoldSec = 0;
      this.padR1StrafeActive = false;
    }

    // 7. Pausa / Menu da Obra: Options (Botão 9)
    if (this.padButtonsHeld[PS4_BUTTON_INDEX.OPTIONS] && !this.padButtonsPrev[PS4_BUTTON_INDEX.OPTIONS]) {
      this.state.pauseMenuPressed = true;
    }

    // 5. Câmera 1ª / 3ª Pessoa: R3 (Botão 11)
    if (this.padButtonsHeld[PS4_BUTTON_INDEX.R3] && !this.padButtonsPrev[PS4_BUTTON_INDEX.R3]) {
      this.state.toggleCameraViewPressed = true;
    }

    // 4. Calçar / Tirar Sapato Prego: D-Pad ▼ (Botão 13)
    if (this.padButtonsHeld[PS4_BUTTON_INDEX.DPAD_DOWN] && !this.padButtonsPrev[PS4_BUTTON_INDEX.DPAD_DOWN]) {
      this.state.toggleSpikedShoesPressed = true;
    }

    // 1. Trocar Slot (1–5): D-Pad ◄ (Botão 14) / D-Pad ► (Botão 15) ciclando slots disponíveis
    if (this.padButtonsHeld[PS4_BUTTON_INDEX.DPAD_LEFT] && !this.padButtonsPrev[PS4_BUTTON_INDEX.DPAD_LEFT]) {
      this.state.hotbarCycleDelta = -1;
    }
    if (this.padButtonsHeld[PS4_BUTTON_INDEX.DPAD_RIGHT] && !this.padButtonsPrev[PS4_BUTTON_INDEX.DPAD_RIGHT]) {
      this.state.hotbarCycleDelta = 1;
    }
  }

  // =========================================================================
  // AGREGAÇÃO INTERNA E TIMERS DE HOLD (ZERO-GC)
  // =========================================================================

  private updateHoldTimers(dt: number): void {
    // Timer PC Q (Guardar vs. Soltar/Sair)
    if (this.pcKeyQDown) {
      this.pcKeyQHoldSec += dt;
      if (this.pcKeyQHoldSec >= UnifiedInputManager.STOW_HOLD_THRESHOLD_SEC && !this.pcKeyQDropDispatched) {
        this.state.dropOrExitHoldPressed = true;
        this.state.dropOrHolsterPressed = true;
        this.pcKeyQDropDispatched = true;
      }
    }

    // Timer PC R (Carregar vs. Strafe)
    if (this.pcKeyRDown) {
      this.pcKeyRHoldSec += dt;
      if (this.pcKeyRHoldSec >= UnifiedInputManager.R1_HOLD_THRESHOLD_SEC) {
        this.pcKeyRStrafeActive = true;
      }
    }

    // Timer PC Alt (Strafe)
    if (this.pcKeyAltDown) {
      this.pcKeyAltHoldSec += dt;
      if (this.pcKeyAltHoldSec >= UnifiedInputManager.R1_HOLD_THRESHOLD_SEC) {
        this.pcKeyAltStrafeActive = true;
      }
    }

    // Timer Touch Stow (Guardar vs. Soltar)
    if (this.touchStowDown) {
      this.touchStowHoldSec += dt;
      if (this.touchStowHoldSec >= UnifiedInputManager.STOW_HOLD_THRESHOLD_SEC && !this.touchStowDropDispatched) {
        this.state.dropOrExitHoldPressed = true;
        this.state.dropOrHolsterPressed = true;
        this.touchStowDropDispatched = true;
      }
    }
  }

  private aggregateMovementAxes(): void {
    // 1. Touch tem prioridade se estiver ativamente deslizando
    const touchMag = Math.hypot(this.touchMoveX, this.touchMoveZ);
    if (touchMag > 0.01) {
      this.state.moveX = this.touchMoveX;
      this.state.moveZ = this.touchMoveZ;
      return;
    }

    // 2. Gamepad PlayStation se houver deflexão no analógico esquerdo
    if (this.padStickLeftMag > 0.01) {
      this.state.moveX = this.padStickLeftX;
      this.state.moveZ = this.padStickLeftY;
      return;
    }

    // 3. Teclado PC (WASD + Setas)
    let kDirX = 0;
    let kDirZ = 0;

    if (this.keyA || this.keyArrowLeft) kDirX -= 1;
    if (this.keyD || this.keyArrowRight) kDirX += 1;
    if (this.keyW || this.keyArrowUp) kDirZ -= 1;
    if (this.keyS || this.keyArrowDown) kDirZ += 1;

    // Normalização diagonal precisa sem alocação (1 / sqrt(2) ≈ 0.7071)
    if (kDirX !== 0 && kDirZ !== 0) {
      kDirX *= 0.70710678;
      kDirZ *= 0.70710678;
    }

    this.state.moveX = kDirX;
    this.state.moveZ = kDirZ;
  }

  private aggregateLookDeltas(dt: number): void {
    let yaw = this.mouseYawAccum + this.touchLookYawAccum;
    let pitch = this.mousePitchAccum + this.touchLookPitchAccum;

    if (this.padStickRightMag > 0.01) {
      yaw += this.padStickRightX * this.gamepadOrbitYawSpeed * dt * 60;
      pitch += this.padStickRightY * this.gamepadOrbitPitchSpeed * dt * 60;
    }

    this.state.lookYawDelta = yaw;
    this.state.lookPitchDelta = pitch;
  }

  private aggregateContinuousActions(): void {
    // Modo Strafe travado
    const isStrafeActive = Boolean(
      this.pcKeyRStrafeActive ||
      this.pcKeyAltStrafeActive ||
      this.padR1StrafeActive ||
      this.touchStrafeHeld
    );
    this.state.strafeHeld = isStrafeActive;

    // Corrida / Sprint (desabilitada se estiver strafando)
    const isSprintActive = Boolean(
      (this.keyShift || this.padButtonsHeld[PS4_BUTTON_INDEX.L3] || this.touchSprintHeld) &&
      !isStrafeActive
    );
    this.state.sprintHeld = isSprintActive;

    // 2. Usar / Acionar Ferramenta: PC (Mouse Esq / Space) + PS4 R2 (analógico/digital) + Touch
    const pcUseHeld = this.pointerLeftDown || this.keySpace;
    const padR2Val = this.padButtonValues[PS4_BUTTON_INDEX.R2];
    const padR2Analog = padR2Val > this.deadzoneTrigger
      ? Math.min(1, (padR2Val - this.deadzoneTrigger) / (1 - this.deadzoneTrigger))
      : 0;
    const padUseHeld = padR2Analog > 0.2 || Boolean(this.padButtonsHeld[PS4_BUTTON_INDEX.R2]);

    if (this.touchUseHeld) {
      this.state.useHeld = true;
      this.state.useAnalog = this.touchUseAnalog;
    } else if (padUseHeld || padR2Analog > 0.01) {
      this.state.useHeld = padUseHeld;
      this.state.useAnalog = padR2Analog;
    } else if (pcUseHeld) {
      this.state.useHeld = true;
      this.state.useAnalog = 1.0;
    } else {
      this.state.useHeld = false;
      this.state.useAnalog = 0;
    }

    // Pulso edge-triggered unificado quando a ferramenta é acionada
    if (this.state.useHeld && !this.prevUseHeld) {
      this.state.usePressed = true;
    }
    this.prevUseHeld = this.state.useHeld;
  }

  // =========================================================================
  // HANDLERS DE TECLADO E MOUSE PC (SEM CLOSURES)
  // =========================================================================

  private isElementEditable(el: EventTarget | null): boolean {
    if (!el || !(el instanceof HTMLElement)) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.isElementEditable(e.target)) return;

    this.setActiveDevice('pc');

    const code = e.code;
    const key = e.key;
    const isRepeat = e.repeat;

    // Movimentação
    if (code === 'KeyW' || key === 'w' || key === 'W') this.keyW = true;
    else if (code === 'KeyS' || key === 's' || key === 'S') this.keyS = true;
    else if (code === 'KeyA' || key === 'a' || key === 'A') this.keyA = true;
    else if (code === 'KeyD' || key === 'd' || key === 'D') this.keyD = true;
    else if (code === 'ArrowUp') this.keyArrowUp = true;
    else if (code === 'ArrowDown') this.keyArrowDown = true;
    else if (code === 'ArrowLeft') this.keyArrowLeft = true;
    else if (code === 'ArrowRight') this.keyArrowRight = true;
    else if (code === 'ShiftLeft' || code === 'ShiftRight' || key === 'Shift') this.keyShift = true;
    else if (
      code === 'Space' || key === ' ' ||
      code === this.keyBindUseSecondary ||
      code === this.keyBindUse ||
      code === 'KeyX' || key === 'x' || key === 'X'
    ) {
      this.keySpace = true;
      if (!isRepeat) {
        this.state.usePressed = true;
      }
    }

    // 3. Interagir / Caixa / Balança: KeyE (PC) + remapeamento
    if (code === 'KeyE' || key === 'e' || key === 'E' || code === this.keyBindInteract) {
      if (!isRepeat) {
        this.state.interactPressed = true;
      }
    } else if (
      // 6. Soltar / Desengatar Equipamento: KeyF (e KeyG/KeyQ conforme remapeamento salvo)
      code === 'KeyF' || key === 'f' || key === 'F' ||
      code === 'KeyG' || key === 'g' || key === 'G' ||
      code === 'KeyQ' || key === 'q' || key === 'Q' ||
      code === this.keyBindStow ||
      code === this.keyBindDropF ||
      code === this.keyBindDropG
    ) {
      if (!isRepeat) {
        this.state.dropOrHolsterPressed = true;
        this.state.stowTapPressed = true;
        this.state.dropOrExitHoldPressed = true;
      }
      if ((code === 'KeyQ' || key === 'q' || key === 'Q' || code === this.keyBindStow) && !this.pcKeyQDown) {
        this.pcKeyQDown = true;
        this.pcKeyQHoldSec = 0;
        this.pcKeyQDropDispatched = false;
      }
    } else if (code === 'KeyR' || key === 'r' || key === 'R') {
      if (!isRepeat && !this.pcKeyRDown) {
        this.pcKeyRDown = true;
        this.pcKeyRHoldSec = 0;
        this.pcKeyRStrafeActive = false;
      }
    } else if (code === 'AltLeft' || code === 'AltRight' || key === 'Alt') {
      if (!isRepeat && !this.pcKeyAltDown) {
        this.pcKeyAltDown = true;
        this.pcKeyAltHoldSec = 0;
        this.pcKeyAltStrafeActive = false;
      }
    } else if (code === 'KeyC' || key === 'c' || key === 'C' || code === this.keyBindSpikedShoes) {
      // 4. Calçar / Tirar Sapato Prego: KeyC (PC) + remapeamento
      if (!isRepeat) {
        this.state.toggleSpikedShoesPressed = true;
      }
    } else if (code === 'KeyV' || key === 'v' || key === 'V' || code === this.keyBindCamera) {
      // 5. Câmera 1ª / 3ª Pessoa: KeyV (PC) + remapeamento
      if (!isRepeat) {
        this.state.toggleCameraViewPressed = true;
      }
    } else if (code === 'KeyI' || key === 'i' || key === 'I') {
      if (!isRepeat) {
        this.state.toggleToolboxPressed = true;
      }
    } else if (code === 'Tab' || key === 'Tab') {
      if (!isRepeat) {
        e.preventDefault();
        this.state.togglePhonePressed = true;
      }
    } else if (code === 'Escape' || key === 'Escape' || code === this.keyBindPause) {
      // 7. Pausa / Menu da Obra: Escape (PC)
      if (!isRepeat) {
        this.state.pauseMenuPressed = true;
        this.state.dropOrExitHoldPressed = true;
      }
    }

    // 1. Trocar Slot (1–5): Digit1..Digit5 (PC) + remapeamento
    if (code === 'Digit1' || code === 'Numpad1' || key === '1' || code === this.keyBindSlot1) this.state.hotbarSelectIndex = 0;
    else if (code === 'Digit2' || code === 'Numpad2' || key === '2' || code === this.keyBindSlot2) this.state.hotbarSelectIndex = 1;
    else if (code === 'Digit3' || code === 'Numpad3' || key === '3' || code === this.keyBindSlot3) this.state.hotbarSelectIndex = 2;
    else if (code === 'Digit4' || code === 'Numpad4' || key === '4' || code === this.keyBindSlot4) this.state.hotbarSelectIndex = 3;
    else if (code === 'Digit5' || code === 'Numpad5' || key === '5' || code === this.keyBindSlot5) this.state.hotbarSelectIndex = 4;
  }

  private handleKeyUp(e: KeyboardEvent): void {
    const code = e.code;
    const key = e.key;

    if (code === 'KeyW' || key === 'w' || key === 'W') this.keyW = false;
    else if (code === 'KeyS' || key === 's' || key === 'S') this.keyS = false;
    else if (code === 'KeyA' || key === 'a' || key === 'A') this.keyA = false;
    else if (code === 'KeyD' || key === 'd' || key === 'D') this.keyD = false;
    else if (code === 'ArrowUp') this.keyArrowUp = false;
    else if (code === 'ArrowDown') this.keyArrowDown = false;
    else if (code === 'ArrowLeft') this.keyArrowLeft = false;
    else if (code === 'ArrowRight') this.keyArrowRight = false;
    else if (code === 'ShiftLeft' || code === 'ShiftRight' || key === 'Shift') this.keyShift = false;
    else if (
      code === 'Space' || key === ' ' ||
      code === this.keyBindUseSecondary ||
      code === this.keyBindUse ||
      code === 'KeyX' || key === 'x' || key === 'X'
    ) {
      this.keySpace = false;
    }

    // Liberação de Q / Soltar (Toque rápido < 0.4s vs. Segurar)
    if (code === 'KeyQ' || key === 'q' || key === 'Q' || code === this.keyBindStow) {
      if (this.pcKeyQDown) {
        if (!this.pcKeyQDropDispatched && this.pcKeyQHoldSec < UnifiedInputManager.STOW_HOLD_THRESHOLD_SEC) {
          this.state.stowTapPressed = true;
          this.state.dropOrHolsterPressed = true;
        }
        this.pcKeyQDown = false;
        this.pcKeyQHoldSec = 0;
        this.pcKeyQDropDispatched = false;
      }
    }

    // Liberação de R (Toque rápido < 0.2s Carregar vs. Strafe)
    if (code === 'KeyR' || key === 'r' || key === 'R') {
      if (this.pcKeyRDown) {
        if (!this.pcKeyRStrafeActive && this.pcKeyRHoldSec < UnifiedInputManager.R1_HOLD_THRESHOLD_SEC) {
          this.state.carryTogglePressed = true;
        }
        this.pcKeyRDown = false;
        this.pcKeyRHoldSec = 0;
        this.pcKeyRStrafeActive = false;
      }
    }

    // Liberação de Alt (Toque rápido vs. Strafe)
    if (code === 'AltLeft' || code === 'AltRight' || key === 'Alt') {
      if (this.pcKeyAltDown) {
        if (!this.pcKeyAltStrafeActive && this.pcKeyAltHoldSec < UnifiedInputManager.R1_HOLD_THRESHOLD_SEC) {
          this.state.carryTogglePressed = true;
        }
        this.pcKeyAltDown = false;
        this.pcKeyAltHoldSec = 0;
        this.pcKeyAltStrafeActive = false;
      }
    }
  }

  private handlePointerDown(e: PointerEvent): void {
    if (e.button === 0) {
      this.setActiveDevice('pc');
      this.pointerLeftDown = true;
      this.state.usePressed = true;
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (e.button === 0) {
      this.pointerLeftDown = false;
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (typeof document === 'undefined') return;

    const isLocked = document.pointerLockElement !== null &&
      (!this.targetDomElement || document.pointerLockElement === this.targetDomElement);

    if (isLocked) {
      this.setActiveDevice('pc');
      const mx = e.movementX;
      const my = e.movementY;

      // Filtro anti-spike para saltos espúrios ao travar cursor
      if (Math.abs(mx) < 180 && Math.abs(my) < 180) {
        this.mouseYawAccum += mx;
        this.mousePitchAccum += my;
      }
    }
  }

  private handleBlur(): void {
    this.reset();
  }

  // =========================================================================
  // GESTÃO DE CONEXÃO DO GAMEPAD
  // =========================================================================

  private detectInitialGamepad(): void {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    const pads = navigator.getGamepads();
    if (!pads) return;
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected) {
        this.handleConnectPad(p);
        break;
      }
    }
  }

  private handleConnectPad(gp: Gamepad): void {
    this.padConnected = true;
    this.padIndex = gp.index;
    this.padId = gp.id || 'Controlador';
    this.padIsPS4 = this.checkIsPS4(this.padId);

    this.onGamepadConnectionChangeCallback?.(true, this.padId, this.padIsPS4);
  }

  private handleDisconnectPad(): void {
    this.padConnected = false;
    this.padIndex = null;
    this.padId = null;
    this.padIsPS4 = false;
    this.padButtonsHeld.fill(0);
    this.padButtonsPrev.fill(0);
    this.padButtonValues.fill(0);
    this.padStickLeftX = 0;
    this.padStickLeftY = 0;
    this.padStickLeftMag = 0;
    this.padStickRightX = 0;
    this.padStickRightY = 0;
    this.padStickRightMag = 0;

    this.onGamepadConnectionChangeCallback?.(false);
  }

  private handleGamepadConnectedEvent(e: GamepadEvent): void {
    this.handleConnectPad(e.gamepad);
  }

  private handleGamepadDisconnectedEvent(e: GamepadEvent): void {
    if (this.padIndex === e.gamepad.index) {
      this.handleDisconnectPad();
    }
  }

  private checkIsPS4(id: string | null): boolean {
    if (!id) return false;
    const lower = id.toLowerCase();
    return (
      lower.includes('dualshock') ||
      lower.includes('playstation') ||
      lower.includes('dualsense') ||
      lower.includes('054c') ||
      lower.includes('sony') ||
      lower.includes('wireless controller')
    );
  }

  private computeRadialDeadzone(rawX: number, rawY: number, deadzone: number, isLeftStick: boolean): void {
    const x = Number.isFinite(rawX) ? rawX : 0;
    const y = Number.isFinite(rawY) ? rawY : 0;
    const mag = Math.hypot(x, y);

    if (mag <= deadzone) {
      if (isLeftStick) {
        this.padStickLeftX = 0;
        this.padStickLeftY = 0;
        this.padStickLeftMag = 0;
      } else {
        this.padStickRightX = 0;
        this.padStickRightY = 0;
        this.padStickRightMag = 0;
      }
      return;
    }

    const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
    const invMag = 1 / mag;
    const normX = x * invMag * scaled;
    const normY = y * invMag * scaled;

    if (isLeftStick) {
      this.padStickLeftX = normX;
      this.padStickLeftY = normY;
      this.padStickLeftMag = scaled;
    } else {
      this.padStickRightX = normX;
      this.padStickRightY = normY;
      this.padStickRightMag = scaled;
    }
  }

  private setActiveDevice(device: ActiveInputDevice): void {
    if (this.state.activeDevice !== device) {
      this.state.activeDevice = device;
      this.onDeviceChangeCallback?.(device);
    }
  }

  // =========================================================================
  // GETTERS DE CONVENIÊNCIA
  // =========================================================================

  public getActiveDevice(): ActiveInputDevice {
    return this.state.activeDevice;
  }

  public isGamepadConnected(): boolean {
    return this.padConnected;
  }

  public isGamepadPS4(): boolean {
    return this.padIsPS4;
  }

  public getGamepadId(): string | null {
    return this.padId;
  }
}

// Instância Singleton opcional para conveniência
let defaultInstance: UnifiedInputManager | null = null;

export function getUnifiedInputManager(options?: UnifiedInputManagerOptions): UnifiedInputManager {
  if (!defaultInstance) {
    defaultInstance = new UnifiedInputManager(options);
  }
  return defaultInstance;
}

export function createUnifiedInputManager(options?: UnifiedInputManagerOptions): UnifiedInputManager {
  return new UnifiedInputManager(options);
}
