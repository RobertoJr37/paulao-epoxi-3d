import React, { useCallback, useEffect, useState } from 'react';
import { X, Smartphone, RotateCcw, Sliders, Keyboard, Check } from 'lucide-react';

// #region Controls Settings Types & Default Bindings
export type TouchControlsPreset = 'destro_padrao' | 'canhoto_invertido' | 'botoes_grandes';

export interface TouchPresetConfig {
  id: TouchControlsPreset;
  label: string;
  description: string;
  joystickPosition: 'left' | 'right';
  buttonsPosition: 'right' | 'left';
  scale: 'normal' | 'large';
}

export const TOUCH_PRESETS: Record<TouchControlsPreset, TouchPresetConfig> = {
  destro_padrao: {
    id: 'destro_padrao',
    label: 'Destro Padrão',
    description: 'Analógico na esquerda, botões de ação na direita. Ergonomia ideal para destros.',
    joystickPosition: 'left',
    buttonsPosition: 'right',
    scale: 'normal',
  },
  canhoto_invertido: {
    id: 'canhoto_invertido',
    label: 'Canhoto Invertido',
    description: 'Analógico na direita, botões de ação na esquerda. Ergonomia espelhada para canhotos.',
    joystickPosition: 'right',
    buttonsPosition: 'left',
    scale: 'normal',
  },
  botoes_grandes: {
    id: 'botoes_grandes',
    label: 'Botões Grandes',
    description: 'Botões e analógico com escala ampliada (+30%) e maior área de toque para máxima acessibilidade.',
    joystickPosition: 'left',
    buttonsPosition: 'right',
    scale: 'large',
  },
};

export interface KeyBindingConfig {
  actionId: string;
  name: string;
  category: 'Movimentação' | 'Ações Principais' | 'Visão & HUD' | 'Cinto Rápido';
  key: string;
  label: string;
  secondaryKey?: string;
  secondaryLabel?: string;
}

