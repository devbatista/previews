window.SITE = {
  nome: "Chamado Ide",

  whatsapp: {
    numero: "5511991308008",
    mensagem: "Olá! Quero saber mais sobre o Chamado Ide.",
  },

  contato: {
    // Destino final (configurar no Rails, por exemplo no ActionMailer do /contato)
    email: "rafael@chamadoide.com.br",
    // O formulário envia para o próprio site. Sem serviço de terceiros (LGPD).
    endpoint: "/contato",
    tempoMinimo: 4, // segundos entre abrir a página e enviar; abaixo disso é tratado como robô
    sucesso: "Recebemos sua mensagem. A equipe responde pelo WhatsApp ou por e-mail.",
    falha: "Não foi possível enviar agora. Chame a equipe no WhatsApp.",
    rapido: "Confira os dados e envie de novo em alguns segundos.",
  },

  frames: {
    total: 180,
    desktop: "assets/frames/desktop/f_{n}.webp",
    mobile: "assets/frames/mobile/f_{n}.webp",
    // Centro horizontal do recorte no celular (0 = borda esquerda do vídeo, 1 = direita),
    // por ponto da rolagem. Mantém o celular, a tela e o palco no quadro estreito.
    focoCelular: [
      [0, 0.5], [0.12, 0.6], [0.18, 0.56], [0.25, 0.47], [0.32, 0.42], [0.4, 0.36],
      [0.5, 0.37], [0.58, 0.42], [0.62, 0.44], [0.66, 0.4], [0.7, 0.48], [0.76, 0.5],
      [0.82, 0.47], [1, 0.46],
    ],
  },
};
