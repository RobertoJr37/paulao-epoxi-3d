# Entregador Animado (Draco GLB + Mixamo) na Entrega pela Porta

Substituição cirúrgica do modelo estático antigo do entregador pelo novo modelo Draco GLB animado com rig Mixamo registrado como **`entregador`**, mantendo intacto todo o fluxo de abertura automática da porta, espera com 3 zonas demarcadas, colisão sólida e fechamento automático.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> As preferências abaixo foram confirmadas na etapa de alinhamento e serão aplicadas diretamente na implementação.

- **Orientação Frontal Confirmada:** Padrão Mixamo (`+Z` olhando para dentro da sala e para as alças do carrinho), respeitando eventual ajuste manual de rotação Y configurado no painel F9.
- **Altura Realista Confirmada:** Mesma estatura do Paulão (**~1,78 m**), com apoio exato dos pés em `y = 0` via `THREE.Box3()` sobre malhas visíveis.
- **Braços em Pedidos Leves (Caixa 5 kg) Confirmado:** Ajuste aditivo suave nos ombros e antebraços para segurar a caixa à frente durante o transporte, retornando à pose natural quando ocioso ou sem carga.
- **Regra de Isolamento Estrita:** Nenhuma alteração no HUD "Revestimentos 3D", sistema de paredes/piso 3D, piso base, trenas, Showroom, prólogo, caixa de ferramentas, lixeira, bancada ou IK manual do Paulão na porta/janela.

---

## 1. Overview & Core Concept

- **What It Does:** Atualiza o pipeline de carregamento de modelos GLB e o controlador de entrega na porta para preservar as animações embutidas do novo `entregador` Draco/Mixamo, clonar corretamente sua malha com esqueleto (`SkinnedMesh`), alternar suavemente entre **caminhar** e **olhar ao redor**, e posicionar os braços de forma natural tanto ao empurrar o carrinho quanto ao carregar uma caixa leve.
- **Target Audience / Persona:** Jogador (Simulador Livre e Campanha) que realiza pedidos de reposição pelo Celular do Paulão e acompanha a chegada, espera e descarga do entregador na sala.
- **Key Value:** Elimina o aspecto rígido do entregador estático com prancheta, trazendo movimento orgânico sincronizado ao deslocamento real sem efeito de deslizar no piso e sem duplicar ou vazar o modelo fora do fluxo de entrega.

---

## 2. User Experience & Motion Design

### Key User Flows (Sem Quebrar o Fluxo Atual)

1. **Pedido Confirmado → Porta Abre → Chegada Caminhando:** Assim que a porta de correr abre, o novo entregador animado entra caminhando pelo vão com o ciclo de passada sincronizado à velocidade real (`timeScale` proporcional aos m/s) e sem balanço artificial vertical sobreposto.
2. **Espera na Porta (Escolha das 3 Zonas):** Ao parar na entrada da sala, o mixer faz `crossFadeTo` (~0,25 s) para a animação de **olhar ao redor / idle** em loop suave enquanto as 3 zonas luminosas ficam disponíveis.
3. **Transporte até a Zona Escolhida:**
   - *Pedido Pesado (com carrinho):* Transição suave para **caminhar**, aplicando um ajuste aditivo sutil nos ombros e antebraços Mixamo após `mixer.update(delta)` para posicionar as mãos junto às alças do carrinho sem deformar a malha.
   - *Pedido Leve (1 caixa de 5 kg):* Transição suave para **caminhar** com ajuste aditivo suave nos braços para segurar a caixa à frente do tronco.
4. **Descarga, Retorno e Saída:** Na descarga, retorna brevemente ao clipe **olhar ao redor / idle** com braços livres; depois caminha de volta até o vão da porta (com o carrinho vazio ou mãos livres), sai por trás da folha da porta, fica `visible = false` (pausando o `AnimationMixer` para custo zero de CPU) e a porta fecha suavemente.

### Visual Consistency & Grounding

- **Escala e Apoio dos Pés:** Medição rigorosa via `THREE.Box3()` sobre malhas visíveis após a clonagem esquelética, normalizando a altura para **1,78 m** e apoiando `min.y` exatamente em `y = 0` para que os pés toquem o piso sem afundar nem flutuar.
- **Eliminação Total do Modelo Antigo:** Qualquer registro antigo estático de entregador no cache de GLBs perde prioridade automaticamente para o registro animado (com `animations.length > 0` e mais recente), garantindo zero duplicação na cena e mantendo o entregador antigo legado completamente descartado/oculto.

---

## 3. Key Product Decisions & Trade-Offs

- **Clonagem Esquelética (`SkeletonUtils.clone`) vs. `.clone(true)`**
  - *Chosen Approach:* Usar `SkeletonUtils.clone` sempre que o modelo de entrega contiver `SkinnedMesh` ou animações embutidas.
  - *Why:* O `.clone(true)` padrão do Three.js mantém o `SkinnedMesh` vinculado aos ossos do modelo-base fora da cena, impedindo que o `AnimationMixer` deforme a malha clonada.
  - *Alternatives Considered:* Montar diretamente a cena original do cache — descartado para evitar mutação de estado compartilhado em recargas ou troca de ambiente.

