import { useMemo, useState } from 'react';
import { ArrowLeft, Dices, Grid3X3, Play } from 'lucide-react';
import {
  DOTS_AVATARS,
  DOTS_MAX_DIMENSION,
  DOTS_MIN_DIMENSION,
  DOTS_PLAYER_COLORS,
  DotsAvatarId,
  DotsBoardPreset,
  DotsPlayerId,
} from '../../types/dotsTypes';
import {
  clampDotsDimension,
  computeSpecialDistribution,
  getDotsTotalSquares,
} from '../../utils/dotsEngine';
import type { StartDotsMatchParams } from '../../hooks/useDotsGame';
import { DotsAvatarIcon, DotsMysterySvg, DotsSpecialSvg } from './DotsIcons';

interface DotsSetupScreenProps {
  onStartMatch: (params: StartDotsMatchParams) => void;
  onBack: () => void;
}

const BOARD_PRESETS: { id: DotsBoardPreset; label: string; rows?: number; cols?: number }[] = [
  { id: '10x10', label: '10 × 10', rows: 10, cols: 10 },
  { id: '12x12', label: '12 × 12', rows: 12, cols: 12 },
  { id: '15x15', label: '15 × 15', rows: 15, cols: 15 },
  { id: '20x20', label: '20 × 20', rows: 20, cols: 20 },
  { id: 'custom', label: 'Personalizado' },
];

