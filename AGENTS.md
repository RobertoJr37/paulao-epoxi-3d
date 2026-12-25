# AGENTS.md — Paulão Epóxi 3D

Guia operacional enxuto para agentes de código neste repositório. Consulte também `REGRAS_SEGURANCA.md` e `MAPA_ARQUITETURA.md`.

## Stack
- **Frontend / 3D**: Three.js, TypeScript, React, Vite
- **Assets 3D**: GLB (compressão Draco em `public/draco/`)
- **Deploy / Mobile**: Vercel e Capacitor (Android `com.paulaoepoxi.app`)

## Ambiente Windows & Fluxo Git
- No PowerShell, usar sempre **`npm.cmd`** e **`npx.cmd`** (`npm.ps1` é bloqueado pela política de execução).
- Validar toda alteração com **`npx.cmd tsc --noEmit`** (0 erros).
- Manter commits pequenos no Git antes e depois de cada marco.

## Travas Invioláveis
- **Zero-GC estrito** em `update()` / `requestAnimationFrame` (proibido alocar `new THREE.Vector3()`, arrays ou objetos por frame; reutilizar temporários em escopo de módulo).
- **Proibido `.remove()`** em objetos da cena/DOM críticos fora do fluxo seguro (usar visibilidade/pool conforme `REGRAS_SEGURANCA.md`).
- **Preservar equipamentos & calibração**: `soprador_termico` (`0.56x` 1P / `0.35m` 3P), `bucket_2` e **Balança 2:1**.
- **Preservar limites e arquitetura**: `AuthoritativeRoomBounds`, **Whitelist** (`userData.loadoutRole`), `customRooms.ts` + `legacyLoftShell`.
- **Assinatura oficial**: `Paulo Roberto da Silva Junior • (11) 92510-2051`.
- **Regra PBR Epóxi**: diferenciar corante translúcido vs. pigmento opaco e respeitar a ordem/proporção **2:1**.

## Regra Anti-Regressão para Monólitos
Arquivos grandes (`src/scene/workstation.ts`, `src/scene/paulao.ts`, `src/scene/engine.ts`, `src/scene/room.ts`):
1. Consultar **`MAPA_ARQUITETURA.md`** (ou fazer busca pontual com `rg`/`Select-String`) **antes** de ler trechos específicos.
2. **Nunca** reescrever arquivos inteiros.
3. Alterar **1 arquivo** e **1 micro-objetivo** por turno.

## Uso de Modelos & Cotas (Terceiros 5h/Semanal)
- **Gemini (`Hydrogen` / `Carbon` / `Neon`)**: usar por padrão para triagem, buscas, patches, `npx.cmd tsc --noEmit` e commits.
- **Claude (cota de terceiros — janela 5h / semanal)**: reservar apenas para desempate arquitetural ou bug que falhou no Gemini, sempre com escopo fechado.

## Próximo Marco Prioritário (Entrega 19/12)
1. Finalizar o ajuste do `rolo_primer`.
2. Implementar o **Plano Tecnopoxi** no mesmo código-base:
   - Flag `TECNOPOXI_EDITION` / `VITE_EDITION=tecnopoxi_demo`
   - Tela dedicada em `realismMode='guided'`
   - Texturas Canvas 2D no Box de Prática
   - Build dos **2 APKs**: Demo Tecnopoxi + Público Completo (`com.paulaoepoxi.app`)

## Protocolo Anti-Queima de Cota (Antigravity / CLI)
- Nunca faca leitura ampla ou grep irrestrito em monolitos (src/scene/workstation.ts, src/scene/paulao.ts, src/scene/engine.ts, src/scene/room.ts, src/App.tsx).
- Antes de pedir edicao em trecho especifico, use .\scripts\ctx.ps1 -File <arquivo> -Pattern <termo> ou -Line <N> -Pad 35 para fixar a janela exata de linhas.
- Dentro do agente, valide apenas com 
px.cmd tsc --noEmit; reserve 
pm.cmd run build, cap sync e git para o PowerShell manual.
- Prefira Gemini Neon (Low) ou Claude Sonnet 5.5 (Low/Medium) no dia a dia e abra + New Conversation ao trocar de frente.