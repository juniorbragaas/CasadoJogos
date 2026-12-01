import {
  SnakeAvatarId,
  SnakeCharacterModel,
  SnakeColorPalette,
  SnakeDifficulty,
  SnakeObstacleKind,
  SnakePhraseCategory,
  SnakePhraseItem,
  SnakePlayerProfile,
  SnakeSettings,
} from '../types/snakeEduTypes';

export const SNAKE_MAX_ERRORS = 10;

export const SNAKE_PHRASE_CATEGORIES: SnakePhraseCategory[] = [
  'Higiene pessoal',
  'Saúde',
  'Educação',
  'Meio ambiente',
  'Respeito',
  'Segurança',
  'Alimentação',
  'Amizade',
];

export const SNAKE_VIVID_LETTER_COLORS: string[] = [
  '#EF4444', // Coral Red
  '#F97316', // Tangerine
  '#EAB308', // Sunny Amber
  '#16A34A', // Meadow Emerald
  '#0EA5E9', // Sky Blue
  '#6366F1', // Indigo Pop
  '#EC4899', // Berry Pink
  '#14B8A6', // Turquoise
];

export const SNAKE_COLOR_PALETTES: SnakeColorPalette[] = [
  {
    id: 'verde-alegre',
    name: 'Verde Floresta',
    body: '#22C55E',
    belly: '#BBF7D0',
    stripe: '#15803D',
    outline: '#14532D',
  },
  {
    id: 'azul-ceu',
    name: 'Azul Céu',
    body: '#38BDF8',
    belly: '#E0F2FE',
    stripe: '#0284C7',
    outline: '#0C4A6E',
  },
  {
    id: 'amarelo-sol',
    name: 'Amarelo Sol',
    body: '#FACC15',
    belly: '#FEF9C3',
    stripe: '#D97706',
    outline: '#78350F',
  },
  {
    id: 'coral-morango',
    name: 'Coral Morango',
    body: '#FB7185',
    belly: '#FFE4E6',
    stripe: '#E11D48',
    outline: '#881337',
  },
  {
    id: 'laranja-tangerina',
    name: 'Laranja Tangerina',
    body: '#FB923C',
    belly: '#FFEDD5',
    stripe: '#EA580C',
    outline: '#7C2D12',
  },
  {
    id: 'lilas-magico',
    name: 'Lilás Mágico',
    body: '#A78BFA',
    belly: '#EDE9FE',
    stripe: '#7C3AED',
    outline: '#4C1D95',
  },
  {
    id: 'turquesa-rio',
    name: 'Turquesa Rio',
    body: '#2DD4BF',
    belly: '#CCFBF1',
    stripe: '#0D9488',
    outline: '#134E4A',
  },
  {
    id: 'rosa-chiclete',
    name: 'Rosa Alegre',
    body: '#F472B6',
    belly: '#FCE7F3',
    stripe: '#DB2777',
    outline: '#831843',
  },
];

export const SNAKE_CHARACTER_MODELS: SnakeCharacterModel[] = [
  {
    id: 'classica',
    name: 'Zizi Sorridente',
    description: 'Sempre animada, bochechas rosadas e sorriso grande!',
    accessoryLabel: 'Laço alegre',
    defaultColorId: 'verde-alegre',
  },
  {
    id: 'aventureira',
    name: 'Léo Explorador',
    description: 'Usa chapéu de explorador pronto para descobrir novas frases.',
    accessoryLabel: 'Chapéu safari',
    defaultColorId: 'laranja-tangerina',
  },
  {
    id: 'princesa',
    name: 'Bela Real',
    description: 'Brilha pelo jardim com sua coroa dourada divertida.',
    accessoryLabel: 'Coroa dourada',
    defaultColorId: 'rosa-chiclete',
  },
  {
    id: 'cientista',
    name: 'Tico Curioso',
    description: 'Com óculos redondos, adora ler e aprender palavras novas!',
    accessoryLabel: 'Óculos redondos',
    defaultColorId: 'azul-ceu',
  },
  {
    id: 'estrelinha',
    name: 'Luna Mágica',
    description: 'Carrega uma estrelinha luminosa na cabeça pelo caminho.',
    accessoryLabel: 'Estrela brilhante',
    defaultColorId: 'lilas-magico',
  },
  {
    id: 'esportista',
    name: 'Beto Veloz',
    description: 'Usa boné esportivo e desliza com muita energia!',
    accessoryLabel: 'Boné esportivo',
    defaultColorId: 'amarelo-sol',
  },
];

