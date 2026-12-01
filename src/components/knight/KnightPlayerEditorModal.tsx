import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Palette,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  UserPen,
  X,
} from 'lucide-react';
import {
  compressUploadedCardImage,
  KnightCustomDeckSnapshot,
  KnightPlayerProfileId,
  resetKnightPlayerProfile,
  saveKnightPlayerProfile,
} from '../../utils/knightCardsApi';
import {
  KNIGHT_AVATAR_EMBLEMS,
  KNIGHT_AVATAR_PALETTES,
  KNIGHT_BUILTIN_AVATAR_PRESETS,
  KnightAvatarEmblemId,
  KnightAvatarPaletteId,
  renderCustomKnightAvatarDataUrl,
  resolveKnightPlayerAvatarUrl,
} from '../../utils/knightPlayerAvatars';

interface KnightPlayerEditorModalProps {
  isOpen: boolean;
  initialPlayerId: KnightPlayerProfileId;
  deckSnapshot: KnightCustomDeckSnapshot;
  onDeckSnapshotChange: (snapshot: KnightCustomDeckSnapshot) => void;
  onPlayerSaved?: (playerId: KnightPlayerProfileId, name: string) => void;
  onClose: () => void;
}

type AvatarSourceTab = 'presets' | 'upload' | 'creator';

