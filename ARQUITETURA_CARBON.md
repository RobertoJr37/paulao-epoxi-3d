# ARQUITETURA CARBON - PAULÃO EPÓXI 3D (PAULAÇÃO SIMULATOR)

Documento técnico de arquitetura para consulta no 4 Carbon externo.

---

## 1. STACK E DEPENDÊNCIAS EXATAS

### Dependências (`package.json`)
- **Runtime:**
  - `@google/genai`: `^2.4.0`
  - `@tailwindcss/vite`: `^4.3.3`
  - `@vitejs/plugin-react`: `^6.1.1`
  - `dotenv`: `^17.2.3`
  - `express`: `^4.21.2`
  - `lucide-react`: `^0.546.0`
  - `motion`: `^12.23.24`
  - `react`: `^19.0.1`
  - `react-dom`: `^19.0.1`
  - `three`: `^0.187.0`
  - `vite`: `^8.3.0`
- **DevDependencies:**
  - `@playwright/test`: `^1.64.1`
  - `@types/express`: `^4.17.21`
  - `@types/node`: `^22.14.0`
  - `@types/react`: `^19.3.0`
  - `@types/react-dom`: `^19.3.0`
  - `@types/three`: `^0.187.0`
  - `autoprefixer`: `^10.4.21`
  - `esbuild`: `^0.25.0`
  - `tailwindcss`: `^4.3.3`
  - `tsx`: `^4.21.0`
  - `typescript`: `^7.0.2`

### Scripts de Build / Validação
- `"dev"`: `vite --port=3000 --host=0.0.0.0`
- `"build"`: `vite build`
- `"preview"`: `vite preview`
- `"clean"`: `rm -rf dist server.js`
- `"lint"`: `tsc --noEmit`

### Configurações Críticas (`vite.config.ts` & `tsconfig.json`)
- **Vite:** Plugins `@tailwindcss/vite` e `@vitejs/plugin-react`. Deduplicação de `react`, `react-dom`, `three`. Alias `@react-three/fiber` apontando para `src/shims/react-three-fiber.ts`. `optimizeDeps` incluindo loaders do Three.js (`GLTFLoader`, `DRACOLoader`, `SkeletonUtils`).
- **TypeScript:** Target `ES2022`, module `ESNext`, `jsx: "react-jsx"`, `noEmit: true`, path aliases `@/*` para `./*`.

---

## 2. ÁRVORE DE ARQUIVOS E MAPA DE MÓDULOS

### Estrutura de `src/`
- `App.tsx` (4.6k linhas) — Orquestrador principal da aplicação React, UI overlays e troca de modos de jogo.
- `main.tsx` — Ponto de entrada React DOM.
- `index.css` — Estilos globais e `@import "tailwindcss";`.
- `types.ts` — Definições globais de tipos e interfaces.
- `scene/`:
  - `engine.ts` (~21.7k linhas) — Core Three.js render loop, câmera 3P, raycasting, física do Paulão, iluminação e interações globais.
  - `room.ts` (~13.4k linhas) — Gerenciamento multi-ambiente, paredes, janelas, piso e cortinas.
  - `workstation.ts` (~42.2k linhas) — Estação de mistura 2:1, balança, caldeirão, mini-games de resina e inventário de bancada.
  - `paulao.ts` (~29.9k linhas) — Rigging do personagem Paulão, animações, estados, IK, ferramentas e equipamentos equipados.
  - `customRooms.ts` (~2.8k linhas) — Cascas arquitetônicas isoladas (ex.: Obra 01 Dona Marta).
  - `portfolioShowroom.ts` (~3.7k linhas) — Cena de showroom isolada para portfólio 3D e render PBR.
  - `americanKitchen3D.ts` — Geração procedural da cozinha americana.
  - `apartmentJobsiteDetails3D.ts` — Detalhes estruturais de apartamentos.
  - `devCalibration.ts` — Painel de calibração F9.
  - `doorDeliveryActor3D.ts` — Ator de entrega de portas na obra.
  - `firstPersonMixerHands.ts` — Mãos em primeira pessoa para mistura de resina.
  - `floorCleaning.ts` — Lógica de limpeza e aspiração do piso.
  - `floorWallpaper3D.ts` — Aplicação de papéis de parede e texturas de piso.
  - `gallon3DModel.ts` — Modelo 3D de galões de primer/resina.
  - `glbModelManager.ts` — Pipeline de carregamento e cache de assets `.glb` com Draco.
  - `jobsiteLogistics3D.ts` — Logística de paletes e sacos de lixo 200L.
  - `menuShowcase.ts` — Vitrine 3D do menu principal.
  - `portfolioHybridPhoto2D.ts` / `portfolioPhotoPresets.ts` — Presets e fotos híbridas para showroom.
  - `roomArchitecture3D.ts` — Arquitetura detalhada de cômodos.
  - `textures.ts` — Geração procedural de texturas PBR (normal, roughness, albedo).
  - `toolboxDrop.ts` — Drop e inspeção da caixa de ferramentas 3D.
  - `wallApplication3D.ts` — Aplicação de revestimentos e pintura nas paredes.
  - `paulao/` & `workstation/` — Submódulos auxiliares.
- `components/`:
  - 29 componentes React para HUDs, modais (Laudo Técnico, Prólogo, Celular do Paulão, Inventário), barras de ferramentas e navegação.
- `utils/`:
  - 48 arquivos utilitários cobrindo áudio procedural, controle de gamepad, lógica de campanhas (`campaignV2.ts`), resolução de passos guiados, física de colisão, precificação e medição de trena.
