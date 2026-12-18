# REGRAS DE SEGURANÇA INVIOLÁVEIS - PAULAÇÃO EPÓXI 3D

Este documento contém as regras de segurança obrigatórias que devem ser respeitadas em todas as edições e manutenções do projeto.

## 1. Escopo e Travas de Integridade
- **Lógica de Pesos e Mistura:** Preservar integralmente a lógica de proporção 2:1, os 4 passos e o limite crítico >5% da Estação de Mistura em `src/scene/workstation.ts`.
- **Logística e Snap:** Preservar rigorosamente a mecânica de Snap do Palete em `src/scene/jobsiteLogistics3D.ts`.
- **Laudo Técnico e Teardown:** Preservar intacto o Laudo Técnico unificado e a rotina segura de teardown (incluindo `paulao?.disposePaulaoBodyEnvVisuals?.()`) em `src/scene/engine.ts`.
- **Calibração e DevPanel:** Preservar todas as abas e o atalho F9 em `src/components/DevCalibrationPanel.tsx` e `src/scene/devCalibration.ts`.
- **Showroom e PBR:** Preservar o piso PBR Reflector e a comparação interativa 50/50 em `src/scene/portfolioShowroom.ts`.

## 2. Escalas Oficiais
- **Soprador Térmico:** Preservar estritamente as escalas oficiais de `soprador_termico`: **0.56x** em 1ª pessoa e **0.35m** em 3ª pessoa e no chão.

## 3. Proteção de Arquivos e Assets
- **Proibido Excluir sem Validação:** É estritamente proibido apagar arquivos `*.test.ts` em `src/utils/`, `src/shims/react-three-fiber.ts` ou arquivos em `public/sprites/` sem verificar exaustivamente referências ativas em `src/scene/paulao.ts` e `src/scene/engine.ts`.
- **Convenção de Assets:** Todos os arquivos em `public/` devem usar exclusivamente letras minúsculas, sem acentos, espaços ou cedilha para evitar erros 404 em ambientes de produção (como Vercel).

## 4. Anti-Timeout e Performance de Edição
- **Limite por Rodada:** Editar no máximo **1 arquivo gigante por rodada** (`workstation.ts`, `paulao.ts`, `engine.ts` ou `room.ts`).
- **Validação Obrigatória:** Após qualquer alteração, executar obrigatoriamente `npx tsc --noEmit` e `compile_applet`, garantindo build 100% limpo com 0 erros.

## Padrões Arquiteturais Obrigatórios (Anti-Regressão)
1. **Casca Visual vs. Chassi (`customRooms.ts` + `legacyLoftShell`):** Nunca apagar `room.ts` nem remendar paredes antigas; novos cômodos devem usar casca isolada em `customRooms.ts` preservando o piso receptor de resina e câmeras macro.
2. **Colisão Autoritativa (`AuthoritativeRoomBounds`):** Em cômodos compactos/customizados, nunca remendar heurísticas legadas (`cornerPos`/`areaM2`); impor hard clamp no final absoluto do `update()` em `paulao.ts` e na câmera 3P, voltando a `null` no Simulador Livre.
3. **Whitelist Declarativa em `workstation.ts` (Proibido Blacklist):** Nunca ocultar props de campanha por blacklist (vaza com GLBs assíncronos e `update()`); usar Whitelist por `userData.loadoutRole` nos filhos diretos de `this.container`, controlando apenas `child.visible` (jamais `remove()`) + guarda de raycast em ancestrais visíveis.

## MODO TURBO INTELIGENTE (MATRIZ DE EXECUÇÃO ADAPTATIVA ANTI-REGRESSÃO)

### 1. Regra Geral de Classificação
O Modo Turbo nunca deve ser aplicado de forma cega em mudanças acopladas. Antes de editar, classificar obrigatoriamente a tarefa em um dos 3 níveis abaixo:

- **Nível 1 — Modo Turbo Cirúrgico (Ajuste Local Puro):** Usar apenas para constantes, textos, cores, UI isolada ou offsets locais com janela `startLine-endLine` conhecida e sem consumidores externos. Leitura restrita a `Lxxx-Lyyy` do arquivo alvo; escrita em 1 arquivo; validação enxuta (`npx tsc --noEmit` + `compile_applet`).
- **Nível 2 — Modo Cirúrgico com Leitura de Consumidor (Obrigatório para Sistemas Acoplados):** Usar sempre que a mudança tocar em `userData`, hierarquia de sockets 1P/3P, clones `.glb`, IK/ossos Mixamo, eventos/flags entre `App.tsx`, `engine.ts`, `paulao.ts`, `workstation.ts`, `glbModelManager.ts` ou `mixingStation.ts`. Permite leitura **somente-leitura** do consumidor/produtor relacionado antes de editar **apenas 1 arquivo** alvo.
- **Nível 3 — Modo Estrutural Completo:** Usar ao criar/mover `#region`, extrair módulos ou alterar contratos globais. Exige leitura de `MAPA_ARQUITETURA.md`, backup `.zip` prévio e atualização do mapa (`npm run mapa`) ao concluir.

### 2. Travas Invioláveis em Todos os Níveis
- **Zero-GC Absoluto:** Proibida alocação de objetos/vetores/closures em loops críticos (`update()` / `requestAnimationFrame`).
- **Proibido `.remove()`:** Jamais remover nós Three.js da cena/container em tempo de execução; alternar exclusivamente `child.visible` e raycasting.
- **Proibido Botão Automático `Fix`:** Toda edição deve ser cirúrgica, consciente e orientada a linhas específicas.
- **Cadência de Edição:** No máximo 1 arquivo editável + 1 micro-objetivo por rodada.
- **Contratos do Core Preservados:** Proporção da Balança 2:1, `AuthoritativeRoomBounds`, Whitelist da Obra 01, atalho de calibração `F9` e escalas oficiais do `soprador_termico` (`0.56x` em 1P / `0.35m` em 3P e chão).

### 3. Regra das 2 Tentativas (Anti-Loop)
Se o mesmo bug persistir após 2 tentativas cirúrgicas consecutivas, **interromper imediatamente remendos locais**. Escalar o diagnóstico para análise matemática/arquitetural formal antes de propor qualquer nova edição.