- **Detecção Resiliente dos 2 Clipes de Animação**
  - *Chosen Approach:* Inspecionar `gltf.animations` preservados no cache com busca case-insensitive por padrões de caminhada (`walk`, `caminh`, `andar`, `stride`, `march`) e espera (`idle`, `look`, `olhar`, `relax`, `wait`, `stand`, `breathe`). Se vierem nomes genéricos do Tripo3D/Mixamo (ex.: `Animation_0`, `mixamo.com`), aplica fallback determinístico por índice e duração disponível sem nunca lançar erro.
  - *Why:* Exportações Draco/Tripo3D frequentemente renomeiam trilhas de animação; a detecção em duas camadas garante funcionamento imediato mesmo com nomes não padronizados.

- **Ajuste Aditivo Pós-Mixer nos Braços Mixamo (Suavizado por Damping)**
  - *Chosen Approach:* Localizar ossos de ombro e antebraço de forma tolerante a prefixos (`mixamorigLeftArm`, `LeftArm`, `mixamorig:LeftArm`, etc.), interpolando um peso (`0..1`) via damping exponencial e aplicando rotações aditivas discretas em quaternions pré-alocados **após** `mixer.update(delta)`.
  - *Why:* Mantém a animação natural de pernas, quadril, coluna e cabeça intactas, evitando esticar ou quebrar a malha ao segurar o carrinho ou a caixa leve, e libera totalmente os braços ao entrar em espera ou voltar de mãos vazias.

- **Priorização Automática do Novo GLB Animado**
  - *Chosen Approach:* Quando houver mais de um GLB identificado como `entregador` no gerenciador local, priorizar automaticamente o que possui animações esqueléticas embutidas (e, em empate, o mais recente), removendo qualquer duplicata estática solta no cenário.
  - *Why:* Evita que o modelo antigo com prancheta continue aparecendo caso ainda exista salvo no navegador do usuário.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    Pipeline de GLB Draco + Animações                    │
│  GLTFLoader + DRACOLoader ──► parseGltfWithDracoFallback                │
│         │                                                               │
│         ├──► parsedModelsCache (Cena 3D)                                │
│         └──► parsedAnimationsCache (THREE.AnimationClip[])              │
│                        │                                                │
│                        ▼                                                │
│     Registro de Entrega (`delivery_man` prioriza GLB animado)           │
│     cloneNormalizedDeliveryGlb() ──► SkeletonUtils.clone + Box3 (1.78m) │
│                        │                                                │
│                        ▼                                                │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │               Controlador do Entregador na Porta                  │  │
│  │                                                                   │  │
│  │  • THREE.AnimationMixer (atualiza APENAS quando root.visible)     │  │
│  │  • Seletor de Clipes: walkAction ◄── crossFade (0.25s) ──► idle   │  │
│  │  • Sincronia de Passada: walkAction.timeScale = speed / baseSpeed │  │
│  │  • Pós-Mixer Mixamo (quaternions pré-alocados, zero GC):          │  │
│  │      - Empurrando carrinho ──► ajuste sutil ombros/antebraços     │  │
│  │      - Caixa leve 5 kg    ──► ajuste suave para segurar à frente  │  │
│  │      - Espera / vazio     ──► peso 0 (pose livre do clipe)        │  │
│  │  • Zonas 3D, Rotas, Colisão Sólida e Porta Automática preservados │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Data Model & Lifecycle

- **Cache de Clipes por Modelo:** Cada GLB carregado via `DRACOLoader` passa a armazenar seus `AnimationClip[]` junto ao grafo da cena e expô-los no resultado de clonagem normalizada de entrega.
- **Máquina de Estados de Animação:**
  - `arriving_door`, `moving_to_zone`, `returning_to_door`, `exiting_door` → clipe **caminhar** com `timeScale` proporcional à velocidade instantânea real (`distanceMoved / delta`, suavizado e limitado a faixa natural `0.65–1.45`).
  - `waiting_selection`, `unloading` → clipe **olhar ao redor / idle** com `crossFadeTo(..., 0.25, false)` e `timeScale = 1.0`.
  - `idle` (`root.visible = false`) → mixer pausado/não atualizado para economia total de CPU.
- **Limpeza de Recursos (`dispose` e recarga de GLB):** Ao trocar ou recarregar o GLB `entregador` no F9 ou ao encerrar a cena, o `AnimationMixer` anterior tem `stopAllAction()` e `uncacheRoot(...)` executados antes de montar o novo rig, evitando vazamento de memória e modelos duplicados.
- **Remoção de Resquícios do Entregador Antigo:** Eliminação completa da malha estática legada não utilizada na cena principal e garantia de que o fallback procedural só exista se nenhum GLB `entregador` estiver carregado, sendo imediatamente substituído assim que o GLB hidratar do armazenamento.
