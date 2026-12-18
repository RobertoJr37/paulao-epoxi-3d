# Piso 3D: Adesivo 3D no Chão + Resina Cristal Transparente

Implementação isolada de um fluxo realista em 3 etapas para aplicação de adesivo/papel de parede 3D no piso de qualquer ambiente do simulador, finalizado com camada de resina cristal transparente PBR de vidro realista equilibrado. O sistema funciona de forma imediata no Simulador Livre e no Modo Campanha sem tocar no módulo de paredes, piso base, trenas, Showroom, prólogo, entregas, gavetas, bancada ou IK.

## User Review & Critical Decisions

> [!IMPORTANT]
> As 3 decisões principais de experiência e acabamento abaixo foram confirmadas na etapa de alinhamento e guiarão diretamente a implementação:

- **Acesso no HUD (Confirmado):** Botão compacto **Piso 3D** posicionado logo abaixo do botão **Modo Parede** no canto superior direito. Abrir o painel **Piso 3D** fecha automaticamente o painel de edição **Modo Parede** (e vice-versa) para evitar sobreposição visual, preservando ambos os acabamentos aplicados na cena 3D.
- **Ajuste de Imagem Própria (Confirmado):** Upload local via `FileReader` / URL de objeto com enquadramento centralizado **cover** (sem distorcer a proporção da arte) e botão rápido **Girar 90°** (`0° / 90° / 180° / 270°`) para alinhar a arte ao sentido da sala.
- **Brilho da Resina Cristal na Etapa 3 (Confirmado):** Acabamento **vidro realista equilibrado** (`MeshPhysicalMaterial` transparente com `clearcoat: 1.0`, `clearcoatRoughness: 0.03`, `roughness: 0.05`, reflexo nítido das luzes e janelas do ambiente sem ofuscar nem lavar as cores da arte 3D embaixo).

## 1. Overview & Core Concept

- **What It Does:** Permite revestir o piso útil do ambiente ativo com um adesivo 3D de alta nitidez (4 artes procedurais 3D + upload de imagem personalizada) através de um processo realista em 3 etapas: colagem em faixas alinhadas, alisamento com remoção visual de bolhas de ar e vitrificação progressiva com resina cristal transparente.
- **Target Audience / Persona:** Aplicadores e clientes explorando resultados de porcelanato líquido 3D em tempo real no Simulador Livre ou durante uma obra do Modo Campanha, sem precisar abrir gavetas da caixa de ferramentas.
- **Key Value:** Entrega impacto visual imediato de profundidade vítrea sobre artes 3D (com suporte a testes rápidos com a arte do próprio usuário), mantendo 100% de isolamento em relação ao piso base e ao sistema de paredes.

## 2. User Experience & Visual Design

### Key User Flows

1. **Ativação Imediata:** O usuário clica no botão **Piso 3D** (logo abaixo de **Modo Parede**). O painel compacto abre no canto superior direito exibindo área útil do piso (`m²`), percentual de cobertura da etapa ativa (`%`) e contorno guia discreto ao redor do piso útil na cena 3D.
2. **Escolha da Arte 3D:** O usuário seleciona uma das 4 artes procedurais em alta resolução (**Fundo do Mar 3D**, **Pedras & Cachoeira 3D**, **Mármore 3D Profundidade**, **Ilusão Geométrica 3D**) ou clica em **Carregar Imagem** para importar um arquivo local, podendo rotacionar a arte em passos de `90°` com visualização imediata.
3. **Etapa 1 — Adesivo 3D (Faixas Alinhadas):** Arrastando o mouse sobre o chão, segurando `R2` no controle ou clicando em **Aplicar Etapa**, o adesivo é desenrolado em faixas paralelas perfeitamente alinhadas, exibindo uma guia translúcida da faixa ativa e emendas limpas. Ao assentar cada faixa, surgem bolhas de ar sutis sobre o vinil recém-aplicado.
4. **Etapa 2 — Alisamento / Remoção de Bolhas:** Ao passar a espátula/cursor sobre o piso (ou usar `R2` / **Aplicar Etapa**), as bolhas de ar e vincos diminuem e desaparecem progressivamente até `0` bolhas restantes, deixando o adesivo completamente liso e pronto para receber a resina.
5. **Etapa 3 — Resina Cristal Transparente:** A camada vítrea transparente espalha-se progressivamente sobre o adesivo 3D (por pincelada contínua ou **Aplicar Etapa**), ativando reflexos especulares das luzes da sala e profundidade de vidro sobre o desenho sem encobrir sua nitidez.
6. **Limpeza & Saída Limpa:** O botão **Limpar Piso 3D** remove exclusivamente o adesivo 3D e a resina cristal do ambiente ativo (sem afetar paredes nem o piso padrão). Fechar o painel mantém o piso 3D aplicado totalmente visível na cena e devolve imediatamente o controle normal de câmera e movimentação.

