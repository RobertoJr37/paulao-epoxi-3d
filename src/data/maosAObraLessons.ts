export type MaosAObraStepId =
  | 'piso_ceramica'
  | 'movel_3d'
  | 'clima_dia_noite'
  | 'janela_hibrida'
  | 'mecanica_paulao';

export type MaosAObraDifficulty =
  | 'Iniciante'
  | 'Basico'
  | 'Intermediario'
  | 'Hibrido'
  | 'Avancado';

export interface MaosAObraCodeLine {
  lineNumber: number;
  code: string;
  explanation: string;
}

export interface MaosAObraStageFlags {
  hasFloor: boolean;
  floorMode: 'ceramic' | 'epoxy';
  hasFurniture: boolean;
  furnitureX: number;
  isNight: boolean;
  hasHybridWindow: boolean;
  windAnimation: boolean;
  birdsAnimation: boolean;
  hasPaulaoRig: boolean;
  paulaoWalking: boolean;
  paulaoFacing: 'front' | 'back';
}

export interface MaosAObraLesson {
  id: MaosAObraStepId;
  order: number;
  difficulty: MaosAObraDifficulty;
  titulo: string;
  subtitulo: string;
  conceitoChave: string;
  comoFoiFeito: string;
  dicaHibrida?: string;
  codeLines: MaosAObraCodeLine[];
  defaultCommand: string;
  stagePatchOnRun: Partial<MaosAObraStageFlags>;
}

export const INITIAL_MAOS_A_OBRA_STAGE: MaosAObraStageFlags = {
  hasFloor: false,
  floorMode: 'ceramic',
  hasFurniture: false,
  furnitureX: 0,
  isNight: false,
  hasHybridWindow: false,
  windAnimation: false,
  birdsAnimation: false,
  hasPaulaoRig: false,
  paulaoWalking: false,
  paulaoFacing: 'front',
};

