import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  ImagePlus,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  canStartMatch,
  FARKLE_PLAYER_COLORS,
  FarkleCustomCard,
  FarkleDiceDisplayMode,
  FarkleFaceValue,
  FarklePlayerProfile,
  FarkleRoundPreset,
} from '../../utils/farkleEngine';
import { readAndResizeImageFile } from '../../utils/farkleApi';

interface FarkleSetupPanelProps {
  players: readonly FarklePlayerProfile[];
  customCards: readonly FarkleCustomCard[];
  displayMode: FarkleDiceDisplayMode;
  roundPreset: FarkleRoundPreset;
  customRoundCount: number;
  busy: boolean;
  onChangeDisplayMode: (mode: FarkleDiceDisplayMode) => void;
  onChangeRoundPreset: (preset: FarkleRoundPreset) => void;
  onChangeCustomRoundCount: (count: number) => void;
  onAddPlayer: (payload: {
    name: string;
    nickname: string;
    color: string;
    avatarUrl: string | null;
  }) => Promise<void>;
  onUpdatePlayer: (
    id: string,
    payload: {
      name: string;
      nickname: string;
      color: string;
      avatarUrl: string | null;
    }
  ) => Promise<void>;
  onDeletePlayer: (id: string) => Promise<void>;
  onReorderPlayers: (orderedIds: string[]) => Promise<void>;
  onSaveCustomCard: (
    faceValue: FarkleFaceValue,
    payload: { name: string; description: string; imageUrl: string | null }
  ) => Promise<void>;
  onResetCustomCard: (faceValue: FarkleFaceValue) => Promise<void>;
  onStartMatch: () => Promise<void>;
}

const ROUND_PRESETS: Array<{ id: FarkleRoundPreset; label: string }> = [
  { id: 'free', label: 'Partida livre' },
  { id: 5, label: '5 rodadas' },
  { id: 10, label: '10 rodadas' },
  { id: 15, label: '15 rodadas' },
  { id: 20, label: '20 rodadas' },
  { id: 'custom', label: 'Personalizada' },
];