### Visual Identity & Theme

- **Aesthetic Direction:** Utilitário técnico escuro de alta precisão, harmonizado com o painel **Modo Parede**, mantendo o centro do viewport 3D 100% desobstruído.
- **Color Palette & Mood:** Superfície escura translúcida opaca (`bg-slate-950/95` com bordas finas `border-slate-700/80` — sem `backdrop-blur` sobre WebGL), acento principal ciano-esmeralda (`emerald-400` / `cyan-400`) exclusivo do **Piso 3D** para distinção imediata em relação ao azul/âmbar do **Modo Parede**, e texto principal branco/cinza-claro de alto contraste.
- **Typography & Hierarchy:** Mesma família tipográfica do simulador, títulos concisos em negrito, rótulos de uma linha (`whitespace-nowrap`), e numerais tabulares (`tabular-nums`) para área em `m²`, faixas aplicadas, contagem de bolhas e `%` de cobertura.
- **Component Styling & Layout:** Botão colapsado logo abaixo do gatilho **Modo Parede** (`right-4`), expandindo em painel vertical compacto (`312px`) com seções limpas sem badges/pílulas estáticas e sem pontos pulsantes decorativos.

### Interactive Feedback & Motion

- Mira 3D sobre o plano do piso acompanhando o mouse ou a frente do Paulão (guia retangular de faixa na Etapa 1, espátula/anel verde na Etapa 2, anel cristal azulado na Etapa 3).
- Retorno visual imediato (`< 150ms`) em todas as barras de progresso, troca de artes e botão **Girar 90°**, com fallback seguro caso o usuário selecione um arquivo de imagem inválido.

## 3. Key Product Decisions & Trade-Offs

- **Camadas Duplas Separadas no Eixo Y com Adaptação por Ambiente**
  - *Chosen Approach:* Dois planos dedicados independentes sobre a área útil do piso de cada sala: camada de **Adesivo 3D** em `floorBaseY + 0.0038m` (`alphaTest` + `polygonOffsetFactor: -3`) e camada de **Resina Cristal** em `floorBaseY + 0.007m` (`transparent: true`, `depthWrite: false`, `polygonOffsetFactor: -5`, `renderOrder` superior), respeitando inclusive a bancada elevada de `1 m²` na Escola (`y = 0.043m`) e o recuo exato das paredes para nunca atravessar rodapés ou móveis.
  - *Why:* Elimina completamente z-fighting com o piso base (`floorBeforeMesh` em `0.000m` e `floorAfterMesh` em `0.0024m`) e garante que a camada vítrea gere reflexo físico real acima do desenho sem alterar o piso original.
  - *Alternatives Considered:* Misturar a arte 3D na textura do piso base foi descartado para respeitar 100% a regra de isolamento e permitir limpar o Piso 3D sem afetar o resto da sala.

- **Resina Cristal Equilibrada com `MeshPhysicalMaterial` (Sem Overhead de `transmission`)**
  - *Chosen Approach:* Usar `MeshPhysicalMaterial` com `transparent: true`, máscara alfa dinâmica no canvas de resina (controlando exatamente onde a resina cristal já foi espalhada), `clearcoat: 1.0`, `clearcoatRoughness: 0.03`, `roughness: 0.05`, `reflectivity: 1.0`, `ior: 1.52`, `envMapIntensity: 1.45` e leve tintura vítrea cristalina nas bordas da pincelada.
  - *Why:* Mantém 60 FPS mesmo em GPUs integradas ou WebGL em software (onde `transmission` forçaria um render pass extra da cena inteira), entregando reflexos especulares fortes das luzes/janelas sem ofuscar a arte 3D abaixo.
  - *Alternatives Considered:* `transmission: 1.0` foi descartado pelo custo de render pass duplo e risco de borrão sobre a textura de alta nitidez.

- **Artes 3D Procedurais 1024×1024 + Normal/Bump Sutil & Upload Local Seguro**
  - *Chosen Approach:* Gerar sob demanda (com cache e `dispose` limpo) 4 canvases procedurais de `1024×1024` com perspectiva, sombras projetadas e `normalMap` derivado por filtro Sobel; para imagem própria, carregar localmente via `FileReader` em um elemento `Image`, desenhar em canvas `1024×1024` com recorte proporcional centralizado (`cover`) e aplicar rotação em incrementos de `90°`.
  - *Why:* Zero dependência de rede ou arquivos externos, nitidez excelente mesmo em ângulos rasos (`SRGBColorSpace` + `anisotropy`), e pré-visualização instantânea de qualquer arte do usuário.
  - *Alternatives Considered:* URLs externas foram descartadas pela regra de zero dependência externa.

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌────────────────────────────────────────────────────────────────────┐
│                          App Shell (HUD)                           │
│  ┌─────────────────────────┐    ┌───────────────────────────────┐  │
│  │  Botão / Painel         │    │  Botão / Painel               │  │
│  │  Modo Parede (intacto)  │◄──►│  Piso 3D (logo abaixo)        │  │
│  │  (abre um, fecha outro) │    │  • Telemetria m² / %          │  │
│  └─────────────────────────┘    │  • 4 Artes 3D + Upload + 90°  │  │
│                                 │  • Etapas 1 / 2 / 3           │  │
│                                 │  • Aplicar Etapa / Limpar     │  │
│                                 └───────────────┬───────────────┘  │
└─────────────────────────────────────────────────┼──────────────────┘
                                                  │ Assinatura reativa + ações
