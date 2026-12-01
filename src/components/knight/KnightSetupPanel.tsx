import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ImagePlus,
  Minus,
  Plus,
  Shield,
  Swords,
  UserPen,
  Users,
} from 'lucide-react';
import {
  calculateMatchRounds,
  CreateKnightMatchConfig,
  KNIGHT_MAX_ROUNDS,
  KNIGHT_MIN_ROUNDS,
  validatePlayerRoundsChoice,
} from '../../utils/knightCardsEngine';
import type { KnightPlayerProfileId } from '../../utils/knightCardsApi';
import { KnightPlayerPortrait } from './KnightPlayerPortrait';

const ARENA_BG_IMAGE =
  '/src/assets/images/knight_cards_arena_bg_1795804786160.jpg';
const KNIGHT_CREST_IMAGE =
  '/src/assets/images/knight_cards_crest_1795804786764.jpg';

const EVEN_PRESETS = [4, 10, 20, 30, 50, 100];

interface KnightSetupPanelProps {
  initialPlayer1Name?: string;
  initialPlayer2Name?: string;
  initialP1Rounds?: number;
  initialP2Rounds?: number;
  player1AvatarUrl: string;
  player2AvatarUrl: string;
  customizedCardsCount?: number;
  onOpenCardEditor: () => void;
  onOpenPlayerEditor: (playerId: KnightPlayerProfileId) => void;
  onStartMatch: (config: CreateKnightMatchConfig) => void;
}