export const DEFAULT_KEY_BINDINGS: Record<string, KeyBindingConfig> = {
  move_forward: {
    actionId: 'move_forward',
    name: 'Avançar (Frente)',
    category: 'Movimentação',
    key: 'KeyW',
    label: 'W',
    secondaryKey: 'ArrowUp',
    secondaryLabel: '↑',
  },
  move_backward: {
    actionId: 'move_backward',
    name: 'Recuar (Trás)',
    category: 'Movimentação',
    key: 'KeyS',
    label: 'S',
    secondaryKey: 'ArrowDown',
    secondaryLabel: '↓',
  },
  move_left: {
    actionId: 'move_left',
    name: 'Mover Esquerda (Strafe)',
    category: 'Movimentação',
    key: 'KeyA',
    label: 'A',
    secondaryKey: 'ArrowLeft',
    secondaryLabel: '←',
  },
  move_right: {
    actionId: 'move_right',
    name: 'Mover Direita (Strafe)',
    category: 'Movimentação',
    key: 'KeyD',
    label: 'D',
    secondaryKey: 'ArrowRight',
    secondaryLabel: '→',
  },
  sprint: {
    actionId: 'sprint',
    name: 'Correr / Acelerar',
    category: 'Movimentação',
    key: 'ShiftLeft',
    label: 'Shift',
    secondaryKey: 'ShiftRight',
    secondaryLabel: 'Shift Dir',
  },
  strafe_lock: {
    actionId: 'strafe_lock',
    name: 'Travar Strafe Lateral',
    category: 'Movimentação',
    key: 'KeyR',
    label: 'R',
    secondaryKey: 'AltLeft',
    secondaryLabel: 'Alt',
  },
  interact: {
    actionId: 'interact',
    name: 'Interagir / Pegar Item',
    category: 'Ações Principais',
    key: 'KeyE',
    label: 'E',
  },
  action_use: {
    actionId: 'action_use',
    name: 'Usar Ferramenta / Aplicar',
    category: 'Ações Principais',
    key: 'KeyX',
    label: 'X',
    secondaryKey: 'Space',
    secondaryLabel: 'Espaço',
  },
  stow_tool: {
    actionId: 'stow_tool',
    name: 'Guardar / Colocar na Bancada',
    category: 'Ações Principais',
    key: 'KeyQ',
    label: 'Q',
  },
  lower_shelf: {
    actionId: 'lower_shelf',
    name: 'Guardar Prateleira Baixa',
    category: 'Ações Principais',
    key: 'KeyB',
    label: 'B',
  },
  camera_view: {
    actionId: 'camera_view',
    name: 'Alternar Câmera 1P / 3P',
    category: 'Visão & HUD',
    key: 'KeyV',
    label: 'V',
  },
  phone: {
    actionId: 'phone',
    name: 'Celular do Paulão',
    category: 'Visão & HUD',
    key: 'KeyC',
    label: 'C',
    secondaryKey: 'Tab',
    secondaryLabel: 'Tab',
  },
  guide_toggle: {
    actionId: 'guide_toggle',
    name: 'Guia Próximo Passo',
    category: 'Visão & HUD',
    key: 'KeyH',
    label: 'H',
  },
  vapo_pressure: {
    actionId: 'vapo_pressure',
    name: 'Pressão Lavadora Vapo',
    category: 'Visão & HUD',
    key: 'KeyF',
    label: 'F',
  },
  slot_1: {
    actionId: 'slot_1',
    name: 'Cinto: Slot 1',
    category: 'Cinto Rápido',
    key: 'Digit1',
    label: '1',
  },
  slot_2: {
    actionId: 'slot_2',
    name: 'Cinto: Slot 2',
    category: 'Cinto Rápido',
    key: 'Digit2',
    label: '2',
  },
  slot_3: {
    actionId: 'slot_3',
    name: 'Cinto: Slot 3',
    category: 'Cinto Rápido',
    key: 'Digit3',
    label: '3',
  },
  slot_4: {
    actionId: 'slot_4',
    name: 'Cinto: Slot 4',
    category: 'Cinto Rápido',
    key: 'Digit4',
    label: '4',
  },
  slot_5: {
    actionId: 'slot_5',
    name: 'Cinto: Slot 5',
    category: 'Cinto Rápido',
    key: 'Digit5',
    label: '5',
  },
};

const TOUCH_PRESET_IDS: readonly TouchControlsPreset[] = [
  'destro_padrao',
  'canhoto_invertido',
  'botoes_grandes',
];

const KEY_BINDING_CATEGORIES = [
  'Movimentação',
  'Ações Principais',
  'Visão & HUD',
  'Cinto Rápido',
] as const;
// #endregion

export interface ControlsSettingsModalProps {
  isOpen: boolean;
  touchPreset: TouchControlsPreset;
  showTouchHud: boolean;
  keyBindings: Record<string, KeyBindingConfig>;
  onClose: () => void;
  onSelectTouchPreset: (presetId: TouchControlsPreset) => void;
  onToggleTouchHud: () => void;
  onRemapKeyBinding: (actionId: string, keyCode: string, displayLabel: string) => void;
  onRestoreDefaultBindings: () => void;
  showToast: (msg: string) => void;
}

