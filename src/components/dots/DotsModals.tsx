import { useEffect, useRef } from 'react';
import {
  Award,
  Check,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DOTS_PLAYER_COLORS,
  DOTS_THEMES,
  DotsGameState,
  DotsSettings,
  DotsThemeId,
} from '../../types/dotsTypes';
import { formatDotsBoardSize } from '../../utils/dotsEngine';
import { DotsAvatarIcon, DotsMysterySvg, DotsSpecialSvg } from './DotsIcons';

/* -------------------------------------------------------------------------- */
/* 1. Celebration Confetti & Fireworks Canvas (Victory Screen)                */
/* -------------------------------------------------------------------------- */
function VictoryConfettiCanvas({ enabled }: { enabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      canvas.width = canvas.clientWidth || window.innerWidth;
      canvas.height = canvas.clientHeight || window.innerHeight;
    };
    resize();

    const colors = ['#2563EB', '#DC2626', '#FACC15', '#10B981', '#A855F7', '#38BDF8'];
    const particles = Array.from({ length: 85 }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.6,
      vx: (Math.random() - 0.5) * 2.6,
      vy: 1.8 + Math.random() * 2.8,
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.16,
      color: colors[i % colors.length],
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (p.y > canvas.height + 24) {
          p.y = -18;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
        ctx.restore();
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => window.cancelAnimationFrame(rafId);
  }, [enabled]);

  if (!enabled) return null;
  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Victory / Draw End-of-Match Overlay                                     */
/* -------------------------------------------------------------------------- */
interface VictoryModalProps {
  state: DotsGameState;
  animationsEnabled: boolean;
  onPlayAgain: () => void;
  onOpenRanking: () => void;
  onReturnMenu: () => void;
}

export function DotsVictoryModal({
  state,
  animationsEnabled,
  onPlayAgain,
  onOpenRanking,
  onReturnMenu,
}: VictoryModalProps) {
  const p1 = state.players[1];
  const p2 = state.players[2];
  const isDraw = state.winner === 'draw';
  const winnerProfile =
    state.winner === 1 ? p1 : state.winner === 2 ? p2 : null;
  const pointDiff = Math.abs(p1.score - p2.score);

  return (
    <div
      data-testid="dots-victory-modal"
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Resultado final da partida"
    >
      <VictoryConfettiCanvas enabled={animationsEnabled} />

      <div className="relative z-10 w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-8 text-center space-y-6">
        {isDraw ? (
          <>
            <div className="w-16 h-16 mx-auto rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center">
              <Award className="w-9 h-9" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-600">
                Tabuleiro {formatDotsBoardSize(state.board)} Completo
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-950 mt-1">
                EMPATE EQUILIBRADO!
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Os dois jogadores terminaram exatamente com{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {p1.score} pontos
                </strong>
                !
              </p>
            </div>
          </>
        ) : (
          winnerProfile && (
            <>
              <div
                className="w-20 h-20 mx-auto rounded-2xl flex items-center justify-center shadow-md"
                style={{
                  backgroundColor: DOTS_PLAYER_COLORS[winnerProfile.id].soft,
                  border: `2px solid ${DOTS_PLAYER_COLORS[winnerProfile.id].solid}`,
                }}
              >
                <Trophy
                  className="w-10 h-10 text-amber-500"
                  aria-hidden="true"
                />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-amber-600">
                  CAMPEÃO DA PARTIDA!
                </p>
                <div className="mt-2 inline-flex items-center justify-center gap-2.5">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{
                      backgroundColor: DOTS_PLAYER_COLORS[winnerProfile.id].soft,
                    }}
                  >
                    <DotsAvatarIcon
                      avatar={winnerProfile.avatar}
                      color={DOTS_PLAYER_COLORS[winnerProfile.id].solid}
                      size={26}
                    />
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-950">
                    {winnerProfile.name}
                  </h2>
                </div>
                <p className="text-sm text-slate-600 mt-2">
                  Venceu por uma diferença de{' '}
                  <strong className="font-mono tabular-nums text-slate-950">
                    {pointDiff} {pointDiff === 1 ? 'ponto' : 'pontos'}
                  </strong>{' '}
                  no tabuleiro {formatDotsBoardSize(state.board)}.
                </p>
              </div>
            </>
          )
        )}

        {/* Both players final scoreboard */}
        <div className="grid grid-cols-2 gap-3 text-left">
          {[p1, p2].map((player) => {
            const isWin = state.winner === player.id;
            const c = DOTS_PLAYER_COLORS[player.id];
            return (
              <div
                key={player.id}
                className="rounded-2xl p-3.5 border"
                style={{
                  borderColor: isWin ? c.solid : '#E2E8F0',
                  backgroundColor: isWin ? c.soft : '#F8FAFC',
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <DotsAvatarIcon
                    avatar={player.avatar}
                    color={c.solid}
                    size={20}
                    className="shrink-0"
                  />
                  <span className="font-display text-sm font-bold text-slate-900 truncate">
                    {player.name}
                  </span>
                </div>
                <div className="mt-2 font-mono text-2xl font-black tabular-nums text-slate-950">
                  {player.score}{' '}
                  <span className="text-xs font-sans font-semibold text-slate-500">
                    pts
                  </span>
                </div>
                <div className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  {player.squaresCount} quadrados
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-emerald-700 font-semibold">
          Resultado registrado automaticamente no Ranking Histórico.
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Jogar Novamente
          </button>
          <button
            type="button"
            onClick={onOpenRanking}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Trophy className="w-4 h-4" aria-hidden="true" />
            Ver Ranking
          </button>
          <button
            type="button"
            onClick={onReturnMenu}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
          >
            Menu
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Pause Modal                                                             */
/* -------------------------------------------------------------------------- */
export function DotsPauseModal({
  onResume,
  onRestart,
  onOpenMenu,
}: {
  onResume: () => void;
  onRestart: () => void;
  onOpenMenu: () => void;
}) {
  return (
    <div
      data-testid="dots-pause-modal"
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Partida pausada"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 text-center space-y-5">
        <div className="w-12 h-12 mx-auto rounded-xl bg-slate-900 text-white flex items-center justify-center">
          <Pause className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-display text-xl font-black text-slate-950">
            Partida Pausada
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Seu progresso está salvo automaticamente neste dispositivo.
          </p>
        </div>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            Continuar Partida
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Reiniciar Tabuleiro
          </button>
          <button
            type="button"
            onClick={onOpenMenu}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
          >
            Voltar ao Menu Principal
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Reusable Rules Guide (Full Page or In-Match Modal)                      */
/* -------------------------------------------------------------------------- */
export function DotsRulesContent({ onClose }: { onClose?: () => void }) {
  return (
    <div className="space-y-6 text-slate-800">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-black text-slate-950">
            Como Jogar — Dots: Batalha de Pontos
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Conecte dois pontos vizinhos por vez, feche quadrados e domine o
            tabuleiro com figuras premiadas e poderes surpresa.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar regras"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-950 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Core rules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
          <h3 className="font-display text-base font-bold text-slate-950">
            1. Regras Clássicas
          </h3>
          <ul className="text-sm text-slate-700 space-y-1.5 list-disc pl-5">
            <li>
              <strong>Jogador 1 (Azul)</strong> e{' '}
              <strong>Jogador 2 (Vermelho)</strong> alternam traços horizontais
              ou verticais entre dois pontos vizinhos.
            </li>
            <li>
              Ao fechar o <strong>4º lado de um quadrado</strong>, você conquista
              o espaço (<strong>+1 ponto</strong>) e ganha uma{' '}
              <strong>nova jogada</strong>.
            </li>
            <li>
              Um único traço pode fechar <strong>2 quadrados ao mesmo tempo</strong>
              , somando todos os pontos.
            </li>
            <li>
              A partida termina quando <strong>todos os quadrados</strong> do
              tabuleiro forem conquistados.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
          <h3 className="font-display text-base font-bold text-slate-950">
            2. Figuras Especiais (Visíveis)
          </h3>
          <p className="text-xs text-slate-600">
            Os bônus se somam ao +1 ponto normal do quadrado conquistado:
          </p>
          <div className="space-y-2">
            <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-3 py-2">
              <span className="inline-flex items-center gap-2 text-sm font-semibold">
                <DotsSpecialSvg kind="star" size={20} /> Estrela Dourada
              </span>
              <span className="font-mono text-sm font-bold text-amber-700">
                +10 pontos
              </span>
            </div>
            <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-3 py-2">
              <span className="inline-flex items-center gap-2 text-sm font-semibold">
                <DotsSpecialSvg kind="diamond" size={20} /> Diamante
              </span>
              <span className="font-mono text-sm font-bold text-cyan-700">
                +20 pontos
              </span>
            </div>
            <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-3 py-2">
              <span className="inline-flex items-center gap-2 text-sm font-semibold">
                <DotsSpecialSvg kind="trophy" size={20} /> Troféu
              </span>
              <span className="font-mono text-sm font-bold text-amber-800">
                +30 pontos
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Mystery Powers */}
      <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <DotsMysterySvg size={22} />
          <h3 className="font-display text-base font-bold text-violet-950">
            3. Quadrados Surpresa (?) — 5 Poderes Aleatórios
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs sm:text-sm">
          <div className="bg-white rounded-xl border border-violet-100 p-3">
            <div className="font-bold text-amber-700">Bônus de 50 Pontos</div>
            <p className="text-slate-600 mt-1">
              Adiciona imediatamente +50 pontos ao seu placar.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-violet-100 p-3">
            <div className="font-bold text-violet-700">
              Desfazer Quadrado Adversário
            </div>
            <p className="text-slate-600 mt-1">
              Retira um quadrado do rival (e seus pontos). Os 4 traços ficam e o
              quadrado pode ser reconquistado! Se o rival não tiver quadrados,
              vira +50 pts.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-violet-100 p-3">
            <div className="font-bold text-blue-700">Duas Jogadas Extras</div>
            <p className="text-slate-600 mt-1">
              Concede +2 jogadas adicionais seguidas antes de voltar à alternância
              normal.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-violet-100 p-3">
            <div className="font-bold text-indigo-700">Retirar um Traço</div>
            <p className="text-slate-600 mt-1">
              Remove aleatoriamente um traço livre do tabuleiro (nunca remove
              traços de quadrados já conquistados).
            </p>
          </div>
          <div className="bg-white rounded-xl border border-violet-100 p-3">
            <div className="font-bold text-rose-700">Penalidade de 50 Pontos</div>
            <p className="text-slate-600 mt-1">
              Remove 50 pontos de quem abriu a interrogação (pontuação nunca
              fica abaixo de zero).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Settings Panel                                                          */
/* -------------------------------------------------------------------------- */
export function DotsSettingsPanel({
  settings,
  onUpdate,
  onBack,
}: {
  settings: DotsSettings;
  onUpdate: (patch: Partial<DotsSettings>) => void;
  onBack: () => void;
}) {
  const themes = Object.values(DOTS_THEMES);

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-black text-slate-950">
            Configurações
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Personalize áudio, animações e tema visual do tabuleiro.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold cursor-pointer"
        >
          Voltar
        </button>
      </div>

      {/* Sound & Animations Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
          className={`p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
            settings.soundEnabled
              ? 'border-blue-600 bg-blue-50/70'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            {settings.soundEnabled ? (
              <Volume2 className="w-5 h-5 text-blue-600" aria-hidden="true" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400" aria-hidden="true" />
            )}
            <div>
              <div className="text-sm font-bold text-slate-950">
                Efeitos Sonoros
              </div>
              <div className="text-xs text-slate-600">
                {settings.soundEnabled ? 'Ativados' : 'Desativados'}
              </div>
            </div>
          </div>
          <span
            className={`text-xs font-bold ${
              settings.soundEnabled ? 'text-blue-700' : 'text-slate-500'
            }`}
          >
            {settings.soundEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            onUpdate({ animationsEnabled: !settings.animationsEnabled })
          }
          className={`p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
            settings.animationsEnabled
              ? 'border-blue-600 bg-blue-50/70'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <Sparkles
              className={`w-5 h-5 ${
                settings.animationsEnabled ? 'text-blue-600' : 'text-slate-400'
              }`}
              aria-hidden="true"
            />
            <div>
              <div className="text-sm font-bold text-slate-950">Animações</div>
              <div className="text-xs text-slate-600">
                {settings.animationsEnabled
                  ? 'Brilhos, popups e confetes ativos'
                  : 'Modo reduzido sem animações'}
              </div>
            </div>
          </div>
          <span
            className={`text-xs font-bold ${
              settings.animationsEnabled ? 'text-blue-700' : 'text-slate-500'
            }`}
          >
            {settings.animationsEnabled ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {/* Volume Slider */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <label htmlFor="dots-volume-slider" className="font-bold text-slate-900">
            Volume dos Efeitos
          </label>
          <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">
            {Math.round(settings.volume * 100)}%
          </span>
        </div>
        <input
          id="dots-volume-slider"
          type="range"
          min={0}
          max={100}
          value={Math.round(settings.volume * 100)}
          disabled={!settings.soundEnabled}
          onChange={(e) => onUpdate({ volume: Number(e.target.value) / 100 })}
          className="w-full accent-blue-600 cursor-pointer disabled:opacity-40"
        />
      </div>

      {/* Visual Themes */}
      <div className="space-y-3">
        <h3 className="font-display text-base font-bold text-slate-950">
          Tema Visual do Tabuleiro
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {themes.map((t) => {
            const active = settings.themeId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onUpdate({ themeId: t.id as DotsThemeId })}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-blue-600 ring-2 ring-blue-600/20 bg-blue-50/40'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-slate-950">
                    {t.name}
                  </span>
                  {active && (
                    <Check className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-1">{t.description}</p>
                <div className="flex items-center gap-1.5 mt-3">
                  {t.previewSwatches.map((hex, i) => (
                    <span
                      key={i}
                      className="w-6 h-6 rounded-md border border-slate-300"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