- `data/`:
  - Lições de Mãos a Obra e cronograma de pontuação.
- `shims/`:
  - `react-three-fiber.ts` (shim de compatibilidade).

---

## 3. FLUXO DE ARQUITETURA E ESTADO

### Comunicação entre Módulos
- **`App.tsx`** gerencia o estado React de alto nível (`activeGameMode`, HUDs, modais, callbacks de progresso) e instancia o motor 3D em um container DOM via `engine.ts`.
- **`engine.ts`** inicializa o `THREE.WebGLRenderer`, `Scene`, `PerspectiveCamera` e `OrbitControls`, rodando o loop de animação (`requestAnimationFrame` / `afterDraw` em software WebGL).
- **`room.ts`** fornece o ambiente ativo (ex: `living_room`, `kitchen`, `bathroom`, `garage`), delegando a geometria para `customRooms.ts` quando for a Obra 01 (Dona Marta).
- **`workstation.ts`** processa a lógica industrial de pesagem 2:1, mistura, mini-games de resina e ferramentas de bancada.
- **`paulao.ts`** controla a movimentação, colisões autoritativas e estados visuais do personagem em 3ª pessoa.
- **Modos de Jogo (`activeGameMode`):** Campanha (`campaign`), Simulador Livre (`free`), Portfólio 3D (`portfolio`) e Mãos a Obra via carregamento dinâmico (`React.lazy`).

### Padrões Arquitetivos Ativos
1. **Chassi vs. Casca (`legacyLoftShell` + `customRooms.ts`):** Isolamento de cômodos compactos para evitar regressões nas paredes legadas.
2. **Colisão Autoritativa (`AuthoritativeRoomBounds`):** Hard clamp no final do `update()` de `paulao.ts` e na câmera 3P para cômodos customizados.
3. **Whitelist Declarativa (`applyObra01Whitelist`):** Controle por `userData.loadoutRole` e `child.visible` nos filhos diretos do container, evitando remoção de nós assíncronos.
4. **Painel Dev (`F9` / `devCalibration.ts`):** Calibração em tempo real de posições, câmeras e iluminação.
5. **Pipeline `.glb` Draco (`glbModelManager.ts`):** Carregamento otimizado de assets 3D compactos.

---

## 4. ASSETS E CONVENÇÕES (`public/`)

### Modelos 3D (`public/models/`)
- `espatula.glb`
- `galao_resina_sem_tampa.glb`
- `joelheira.glb`
- `oculos_protecao.glb`
- `paulao_expressoes.glb`
- `regua_nivel.glb`
- `sapato_prego.glb`
- `soprador_termico.glb`

### Outras Pastas e Arquivos em `public/`
- `public/audio/`: Efeitos sonoros e áudio procedural.
- `public/images/`: Imagens e texturas estáticas.
- `public/sprites/`: Sprites 2D do Paulão e UI (ex: `image_-AiXqU.png`, `aspirador.png`).
- `public/portfolio/`: Assets do showroom.
- Raiz de `public/`: `bg_rua_fundo.svg`, `fg_janela_rua.svg`, `vista_dona_marta.jpg`.

### Convenção de Nomes
- **Estrito:** Todos os arquivos em `public/` usam exclusivamente letras minúsculas, sem acentos, espaços ou cedilha para evitar erros 404 em produção (Vercel).

---

## 5. TRAVAS DE SEGURANÇA E RESTRIÇÕES INVIOLÁVEIS

Resumo direto de `REGRAS_SEGURANCA.md`:
1. **Lógica de Pesos e Mistura:** Preservar integralmente a proporção 2:1, os 4 passos e o limite crítico >5% na Estação de Mistura (`workstation.ts`).
2. **Logística e Snap:** Preservar rigorosamente a mecânica de Snap do Palete (`jobsiteLogistics3D.ts`).
3. **Laudo Técnico e Teardown:** Preservar o Laudo Técnico unificado e a rotina segura de teardown (`paulao?.disposePaulaoBodyEnvVisuals?.()`) em `engine.ts`.
4. **Calibração e DevPanel:** Preservar abas e atalho F9 (`DevCalibrationPanel.tsx` e `devCalibration.ts`).
5. **Showroom e PBR:** Preservar piso PBR Reflector e comparação 50/50 (`portfolioShowroom.ts`).
6. **Escalas Oficiais:** Soprador térmico estritamente a **0.56x** em 1ª pessoa e **0.35m** em 3ª pessoa/chão.
7. **Proteção de Assets e Código:** Proibido excluir arquivos de teste sem validação cruzada; proibido alocar objetos (`new THREE.*`) dentro de loops por frame para evitar Garbage Collection e quedas de FPS.

---

## 6. FICHA DE BOLSO (MÁXIMO 20 LINHAS)

```
[CARBON POCKET SHEET]
Stack: React 19, Vite, Three.js r187, Tailwind CSS v4, TS.
Core Engine: src/scene/engine.ts (~21.7k lines), workstation.ts (~42k), paulao.ts (~29k), room.ts (~13k).
Obra 01 (Dona Marta): Spawn (x:0, y:0, z:-0.45) rotation y=Math.PI (-Z).
Camera 3P Obra 01: Initial pos (x:0, y:1.62, z:1.25), target (x:0, y:1.15, z:-0.45), max Z <= 1.65.
GuideWallStripMesh: Visible = false in Obra 01 (killed to prevent floating cyan artifact in room gap).
Safety Rules: Zero 'new THREE.*' in frame loops; respect 2:1 mixing ratio; strict lowercase public assets.
Build & Validate: npm run build, npx tsc --noEmit (0 errors).
```