// #region Controls Settings Modal Component
export const ControlsSettingsModal: React.FC<ControlsSettingsModalProps> = React.memo(
  ({
    isOpen,
    touchPreset,
    showTouchHud,
    keyBindings,
    onClose,
    onSelectTouchPreset,
    onToggleTouchHud,
    onRemapKeyBinding,
    onRestoreDefaultBindings,
    showToast,
  }) => {
    const [controlsSettingsTab, setControlsSettingsTab] = useState<'touch' | 'keyboard'>('touch');
    const [remappingActionId, setRemappingActionId] = useState<string | null>(null);

    useEffect(() => {
      if (!isOpen && remappingActionId !== null) {
        setRemappingActionId(null);
      }
    }, [isOpen, remappingActionId]);

    // #region Key Remapping Capture Effect
    useEffect(() => {
      if (!remappingActionId) return;

      const handleCaptureKey = (e: KeyboardEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (e.key === 'Escape') {
          setRemappingActionId(null);
          return;
        }

        let displayLabel = e.key.toUpperCase();
        if (e.code.startsWith('Key')) {
          displayLabel = e.code.replace('Key', '');
        } else if (e.code.startsWith('Digit')) {
          displayLabel = e.code.replace('Digit', '');
        } else if (e.code === 'Space') {
          displayLabel = 'Espaço';
        } else if (e.code.startsWith('Arrow')) {
          displayLabel = e.code.replace('Arrow', 'Seta ');
        } else if (e.code.startsWith('Shift')) {
          displayLabel = 'Shift';
        } else if (e.code.startsWith('Control')) {
          displayLabel = 'Ctrl';
        } else if (e.code.startsWith('Alt')) {
          displayLabel = 'Alt';
        }

        onRemapKeyBinding(remappingActionId, e.code, displayLabel);
        setRemappingActionId(null);
        showToast(`⌨️ Tecla [${displayLabel}] atribuída com sucesso!`);
      };

      window.addEventListener('keydown', handleCaptureKey, { capture: true });
      return () => {
        window.removeEventListener('keydown', handleCaptureKey, { capture: true });
      };
    }, [remappingActionId, onRemapKeyBinding, showToast]);
    // #endregion

    const handleCloseModal = useCallback(() => {
      setRemappingActionId(null);
      onClose();
    }, [onClose]);

    const handleSelectTouchTab = useCallback(() => {
      setRemappingActionId(null);
      setControlsSettingsTab('touch');
    }, []);

    const handleSelectKeyboardTab = useCallback(() => {
      setRemappingActionId(null);
      setControlsSettingsTab('keyboard');
    }, []);

    if (!isOpen) {
      return null;
    }

    return (
      <div
        data-testid="controls-settings-modal"
        className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm pointer-events-auto select-none"
      >
        <div className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-3xl border border-white/20 bg-slate-950 shadow-[0_25px_60px_rgba(0,0,0,0.9)] flex flex-col">
          {/* Cabeçalho */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-slate-900/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shadow-inner">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black tracking-wide text-white flex items-center gap-2">
                  Configurações de Controles
                </h2>
                <p className="text-xs text-slate-400">
                  Presets Touch Mobile & Remapeamento de Teclas do PC
                </p>
              </div>
            </div>
            <button
              type="button"
              data-testid="close-controls-settings-btn"
              onClick={handleCloseModal}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Fechar"
              aria-label="Fechar configurações de controles"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Abas */}
          <div className="flex border-b border-white/10 bg-slate-900/40 px-6 pt-3 gap-2">
            <button
              type="button"
              data-testid="tab-touch-presets"
              onClick={handleSelectTouchTab}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                controlsSettingsTab === 'touch'
                  ? 'border-amber-400 text-amber-300 bg-slate-950/80'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>Presets Touch (Mobile)</span>
            </button>
            <button
              type="button"
              data-testid="tab-keyboard-remap"
              onClick={handleSelectKeyboardTab}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                controlsSettingsTab === 'keyboard'
                  ? 'border-cyan-400 text-cyan-300 bg-slate-950/80'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Keyboard className="w-4 h-4" />
              <span>Teclado PC (Remapeamento)</span>
            </button>
          </div>

          {/* Conteúdo com Scroll */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {controlsSettingsTab === 'touch' ? (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-200 mb-1">
                    Selecione o Preset de Controle Touch
                  </h3>
                  <p className="text-xs text-slate-400">
                    Ajuste a ergonomia dos botões virtuais e do analógico para o seu estilo de pegada.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {TOUCH_PRESET_IDS.map((presetId) => {
                    const conf = TOUCH_PRESETS[presetId];
                    const isSelected = touchPreset === presetId;
                    return (
                      <button
                        key={presetId}
                        type="button"
                        data-testid={`preset-card-${presetId}`}
                        onClick={() => onSelectTouchPreset(presetId)}
                        className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 relative ${
                          isSelected
                            ? 'border-amber-400 bg-amber-950/40 shadow-[0_0_20px_rgba(245,158,11,0.25)]'
                            : 'border-white/10 bg-slate-900/60 hover:bg-slate-900 hover:border-white/20'
                        }`}
                      >
                        {isSelected && (
                          <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center font-bold text-xs">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        )}
                        <div>
                          <span className="text-2xl mb-1.5 block">
                            {presetId === 'destro_padrao'
                              ? '👉'
                              : presetId === 'canhoto_invertido'
                                ? '👈'
                                : '🔍'}
                          </span>
                          <h4 className="text-sm font-black text-white">{conf.label}</h4>
                          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                            {conf.description}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-300 font-medium">
                          <span>
                            {conf.joystickPosition === 'left' ? '🕹️ Joy: Esq' : '🕹️ Joy: Dir'}
                          </span>
                          <span>{conf.scale === 'large' ? '📐 +30% Escala' : '📐 Normal'}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Toggle de Visualização na Tela */}
                <div className="p-4 rounded-2xl border border-white/10 bg-slate-900/50 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">
                      Exibir Controles Virtuais Touch na Tela
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      Ativa o analógico e botões virtuais sobrepostos ao jogo (ideal para mobile e tablets)
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="toggle-touch-hud-visibility-btn"
                    onClick={onToggleTouchHud}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                      showTouchHud ? 'bg-amber-500' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        showTouchHud ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-200 mb-1">
                      Mapeamento de Teclas do PC
                    </h3>
                    <p className="text-xs text-slate-400">
                      Clique no botão da ação para registrar uma nova tecla. Pressione ESC para cancelar.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="restore-default-bindings-btn"
                    onClick={onRestoreDefaultBindings}
                    className="px-3 py-1.5 rounded-xl border border-rose-400/40 bg-rose-950/60 hover:bg-rose-900/80 text-rose-200 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restaurar Padrão</span>
                  </button>
                </div>

                {/* Categorias de Teclas */}
                {KEY_BINDING_CATEGORIES.map((category) => {
                  const actionsInCategory = Object.values(keyBindings).filter(
                    (b) => b.category === category
                  );
                  if (actionsInCategory.length === 0) return null;
                  return (
                    <div key={category} className="space-y-2">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 border-b border-white/10 pb-1">
                        {category}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {actionsInCategory.map((binding) => {
                          const isRemapping = remappingActionId === binding.actionId;
                          return (
                            <div
                              key={binding.actionId}
                              className="flex items-center justify-between p-2.5 rounded-xl border border-white/5 bg-slate-900/40 hover:bg-slate-900/80 transition-colors"
                            >
                              <span className="text-xs font-medium text-slate-200">
                                {binding.name}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {binding.secondaryLabel && (
                                  <span className="px-2 py-1 rounded-lg bg-slate-800 text-[11px] font-mono font-bold text-slate-400 border border-white/10">
                                    {binding.secondaryLabel}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  data-testid={`remap-btn-${binding.actionId}`}
                                  onClick={() => {
                                    if (isRemapping) {
                                      setRemappingActionId(null);
                                    } else {
                                      setRemappingActionId(binding.actionId);
                                    }
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-black border transition-all cursor-pointer ${
                                    isRemapping
                                      ? 'bg-amber-400 text-slate-950 border-amber-300 animate-pulse shadow-[0_0_12px_rgba(245,158,11,0.6)]'
                                      : 'bg-slate-800/90 hover:bg-slate-700 text-amber-300 border-amber-400/30'
                                  }`}
                                >
                                  {isRemapping ? 'Aperte a tecla...' : binding.label}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Rodapé */}
          <div className="px-6 py-3.5 border-t border-white/10 bg-slate-900/60 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              Preferências salvas automaticamente no dispositivo.
            </span>
            <button
              type="button"
              onClick={handleCloseModal}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-colors cursor-pointer shadow-lg"
            >
              Concluir
            </button>
          </div>
        </div>
      </div>
    );
  }
);

ControlsSettingsModal.displayName = 'ControlsSettingsModal';
// #endregion
