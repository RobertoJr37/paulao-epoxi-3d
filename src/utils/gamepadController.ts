/**
 * Suporte completo e nativo para Controle de PlayStation 4 (DualShock 4 / DualSense / Standard Gamepad)
 * Usando a Web Gamepad API padrão (navigator.getGamepads()).
 * 
 * Inclui:
 * - Leitura limpa com deadzone radial de 0.15 nos analógicos (anti-drift).
 * - Detecção de borda de subida (justPressed) e descida (justReleased) para botões discretos.
 * - Valores analógicos 0..1 para gatilhos (R2 / L2) com deadzone de acionamento.
 * - Notificação discreta (~2s) ao conectar / desconectar o controle.
 * - Mapeamento nativo dos botões PlayStation (Cross, Circle, Square, Triangle, L1, R1, R2, D-Pad, Touchpad).
 */

export const PS4_BUTTONS = {
  CROSS: 0,        // X / Cruz
  CIRCLE: 1,       // Círculo / Bola
  SQUARE: 2,       // Quadrado
  TRIANGLE: 3,     // Triângulo
  L1: 4,           // Bumper Esquerdo
  R1: 5,           // Bumper Direito
  L2: 6,           // Gatilho Esquerdo (analógico 0..1)
  R2: 7,           // Gatilho Direito (analógico 0..1)
  SHARE: 8,        // Share / Create
  OPTIONS: 9,      // Options / Start
  L3: 10,          // Analógico Esquerdo Click
  R3: 11,          // Analógico Direito Click
  DPAD_UP: 12,     // D-Pad Cima
  DPAD_DOWN: 13,   // D-Pad Baixo
  DPAD_LEFT: 14,   // D-Pad Esquerda
  DPAD_RIGHT: 15,  // D-Pad Direita
  PS: 16,          // Botão PlayStation
  TOUCHPAD: 17,    // Touchpad Click
} as const;

export type PS4ButtonIndex = typeof PS4_BUTTONS[keyof typeof PS4_BUTTONS];

export interface StickState {
  x: number;
  y: number;
  mag: number;
}

/**
 * Aplica deadzone radial aos eixos X e Y de um analógico, reescalando suavemente de 0 a 1.
 */
export function applyStickDeadzone(rawX: number, rawY: number, deadzone = 0.15): StickState {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const y = Number.isFinite(rawY) ? rawY : 0;
  const mag = Math.hypot(x, y);
  if (mag <= deadzone) {
    return { x: 0, y: 0, mag: 0 };
  }
  const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
  return {
    x: (x / mag) * scaled,
    y: (y / mag) * scaled,
    mag: scaled,
  };
}

/**
 * Normaliza valor de gatilho analógico (0..1) com zona morta inicial.
 */
export function applyTriggerDeadzone(rawVal: number, deadzone = 0.05): number {
  if (!Number.isFinite(rawVal) || rawVal <= deadzone) return 0;
  return Math.min(1, (rawVal - deadzone) / (1 - deadzone));
}

/**
 * Filtra picos espúrios de delta de mouse/Pointer Lock (ex.: saltos ao travar o cursor).
 */
export function filterPointerDeltaSpike(delta: number, maxStep = 120): number {
  if (!Number.isFinite(delta) || Math.abs(delta) > maxStep) {
    return 0;
  }
  return delta;
}

/**
 * Identifica se a string de identificação do Gamepad corresponde a um controle PlayStation / Sony.
 */
