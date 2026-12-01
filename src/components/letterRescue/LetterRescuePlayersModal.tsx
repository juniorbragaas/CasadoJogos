import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, UserPlus, X } from 'lucide-react';
import {
  computePlayerAccuracy,
  formatDurationSeconds,
  LETTER_RESCUE_AVATARS,
  LetterRescueAvatarId,
  LetterRescuePlayer,
} from '../../utils/letterRescueEngine';
import { LetterRescueAnimalAvatar } from './LetterRescueAvatars';

interface LetterRescuePlayersModalProps {
  players: LetterRescuePlayer[];
  selectedPlayerId: number | null;
  onSelectPlayer: (player: LetterRescuePlayer) => void;
  onCreatePlayer: (payload: {
    name: string;
    nickname: string;
    avatarId: LetterRescueAvatarId;
  }) => Promise<void>;
  onUpdatePlayer: (
    id: number,
    payload: {
      name: string;
      nickname: string;
      avatarId: LetterRescueAvatarId;
    }
  ) => Promise<void>;
  onDeletePlayer: (id: number) => Promise<void>;
  onOpenHistory: (player: LetterRescuePlayer) => void;
  onClose: () => void;
}

export function LetterRescuePlayersModal({
  players,
  selectedPlayerId,
  onSelectPlayer,
  onCreatePlayer,
  onUpdatePlayer,
  onDeletePlayer,
  onOpenHistory,
  onClose,
}: LetterRescuePlayersModalProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [avatarId, setAvatarId] = useState<LetterRescueAvatarId>('leao');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setNickname('');
    setAvatarId('leao');
    setError(null);
  };

  const startEdit = (player: LetterRescuePlayer) => {
    setEditingId(player.id);
    setName(player.name);
    setNickname(player.nickname);
    setAvatarId(player.avatarId);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Informe o nome do jogador.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (editingId !== null) {
        await onUpdatePlayer(editingId, {
          name: cleanName,
          nickname: nickname.trim(),
          avatarId,
        });
      } else {
        await onCreatePlayer({
          name: cleanName,
          nickname: nickname.trim(),
          avatarId,
        });
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar jogador.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (player: LetterRescuePlayer) => {
    if (players.length <= 1) {
      setError('Mantenha pelo menos 1 jogador cadastrado.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onDeletePlayer(player.id);
      if (editingId === player.id) resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir jogador.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lr-players-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-2xl bg-white border border-sky-200 text-slate-900 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-sky-50 border-b border-sky-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <UserPlus className="w-5 h-5 text-sky-700" aria-hidden="true" />
            <div>
              <h2
                id="lr-players-modal-title"
                className="font-display text-lg font-extrabold text-slate-950 leading-tight"
              >
                Cadastro de Jogadores e Avatares
              </h2>
              <p className="text-xs text-slate-600">
                Cadastre, edite, exclua e escolha o animal herói de cada jogador
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar cadastro de jogadores"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-sky-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Form + 12 Animal Avatars */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 space-y-4 rounded-xl bg-slate-50 border border-slate-200 p-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900">
                {editingId !== null ? 'Editar Jogador' : 'Novo Jogador'}
              </h3>
              {editingId !== null && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  Cancelar edição
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="lr-player-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Nome *
                </label>
                <input
                  id="lr-player-name"
                  type="text"
                  maxLength={32}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Mariana"
                  className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
              <div>
                <label
                  htmlFor="lr-player-nickname"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Apelido
                </label>
                <input
                  id="lr-player-nickname"
                  type="text"
                  maxLength={24}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Ex.: Super Mari"
                  className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">
                Escolha o Avatar Animal (12 opções)
              </p>
              <div
                role="radiogroup"
                aria-label="Avatar animal do jogador"
                className="grid grid-cols-3 sm:grid-cols-4 gap-2"
              >
                {LETTER_RESCUE_AVATARS.map((av) => {
                  const selected = av.id === avatarId;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setAvatarId(av.id)}
                      className={`relative rounded-xl p-2 border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        selected
                          ? 'bg-sky-50 border-sky-600 ring-2 ring-sky-500/40 scale-[1.02]'
                          : 'bg-white border-slate-200 hover:border-sky-400'
                      }`}
                    >
                      <LetterRescueAnimalAvatar
                        avatarId={av.id}
                        className="w-10 h-10 transition-transform hover:scale-110"
                      />
                      <span className="text-[11px] font-bold text-slate-800 leading-tight">
                        {av.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-rose-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-10 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>
                {editingId !== null ? 'Salvar Alterações' : 'Cadastrar Jogador'}
              </span>
            </button>
          </form>

          {/* Right: Registered Players List */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Jogadores Cadastrados ({players.length})
              </h3>
            </div>

            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {players.map((p) => {
                const isSelected = p.id === selectedPlayerId;
                const accuracy = computePlayerAccuracy(p);
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl p-3 border transition-colors ${
                      isSelected
                        ? 'bg-sky-50 border-sky-500'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <LetterRescueAnimalAvatar
                        avatarId={p.avatarId}
                        className="w-11 h-11 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display text-sm font-bold text-slate-950 truncate">
                            {p.name}
                          </span>
                          {p.nickname && (
                            <span className="text-xs text-slate-500 truncate">
                              ({p.nickname})
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                          {p.totalScore.toLocaleString('pt-BR')} pts ·{' '}
                          {p.wordsCompleted} palavras · {p.matchesPlayed} jogos
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Melhor tempo: {formatDurationSeconds(p.bestTimeSec)} ·{' '}
                          {accuracy}% acerto · {p.totalErrors} erros
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPlayer(p);
                          onClose();
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-600 text-white'
                            : 'bg-sky-600 hover:bg-sky-700 text-white'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isSelected ? 'Selecionado' : 'Selecionar'}</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenHistory(p)}
                          className="px-2 py-1 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          Histórico
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          aria-label={`Editar ${p.name}`}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-sky-700 hover:bg-sky-100 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(p)}
                          disabled={busy || players.length <= 1}
                          aria-label={`Excluir ${p.name}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-35 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
