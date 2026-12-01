import { AppModule, NavSection } from './Header';
import type { RussianRouletteSubmenu } from './RussianRouletteView';

interface FooterProps {
  activeModule: AppModule;
  savedCount: number;
  bingoDrawnCount: number;
  registeredPrizesCount: number;
  russianRouletteSubmenu: RussianRouletteSubmenu;
  activeSection: NavSection;
  onSelectHome: () => void;
  onNavigate: (section: NavSection) => void;
  onSelectBingo: () => void;
  onSelectRussianRoulette: (submenu: RussianRouletteSubmenu) => void;
  onSelectBaralhoBks: () => void;
  onSelectMemory: () => void;
  onSelectFarkle: () => void;
  onSelectKnightCards: () => void;
  onSelectMarineRescue: () => void;
  onSelectLetterRescue: () => void;
  onSelectJigsawPuzzle: () => void;
  onSelectDotsBattle: () => void;
  onSelectSnakeEdu: () => void;
}

const MOBILE_LOTTERY_NAV: { id: NavSection; label: string }[] = [
  { id: 'jogos', label: 'Jogos' },
  { id: 'gerador', label: 'Gerador' },
  { id: 'volante', label: 'Volante' },
  { id: 'historico', label: 'Histórico' },
];

export function Footer({
  activeModule,
  savedCount,
  bingoDrawnCount,
  registeredPrizesCount,
  russianRouletteSubmenu,
  activeSection,
  onSelectHome,
  onNavigate,
  onSelectBingo,
  onSelectRussianRoulette,
  onSelectBaralhoBks,
  onSelectMemory,
  onSelectFarkle,
  onSelectKnightCards,
  onSelectMarineRescue,
  onSelectLetterRescue,
  onSelectJigsawPuzzle,
  onSelectDotsBattle,
  onSelectSnakeEdu,
}: FooterProps) {
  const scrollToBingo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer
      className={`fixed bottom-0 inset-x-0 z-40 h-11 border-t border-slate-200 ${
        activeModule === 'resgate-marinho' ||
        activeModule === 'resgate-letras' ||
        activeModule === 'quebra-cabeca' ||
        activeModule === 'dots-batalha' ||
        activeModule === 'cobrinha-educativa'
          ? 'bg-white'
          : 'bg-white/95 backdrop-blur-md'
      }`}
    >
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Mobile compact navigation */}
        <nav
          aria-label="Navegação rápida móvel"
          className="flex md:hidden items-center justify-between w-full gap-1 text-xs font-medium"
        >
          {activeModule === 'inicio' ? (
            <>
              <button
                type="button"
                onClick={onSelectHome}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-950 font-semibold bg-slate-100 cursor-pointer"
              >
                Início
              </button>
              <button
                type="button"
                onClick={() => onNavigate('jogos')}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Loterias
              </button>
              <button
                type="button"
                onClick={onSelectBingo}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#0F5132] font-semibold cursor-pointer"
              >
                Bingo
              </button>
              <button
                type="button"
                onClick={() => onSelectRussianRoulette('sorteio')}
                className="px-2 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#B91C1C] font-semibold cursor-pointer"
              >
                Roleta
              </button>
              <button
                type="button"
                onClick={onSelectBaralhoBks}
                className="px-1.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#6B1218] font-semibold cursor-pointer"
              >
                BKS
              </button>
              <button
                type="button"
                onClick={onSelectMemory}
                className="px-1.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#1D4ED8] font-semibold cursor-pointer"
              >
                Memória
              </button>
              <button
                type="button"
                onClick={onSelectFarkle}
                className="px-1.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#0D6E52] font-semibold cursor-pointer"
              >
                Farkle
              </button>
              <button
                type="button"
                onClick={onSelectKnightCards}
                className="px-1.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#9A6B1F] font-semibold cursor-pointer"
              >
                Cavaleiro
              </button>
              <button
                type="button"
                onClick={onSelectMarineRescue}
                className="px-1.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#0284C7] font-semibold cursor-pointer"
              >
                Marinho
              </button>
              <button
                type="button"
                onClick={onSelectLetterRescue}
                className="px-1.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#0EA5E9] font-semibold cursor-pointer"
              >
                Letras
              </button>
              <button
                type="button"
                onClick={onSelectJigsawPuzzle}
                className="px-1.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#4F46E5] font-semibold cursor-pointer"
              >
                Puzzle
              </button>
              <button
                type="button"
                onClick={onSelectDotsBattle}
                className="px-1.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#2563EB] font-semibold cursor-pointer"
              >
                Dots
              </button>
              <button
                type="button"
                onClick={onSelectSnakeEdu}
                className="px-1.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#16A34A] font-semibold cursor-pointer"
              >
                Cobrinha
              </button>
            </>
          ) : activeModule === 'loterias' ? (
            <>
              {MOBILE_LOTTERY_NAV.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`px-2 py-1.5 rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'text-slate-950 font-semibold bg-slate-100'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                    {item.id === 'historico' && savedCount > 0
                      ? ` (${savedCount})`
                      : ''}
                  </button>
                );
              })}
            </>
          ) : activeModule === 'bingo' ? (
            <>
              <button
                type="button"
                onClick={() => scrollToBingo('bingo-roleta')}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-950 font-semibold bg-slate-100 cursor-pointer"
              >
                Roleta
              </button>
              <button
                type="button"
                onClick={() => scrollToBingo('bingo-tabuleiro')}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Tabuleiro ({bingoDrawnCount}/99)
              </button>
              <button
                type="button"
                onClick={onSelectHome}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Início
              </button>
            </>
          ) : activeModule === 'baralho-bks' ? (
            <>
              <span className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#6B1218] font-semibold bg-slate-100">
                BARALHO BKS (32)
              </span>
              <button
                type="button"
                onClick={onSelectHome}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Início
              </button>
            </>
          ) : activeModule === 'memoria' ? (
            <>
              <span className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#1D4ED8] font-semibold bg-blue-50">
                Jogo da Memória
              </span>
              <button
                type="button"
                onClick={onSelectHome}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Início
              </button>
            </>
          ) : activeModule === 'farkle' ? (
            <>
              <span className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#0D6E52] font-semibold bg-emerald-50">
                Farkle Imagens
              </span>
              <button
                type="button"
                onClick={onSelectHome}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Início
              </button>
            </>
          ) : activeModule === 'cavaleiro-cartas' ? (
            <>
              <span className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#9A6B1F] font-semibold bg-amber-50">
                CAVALEIRO DAS CARTAS
              </span>
              <button
                type="button"
                onClick={onSelectHome}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Início
              </button>
            </>
          ) : activeModule === 'resgate-marinho' ? (
            <>
              <span className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#0284C7] font-semibold bg-sky-50">
                RESGATE MARINHO
              </span>
              <button
                type="button"
                onClick={onSelectHome}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Início
              </button>
            </>
          ) : activeModule === 'resgate-letras' ? (
            <>
              <span className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#0284C7] font-semibold bg-sky-50">
                SALVE LETRAS
              </span>
              <button
                type="button"
                onClick={onSelectHome}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Início
              </button>
            </>
          ) : activeModule === 'quebra-cabeca' ? (
            <>
              <span className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#4F46E5] font-semibold bg-indigo-50">
                MONTE QUEBRA-CABEÇA
              </span>
              <button
                type="button"
                onClick={onSelectHome}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Início
              </button>
            </>
          ) : activeModule === 'dots-batalha' ? (
            <>
              <span className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#2563EB] font-semibold bg-blue-50">
                DOTS – BATALHA DE PONTOS
              </span>
              <button
                type="button"
                onClick={onSelectHome}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Início
              </button>
            </>
          ) : activeModule === 'cobrinha-educativa' ? (
            <>
              <span className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-[#16A34A] font-semibold bg-emerald-50">
                COBRINHA EDUCATIVA
              </span>
              <button
                type="button"
                onClick={onSelectHome}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Início
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onSelectRussianRoulette('sorteio')}
                className={`px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  russianRouletteSubmenu === 'sorteio'
                    ? 'text-slate-950 font-semibold bg-slate-100'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sorteios
              </button>
              <button
                type="button"
                onClick={() => onSelectRussianRoulette('cadastro')}
                className={`px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  russianRouletteSubmenu === 'cadastro'
                    ? 'text-slate-950 font-semibold bg-slate-100'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Prêmios ({registeredPrizesCount}/60)
              </button>
              <button
                type="button"
                onClick={onSelectHome}
                className="px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Início
              </button>
            </>
          )}
        </nav>

        {/* Desktop quiet footer */}
        <div className="hidden md:flex items-center justify-between w-full text-xs text-slate-600">
          <p className="whitespace-nowrap truncate">
            {activeModule === 'inicio'
              ? 'BRINQUE COM JOGOS · Loterias, Bingo, Roleta, BKS, Memória, Farkle, Cavaleiro, Resgate Marinho, Salve Letras, Quebra-Cabeça, Dots e Cobrinha'
              : activeModule === 'bingo'
                ? 'BRINQUE COM JOGOS · Bingo 1 a 99 com roleta e tabuleiro por dezenas'
                : activeModule === 'roleta-russa'
                  ? 'BRINQUE COM JOGOS · Roleta da Sorte de prêmios (cartões 1 a 60)'
                  : activeModule === 'baralho-bks'
                    ? 'BRINQUE COM JOGOS · BARALHO BKS com 32 cartas, flip 3D e armazenamento local'
                    : activeModule === 'memoria'
                      ? 'BRINQUE COM JOGOS · Jogo da Memória com até 16 pares, placar ao vivo e figuras personalizadas'
                      : activeModule === 'farkle'
                        ? 'BRINQUE COM JOGOS · Farkle Imagens com 6 dados 3D, cartas personalizadas e histórico em SQLite'
                        : activeModule === 'cavaleiro-cartas'
                          ? 'BRINQUE COM JOGOS · CAVALEIRO DAS CARTAS com 100 elementos cíclicos, flip 3D e histórico salvo'
                          : activeModule === 'resgate-marinho'
                            ? 'BRINQUE COM JOGOS · RESGATE MARINHO arcade oceânico com 10 níveis e meta de 10.000 pontos'
                            : activeModule === 'resgate-letras'
                              ? 'BRINQUE COM JOGOS · SALVE LETRAS — Salve as letras do céu em 40s com 12 heróis e ranking em SQLite'
                              : activeModule === 'quebra-cabeca'
                                ? 'BRINQUE COM JOGOS · MONTE QUEBRA-CABEÇA com peças recortadas de 4×4 até 50×50, galeria e ranking em SQLite'
                                : activeModule === 'dots-batalha'
                                  ? 'BRINQUE COM JOGOS · DOTS – BATALHA DE PONTOS para 2 jogadores com figuras especiais, prêmios surpresa e ranking'
                                  : activeModule === 'cobrinha-educativa'
                                    ? 'BRINQUE COM JOGOS · JOGO DA COBRINHA EDUCATIVA — Aprenda frases educativas com narração infantil e diversão'
                                    : 'BRINQUE COM JOGOS · Gerador de Loterias com impressão calibrada em A4'}
          </p>
          <div className="flex items-center gap-3 shrink-0 tabular-nums">
            {activeModule === 'inicio' ? (
              <span className="text-slate-600 font-medium whitespace-nowrap">
                Dados salvos localmente neste dispositivo
              </span>
            ) : activeModule === 'bingo' ? (
              <span className="text-slate-700 font-medium whitespace-nowrap">
                {bingoDrawnCount} de 99 bolas sorteadas nesta rodada
              </span>
            ) : activeModule === 'roleta-russa' ? (
              <button
                type="button"
                onClick={() => onSelectRussianRoulette('cadastro')}
                className="text-slate-700 hover:text-slate-950 font-medium underline-offset-4 hover:underline whitespace-nowrap cursor-pointer"
              >
                {registeredPrizesCount} de 60 prêmios cadastrados localmente
              </button>
            ) : activeModule === 'baralho-bks' ? (
              <span className="text-slate-700 font-medium whitespace-nowrap">
                Baralho salvo localmente via IndexedDB
              </span>
            ) : activeModule === 'memoria' ? (
              <span className="text-slate-700 font-medium whitespace-nowrap">
                Participantes e figuras salvos localmente
              </span>
            ) : activeModule === 'farkle' ? (
              <span className="text-slate-700 font-medium whitespace-nowrap">
                Jogadores, cartas e partidas salvos em SQLite
              </span>
            ) : activeModule === 'cavaleiro-cartas' ? (
              <span className="text-slate-700 font-medium whitespace-nowrap">
                Progresso da partida salvo automaticamente neste dispositivo
              </span>
            ) : activeModule === 'resgate-marinho' ? (
              <span className="text-slate-700 font-medium whitespace-nowrap">
                1 vida · Estoure bolhas antes da superfície · Meta: 10.000 pts
              </span>
            ) : activeModule === 'resgate-letras' ? (
              <span className="text-slate-700 font-medium whitespace-nowrap">
                40s por palavra · Sequência exata · Jogadores e temas salvos em SQLite
              </span>
            ) : activeModule === 'quebra-cabeca' ? (
              <span className="text-slate-700 font-medium whitespace-nowrap">
                16 a 2.500 peças · Galeria, progresso e ranking salvos em SQLite
              </span>
            ) : activeModule === 'dots-batalha' ? (
              <span className="text-slate-700 font-medium whitespace-nowrap">
                2 jogadores · Tabuleiro 10×10+ · Ranking e partida salvos localmente
              </span>
            ) : activeModule === 'cobrinha-educativa' ? (
              <span className="text-slate-700 font-medium whitespace-nowrap">
                Colete as letras na ordem · Máximo de 10 erros · Ranking e frases salvos localmente
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('historico')}
                className="text-slate-700 hover:text-slate-950 font-medium underline-offset-4 hover:underline whitespace-nowrap cursor-pointer"
              >
                {savedCount === 0
                  ? 'Nenhuma aposta salva localmente'
                  : savedCount === 1
                    ? '1 aposta salva neste dispositivo'
                    : `${savedCount} apostas salvas neste dispositivo`}
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