export const SNAKE_AVATARS: { id: SnakeAvatarId; label: string; bg: string }[] = [
  { id: 'sol', label: 'Solzinho', bg: '#FEF3C7' },
  { id: 'arco_iris', label: 'Arco-Íris', bg: '#E0F2FE' },
  { id: 'borboleta', label: 'Borboleta', bg: '#FCE7F3' },
  { id: 'coruja', label: 'Coruja', bg: '#EDE9FE' },
  { id: 'estrela', label: 'Estrela', bg: '#FEF9C3' },
  { id: 'flor', label: 'Florzinha', bg: '#DCFCE7' },
  { id: 'foguete', label: 'Foguete', bg: '#FFEDD5' },
  { id: 'abelha', label: 'Abelha', bg: '#FEF3C7' },
];

export const SNAKE_OBSTACLE_KINDS: SnakeObstacleKind[] = [
  'pedra',
  'arvore',
  'tronco',
  'arbusto',
  'montanha',
  'caixa',
];

export const DEFAULT_SNAKE_PHRASES: SnakePhraseItem[] = [
  {
    id: 'ph-01',
    text: 'LAVE AS MÃOS ANTES DE COMER',
    category: 'Higiene pessoal',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-02',
    text: 'ESCOVE OS DENTES TODOS OS DIAS',
    category: 'Higiene pessoal',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-03',
    text: 'RESPEITE SEUS AMIGOS',
    category: 'Amizade',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-04',
    text: 'NÃO JOGUE LIXO NO CHÃO',
    category: 'Meio ambiente',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-05',
    text: 'BEBA ÁGUA TODOS OS DIAS',
    category: 'Saúde',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-06',
    text: 'CUIDE DOS ANIMAIS',
    category: 'Meio ambiente',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-07',
    text: 'RESPEITE OS MAIS VELHOS',
    category: 'Respeito',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-08',
    text: 'COMPARTILHE SEUS BRINQUEDOS',
    category: 'Amizade',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-09',
    text: 'SEJA GENTIL COM AS PESSOAS',
    category: 'Educação',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-10',
    text: 'APAGUE A LUZ AO SAIR',
    category: 'Meio ambiente',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-11',
    text: 'CUIDE DA NATUREZA',
    category: 'Meio ambiente',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-12',
    text: 'SEMPRE DIGA A VERDADE',
    category: 'Educação',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-13',
    text: 'ATRAVESSE NA FAIXA DE PEDESTRES',
    category: 'Segurança',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-14',
    text: 'LAVE AS FRUTAS ANTES DE COMER',
    category: 'Alimentação',
    active: true,
    isDefault: true,
  },
  {
    id: 'ph-15',
    text: 'DURMA CEDO PARA DESCANSAR',
    category: 'Saúde',
    active: true,
    isDefault: true,
  },
];

export const SNAKE_DIFFICULTY_PRESETS: Record<
  SnakeDifficulty,
  {
    label: string;
    description: string;
    initialSpeed: number;
    maxSpeed: number;
    obstacleCount: number;
  }
> = {
  facil: {
    label: 'Fácil',
    description: 'Cobrinha bem calminha, poucos obstáculos e letras bem acessíveis.',
    initialSpeed: 1.8,
    maxSpeed: 2.5,
    obstacleCount: 4,
  },
  medio: {
    label: 'Médio',
    description: 'Velocidade suave e obstáculos equilibrados pelo jardim.',
    initialSpeed: 2.5,
    maxSpeed: 3.4,
    obstacleCount: 8,
  },
  dificil: {
    label: 'Difícil',
    description: 'Ritmo mais ágil e mais obstáculos para campeões da leitura!',
    initialSpeed: 3.2,
    maxSpeed: 4.4,
    obstacleCount: 13,
  },
};

export const DEFAULT_SNAKE_PROFILE: SnakePlayerProfile = {
  name: 'Pequeno Leitor',
  characterId: 'classica',
  colorId: 'verde-alegre',
  avatarId: 'sol',
};

export const DEFAULT_SNAKE_SETTINGS: SnakeSettings = {
  difficulty: 'facil',
  initialSpeed: SNAKE_DIFFICULTY_PRESETS.facil.initialSpeed,
  maxSpeed: SNAKE_DIFFICULTY_PRESETS.facil.maxSpeed,
  obstacleCount: SNAKE_DIFFICULTY_PRESETS.facil.obstacleCount,
  sfxVolume: 75,
  narrationVolume: 95,
  narrationEnabled: true,
  musicEnabled: true,
  showDirectionalPad: true,
};

export function getSnakeColorPalette(colorId: string): SnakeColorPalette {
  return (
    SNAKE_COLOR_PALETTES.find((c) => c.id === colorId) ?? SNAKE_COLOR_PALETTES[0]
  );
}

export function getSnakeCharacterModel(modelId: string): SnakeCharacterModel {
  return (
    SNAKE_CHARACTER_MODELS.find((m) => m.id === modelId) ??
    SNAKE_CHARACTER_MODELS[0]
  );
}