┌─────────────────────────────────────────────────▼──────────────────┐
│                Scene Engine (Integração Não-Invasiva)              │
│  • Interceptação de ponteiro/R2 apenas quando Piso 3D está ativo   │
│  • Pausa temporária do OrbitControls apenas durante traço no piso  │
│  • Sincronização em setEnvironment / setGameMode / dispose         │
└─────────────────────────────────────────────────┬──────────────────┘
                                                  │
┌─────────────────────────────────────────────────▼──────────────────┐
│            Módulo Dedicado de Piso 3D (Isolado na Cena)            │
│  ┌───────────────────────────┐   ┌──────────────────────────────┐  │
│  │ Biblioteca de Artes 3D    │   │ Camadas por Ambiente (3D)    │  │
│  │ • Fundo do Mar 3D         │   │ • Malha Adesivo (+0.0038m)   │  │
│  │ • Pedras & Cachoeira 3D   ├──►│   Canvas dinâmico + bolhas   │  │
│  │ • Mármore 3D Profundidade │   │ • Malha Cristal (+0.0070m)   │  │
│  │ • Ilusão Geométrica 3D    │   │   MeshPhysicalMaterial PBR   │  │
│  │ • Upload Local (cover+90°)│   │ • Mira 3D + Guia de Faixa    │  │
│  └───────────────────────────┘   └──────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **Configuração Ativa (`FloorWallpaperConfig`):**
  - `stage`: `'strips' | 'smoothing' | 'crystal_resin'`
  - `artId`: `'ocean_3d' | 'stones_waterfall_3d' | 'marble_depth_3d' | 'geo_abyss_3d' | 'custom'`
  - `customImageRotationDeg`: `0 | 90 | 180 | 270`
  - `customImageLabel`: nome do arquivo carregado (ou nulo)
  - `brushSizeM`: raio operacional da espátula/rodo de resina cristal
- **Estado por Ambiente (`FloorWallpaperSlot`):**
  - Dimensões exatas do piso útil (`widthM`, `depthM`, `areaM2`, `baseY`)
  - Progresso por faixa alinhada (`stripCount`, `stripProgress[]`)
  - Lista de bolhas de ar (`u`, `v`, `radiusPx`, `stripIndex`, `smoothed`)
  - Grade de cobertura da Resina Cristal (`40 × 40` células) + canvas RGBA de máscara vítrea
- **Snapshot para o HUD (`FloorWallpaperHudState`):**
  - `enabled`, `envId`, `areaM2`, `stripsApplied`, `totalStrips`, `stickerPct`, `bubblesRemaining`, `bubblesTotal`, `smoothingPct`, `resinPct`, `activeStagePct`, `hasCustomImage`, `customImageError`, `config`.

### Interactive Component & State Mapping

- **Alternância Segura entre Painéis:** Ativar **Piso 3D** desativa o modo de edição de **Modo Parede** (e vice-versa) mantendo ambos os revestimentos aplicados 3D visíveis; fechar **Piso 3D** oculta apenas a mira/moldura guia e libera imediatamente a câmera e movimentação padrão.
- **Entrada Unificada no Chão (Mouse + Controle R2 + Botão Rápido):**
  - Clique esquerdo/arraste sobre o plano do piso (somente com **Piso 3D** ativo) executa a etapa corrente com interpolação contínua entre posições UV e pausa temporária do `OrbitControls` apenas durante o traço.
  - Gatilho `R2` no controle aplica no ponto à frente do Paulão ou no centro da câmera sobre o chão.
  - Botão **Aplicar Etapa** executa instantaneamente a etapa ativa (100% das faixas, remoção completa das bolhas ou cobertura integral de resina cristal) para testes ágeis.
- **Upload e Rotação 90°:** O input de arquivo valida tipo `image/*`, decodifica a imagem no navegador sem envio externo, renderiza em canvas `1024×1024` com corte proporcional `cover` centralizado e atualiza imediatamente as faixas já aplicadas ao clicar em **Girar 90°** (com mensagem clara de erro caso o arquivo não seja uma imagem válida).
- **Limpeza Isolada (`Limpar Piso 3D`):** Zera faixas, bolhas, grade de resina cristal e limpa ambos os canvases do ambiente ativo sem tocar em `wallApplication3D`, piso base ou móveis.