export function isDualShock4Controller(id?: string | null): boolean {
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

export interface GamepadControllerOptions {
  deadzone?: number;
  rightStickDeadzone?: number;
  onConnectionChange?: (connected: boolean, id?: string, isPS4?: boolean) => void;
  onNotification?: (message: string) => void;
}

export class GamepadController {
  private deadzone: number;
  private rightStickDeadzone: number;
  private onConnectionChange?: (connected: boolean, id?: string, isPS4?: boolean) => void;
  private onNotification?: (message: string) => void;

  private isConnected = false;
  private controllerId: string | null = null;
  private isPS4 = false;
  private activePadIndex: number | null = null;

  // Estados dos botões (suporta até 24 botões padrão)
  private buttonsHeld: boolean[] = new Array(24).fill(false);
  private buttonsPrev: boolean[] = new Array(24).fill(false);
  private buttonsJustPressed: boolean[] = new Array(24).fill(false);
  private buttonsJustReleased: boolean[] = new Array(24).fill(false);
  private buttonValues: number[] = new Array(24).fill(0);

  // Analógicos
  private leftStick: StickState = { x: 0, y: 0, mag: 0 };
  private rightStick: StickState = { x: 0, y: 0, mag: 0 };

  private handleConnectedBound: (e: GamepadEvent) => void;
  private handleDisconnectedBound: (e: GamepadEvent) => void;

  constructor(options: GamepadControllerOptions = {}) {
    this.deadzone = typeof options.deadzone === 'number' ? options.deadzone : 0.15;
    this.rightStickDeadzone =
      typeof options.rightStickDeadzone === 'number' ? options.rightStickDeadzone : 0.2;
    this.onConnectionChange = options.onConnectionChange;
    this.onNotification = options.onNotification;

    this.handleConnectedBound = (e: GamepadEvent) => {
      this.handleConnectEvent(e.gamepad);
    };
    this.handleDisconnectedBound = (e: GamepadEvent) => {
      if (this.activePadIndex === e.gamepad.index || !this.findAnyConnectedGamepad()) {
        this.handleDisconnectEvent();
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('gamepadconnected', this.handleConnectedBound);
      window.addEventListener('gamepaddisconnected', this.handleDisconnectedBound);

      // Checa se já havia algum controle conectado antes da inicialização
      const initialPad = this.findAnyConnectedGamepad();
      if (initialPad) {
        this.handleConnectEvent(initialPad, false);
      }
    }
  }

  private findAnyConnectedGamepad(): Gamepad | null {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return null;
    }
    const pads = navigator.getGamepads();
    if (!pads) return null;

    // Se já tínhamos um índice ativo e ele continua conectado, prioriza-o
    if (this.activePadIndex !== null && pads[this.activePadIndex]?.connected) {
      return pads[this.activePadIndex];
    }

    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected) {
        return p;
      }
    }
    return null;
  }

  private handleConnectEvent(gp: Gamepad, notify = true) {
    this.activePadIndex = gp.index;
    this.isConnected = true;
    this.controllerId = gp.id || 'Controlador Padrão';
    this.isPS4 = isDualShock4Controller(this.controllerId);

    this.onConnectionChange?.(true, this.controllerId, this.isPS4);
    if (notify) {
      const msg = this.isPS4
        ? '🎮 Controle PS4 conectado'
        : '🎮 Controle conectado';
      this.onNotification?.(msg);
    }
  }

  private handleDisconnectEvent() {
    this.isConnected = false;
    this.activePadIndex = null;
    this.controllerId = null;
    this.isPS4 = false;
    this.resetState();

    this.onConnectionChange?.(false);
    this.onNotification?.('🎮 Controle PS4 desconectado');
  }

  private resetState() {
    this.buttonsHeld.fill(false);
    this.buttonsPrev.fill(false);
    this.buttonsJustPressed.fill(false);
    this.buttonsJustReleased.fill(false);
    this.buttonValues.fill(0);
    this.leftStick = { x: 0, y: 0, mag: 0 };
    this.rightStick = { x: 0, y: 0, mag: 0 };
  }

  /**
   * Atualiza a leitura do controle para o frame corrente.
   * Deve ser chamado uma vez por frame dentro do loop de renderização (requestAnimationFrame).
   */
  public update(): void {
    const gp = this.findAnyConnectedGamepad();
    if (!gp || !gp.connected) {
      if (this.isConnected) {
        this.handleDisconnectEvent();
      }
      return;
    }

    if (!this.isConnected) {
      this.handleConnectEvent(gp, true);
    }

    // Salva o estado do frame anterior para cálculo de bordas
    for (let i = 0; i < this.buttonsHeld.length; i++) {
      this.buttonsPrev[i] = this.buttonsHeld[i];
      this.buttonsJustPressed[i] = false;
      this.buttonsJustReleased[i] = false;
    }

    // Leitura dos botões e gatilhos
    const numButtons = Math.min(this.buttonsHeld.length, gp.buttons.length);
    for (let i = 0; i < numButtons; i++) {
      const btn = gp.buttons[i];
      const val = btn ? btn.value : 0;
      this.buttonValues[i] = Number.isFinite(val) ? val : 0;
      // Gatilhos analógicos (L2/R2) disparam como "pressionados" a partir de 0.25
      const isPressed = Boolean(btn && (btn.pressed || val > 0.25));
      this.buttonsHeld[i] = isPressed;

      if (isPressed && !this.buttonsPrev[i]) {
        this.buttonsJustPressed[i] = true;
      } else if (!isPressed && this.buttonsPrev[i]) {
        this.buttonsJustReleased[i] = true;
      }
    }

    // Leitura dos analógicos: deadzone 0.15 no esquerdo e 0.20 anti-drift no direito
    this.leftStick = applyStickDeadzone(gp.axes[0] ?? 0, gp.axes[1] ?? 0, this.deadzone);
    this.rightStick = applyStickDeadzone(gp.axes[2] ?? 0, gp.axes[3] ?? 0, this.rightStickDeadzone);
  }

  public clearInputs(): void {
    this.resetState();
  }

  public getIsConnected(): boolean {
    return this.isConnected;
  }

  public getIsPS4(): boolean {
    return this.isPS4;
  }

  public getControllerId(): string | null {
    return this.controllerId;
  }

  public isHeld(buttonIdx: number): boolean {
    return Boolean(this.buttonsHeld[buttonIdx]);
  }

  public isJustPressed(buttonIdx: number): boolean {
    return Boolean(this.buttonsJustPressed[buttonIdx]);
  }

  public isJustReleased(buttonIdx: number): boolean {
    return Boolean(this.buttonsJustReleased[buttonIdx]);
  }

  /**
   * Retorna o valor analógico de 0.0 a 1.0 (ideal para R2 / L2 com deadzone de 0.05).
   */
  public getTrigger(buttonIdx: number): number {
    const raw = this.buttonValues[buttonIdx] ?? 0;
    return applyTriggerDeadzone(raw);
  }

  public getLeftStick(): StickState {
    return this.leftStick;
  }

  public getRightStick(): StickState {
    return this.rightStick;
  }

  public dispose(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('gamepadconnected', this.handleConnectedBound);
      window.removeEventListener('gamepaddisconnected', this.handleDisconnectedBound);
    }
    this.resetState();
  }
}
