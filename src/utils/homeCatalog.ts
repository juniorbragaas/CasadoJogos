export type HomeGameCardId =
  | 'loterias'
  | 'bingo'
  | 'roleta-russa'
  | 'baralho-bks'
  | 'memoria'
  | 'farkle'
  | 'cavaleiro-cartas'
  | 'resgate-marinho'
  | 'resgate-letras'
  | 'quebra-cabeca'
  | 'dots-batalha'
  | 'cobrinha-educativa';

export interface HomeGameSubAction {
  id: string;
  label: string;
}

export interface HomeGameCard {
  id: HomeGameCardId;
  title: string;
  subtitle: string;
  description: string;
  accentColor: string;
  keywords: string[];
  subActions: HomeGameSubAction[];
}

export const HOME_GAME_CARDS: HomeGameCard[] = [
  {
    id: 'loterias',
    title: 'Gerador de Loterias',
    subtitle: '8 modalidades oficiais',
    description:
      'Gere jogos por frase da sorte para Mega-Sena, Quina, Lotofácil, Loteca, Lotomania, Timemania, Dia de Sorte e +Milionária com impressão em PDF.',
    accentColor: '#0F5132',
    keywords: [
      'loteria',
      'loterias',
      'gerador',
      'mega-sena',
      'mega sena',
      'quina',
      'lotofacil',
      'loteca',
      'lotomania',
      'timemania',
      'dia de sorte',
      'milionaria',
      '+milionaria',
      'volante',
      'pdf',
      'historico',
      'apostas',
      'caixa',
    ],
    subActions: [
      { id: 'jogos', label: 'Jogos' },
      { id: 'gerador', label: 'Gerador' },
      { id: 'volante', label: 'Volante' },
      { id: 'historico', label: 'Histórico' },
    ],
  },
  {
    id: 'bingo',
    title: 'Bingo',
    subtitle: 'Números de 1 a 99',
    description:
      'Roleta animada com bolas girando, destaque da bola retirada e tabuleiro completo organizado em colunas por dezena (01–09 até 90–99).',
    accentColor: '#15803D',
    keywords: [
      'bingo',
      'bolas',
      'tabuleiro',
      'dezena',
      'dezenas',
      'sorteio',
      'roleta',
      'ganhador',
      '1 a 99',
      'cartela',
    ],
    subActions: [{ id: 'bingo-jogar', label: 'Abrir Bingo' }],
  },
  {
    id: 'roleta-russa',
    title: 'Roleta da Sorte',
    subtitle: 'Cartões de 1 a 60',
    description:
      'Cadastre prêmios nos cartões de 1 a 60 e gire a roleta por 8 segundos para sortear 2 números, escolher um e revelar o cartão premiado.',
    accentColor: '#B91C1C',
    keywords: [
      'roleta',
      'roleta da sorte',
      'sorte',
      'premios',
      'premio',
      'cadastro',
      'cartoes',
      'cartao',
      'sorteios',
      'sorteio',
      '1 a 60',
      '8 segundos',
    ],
    subActions: [
      { id: 'sorteio', label: 'Sorteios' },
      { id: 'cadastro', label: 'Cadastro de Prêmios' },
    ],
  },
  {
    id: 'baralho-bks',
    title: 'BARALHO BKS',
    subtitle: '32 cartas com flip 3D',
    description:
      'Mesa minimalista em feltro escuro com 32 cartas viradas para baixo, animação 3D, visualização em tela cheia, embaralhamento fluido e personalização local.',
    accentColor: '#6B1218',
    keywords: [
      'baralho',
      'bks',
      'baralho bks',
      'cartas',
      'carta',
      'mesa',
      'flip',
      '3d',
      'embaralhar',
      'copas',
      'ouros',
      'espadas',
      'paus',
      '32 cartas',
    ],
    subActions: [{ id: 'baralho-abrir', label: 'Abrir Baralho' }],
  },
  {
    id: 'memoria',
    title: 'Jogo da Memória',
    subtitle: 'Até 16 pares · 32 cartas',
    description:
      'Cadastre participantes, adicione quantas figuras quiser e dispute quem encontra mais pares com revelação inicial de 4s, flip 3D e placar ao vivo.',
    accentColor: '#1D4ED8',
    keywords: [
      'memoria',
      'jogo da memoria',
      'pares',
      'figuras',
      'participantes',
      'cartas',
      'campeao',
      'flip',
      '16 pares',
      '32 cartas',
    ],
    subActions: [{ id: 'memoria-abrir', label: 'Abrir Memória' }],
  },
  {
    id: 'farkle',
    title: 'Farkle Imagens',
    subtitle: '6 dados 3D · Cartas e placar',
    description:
      'Lance 6 dados 3D com giro de 8s, personalize faces com suas próprias imagens, combine valores iguais e dispute pontos acumulativos com histórico salvo.',
    accentColor: '#0D6E52',
    keywords: [
      'farkle',
      'farkle imagens',
      'dados',
      'dado',
      '6 dados',
      'tabuleiro',
      'combinacoes',
      'cartas',
      'imagens',
      'pontuacao',
      'rodadas',
    ],
    subActions: [{ id: 'farkle-abrir', label: 'Abrir Farkle' }],
  },
  {
    id: 'cavaleiro-cartas',
    title: 'CAVALEIRO DAS CARTAS',
    subtitle: '100 cartas · Duelo cíclico',
    description:
      'Duelo estratégico para 2 jogadores com baralhos independentes de 001 a 100, confrontos circulares sem empate, flip 3D e histórico completo.',
    accentColor: '#9A6B1F',
    keywords: [
      'cavaleiro',
      'cavaleiro das cartas',
      'cartas',
      'duelo',
      '100 cartas',
      'pedra papel tesoura',
      'ciclico',
      'confronto',
      'baralho',
      'elementos',
      '2 jogadores',
    ],
    subActions: [{ id: 'cavaleiro-abrir', label: 'Abrir Duelo' }],
  },
  {
    id: 'resgate-marinho',
    title: 'RESGATE MARINHO',
    subtitle: 'Arcade oceânico · 10.000 pts',
    description:
      'Estoure bolhas no fundo do oceano para resgatar animais marinhos antes que cheguem à superfície, com 10 personagens, 2 armas e 10 níveis.',
    accentColor: '#0284C7',
    keywords: [
      'resgate',
      'marinho',
      'resgate marinho',
      'oceano',
      'mar',
      'bolhas',
      'bolha',
      'animais',
      'peixe',
      'tartaruga',
      'polvo',
      'tubarao',
      'golfinho',
      'arcade',
      'mira',
      'agua',
    ],
    subActions: [{ id: 'resgate-jogar', label: 'Jogar Arcade' }],
  },
  {
    id: 'resgate-letras',
    title: 'SALVE LETRAS',
    subtitle: 'Salve as letras do céu · 40s',
    description:
      'Capture letras vivas que caem entre nuvens na ordem exata da palavra em 40 segundos, com 12 heróis animais, 3 equipamentos, temas editáveis e ranking.',
    accentColor: '#0EA5E9',
    keywords: [
      'salve letras',
      'resgate letras',
      'letras',
      'letra',
      'palavras',
      'palavra',
      'ceu',
      'nuvens',
      'alfabeto',
      'educativo',
      'garra',
      'lanca',
      'cesta',
      'animais',
      'cores',
      'frutas',
      'objetos',
      '40 segundos',
    ],
    subActions: [{ id: 'resgate-letras-jogar', label: 'Salve as Letras' }],
  },
  {
    id: 'quebra-cabeca',
    title: 'MONTE QUEBRA-CABEÇA',
    subtitle: '16 até 2.500 peças · Galeria e Ranking',
    description:
      'Monte quebra-cabeças com peças recortadas em formato real sobre referência em preto e branco, de 4×4 até 50×50, com galeria editável, zoom e ranking.',
    accentColor: '#4F46E5',
    keywords: [
      'quebra-cabeca',
      'quebra cabeca',
      'monte quebra-cabeca',
      'monte quebra cabeca',
      'puzzle',
      'jigsaw',
      'pecas',
      'galeria',
      'imagens',
      'ranking',
      '2500 pecas',
      '50x50',
      'preto e branco',
    ],
    subActions: [{ id: 'quebra-cabeca-jogar', label: 'Montar Quebra-Cabeça' }],
  },
  {
    id: 'dots-batalha',
    title: 'DOTS – BATALHA DE PONTOS',
    subtitle: '2 jogadores · 10×10+ · Poderes ?',
    description:
      'Ligue pontos no mesmo dispositivo, conquiste quadrados com jogada extra, colete estrelas, diamantes e troféus e ative surpresas ? com ranking local.',
    accentColor: '#2563EB',
    keywords: [
      'dots',
      'batalha de pontos',
      'dots batalha de pontos',
      'ligue os pontos',
      'quadrados',
      'pontos',
      '2 jogadores',
      'duelo',
      'tabuleiro',
      '10x10',
      'estrela',
      'diamante',
      'trofeu',
      'surpresa',
      'ranking',
    ],
    subActions: [{ id: 'dots-batalha-jogar', label: 'Jogar Dots' }],
  },
  {
    id: 'cobrinha-educativa',
    title: 'JOGO DA COBRINHA EDUCATIVA',
    subtitle: 'Infantil · Frases educativas e narração',
    description:
      'Guie a cobrinha pelo jardim coletando letras na sequência correta para formar frases educativas, com 6 personagens, obstáculos, narração infantil e ranking.',
    accentColor: '#16A34A',
    keywords: [
      'cobrinha',
      'cobra',
      'snake',
      'cobrinha educativa',
      'jogo da cobrinha educativa',
      'infantil',
      'criancas',
      'frases',
      'frases educativas',
      'leitura',
      'alfabetizacao',
      'narracao',
      'ranking',
    ],
    subActions: [{ id: 'cobrinha-jogar', label: 'Jogar Cobrinha' }],
  },
];

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filterHomeGameCards(
  query: string,
  cards: HomeGameCard[] = HOME_GAME_CARDS
): HomeGameCard[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return cards;

  const indexed = cards.map((card) => ({
    card,
    haystack: normalizeSearchText(
      [
        card.title,
        card.subtitle,
        card.description,
        ...card.keywords,
        ...card.subActions.map((s) => s.label),
      ].join(' ')
    ),
  }));

  const exactPhraseMatches = indexed
    .filter(({ haystack }) => haystack.includes(normalized))
    .map(({ card }) => card);

  if (exactPhraseMatches.length > 0) {
    return exactPhraseMatches;
  }

  const tokens = normalized.split(/\s+/).filter(Boolean);
  return indexed
    .filter(({ haystack }) => tokens.every((token) => haystack.includes(token)))
    .map(({ card }) => card);
}