export function FarkleSetupPanel({
  players,
  customCards,
  displayMode,
  roundPreset,
  customRoundCount,
  busy,
  onChangeDisplayMode,
  onChangeRoundPreset,
  onChangeCustomRoundCount,
  onAddPlayer,
  onUpdatePlayer,
  onDeletePlayer,
  onReorderPlayers,
  onSaveCustomCard,
  onResetCustomCard,
  onStartMatch,
}: FarkleSetupPanelProps) {
  // Player form state (add or edit)
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState('');
  const [playerNickname, setPlayerNickname] = useState('');
  const [playerColor, setPlayerColor] = useState<string>(FARKLE_PLAYER_COLORS[2]);
  const [playerAvatar, setPlayerAvatar] = useState<string | null>(null);
  const [playerFormError, setPlayerFormError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  // Card editor drafts
  const [editingFace, setEditingFace] = useState<FarkleFaceValue | null>(null);
  const [cardNameDraft, setCardNameDraft] = useState('');
  const [cardDescDraft, setCardDescDraft] = useState('');
  const [cardImgDraft, setCardImgDraft] = useState<string | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);

  const startValidation = canStartMatch(players);
  const customImagesCount = customCards.filter((c) => Boolean(c.imageUrl)).length;

  const resetPlayerForm = () => {
    setEditingPlayerId(null);
    setPlayerName('');
    setPlayerNickname('');
    setPlayerColor(
      FARKLE_PLAYER_COLORS[players.length % FARKLE_PLAYER_COLORS.length]
    );
    setPlayerAvatar(null);
    setPlayerFormError(null);
  };

  const handleEditPlayerClick = (player: FarklePlayerProfile) => {
    setEditingPlayerId(player.id);
    setPlayerName(player.name);
    setPlayerNickname(player.nickname);
    setPlayerColor(player.color);
    setPlayerAvatar(player.avatarUrl);
    setPlayerFormError(null);
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndResizeImageFile(file, 240);
      setPlayerAvatar(dataUrl);
      setPlayerFormError(null);
    } catch (err) {
      setPlayerFormError(
        err instanceof Error ? err.message : 'Erro ao carregar foto.'
      );
    }
  };

  const handleSubmitPlayer = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = playerName.trim();
    if (!trimmed) {
      setPlayerFormError('Informe o nome do jogador.');
      return;
    }

    setPlayerFormError(null);
    try {
      if (editingPlayerId) {
        await onUpdatePlayer(editingPlayerId, {
          name: trimmed,
          nickname: playerNickname.trim(),
          color: playerColor,
          avatarUrl: playerAvatar,
        });
      } else {
        await onAddPlayer({
          name: trimmed,
          nickname: playerNickname.trim(),
          color: playerColor,
          avatarUrl: playerAvatar,
        });
      }
      resetPlayerForm();
    } catch (err) {
      setPlayerFormError(
        err instanceof Error ? err.message : 'Erro ao salvar jogador.'
      );
    }
  };

  const handleMovePlayer = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= players.length) return;
    const ids = players.map((p) => p.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIdx, 0, moved);
    await onReorderPlayers(ids);
  };

  const openCardEditor = (card: FarkleCustomCard) => {
    setEditingFace(card.faceValue);
    setCardNameDraft(card.name);
    setCardDescDraft(card.description);
    setCardImgDraft(card.imageUrl);
    setCardError(null);
  };

  const handleQuickCardUpload = async (
    faceValue: FarkleFaceValue,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const existing = customCards.find((c) => c.faceValue === faceValue);
    try {
      setCardError(null);
      const dataUrl = await readAndResizeImageFile(file, 420);
      if (editingFace === faceValue) {
        setCardImgDraft(dataUrl);
      } else {
        const cleanFileName = file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim()
          .slice(0, 36);
        await onSaveCustomCard(faceValue, {
          name:
            existing && existing.name !== `Carta ${faceValue}`
              ? existing.name
              : cleanFileName || `Carta ${faceValue}`,
          description: existing?.description ?? '',
          imageUrl: dataUrl,
        });
      }
    } catch (err) {
      setCardError(
        err instanceof Error ? err.message : 'Erro ao enviar imagem da carta.'
      );
    }
  };

  const handleSaveCardDraft = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingFace) return;
    const nameClean = cardNameDraft.trim();
    if (!nameClean) {
      setCardError('Informe o nome da carta.');
      return;
    }
    try {
      setCardError(null);
      await onSaveCustomCard(editingFace, {
        name: nameClean,
        description: cardDescDraft.trim(),
        imageUrl: cardImgDraft,
      });
      setEditingFace(null);
    } catch (err) {
      setCardError(
        err instanceof Error ? err.message : 'Erro ao salvar carta.'
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top 2-Column Balanced Grid: Player Registration + Match Configuration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Column 1: Player Registration (7 cols) */}
        <section
          aria-labelledby="farkle-players-heading"
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="farkle-players-heading"
                  className="font-display text-lg font-bold text-slate-950"
                >
                  Cadastro de Jogadores
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cadastre 2 ou mais participantes e defina a ordem de participação.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                {players.length}{' '}
                {players.length === 1 ? 'jogador' : 'jogadores'}
              </span>
            </div>

            {/* Add / Edit Player Form */}
            <form
              onSubmit={handleSubmitPlayer}
              data-testid="farkle-player-form"
              className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-700">
                  {editingPlayerId
                    ? 'Editando participante'
                    : 'Novo participante'}
                </p>
                {editingPlayerId && (
                  <button
                    type="button"
                    onClick={resetPlayerForm}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Cancelar edição
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="farkle-player-name"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Nome do jogador *
                  </label>
                  <input
                    id="farkle-player-name"
                    data-testid="farkle-player-name-input"
                    type="text"
                    maxLength={40}
                    value={playerName}
                    onChange={(e) => {
                      setPlayerName(e.target.value);
                      if (playerFormError) setPlayerFormError(null);
                    }}
                    placeholder="Ex.: Mariana"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0D6E52] focus:ring-2 focus:ring-[#0D6E52]/15"
                  />
                </div>
                <div>
                  <label
                    htmlFor="farkle-player-nickname"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Apelido (opcional)
                  </label>
                  <input
                    id="farkle-player-nickname"
                    data-testid="farkle-player-nickname-input"
                    type="text"
                    maxLength={30}
                    value={playerNickname}
                    onChange={(e) => setPlayerNickname(e.target.value)}
                    placeholder="Ex.: Mari"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0D6E52] focus:ring-2 focus:ring-[#0D6E52]/15"
                  />
                </div>
              </div>

              {/* Color Swatches + Avatar Upload */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="space-y-1">
                  <span className="block text-xs font-semibold text-slate-700">
                    Cor de identificação
                  </span>
                  <div className="flex items-center gap-1.5">
                    {FARKLE_PLAYER_COLORS.map((hex) => {
                      const active =
                        playerColor.toUpperCase() === hex.toUpperCase();
                      return (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setPlayerColor(hex)}
                          aria-label={`Selecionar cor ${hex}`}
                          aria-pressed={active}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-transform cursor-pointer ${
                            active
                              ? 'ring-2 ring-offset-2 ring-slate-900 scale-105'
                              : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: hex }}
                        >
                          {active && (
                            <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleAvatarUpload}
                    className="sr-only"
                    aria-label="Enviar foto ou avatar do jogador"
                  />
                  {playerAvatar && (
                    <div className="relative w-10 h-10 rounded-full overflow-hidden border border-slate-300 shrink-0">
                      <img
                        src={playerAvatar}
                        alt="Prévia do avatar"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setPlayerAvatar(null)}
                        aria-label="Remover foto do avatar"
                        className="absolute inset-0 bg-slate-950/55 text-white opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 whitespace-nowrap cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{playerAvatar ? 'Trocar foto' : 'Foto / Avatar'}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={busy}
                    data-testid="farkle-save-player-btn"
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0D6E52] hover:bg-[#09533D] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    {editingPlayerId ? (
                      <>
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Salvar</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Adicionar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {playerFormError && (
                <p role="alert" className="text-xs font-semibold text-rose-600">
                  {playerFormError}
                </p>
              )}
            </form>

            {/* Registered Players List */}
            {players.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                Nenhum jogador cadastrado. Adicione pelo menos 2 participantes para jogar.
              </div>
            ) : (
              <ul
                data-testid="farkle-players-list"
                className="space-y-2 max-h-[320px] overflow-y-auto pr-1"
              >
                {players.map((player, index) => (
                  <li
                    key={player.id}
                    data-testid={`farkle-player-item-${index}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-bold text-slate-400 w-5 text-center tabular-nums shrink-0">
                        {index + 1}º
                      </span>
                      <span
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-display font-bold text-sm shrink-0 overflow-hidden shadow-2xs"
                        style={{ backgroundColor: player.color }}
                      >
                        {player.avatarUrl ? (
                          <img
                            src={player.avatarUrl}
                            alt={player.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          player.name.slice(0, 2).toUpperCase()
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-sm text-slate-950 truncate">
                            {player.name}
                          </span>
                          {player.nickname && (
                            <span className="text-xs text-slate-500 truncate">
                              · {player.nickname}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          Acumulado: {player.totalScore} pts · {player.roundsPlayed}{' '}
                          {player.roundsPlayed === 1 ? 'rodada' : 'rodadas'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={busy || index === 0}
                        onClick={() => void handleMovePlayer(index, -1)}
                        aria-label={`Subir ordem de ${player.name}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busy || index === players.length - 1}
                        onClick={() => void handleMovePlayer(index, 1)}
                        aria-label={`Descer ordem de ${player.name}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleEditPlayerClick(player)}
                        aria-label={`Editar jogador ${player.name}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#0D6E52] hover:bg-emerald-50 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onDeletePlayer(player.id)}
                        aria-label={`Remover jogador ${player.name}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {!startValidation.ok && (
            <div
              role="alert"
              data-testid="farkle-min-players-warning"
              className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-semibold text-amber-900 flex items-center gap-2"
            >
              <Users className="w-4 h-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>{startValidation.error}</span>
            </div>
          )}
        </section>

        {/* Column 2: Match Configuration + Start CTA (5 cols) */}
        <section
          aria-labelledby="farkle-config-heading"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-5">
            <div>
              <h2
                id="farkle-config-heading"
                className="font-display text-lg font-bold text-slate-950"
              >
                Configuração da Partida
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Escolha o limite de rodadas e o estilo visual das 6 faces dos dados.
              </p>
            </div>

            {/* Round Limit Presets */}
            <div className="space-y-2.5">
              <span className="block text-xs font-semibold text-slate-700">
                Quantidade de rodadas
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ROUND_PRESETS.map((opt) => {
                  const active = roundPreset === opt.id;
                  return (
                    <button
                      key={String(opt.id)}
                      type="button"
                      data-testid={`farkle-round-preset-${opt.id}`}
                      onClick={() => onChangeRoundPreset(opt.id)}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#0D6E52] border-[#0D6E52] text-white shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {roundPreset === 'custom' && (
                <div className="flex items-center gap-2 pt-1">
                  <label
                    htmlFor="farkle-custom-rounds"
                    className="text-xs font-semibold text-slate-700 whitespace-nowrap"
                  >
                    Número de rodadas:
                  </label>
                  <input
                    id="farkle-custom-rounds"
                    data-testid="farkle-custom-rounds-input"
                    type="number"
                    min={1}
                    max={100}
                    value={customRoundCount}
                    onChange={(e) => {
                      const val = Math.max(
                        1,
                        Math.min(100, Number(e.target.value) || 1)
                      );
                      onChangeCustomRoundCount(val);
                    }}
                    className="w-24 h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:border-[#0D6E52]"
                  />
                </div>
              )}

              <p className="text-xs text-slate-500 leading-relaxed">
                {roundPreset === 'free'
                  ? 'Na partida livre, o jogo segue até que você clique em Finalizar Partida.'
                  : `A partida encerrará automaticamente quando todos concluírem ${
                      roundPreset === 'custom' ? customRoundCount : roundPreset
                    } rodadas.`}
              </p>
            </div>

            {/* Dice Visual Mode Switch */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700">
                Visual das faces dos 6 dados
              </span>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  data-testid="farkle-mode-numeric-btn"
                  onClick={() => onChangeDisplayMode('numeric')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    displayMode === 'numeric'
                      ? 'bg-white text-slate-950 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Dados Numéricos (1–6)
                </button>
                <button
                  type="button"
                  data-testid="farkle-mode-custom-btn"
                  onClick={() => onChangeDisplayMode('custom')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    displayMode === 'custom'
                      ? 'bg-white text-slate-950 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Cartas com Imagens ({customImagesCount}/6)
                </button>
              </div>
            </div>

            {/* Rules Quick Reference */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs text-slate-600">
              <p className="font-bold text-slate-900">Resumo das regras</p>
              <p>
                As combinações de <strong>2 a 6 dados iguais</strong> são selecionadas automaticamente ({' '}
                <strong className="font-mono">Valor × Quantidade</strong> ) e a vez encerra automaticamente sem reembaralhar.
              </p>
              <p className="text-rose-700 font-medium">
                <strong>6 faces valor 1:</strong> zera o placar total acumulado do jogador da vez.
              </p>
              <p className="text-violet-700 font-medium">
                <strong>Sequência 1, 2, 3, 4, 5, 6:</strong> inverte o total de pontos entre os dois jogadores!
              </p>
            </div>
          </div>

          {/* Primary CTA: Start Match */}
          <button
            type="button"
            data-start="true"
            data-testid="farkle-start-match-btn"
            disabled={busy || !startValidation.ok}
            onClick={() => void onStartMatch()}
            className="w-full h-12 rounded-xl bg-[#0D6E52] hover:bg-[#09533D] disabled:bg-slate-300 text-white font-display text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Iniciar Partida</span>
          </button>
        </section>
      </div>

      {/* Bottom Full-Width Section: Personalization of the 6 Dice Faces (Custom Cards) */}
      <section
        aria-labelledby="farkle-cards-heading"
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="farkle-cards-heading"
              className="font-display text-lg font-bold text-slate-950"
            >
              Personalização das 6 Faces dos Dados (Cartas com Imagens)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Envie uma imagem para cada valor de 1 a 6. O sistema mantém o valor numérico associado à imagem para calcular os pontos automaticamente.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
            {customImagesCount}/6 imagens cadastradas
          </span>
        </div>

        {cardError && (
          <p
            role="alert"
            className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2"
          >
            {cardError}
          </p>
        )}

        <div
          data-testid="farkle-custom-cards-grid"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5"
        >
          {customCards.map((card) => (
            <div
              key={card.faceValue}
              data-testid={`farkle-card-slot-${card.faceValue}`}
              className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden flex flex-col justify-between"
            >
              <div className="relative aspect-square bg-white border-b border-slate-200 flex items-center justify-center overflow-hidden">
                {card.imageUrl ? (
                  <img
                    src={card.imageUrl}
                    alt={`${card.name} (face ${card.faceValue})`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-400 p-3 text-center">
                    <span className="font-display text-3xl font-bold text-slate-800 tabular-nums">
                      {card.faceValue}
                    </span>
                    <span className="text-[11px] mt-1">Sem imagem</span>
                  </div>
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/85 text-white font-mono text-[11px] font-bold tabular-nums">
                  Face {card.faceValue}
                </span>
              </div>

              <div className="p-3 space-y-2">
                <div>
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {card.name}
                  </p>
                  <p className="text-[11px] text-slate-500 line-clamp-1">
                    {card.description || `Valor numérico ${card.faceValue}`}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="flex-1 inline-flex items-center justify-center gap-1 h-8 px-2 rounded-lg bg-[#0D6E52] hover:bg-[#09533D] text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap">
                    <ImagePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Upload</span>
                    <input
                      data-testid={`farkle-card-upload-${card.faceValue}`}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) => void handleQuickCardUpload(card.faceValue, e)}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => openCardEditor(card)}
                    aria-label={`Editar carta da face ${card.faceValue}`}
                    className="h-8 px-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {card.imageUrl && (
                    <button
                      type="button"
                      onClick={() => void onResetCustomCard(card.faceValue)}
                      aria-label={`Restaurar face ${card.faceValue}`}
                      className="h-8 px-2 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-600 text-slate-600 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Inline Modal for Detailed Card Editing */}
        {editingFace !== null && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="farkle-edit-card-title"
            onClick={() => setEditingFace(null)}
            className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleSaveCardDraft}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3
                  id="farkle-edit-card-title"
                  className="font-display text-base font-bold text-slate-950"
                >
                  Editar Carta — Face {editingFace} (Valor {editingFace})
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingFace(null)}
                  aria-label="Fechar editor de carta"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <label
                    htmlFor="farkle-card-name-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Nome da carta
                  </label>
                  <input
                    id="farkle-card-name-input"
                    type="text"
                    maxLength={40}
                    value={cardNameDraft}
                    onChange={(e) => setCardNameDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0D6E52]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="farkle-card-desc-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Descrição (opcional)
                  </label>
                  <input
                    id="farkle-card-desc-input"
                    type="text"
                    maxLength={160}
                    value={cardDescDraft}
                    onChange={(e) => setCardDescDraft(e.target.value)}
                    placeholder="Ex.: Vale 3 pontos por dado igual"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0D6E52]"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                    {cardImgDraft ? (
                      <img
                        src={cardImgDraft}
                        alt={cardNameDraft}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-display text-xl font-bold text-slate-500">
                        {editingFace}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Escolher imagem</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) => void handleQuickCardUpload(editingFace, e)}
                        className="sr-only"
                      />
                    </label>
                    {cardImgDraft && (
                      <button
                        type="button"
                        onClick={() => setCardImgDraft(null)}
                        className="h-9 px-3 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                      >
                        Remover imagem
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingFace(null)}
                  className="h-9 px-4 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="h-9 px-4 rounded-xl bg-[#0D6E52] hover:bg-[#09533D] text-white text-xs font-semibold cursor-pointer"
                >
                  Salvar carta
                </button>
              </div>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