export function KnightPlayerEditorModal({
  isOpen,
  initialPlayerId,
  deckSnapshot,
  onDeckSnapshotChange,
  onPlayerSaved,
  onClose,
}: KnightPlayerEditorModalProps) {
  const [selectedPlayer, setSelectedPlayer] =
    useState<KnightPlayerProfileId>(initialPlayerId);
  const [sourceTab, setSourceTab] = useState<AvatarSourceTab>('presets');

  const [draftName, setDraftName] = useState('');
  const [draftAvatarUrl, setDraftAvatarUrl] = useState<string | null>(null);

  // Heraldic Avatar Creator state
  const [creatorPalette, setCreatorPalette] =
    useState<KnightAvatarPaletteId>('nordic');
  const [creatorEmblem, setCreatorEmblem] =
    useState<KnightAvatarEmblemId>('viking-helm');
  const [creatorMonogram, setCreatorMonogram] = useState('VK');
  const [creatorSubtitle, setCreatorSubtitle] = useState('CAVALEIRO');

  const [isSaving, setIsSaving] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const latestPlayersRef = useRef(deckSnapshot.players);
  latestPlayersRef.current = deckSnapshot.players;

  useEffect(() => {
    if (!isOpen) return;
    setSelectedPlayer(initialPlayerId);
  }, [isOpen, initialPlayerId]);

  useEffect(() => {
    if (!isOpen) return;
    const saved = latestPlayersRef.current[selectedPlayer];
    setDraftName(saved.name);
    setDraftAvatarUrl(saved.avatarUrl);
    setCreatorPalette(selectedPlayer === 'p1' ? 'nordic' : 'imperial');
    setCreatorEmblem(selectedPlayer === 'p1' ? 'viking-helm' : 'roman-crest');
    setCreatorMonogram(
      saved.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('') || (selectedPlayer === 'p1' ? 'VK' : 'RM')
    );
    setCreatorSubtitle(selectedPlayer === 'p1' ? 'VIKING' : 'ROMANO');
    setErrorMessage(null);
    setStatusMessage(null);
  }, [isOpen, selectedPlayer]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resolvedPreviewUrl = resolveKnightPlayerAvatarUrl(
    selectedPlayer,
    draftAvatarUrl
  );

  const handleUploadFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setStatusMessage(null);
    setIsProcessingImage(true);
    try {
      const dataUrl = await compressUploadedCardImage(file);
      setDraftAvatarUrl(dataUrl);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erro ao processar imagem.'
      );
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleGenerateCreatedAvatar = () => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const generatedDataUrl = renderCustomKnightAvatarDataUrl({
        paletteId: creatorPalette,
        emblemId: creatorEmblem,
        monogram: creatorMonogram,
        subtitle: creatorSubtitle,
      });
      setDraftAvatarUrl(generatedDataUrl);
      setStatusMessage('Avatar criado! Clique em "Salvar Jogador" para gravar.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erro ao gerar avatar personalizado.'
      );
    }
  };

  const handleSave = async () => {
    const trimmed = draftName.trim();
    if (!trimmed) {
      setErrorMessage('Informe o nome do jogador antes de salvar.');
      return;
    }

    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const updated = await saveKnightPlayerProfile(selectedPlayer, {
        name: trimmed,
        avatarUrl: draftAvatarUrl,
      });
      onDeckSnapshotChange({
        cards: updated.cards,
        backImageUrl: updated.backImageUrl,
        players: updated.players,
      });
      onPlayerSaved?.(selectedPlayer, updated.player.name);
      setStatusMessage(
        `${selectedPlayer === 'p1' ? 'Jogador 1' : 'Jogador 2'} salvo no banco de dados.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar o perfil do jogador.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const updated = await resetKnightPlayerProfile(selectedPlayer);
      onDeckSnapshotChange(updated);
      const resetRecord = updated.players[selectedPlayer];
      setDraftName(resetRecord.name);
      setDraftAvatarUrl(resetRecord.avatarUrl);
      onPlayerSaved?.(selectedPlayer, resetRecord.name);
      setStatusMessage(
        `${selectedPlayer === 'p1' ? 'Cavaleiro Viking' : 'Cavaleiro Romano'} restaurado ao padrão.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Erro ao restaurar perfil padrão.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Editar nome e imagem dos jogadores"
      data-testid="knight-player-editor-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/85 backdrop-blur-xs"
    >
      <div className="w-full max-w-4xl max-h-[92dvh] bg-[#0C1326] border border-[#C9A24B]/45 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#0A1020] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#C9A24B]/18 border border-[#C9A24B]/50 flex items-center justify-center shrink-0">
              <UserPen className="w-4 h-4 text-[#E5C77B]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white leading-tight truncate">
                Personalizar Jogadores e Cavaleiros
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Edite nome, envie foto ou crie seu brasão · Exibido ao lado das
                cartas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center p-1 rounded-lg bg-[#121D38] border border-white/10">
              <button
                type="button"
                data-testid="knight-player-tab-p1"
                onClick={() => setSelectedPlayer('p1')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  selectedPlayer === 'p1'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Jogador 1
              </button>
              <button
                type="button"
                data-testid="knight-player-tab-p2"
                onClick={() => setSelectedPlayer('p2')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  selectedPlayer === 'p2'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Jogador 2
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar editor de jogadores"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
          {/* Left Column: Live 3:4 Portrait Preview + Name Input */}
          <div className="md:col-span-5 p-4 sm:p-6 border-b md:border-b-0 md:border-r border-white/10 bg-[#090F1E] flex flex-col items-center gap-4">
            <div className="w-full flex items-center justify-between text-xs">
              <span
                className={`font-bold uppercase tracking-wider ${
                  selectedPlayer === 'p1' ? 'text-sky-300' : 'text-amber-300'
                }`}
              >
                Prévia na Arena ({selectedPlayer === 'p1' ? 'J1' : 'J2'})
              </span>
              <span className="text-slate-400">Formato 3:4</span>
            </div>

            {/* Live Battle Portrait Preview */}
            <div
              className={`relative w-[176px] h-[242px] sm:w-[196px] sm:h-[268px] rounded-2xl overflow-hidden border-2 shadow-2xl bg-[#070C18] ${
                selectedPlayer === 'p1'
                  ? 'border-sky-400/70 shadow-[0_0_24px_rgba(56,189,248,0.2)]'
                  : 'border-amber-400/70 shadow-[0_0_24px_rgba(251,191,36,0.2)]'
              }`}
            >
              <img
                src={resolvedPreviewUrl}
                alt={`Prévia do cavaleiro ${draftName || selectedPlayer}`}
                referrerPolicy="no-referrer"
                data-testid="knight-player-preview-img"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-x-0 bottom-0 pt-10 pb-3 px-3 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-transparent">
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    selectedPlayer === 'p1' ? 'text-sky-300' : 'text-amber-300'
                  }`}
                >
                  {selectedPlayer === 'p1' ? 'Jogador 1' : 'Jogador 2'}
                </p>
                <p className="font-display text-sm font-extrabold text-white truncate">
                  {draftName.trim() ||
                    (selectedPlayer === 'p1'
                      ? 'Cavaleiro Viking'
                      : 'Cavaleiro Romano')}
                </p>
              </div>
            </div>

            {/* Name Input */}
            <div className="w-full space-y-1.5">
              <label
                htmlFor="knight-player-name-input"
                className="block text-xs font-semibold text-slate-200"
              >
                Nome do {selectedPlayer === 'p1' ? 'Jogador 1' : 'Jogador 2'}
              </label>
              <input
                id="knight-player-name-input"
                type="text"
                maxLength={28}
                value={draftName}
                onChange={(e) => {
                  setDraftName(e.target.value);
                  setErrorMessage(null);
                  setStatusMessage(null);
                }}
                placeholder={
                  selectedPlayer === 'p1'
                    ? 'Ex.: Cavaleiro Viking'
                    : 'Ex.: Cavaleiro Romano'
                }
                className="w-full h-11 px-3.5 rounded-xl bg-[#111A30] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#C9A24B]"
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="w-full flex items-start gap-2 p-3 rounded-xl bg-rose-950/70 border border-rose-500/50 text-xs text-rose-200"
              >
                <AlertCircle
                  className="w-4 h-4 text-rose-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}

            {statusMessage && (
              <div
                role="status"
                data-testid="knight-player-editor-status"
                className="w-full flex items-start gap-2 p-3 rounded-xl bg-emerald-950/60 border border-emerald-400/50 text-xs text-emerald-200"
              >
                <CheckCircle2
                  className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{statusMessage}</span>
              </div>
            )}
          </div>

          {/* Right Column: Image Source Tabs (3D Knights / Upload / Avatar Creator) */}
          <div className="md:col-span-7 p-4 sm:p-6 flex flex-col gap-4 bg-[#0B1224]">
            {/* Mode Switcher */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#090F1E] border border-white/10">
              <button
                type="button"
                data-testid="knight-avatar-tab-presets"
                onClick={() => setSourceTab('presets')}
                className={`py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  sourceTab === 'presets'
                    ? 'bg-[#C9A24B] text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Cavaleiros 3D</span>
              </button>
              <button
                type="button"
                data-testid="knight-avatar-tab-upload"
                onClick={() => setSourceTab('upload')}
                className={`py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  sourceTab === 'upload'
                    ? 'bg-[#C9A24B] text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ImagePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Enviar Imagem</span>
              </button>
              <button
                type="button"
                data-testid="knight-avatar-tab-creator"
                onClick={() => setSourceTab('creator')}
                className={`py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  sourceTab === 'creator'
                    ? 'bg-[#C9A24B] text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Palette className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Criar Avatar</span>
              </button>
            </div>

            {/* Tab 1: Built-in 3D Knights (Viking & Roman) */}
            {sourceTab === 'presets' && (
              <div className="space-y-3 flex-1">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Escolha um dos cavaleiros oficiais em arte 3D para representar
                  o jogador ao lado das cartas:
                </p>

                <div className="grid grid-cols-2 gap-3">
                  {KNIGHT_BUILTIN_AVATAR_PRESETS.map((preset) => {
                    const isSelected =
                      draftAvatarUrl === preset.token ||
                      (draftAvatarUrl === null &&
                        ((selectedPlayer === 'p1' &&
                          preset.token === 'preset:viking') ||
                          (selectedPlayer === 'p2' &&
                            preset.token === 'preset:roman')));
                    return (
                      <button
                        key={preset.token}
                        type="button"
                        data-testid={`knight-preset-${preset.token}`}
                        onClick={() => {
                          setDraftAvatarUrl(preset.token);
                          setStatusMessage(null);
                          setErrorMessage(null);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                          isSelected
                            ? 'bg-[#172549] border-[#E5C77B] ring-1 ring-[#E5C77B]'
                            : 'bg-[#090F1E] border-white/12 hover:border-white/30'
                        }`}
                      >
                        <div className="w-full aspect-[3/4] rounded-lg overflow-hidden bg-[#070C18]">
                          <img
                            src={preset.imageUrl}
                            alt={preset.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">
                            {preset.label}
                          </p>
                          <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                            {preset.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tab 2: Upload Custom Image */}
            {sourceTab === 'upload' && (
              <div className="space-y-4 flex-1 flex flex-col justify-center">
                <div className="rounded-xl border border-dashed border-[#C9A24B]/45 bg-[#090F1E] p-6 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-[#162344] border border-[#C9A24B]/40 flex items-center justify-center">
                    <ImagePlus
                      className="w-6 h-6 text-[#E5C77B]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-sm font-bold text-white">
                      Enviar foto ou ilustração personalizada
                    </p>
                    <p className="text-xs text-slate-400">
                      Suporta PNG, JPG, WEBP ou GIF. A imagem é otimizada
                      automaticamente e salva no banco SQLite.
                    </p>
                  </div>

                  <input
                    ref={fileInputRef}
                    data-testid="knight-player-image-input"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleUploadFile}
                    className="sr-only"
                  />

                  <button
                    type="button"
                    disabled={isProcessingImage || isSaving}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#162344] hover:bg-[#1E305C] border border-[#C9A24B]/50 text-sm font-bold text-white transition-colors cursor-pointer"
                  >
                    {isProcessingImage ? (
                      <Loader2
                        className="w-4 h-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <ImagePlus
                        className="w-4 h-4 text-[#E5C77B]"
                        aria-hidden="true"
                      />
                    )}
                    <span>Escolher Imagem do Dispositivo</span>
                  </button>
                </div>
              </div>
            )}

            {/* Tab 3: Built-in Heraldic Avatar Creator */}
            {sourceTab === 'creator' && (
              <div className="space-y-4 flex-1">
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-200">
                    Paleta e Armadura
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {KNIGHT_AVATAR_PALETTES.map((pal) => (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => setCreatorPalette(pal.id)}
                        className={`px-2.5 py-2 rounded-lg border text-left text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                          creatorPalette === pal.id
                            ? 'bg-[#172549] border-[#E5C77B] text-white'
                            : 'bg-[#090F1E] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-3.5 h-3.5 rounded-sm shrink-0 border border-white/20"
                          style={{ backgroundColor: pal.accent }}
                        />
                        <span className="truncate">{pal.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-200">
                    Emblema do Cavaleiro
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {KNIGHT_AVATAR_EMBLEMS.map((emb) => (
                      <button
                        key={emb.id}
                        type="button"
                        onClick={() => setCreatorEmblem(emb.id)}
                        className={`px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                          creatorEmblem === emb.id
                            ? 'bg-[#C9A24B] border-[#E5C77B] text-slate-950'
                            : 'bg-[#090F1E] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {emb.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="knight-creator-monogram"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      Sigla (até 4 letras)
                    </label>
                    <input
                      id="knight-creator-monogram"
                      type="text"
                      maxLength={4}
                      value={creatorMonogram}
                      onChange={(e) => setCreatorMonogram(e.target.value)}
                      placeholder="Ex.: VK"
                      className="w-full h-10 px-3 rounded-lg bg-[#111A30] border border-white/15 text-sm font-mono uppercase text-white focus:outline-none focus:border-[#C9A24B]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="knight-creator-subtitle"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      Título no Brasão
                    </label>
                    <input
                      id="knight-creator-subtitle"
                      type="text"
                      maxLength={20}
                      value={creatorSubtitle}
                      onChange={(e) => setCreatorSubtitle(e.target.value)}
                      placeholder="Ex.: VIKING"
                      className="w-full h-10 px-3 rounded-lg bg-[#111A30] border border-white/15 text-sm text-white focus:outline-none focus:border-[#C9A24B]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="knight-generate-avatar-btn"
                  onClick={handleGenerateCreatedAvatar}
                  className="w-full h-11 px-4 rounded-xl bg-[#162344] hover:bg-[#1E305C] border border-[#C9A24B]/55 text-sm font-bold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles
                    className="w-4 h-4 text-[#E5C77B]"
                    aria-hidden="true"
                  />
                  <span>Gerar e Aplicar Avatar na Prévia</span>
                </button>
              </div>
            )}

            {/* Save & Reset Footer Actions */}
            <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row gap-2.5 mt-auto">
              <button
                type="button"
                data-testid="knight-save-player-btn"
                disabled={isSaving || isProcessingImage}
                onClick={handleSave}
                className="flex-1 h-11 px-4 rounded-xl bg-[#C9A24B] hover:bg-[#D8B45E] disabled:opacity-60 text-slate-950 font-display text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Salvar Jogador</span>
              </button>

              <button
                type="button"
                data-testid="knight-reset-player-btn"
                disabled={isSaving}
                onClick={handleReset}
                className="h-11 px-4 rounded-xl bg-[#141F3A] hover:bg-[#1C2C50] border border-white/15 text-xs sm:text-sm font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Restaurar Padrão</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
