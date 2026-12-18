// Estrutura de dados unificada para o Capítulo 1
const chapterOneScenes = [
    {
        image: "https://i.imgur.com/R5y7t00.jpeg", 
        speaker: "Narrador", 
        text: "Os tempos dourados haviam ficado para trás. Sem serviços de encanamento, Paulo (Buiu) conheceu o rigor das ruas sob a tempestade."
    },
    {
        image: "https://i.imgur.com/b0J116f.jpeg", 
        speaker: "Juninho", 
        text: "Buiu?! Rapaz, não acredito... O que aconteceu contigo? Sai dessa chuva agora, vem pro carro!"
    },
    {
        image: "https://i.imgur.com/PaIRxac.jpeg", 
        speaker: "Buiu", 
        text: "Valeu mesmo, Juninho... A crise levou tudo o que eu tinha. Eu não sabia mais o que fazer..."
    },
    {
        image: "https://i.imgur.com/E5T88vP.jpeg", 
        speaker: "Juninho", 
        text: "Esquece isso. Tem um setor que está explodindo: o Porcelanato Líquido 3D! Te empresto R$ 1.500 para o curso."
    },
    {
        image: "https://i.imgur.com/Fk2eyzg.jpeg", 
        speaker: "Narrador", 
        text: "Com um banho quente e uma noite de sono segura, a dignidade voltou. O passado foi lavado; ele agora tinha um objetivo."
    },
    {
        image: "https://i.imgur.com/I9TB1sh.jpeg", 
        speaker: "Atendente", 
        text: "Tudo certinho, Sr. Paulo! Sua matrícula no Curso de Porcelanato Líquido está confirmada. Muito sucesso na jornada!"
    }
];

let currentStep = 0;

function nextDialogue() {
    currentStep++;
    if (currentStep < chapterOneScenes.length) {
        let scene = chapterOneScenes[currentStep];
        // Atualiza a imagem de fundo e o texto na tela
        document.getElementById('scene-image').src = scene.image;
        document.getElementById('speaker-avatar').textContent = scene.speaker + ":";
        document.getElementById('speaker-text').textContent = scene.text;
    } else {
        alert("Fim do Capítulo 1! Avançando para a prática no laboratório...");
    }
}