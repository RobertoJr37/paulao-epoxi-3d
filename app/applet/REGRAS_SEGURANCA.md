# Regras de Segurança e Manutenção Cirúrgica - EpóxiPro 3D

Este documento define as travas obrigatórias de proteção e o protocolo de manutenção cirúrgica para o desenvolvimento e evolução do simulador **EpóxiPro 3D**.

## Módulos Protegidos (Proibido Alterar Sem Pedido Explícito)
Qualquer modificação não solicitada nos seguintes sistemas estruturais é estritamente proibida:
1. **Movimentação & Física de Personagem** (andar, correr, strafe R1, gravidade, colisões).
2. **Câmera 1ª / 3ª Pessoa** (sem mira central forçada, transições suaves, órbita).
3. **IK (Cinemática Inversa)** (braços, punhos, portas de 2 folhas, janelas articuladas).
4. **Controles** (teclado, mouse, suporte a gamepad PlayStation/Xbox/Switch nos menus e gameplay).
5. **Sistema das Duas Trenas** (Trena a Laser com referência traseira e Trena Manual 3D com fita amarela e encoste de +7,5 cm).
6. **Balança Digital 2:1** (`1,2 kg/m²`, proporção de resina e endurecedor).
7. **Showroom ("Portfólio & Visualização")** e upload 3D de texturas personalizadas.
8. **Telemetria de Poeira & Janela** (estado aberto/fechado da janela conectado à poeira e vento).
9. **Checklist Compacto & Relatório de Entrega** (critérios de aprovação mínima, notas de 0 a 5 estrelas, z-index de modais).
10. **HUD, Caixinha Bluetooth com streaming salvo e Trilha Sonora**.
11. **Gavetas, Bancadas e Logística de Caixas / Lona Preta**.
12. **Marco Beta Inicial Validado (Módulos Blindados)**:
    - *Trena a Laser & Limpeza*: Trena a laser blindada contra bancada/móveis; Aspirador consolidado em 100% definitivo e eliminação definitiva do Rodo flutuante.
    - *Utilidade Guiada & Laudo*: Curadoria e pontuação no Laudo de Cortina (Etapa 1), Régua de Nível (Etapa 1) e Fita Crepe nos rodapés (Etapa 3).
    - *Assinatura Profissional*: Assinatura técnica na capa e no rodapé do Laudo Técnico.
    - *Etapa 2 & Etapa 5/6*: Desengraxante, Lavadora Vapo, Secagem, Lixadeira, Aspirador, Pot Life, Soprador e Laudo unificado.

## Protocolo de Manutenção Cirúrgica
- **Modo Cirúrgico Obrigatório**: Alterar exclusivamente o componente ou arquivo alvo da tarefa solicitada.
- **Build Limpo**: Todo código adicionado deve compilar perfeitamente em TypeScript sem erros ou avisos de tipagem (`npx tsc --noEmit` + `compile_applet`).
- **Preservação de Estado**: Garantir compatibilidade com chaves de salvamento existentes e estabilidade do loop de renderização (60 FPS / sem alocações excessivas no render loop).