export function KnightSetupPanel({
  initialPlayer1Name = 'Cavaleiro Viking',
  initialPlayer2Name = 'Cavaleiro Romano',
  initialP1Rounds = 10,
  initialP2Rounds = 10,
  player1AvatarUrl,
  player2AvatarUrl,
  customizedCardsCount = 0,
  onOpenCardEditor,
  onOpenPlayerEditor,
  onStartMatch,
}: KnightSetupPanelProps) {
  const [player1Name, setPlayer1Name] = useState(initialPlayer1Name);
  const [player2Name, setPlayer2Name] = useState(initialPlayer2Name);
  const [p1RoundsText, setP1RoundsText] = useState(String(initialP1Rounds));
  const [p2RoundsText, setP2RoundsText] = useState(String(initialP2Rounds));
  const [formError, setFormError] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);
  const [crestFailed, setCrestFailed] = useState(false);

  useEffect(() => {
    setPlayer1Name(initialPlayer1Name);
  }, [initialPlayer1Name]);

  useEffect(() => {
    setPlayer2Name(initialPlayer2Name);
  }, [initialPlayer2Name]);

  const p1Number = Number(p1RoundsText);
  const p2Number = Number(p2RoundsText);
  const p1Validation = validatePlayerRoundsChoice(p1Number);
  const p2Validation = validatePlayerRoundsChoice(p2Number);

  const roundsSummary = useMemo(() => {
    if (!p1Validation.valid || !p2Validation.valid) return null;
    try {
      return calculateMatchRounds(p1Number, p2Number);
    } catch {
      return null;
    }
  }, [p1Number, p2Number, p1Validation.valid, p2Validation.valid]);

  const adjustEvenRounds = (
    currentText: string,
    delta: number,
    setter: (v: string) => void
  ) => {
    const parsed = Number(currentText);
    const base =
      Number.isFinite(parsed) && parsed >= KNIGHT_MIN_ROUNDS
        ? Math.round(parsed / 2) * 2
        : 10;
    const next = Math.max(
      KNIGHT_MIN_ROUNDS,
      Math.min(KNIGHT_MAX_ROUNDS, base + delta)
    );
    setter(String(next));
    setFormError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const p1Trim = player1Name.trim();
    const p2Trim = player2Name.trim();

    if (!p1Trim) {
      setFormError('Informe o nome do Jogador 1 para iniciar o duelo.');
      return;
    }
    if (!p2Trim) {
      setFormError('Informe o nome do Jogador 2 para iniciar o duelo.');
      return;
    }
    if (!p1Validation.valid) {
      setFormError(`Rodadas do Jogador 1: ${p1Validation.error}`);
      return;
    }
    if (!p2Validation.valid) {
      setFormError(`Rodadas do Jogador 2: ${p2Validation.error}`);
      return;
    }

    setFormError(null);
    onStartMatch({
      player1Name: p1Trim,
      player2Name: p2Trim,
      player1RoundsChoice: p1Number,
      player2RoundsChoice: p2Number,
    });
  };

  return (
    <section
      aria-label="Cadastro da partida Cavaleiro das Cartas"
      className="relative w-full min-h-[calc(100dvh-6.25rem)] bg-[#080D19] text-slate-100 overflow-x-hidden flex items-center justify-center py-6 px-4 sm:px-6"
    >
      {/* Atmospheric Arena Backdrop */}
      {!bgFailed && (
        <img
          src={ARENA_BG_IMAGE}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none select-none"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#080D19]/80 via-[#080D19]/75 to-[#060913]/95 pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Game Identity & Rules Showcase */}
        <div className="lg:col-span-5 bg-[#0E1629]/90 border border-[#C9A24B]/30 rounded-2xl p-6 sm:p-7 flex flex-col justify-between shadow-2xl">
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              {!crestFailed ? (
                <img
                  src={KNIGHT_CREST_IMAGE}
                  alt="Emblema Cavaleiro das Cartas"
                  referrerPolicy="no-referrer"
                  onError={() => setCrestFailed(true)}
                  className="w-16 h-16 rounded-xl object-cover border border-[#C9A24B]/70 shadow-lg shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-[#162344] border border-[#C9A24B]/70 flex items-center justify-center shrink-0">
                  <Swords
                    className="w-8 h-8 text-[#E5C77B]"
                    aria-hidden="true"
                  />
                </div>
              )}
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white headline-balance">
                  CAVALEIRO DAS CARTAS
                </h1>
                <p className="text-xs sm:text-sm text-[#E5C77B] font-medium mt-0.5">
                  Duelo Cíclico de 100 Elementos
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              Dois jogadores recebem baralhos independentes e embaralhados com
              as mesmas 100 cartas numeradas de{' '}
              <strong className="font-mono text-white">001</strong> a{' '}
              <strong className="font-mono text-white">100</strong>. Cada carta
              vence exatamente 50 cartas à sua frente no ciclo e perde para 49.
            </p>

            <div className="space-y-2.5 border-t border-white/10 pt-4 text-xs sm:text-sm text-slate-300">
              <div className="flex items-start gap-2.5">
                <Shield
                  className="w-4 h-4 text-[#E5C77B] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <strong className="text-white">Tabela circular:</strong> a
                  carta <span className="font-mono text-amber-300">001</span>{' '}
                  vence <span className="font-mono">002–051</span>; a carta{' '}
                  <span className="font-mono text-amber-300">100</span> vence{' '}
                  <span className="font-mono">001–050</span>.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Swords
                  className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <strong className="text-white">Escolha do baralho:</strong> na
                  1ª rodada sorteia-se quem começa; depois, o vencedor decide se
                  retira do próprio baralho ou do adversário.
                </span>
              </div>
            </div>
          </div>

          <div className="pt-5 mt-5 border-t border-white/10 space-y-2.5">
            <button
              type="button"
              data-testid="knight-open-player-editor-setup-btn"
              onClick={() => onOpenPlayerEditor('p1')}
              className="w-full h-11 px-4 rounded-xl bg-[#162344] hover:bg-[#1E305C] border border-[#C9A24B]/45 text-xs sm:text-sm font-bold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <UserPen
                className="w-4 h-4 text-[#E5C77B]"
                aria-hidden="true"
              />
              <span>Editar Jogadores e Avatares 3D</span>
            </button>

            <button
              type="button"
              data-testid="knight-open-editor-setup-btn"
              onClick={onOpenCardEditor}
              className="w-full h-11 px-4 rounded-xl bg-[#121D38] hover:bg-[#1A2A4F] border border-white/15 text-xs sm:text-sm font-bold text-slate-100 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ImagePlus
                className="w-4 h-4 text-[#E5C77B]"
                aria-hidden="true"
              />
              <span>
                Editar Cartas e Imagens
                {customizedCardsCount > 0
                  ? ` (${customizedCardsCount}/100)`
                  : ' (001–100)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowRules((prev) => !prev)}
              aria-expanded={showRules}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5C77B] hover:text-amber-200 transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>
                {showRules
                  ? 'Ocultar detalhes das regras'
                  : 'Ver regras detalhadas do duelo'}
              </span>
            </button>

            {showRules && (
              <ul className="mt-3 space-y-1.5 text-xs text-slate-300 leading-relaxed">
                <li>
                  • Cada rodada remove exatamente 1 carta aleatória de cada
                  baralho, sem repetição nem consulta prévia.
                </li>
                <li>
                  • A quantidade de rodadas aceita somente números pares (2 a
                  100) e usa a média aritmética das duas escolhas.
                </li>
                <li>
                  • A partida é salva automaticamente neste dispositivo para não
                  perder o progresso ao atualizar a página.
                </li>
              </ul>
            )}
          </div>
        </div>

        {/* Right Column: Registration & Even Rounds Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 bg-[#0E1629]/95 border border-white/12 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-2xl"
        >
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-[#E5C77B]" aria-hidden="true" />
                <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                  Cadastro dos Jogadores e Rodadas
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                2 jogadores · Pares (2–100)
              </span>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-950/70 border border-rose-500/50 text-xs sm:text-sm text-rose-200"
              >
                <AlertCircle
                  className="w-4 h-4 text-rose-400 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{formError}</span>
              </div>
            )}

            {/* Two Players Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Player 1 */}
              <div className="rounded-xl bg-[#090F1E] border border-sky-400/25 p-4 space-y-4">
                <div className="flex items-start gap-3">
                  <KnightPlayerPortrait
                    playerId="p1"
                    name={player1Name || 'Cavaleiro Viking'}
                    imageUrl={player1AvatarUrl}
                    variant="setup"
                    onEditClick={() => onOpenPlayerEditor('p1')}
                    testId="knight-setup-avatar-p1"
                  />
                  <div className="flex-1 min-w-0">
                    <label
                      htmlFor="knight-p1-name"
                      className="block text-xs font-semibold text-sky-300 mb-1.5"
                    >
                      Nome do Jogador 1
                    </label>
                    <input
                      id="knight-p1-name"
                      type="text"
                      maxLength={28}
                      value={player1Name}
                      onChange={(e) => {
                        setPlayer1Name(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="Ex.: Cavaleiro Viking"
                      className="w-full h-10 px-3 rounded-lg bg-[#111A30] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20"
                    />
                    <button
                      type="button"
                      onClick={() => onOpenPlayerEditor('p1')}
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
                    >
                      <UserPen className="w-3 h-3" aria-hidden="true" />
                      <span>Criar ou trocar imagem</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="knight-p1-rounds"
                    className="block text-xs font-semibold text-slate-300 mb-1.5"
                  >
                    Rodadas desejadas (par, 2 a 100)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        adjustEvenRounds(p1RoundsText, -2, setP1RoundsText)
                      }
                      aria-label="Diminuir rodadas do Jogador 1"
                      className="w-10 h-10 rounded-lg bg-[#16213C] hover:bg-[#1E2C4F] border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <input
                      id="knight-p1-rounds"
                      type="number"
                      min={KNIGHT_MIN_ROUNDS}
                      max={KNIGHT_MAX_ROUNDS}
                      step={2}
                      value={p1RoundsText}
                      onChange={(e) => {
                        setP1RoundsText(e.target.value);
                        setFormError(null);
                      }}
                      className={`w-full h-10 px-3 rounded-lg bg-[#111A30] border text-center font-mono text-base font-bold tabular-nums text-white focus:outline-none ${
                        p1Validation.valid
                          ? 'border-white/15 focus:border-sky-400'
                          : 'border-rose-500 focus:border-rose-400'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        adjustEvenRounds(p1RoundsText, 2, setP1RoundsText)
                      }
                      aria-label="Aumentar rodadas do Jogador 1"
                      className="w-10 h-10 rounded-lg bg-[#16213C] hover:bg-[#1E2C4F] border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  {!p1Validation.valid && (
                    <p className="text-[11px] text-rose-400 mt-1.5">
                      {p1Validation.error}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {EVEN_PRESETS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setP1RoundsText(String(n));
                          setFormError(null);
                        }}
                        className={`px-2 py-1 rounded text-xs font-mono font-semibold tabular-nums cursor-pointer ${
                          p1Number === n
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-[#141E36] text-slate-300 hover:bg-[#1C2A4A]'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Player 2 */}
              <div className="rounded-xl bg-[#090F1E] border border-amber-400/25 p-4 space-y-4">
                <div className="flex items-start gap-3">
                  <KnightPlayerPortrait
                    playerId="p2"
                    name={player2Name || 'Cavaleiro Romano'}
                    imageUrl={player2AvatarUrl}
                    variant="setup"
                    onEditClick={() => onOpenPlayerEditor('p2')}
                    testId="knight-setup-avatar-p2"
                  />
                  <div className="flex-1 min-w-0">
                    <label
                      htmlFor="knight-p2-name"
                      className="block text-xs font-semibold text-amber-300 mb-1.5"
                    >
                      Nome do Jogador 2
                    </label>
                    <input
                      id="knight-p2-name"
                      type="text"
                      maxLength={28}
                      value={player2Name}
                      onChange={(e) => {
                        setPlayer2Name(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="Ex.: Cavaleiro Romano"
                      className="w-full h-10 px-3 rounded-lg bg-[#111A30] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
                    />
                    <button
                      type="button"
                      onClick={() => onOpenPlayerEditor('p2')}
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      <UserPen className="w-3 h-3" aria-hidden="true" />
                      <span>Criar ou trocar imagem</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="knight-p2-rounds"
                    className="block text-xs font-semibold text-slate-300 mb-1.5"
                  >
                    Rodadas desejadas (par, 2 a 100)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        adjustEvenRounds(p2RoundsText, -2, setP2RoundsText)
                      }
                      aria-label="Diminuir rodadas do Jogador 2"
                      className="w-10 h-10 rounded-lg bg-[#16213C] hover:bg-[#1E2C4F] border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <input
                      id="knight-p2-rounds"
                      type="number"
                      min={KNIGHT_MIN_ROUNDS}
                      max={KNIGHT_MAX_ROUNDS}
                      step={2}
                      value={p2RoundsText}
                      onChange={(e) => {
                        setP2RoundsText(e.target.value);
                        setFormError(null);
                      }}
                      className={`w-full h-10 px-3 rounded-lg bg-[#111A30] border text-center font-mono text-base font-bold tabular-nums text-white focus:outline-none ${
                        p2Validation.valid
                          ? 'border-white/15 focus:border-amber-400'
                          : 'border-rose-500 focus:border-rose-400'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        adjustEvenRounds(p2RoundsText, 2, setP2RoundsText)
                      }
                      aria-label="Aumentar rodadas do Jogador 2"
                      className="w-10 h-10 rounded-lg bg-[#16213C] hover:bg-[#1E2C4F] border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  {!p2Validation.valid && (
                    <p className="text-[11px] text-rose-400 mt-1.5">
                      {p2Validation.error}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {EVEN_PRESETS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setP2RoundsText(String(n));
                          setFormError(null);
                        }}
                        className={`px-2 py-1 rounded text-xs font-mono font-semibold tabular-nums cursor-pointer ${
                          p2Number === n
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-[#141E36] text-slate-300 hover:bg-[#1C2A4A]'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Live Arithmetic Mean Rounds Summary */}
            <div
              data-testid="knight-rounds-summary"
              className="rounded-xl bg-[#090F1E] border border-[#C9A24B]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 text-xs sm:text-sm">
                <p className="text-slate-300">
                  <span className="text-sky-300 font-semibold">
                    {player1Name.trim() || 'Jogador 1'}:
                  </span>{' '}
                  <span className="font-mono font-bold text-white tabular-nums">
                    {p1Validation.valid ? `${p1Number} rodadas` : 'Inválido'}
                  </span>
                  <span aria-hidden="true" className="mx-2 text-slate-500">
                    ·
                  </span>
                  <span className="text-amber-300 font-semibold">
                    {player2Name.trim() || 'Jogador 2'}:
                  </span>{' '}
                  <span className="font-mono font-bold text-white tabular-nums">
                    {p2Validation.valid ? `${p2Number} rodadas` : 'Inválido'}
                  </span>
                </p>
                {roundsSummary?.adjustedToEven ? (
                  <p className="text-xs text-slate-400">
                    Média aritmética ({roundsSummary.exactAverage}) ajustada
                    para o número par imediato ({roundsSummary.totalRounds}).
                  </p>
                ) : (
                  <p className="text-xs text-slate-400">
                    Total definitivo calculado pela média aritmética das duas
                    escolhas.
                  </p>
                )}
              </div>

              <div className="shrink-0 sm:text-right">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#E5C77B]">
                  Total da Partida
                </span>
                <span className="font-mono text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                  {roundsSummary ? `${roundsSummary.totalRounds} rodadas` : '--'}
                </span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            data-start="true"
            className="w-full h-13 rounded-xl bg-[#C9A24B] hover:bg-[#D8B45E] active:scale-[0.99] text-slate-950 font-display text-base sm:text-lg font-extrabold tracking-wide shadow-[0_10px_28px_rgba(201,162,75,0.3)] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <Swords className="w-5 h-5" aria-hidden="true" />
            <span>Iniciar Duelo</span>
          </button>
        </form>
      </div>
    </section>
  );
}