export const MAOS_A_OBRA_LESSONS: MaosAObraLesson[] = [
  {
    id: 'piso_ceramica',
    order: 1,
    difficulty: 'Iniciante',
    titulo: 'Base, Cerâmica e Brilho da Resina',
    subtitulo:
      'Como criar o chão 3D com rejunte procedural e transformá-lo em porcelanato líquido espelhado.',
    conceitoChave:
      'Geometria plana (PlaneGeometry) combinada com textura procedural em Canvas 2D e material físico (MeshPhysicalMaterial) com verniz (clearcoat).',
    comoFoiFeito:
      'No palco vazio, começamos criando um plano horizontal no eixo XZ. Primeiro aplicamos uma textura desenhada via código simulando placas de cerâmica com rejunte; depois, ao aplicar a resina epóxi, reduzimos a rugosidade (roughness) e ativamos o clearcoat para gerar reflexo vitrificado sem precisar modelar azulejo por azulejo.',
    dicaHibrida:
      'Em vez de baixar imagens pesadas da internet, desenhar o rejunte num Canvas 2D na memória gera uma textura nítida em menos de 1 milissegundo.',
    codeLines: [
      {
        lineNumber: 1,
        code: 'const floorGeo = new THREE.PlaneGeometry(8, 6);',
        explanation:
          'Cria uma malha plana retangular de 8 metros de largura por 6 metros de profundidade.',
      },
      {
        lineNumber: 2,
        code: 'floorMesh.rotation.x = -Math.PI / 2;',
        explanation:
          'Deita o plano na horizontal (rotação de -90 graus no eixo X), pois planos nascem em pé como uma parede.',
      },
      {
        lineNumber: 3,
        code: 'const groutMap = createCeramicGroutTexture(512, 8);',
        explanation:
          'Gera dinamicamente uma textura de cerâmica com linhas de rejunte usando um Canvas 2D leve.',
      },
      {
        lineNumber: 4,
        code: 'floorMat.roughness = floorMode === "epoxy" ? 0.08 : 0.65;',
        explanation:
          'Controla o nível de polimento: 0.65 deixa a cerâmica fosca; 0.08 cria o brilho espelhado do epóxi.',
      },
      {
        lineNumber: 5,
        code: 'floorMat.clearcoat = floorMode === "epoxy" ? 1.0 : 0.0;',
        explanation:
          'Adiciona a camada de verniz transparente do MeshPhysicalMaterial, simulando a película de resina curada.',
      },
    ],
    defaultCommand: 'aplicarResinaEpoxi({ floorMode: "epoxy", clearcoat: 1.0 })',
    stagePatchOnRun: {
      hasFloor: true,
      floorMode: 'epoxy',
    },
  },
  {
    id: 'movel_3d',
    order: 2,
    difficulty: 'Basico',
    titulo: 'Coordenadas (X, Y, Z) e Móvel 3D',
    subtitulo:
      'Entenda como posicionar e girar uma bancada no espaço tridimensional usando vetores e radianos.',
    conceitoChave:
      'Sistema de coordenadas cartesianas 3D (X = esquerda/direita, Y = altura, Z = frente/fundo) e rotação em radianos.',
    comoFoiFeito:
      'Agrupamos tampo e pés da bancada dentro de um Group. Assim, basta chamar position.set(x, y, z) no grupo inteiro para mover o móvel pelo cômodo sem desmontar nenhuma peça, mantendo Y ajustado para que os pés toquem exatamente o piso em Y = 0.',
    codeLines: [
      {
        lineNumber: 1,
        code: 'const bancada = new THREE.Group();',
        explanation:
          'Cria um contêiner 3D único para reunir tampo, gavetas e pés como se fossem um único objeto.',
      },
      {
        lineNumber: 2,
        code: 'const tampo = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.8), woodMat);',
        explanation:
          'Constrói o tampo da bancada usando uma caixa com 1.8m de largura, 8cm de espessura e 80cm de profundidade.',
      },
      {
        lineNumber: 3,
        code: 'bancada.position.set(furnitureX, 0, -1.6);',
        explanation:
          'Posiciona o móvel no eixo X informado, apoiado no chão (Y = 0) e recuado para o fundo do palco (Z = -1.6).',
      },
      {
        lineNumber: 4,
        code: 'bancada.rotation.y = Math.PI * 0.05;',
        explanation:
          'Gira o móvel levemente no eixo vertical Y usando radianos (em 3D, Math.PI equivale a 180 graus).',
      },
      {
        lineNumber: 5,
        code: 'scene.add(bancada);',
        explanation:
          'Insere o grupo montado na cena principal para que o renderizador passe a desenhá-lo.',
      },
    ],
    defaultCommand: 'posicionarBancada({ x: 1.2, y: 0, z: -1.6 })',
    stagePatchOnRun: {
      hasFloor: true,
      hasFurniture: true,
      furnitureX: 1.2,
    },
  },
  {
    id: 'clima_dia_noite',
    order: 3,
    difficulty: 'Intermediario',
    titulo: 'Clima: Dia e Noite com Luzes e Booleanos',
    subtitulo:
      'Como uma única variável booleana transforma totalmente a atmosfera entre sol da tarde e luar noturno.',
    conceitoChave:
      'Controle de estado booleano (isNight) alterando cor do céu (scene.background), luz direcional e luz ambiente.',
    comoFoiFeito:
      'Em vez de duplicar cenários para dia e noite, usamos um booleano isNight. Quando ele muda para true, trocamos a cor de fundo da cena para azul-noturno, reduzimos a intensidade da DirectionalLight com tom prateado de luar e suavizamos a AmbientLight para destacar reflexos e sombras.',
    codeLines: [
      {
        lineNumber: 1,
        code: 'const isNight = stage.isNight;',
        explanation:
          'Lê a chave booleana (true ou false) que decide qual clima está ativo no palco 3D.',
      },
      {
        lineNumber: 2,
        code: 'scene.background = new THREE.Color(isNight ? 0x0b132b : 0x87ceeb);',
        explanation:
          'Alterna a cor do céu entre azul-marinho noturno (#0b132b) e azul-céu diurno (#87ceeb).',
      },
      {
        lineNumber: 3,
        code: 'sunLight.color.setHex(isNight ? 0x9bb8ff : 0xfff3d6);',
        explanation:
          'Muda a temperatura da luz principal: azulada fria para o luar ou dourada quente para o sol.',
      },
      {
        lineNumber: 4,
        code: 'sunLight.intensity = isNight ? 0.45 : 1.45;',
        explanation:
          'Ajusta a força da luz direcional para não estourar a cena de noite nem deixá-la escura de dia.',
      },
      {
        lineNumber: 5,
        code: 'ambientLight.intensity = isNight ? 0.25 : 0.72;',
        explanation:
          'Define a claridade geral de preenchimento nas áreas de sombra do ambiente.',
      },
    ],
    defaultCommand: 'alternarClima({ isNight: true })',
    stagePatchOnRun: {
      hasFloor: true,
      hasFurniture: true,
      isNight: true,
    },
  },
  {
    id: 'janela_hibrida',
    order: 4,
    difficulty: 'Hibrido',
    titulo: 'Recurso Híbrido: Vista da Janela 2D + Vida',
    subtitulo:
      'O truque clássico dos games leves: fundo 2D atrás da janela com vento e pássaros animados em tempo real.',
    conceitoChave:
      'Composição híbrida 2D + 3D com oscilação senoidal (Math.sin) e movimento cíclico de silhuetas sem pesar na GPU.',
    comoFoiFeito:
      'Modelar uma cidade ou floresta 3D inteira só para aparecer pela janela desperdiçaria memória. A solução híbrida coloca um plano 2D ilustrado logo atrás da moldura da janela e adiciona camadas animadas na frente: copas de árvores balançando suavemente com Math.sin(tempo) e silhuetas de pássaros cruzando o horizonte em loop.',
    dicaHibrida:
      'Combinar um fundo 2D estático (ou gradiente procedural) com 2 ou 3 elementos animados em primeiro plano cria sensação de profundidade cinematográfica custando quase zero FPS.',
    codeLines: [
      {
        lineNumber: 1,
        code: 'const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), sky2DMat);',
        explanation:
          'Cria o painel 2D atrás da abertura da janela exibindo a paisagem distante sem gastar polígonos extras.',
      },
      {
        lineNumber: 2,
        code: 'backdrop.position.set(0, 1.8, -3.15);',
        explanation:
          'Posiciona o fundo poucos centímetros atrás da moldura 3D para gerar paralaxe natural quando a câmera gira.',
      },
      {
        lineNumber: 3,
        code: 'const sway = Math.sin(elapsedTime * 2.2) * 0.06;',
        explanation:
          'Calcula uma onda suave entre -0.06 e +0.06 radianos ao longo do tempo para simular a brisa nas folhas.',
      },
      {
        lineNumber: 4,
        code: 'treeCanopy.rotation.z = sway;',
        explanation:
          'Aplica o balanço da onda senoidal na copa das árvores vistas pela janela.',
      },
      {
        lineNumber: 5,
        code: 'bird.position.x = ((bird.position.x + delta * 0.9 + 1.8) % 3.6) - 1.8;',
        explanation:
          'Move os pássaros na horizontal usando deltaTime e reinicia o voo na borda oposta com operador módulo (%).',
      },
    ],
    defaultCommand: 'ativarJanelaHibrida({ windAnimation: true, birdsAnimation: true })',
    stagePatchOnRun: {
      hasFloor: true,
      hasFurniture: true,
      hasHybridWindow: true,
      windAnimation: true,
      birdsAnimation: true,
    },
  },
  {
    id: 'mecanica_paulao',
    order: 5,
    difficulty: 'Avancado',
    titulo: 'Mecânica: O que faz o Paulão se mexer',
    subtitulo:
      'Por dentro do game loop: deltaTime, giro frente/costas em radianos e cadência natural de passos.',
    conceitoChave:
      'Loop contínuo (requestAnimationFrame) independente da taxa de FPS usando deltaTime, controle de orientação e animação procedural de caminhada.',
    comoFoiFeito:
      'O movimento do Paulão acontece quadro a quadro dentro do loop de renderização. Multiplicamos a velocidade pelo deltaTime (tempo exato desde o último quadro) para que ele ande na mesma velocidade em monitores de 60Hz ou 144Hz. Ao inverter para frente ou costas, aplicamos Math.PI em rotation.y e somamos um leve balanço vertical de passos.',
    codeLines: [
      {
        lineNumber: 1,
        code: 'requestAnimationFrame(animateLoop);',
        explanation:
          'Agenda a função animateLoop para rodar sincronizada com a taxa de atualização da tela.',
      },
      {
        lineNumber: 2,
        code: 'const delta = Math.min(clock.getDelta(), 0.05);',
        explanation:
          'Mede o tempo entre quadros com trava de 50ms para evitar saltos bruscos se o jogador trocar de aba.',
      },
      {
        lineNumber: 3,
        code: 'paulaoRig.rotation.y = paulaoFacing === "back" ? Math.PI : 0;',
        explanation:
          'Gira o personagem 180 graus (Math.PI) quando está de costas para a câmera ou 0 quando está de frente.',
      },
      {
        lineNumber: 4,
        code: 'paulaoRig.position.x += walkDir * 1.15 * delta;',
        explanation:
          'Desloca o Paulão de forma contínua e suave multiplicando direção, velocidade (1.15 m/s) e delta.',
      },
      {
        lineNumber: 5,
        code: 'paulaoRig.position.y = Math.abs(Math.sin(elapsed * 8.5)) * 0.04;',
        explanation:
          'Gera o pequeno sobe-e-desce rítmico da passada usando o valor absoluto da função seno.',
      },
      {
        lineNumber: 6,
        code: 'paulaoRig.rotation.z = Math.sin(elapsed * 8.5) * 0.035;',
        explanation:
          'Inclina levemente o corpo de um lado para o outro acompanhando cada passo no piso.',
      },
    ],
    defaultCommand: 'animarPaulao({ hasPaulaoRig: true, paulaoWalking: true, paulaoFacing: "front" })',
    stagePatchOnRun: {
      hasFloor: true,
      hasFurniture: true,
      hasHybridWindow: true,
      windAnimation: true,
      birdsAnimation: true,
      hasPaulaoRig: true,
      paulaoWalking: true,
      paulaoFacing: 'front',
    },
  },
];