export function DotsSetupScreen({ onStartMatch, onBack }: DotsSetupScreenProps) {
  const [p1Name, setP1Name] = useState('Jogador 1');
  const [p1Avatar, setP1Avatar] = useState<DotsAvatarId>('coroa');
  const [p2Name, setP2Name] = useState('Jogador 2');
  const [p2Avatar, setP2Avatar] = useState<DotsAvatarId>('dragao');
  const [startingPlayer, setStartingPlayer] = useState<DotsPlayerId>(1);
  const [drawNotice, setDrawNotice] = useState<string | null>(null);

  const [preset, setPreset] = useState<DotsBoardPreset>('10x10');
  const [customRows, setCustomRows] = useState(10);
  const [customCols, setCustomCols] = useState(10);

  const activeBoard = useMemo(() => {
    const found = BOARD_PRESETS.find((p) => p.id === preset);
    if (found && found.rows && found.cols) {
      return { rows: found.rows, cols: found.cols };
    }
    return {
      rows: clampDotsDimension(customRows),
      cols: clampDotsDimension(customCols),
    };
  }, [preset, customRows, customCols]);

  const totalSquares = getDotsTotalSquares(activeBoard);
  const dist = computeSpecialDistribution(activeBoard);

  const handleRandomStarter = () => {
    const picked: DotsPlayerId = Math.random() < 0.5 ? 1 : 2;
    setStartingPlayer(picked);
    const chosenName =
      picked === 1
        ? p1Name.trim() || 'Jogador 1'
        : p2Name.trim() || 'Jogador 2';
    setDrawNotice(`Sorteado: ${chosenName} começa a partida!`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartMatch({
      player1Name: p1Name.trim() || 'Jogador 1',
      player1Avatar: p1Avatar,
      player2Name: p2Name.trim() || 'Jogador 2',
      player2Avatar: p2Avatar,
      rows: activeBoard.rows,
      cols: activeBoard.cols,
      startingPlayer,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-5xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-black text-slate-950">
            Configurar Nova Partida
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Personalize os 2 jogadores, sorteie quem começa e escolha o tamanho do
            tabuleiro (mínimo 10×10 pontos).
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Voltar
        </button>
      </div>

      {/* Players Configuration (Blue vs Red) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Player 1 - Blue */}
        <section
          aria-label="Configuração do Jogador 1"
          className="rounded-2xl border p-3.5 sm:p-4 space-y-3"
          style={{
            borderColor:
              startingPlayer === 1 ? DOTS_PLAYER_COLORS[1].solid : '#BFDBFE',
            backgroundColor: 'rgba(239, 246, 255, 0.55)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <DotsAvatarIcon avatar={p1Avatar} color="#FFFFFF" size={22} />
              </span>
              <div>
                <h3 className="font-display text-base font-black text-blue-950">
                  Jogador 1 — Azul
                </h3>
                <p className="text-xs text-blue-700 font-medium">
                  {startingPlayer === 1 ? 'Inicia a partida' : 'Cor exclusiva azul'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setStartingPlayer(1);
                setDrawNotice(null);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                startingPlayer === 1
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-blue-700 border border-blue-200 hover:border-blue-400'
              }`}
            >
              {startingPlayer === 1 ? 'Começa' : 'Iniciar com P1'}
            </button>
          </div>

          <div>
            <label
              htmlFor="dots-p1-name"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Nome do Jogador 1
            </label>
            <input
              id="dots-p1-name"
              data-testid="dots-p1-name-input"
              type="text"
              maxLength={24}
              value={p1Name}
              onChange={(e) => setP1Name(e.target.value)}
              placeholder="Digite o nome do Jogador 1"
              className="w-full h-11 px-3.5 rounded-xl border border-blue-200 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div>
            <span className="block text-xs font-bold text-slate-700 mb-2">
              Ícone / Avatar (opcional)
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {DOTS_AVATARS.map((av) => {
                const selected = p1Avatar === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setP1Avatar(av.id)}
                    aria-label={`Avatar ${av.label} para Jogador 1`}
                    aria-pressed={selected}
                    className={`p-1.5 rounded-xl border flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                        : 'border-blue-100 bg-white text-slate-700 hover:border-blue-300'
                    }`}
                  >
                    <DotsAvatarIcon
                      avatar={av.id}
                      color={selected ? '#FFFFFF' : '#2563EB'}
                      size={18}
                    />
                    <span className="text-[10px] font-semibold truncate w-full text-center">
                      {av.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Player 2 - Red */}
        <section
          aria-label="Configuração do Jogador 2"
          className="rounded-2xl border p-3.5 sm:p-4 space-y-3"
          style={{
            borderColor:
              startingPlayer === 2 ? DOTS_PLAYER_COLORS[2].solid : '#FECACA',
            backgroundColor: 'rgba(254, 242, 242, 0.55)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center shadow-xs">
                <DotsAvatarIcon avatar={p2Avatar} color="#FFFFFF" size={22} />
              </span>
              <div>
                <h3 className="font-display text-base font-black text-red-950">
                  Jogador 2 — Vermelho
                </h3>
                <p className="text-xs text-red-700 font-medium">
                  {startingPlayer === 2
                    ? 'Inicia a partida'
                    : 'Cor exclusiva vermelha'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setStartingPlayer(2);
                setDrawNotice(null);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                startingPlayer === 2
                  ? 'bg-red-600 text-white'
                  : 'bg-white text-red-700 border border-red-200 hover:border-red-400'
              }`}
            >
              {startingPlayer === 2 ? 'Começa' : 'Iniciar com P2'}
            </button>
          </div>

          <div>
            <label
              htmlFor="dots-p2-name"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Nome do Jogador 2
            </label>
            <input
              id="dots-p2-name"
              data-testid="dots-p2-name-input"
              type="text"
              maxLength={24}
              value={p2Name}
              onChange={(e) => setP2Name(e.target.value)}
              placeholder="Digite o nome do Jogador 2"
              className="w-full h-11 px-3.5 rounded-xl border border-red-200 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
            />
          </div>

          <div>
            <span className="block text-xs font-bold text-slate-700 mb-2">
              Ícone / Avatar (opcional)
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {DOTS_AVATARS.map((av) => {
                const selected = p2Avatar === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setP2Avatar(av.id)}
                    aria-label={`Avatar ${av.label} para Jogador 2`}
                    aria-pressed={selected}
                    className={`p-1.5 rounded-xl border flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                      selected
                        ? 'border-red-600 bg-red-600 text-white shadow-xs'
                        : 'border-red-100 bg-white text-slate-700 hover:border-red-300'
                    }`}
                  >
                    <DotsAvatarIcon
                      avatar={av.id}
                      color={selected ? '#FFFFFF' : '#DC2626'}
                      size={18}
                    />
                    <span className="text-[10px] font-semibold truncate w-full text-center">
                      {av.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Random Starter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="text-sm text-slate-700">
          Quem faz a primeira jogada:{' '}
          <strong
            className={
              startingPlayer === 1 ? 'text-blue-700' : 'text-red-700'
            }
          >
            {startingPlayer === 1
              ? p1Name.trim() || 'Jogador 1'
              : p2Name.trim() || 'Jogador 2'}
          </strong>
          {drawNotice && (
            <span
              data-testid="dots-starter-notice"
              className="ml-2 text-xs font-semibold text-emerald-700"
            >
              · {drawNotice}
            </span>
          )}
        </div>
        <button
          type="button"
          data-testid="dots-random-starter-btn"
          onClick={handleRandomStarter}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
        >
          <Dices className="w-4 h-4" aria-hidden="true" />
          Sortear Quem Começa
        </button>
      </div>

      {/* Board Size Selector */}
      <section
        aria-label="Tamanho do tabuleiro"
        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Grid3X3 className="w-5 h-5 text-slate-700" aria-hidden="true" />
            <h3 className="font-display text-base font-black text-slate-950">
              Tamanho do Tabuleiro (pontos)
            </h3>
          </div>
          <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">
            {activeBoard.rows}×{activeBoard.cols} pontos · {totalSquares} quadrados
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {BOARD_PRESETS.map((opt) => {
            const active = preset === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`dots-size-${opt.id}`}
                onClick={() => setPreset(opt.id)}
                className={`py-2.5 px-3 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {preset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label
                htmlFor="dots-custom-rows"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Linhas de pontos (mín. {DOTS_MIN_DIMENSION}, máx.{' '}
                {DOTS_MAX_DIMENSION})
              </label>
              <input
                id="dots-custom-rows"
                data-testid="dots-custom-rows-input"
                type="number"
                min={DOTS_MIN_DIMENSION}
                max={DOTS_MAX_DIMENSION}
                value={customRows}
                onChange={(e) => setCustomRows(Number(e.target.value))}
                onBlur={() => setCustomRows((v) => clampDotsDimension(v))}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white font-mono text-sm font-bold text-slate-900"
              />
            </div>
            <div>
              <label
                htmlFor="dots-custom-cols"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Colunas de pontos (mín. {DOTS_MIN_DIMENSION}, máx.{' '}
                {DOTS_MAX_DIMENSION})
              </label>
              <input
                id="dots-custom-cols"
                data-testid="dots-custom-cols-input"
                type="number"
                min={DOTS_MIN_DIMENSION}
                max={DOTS_MAX_DIMENSION}
                value={customCols}
                onChange={(e) => setCustomCols(Number(e.target.value))}
                onBlur={() => setCustomCols((v) => clampDotsDimension(v))}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white font-mono text-sm font-bold text-slate-900"
              />
            </div>
          </div>
        )}

        {/* Distribution preview */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 pt-1 border-t border-slate-200/80">
          <span className="font-semibold text-slate-800">
            Elementos sorteados neste tabuleiro:
          </span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
            <DotsSpecialSvg kind="star" size={14} /> {dist.stars} estrelas (+10)
          </span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
            <DotsSpecialSvg kind="diamond" size={14} /> {dist.diamonds} diamantes (+20)
          </span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
            <DotsSpecialSvg kind="trophy" size={14} /> {dist.trophies} troféus (+30)
          </span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
            <DotsMysterySvg size={14} /> {dist.mysteries} surpresas (?)
          </span>
        </div>
      </section>

      {/* Primary Start CTA */}
      <div className="flex items-center justify-end gap-3 pt-1">
        <button
          type="submit"
          data-start="true"
          data-testid="dots-start-match-btn"
          className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-display text-base font-black tracking-wide inline-flex items-center justify-center gap-2.5 shadow-md transition-colors cursor-pointer"
        >
          <Play className="w-5 h-5 fill-current" aria-hidden="true" />
          INICIAR PARTIDA
        </button>
      </div>
    </form>
  );
}
