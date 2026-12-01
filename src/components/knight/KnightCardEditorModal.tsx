import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Layers,
  Loader2,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatBeatenRanges,
  formatCardNumber,
  getCardName,
  KNIGHT_DECK_SIZE,
} from '../../utils/knightCardsEngine';
import {
  compressUploadedCardImage,
  KnightCustomCardRecord,
  KnightCustomDeckSnapshot,
  resetKnightCustomCard,
  resetKnightDeckBackImage,
  saveKnightCustomCard,
  saveKnightDeckBackImage,
} from '../../utils/knightCardsApi';
import { KnightCardArtwork } from './KnightCardArtwork';
import { KnightCard3D } from './KnightCard3D';

interface KnightCardEditorModalProps {
  isOpen: boolean;
  deckSnapshot: KnightCustomDeckSnapshot;
  onDeckSnapshotChange: (snapshot: KnightCustomDeckSnapshot) => void;
  onClose: () => void;
}

type EditorTab = 'elements' | 'back';
type FilterMode = 'all' | 'customized';

const ALL_CARD_NUMBERS = Array.from(
  { length: KNIGHT_DECK_SIZE },
  (_, idx) => idx + 1
);

export function KnightCardEditorModal({
  isOpen,
  deckSnapshot,
  onDeckSnapshotChange,
  onClose,
}: KnightCardEditorModalProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('elements');
  const [selectedCard, setSelectedCard] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  const [draftName, setDraftName] = useState('');
  const [draftImageUrl, setDraftImageUrl] = useState<string | null>(null);
  const [draftBackImageUrl, setDraftBackImageUrl] = useState<string | null>(
    deckSnapshot.backImageUrl
  );

  const [isSaving, setIsSaving] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const backFileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedSaved: KnightCustomCardRecord | undefined =
    deckSnapshot.cards[selectedCard];

  const latestCardsRef = useRef(deckSnapshot.cards);
  latestCardsRef.current = deckSnapshot.cards;

  // Sync draft fields only when opening the modal or switching selected card
  useEffect(() => {
    if (!isOpen) return;
    const saved = latestCardsRef.current[selectedCard];
    setDraftName(saved?.name ?? getCardName(selectedCard));
    setDraftImageUrl(saved?.imageUrl ?? null);
    setErrorMessage(null);
    setStatusMessage(null);
  }, [isOpen, selectedCard]);

  useEffect(() => {
    if (!isOpen) return;
    setDraftBackImageUrl(deckSnapshot.backImageUrl);
  }, [isOpen, deckSnapshot.backImageUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const customizedCount = Object.keys(deckSnapshot.cards).length;

  const filteredNumbers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_CARD_NUMBERS.filter((num) => {
      const custom = deckSnapshot.cards[num];
      if (filterMode === 'customized' && !custom) return false;
      if (!q) return true;
      const padded = formatCardNumber(num);
      const name = (custom?.name ?? getCardName(num)).toLowerCase();
      return (
        padded.includes(q) ||
        String(num) === q ||
        name.includes(q)
      );
    });
  }, [searchQuery, filterMode, deckSnapshot.cards]);

  if (!isOpen) return null;

  const handleCardImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setStatusMessage(null);
    setIsProcessingImage(true);
    try {
      const dataUrl = await compressUploadedCardImage(file);
      setDraftImageUrl(dataUrl);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erro ao processar imagem.'
      );
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleSaveCard = async () => {
    const trimmedName = draftName.trim();
    if (!trimmedName) {
      setErrorMessage('Informe um nome para a carta antes de salvar.');
      return;
    }

    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const updated = await saveKnightCustomCard(selectedCard, {
        name: trimmedName,
        imageUrl: draftImageUrl,
      });
      onDeckSnapshotChange({
        cards: updated.cards,
        backImageUrl: updated.backImageUrl,
        players: updated.players,
      });
      setStatusMessage(
        `Carta ${formatCardNumber(selectedCard)} salva no banco de dados.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar a carta no banco de dados.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetCard = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const updated = await resetKnightCustomCard(selectedCard);
      onDeckSnapshotChange(updated);
      setDraftName(getCardName(selectedCard));
      setDraftImageUrl(null);
      setStatusMessage(
        `Carta ${formatCardNumber(selectedCard)} restaurada para o padrão.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erro ao restaurar carta padrão.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleBackImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setStatusMessage(null);
    setIsProcessingImage(true);
    try {
      const dataUrl = await compressUploadedCardImage(file);
      setDraftBackImageUrl(dataUrl);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erro ao processar imagem do verso.'
      );
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleSaveBackImage = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const updated = await saveKnightDeckBackImage(draftBackImageUrl);
      onDeckSnapshotChange(updated);
      setStatusMessage('Verso do baralho salvo no banco de dados.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar o verso do baralho.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetBackImage = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const updated = await resetKnightDeckBackImage();
      onDeckSnapshotChange(updated);
      setDraftBackImageUrl(null);
      setStatusMessage('Verso padrão do baralho restaurado.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erro ao restaurar verso padrão.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personalizar cartas e imagens do Cavaleiro das Cartas"
      data-testid="knight-card-editor-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/85 backdrop-blur-xs"
    >
      <div className="w-full max-w-5xl h-[90dvh] bg-[#0C1326] border border-[#C9A24B]/45 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#0A1020] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#C9A24B]/18 border border-[#C9A24B]/50 flex items-center justify-center shrink-0">
              <ImagePlus className="w-4 h-4 text-[#E5C77B]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white leading-tight truncate">
                Personalizar Baralho dos Elementos
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Edite o nome e envie imagens personalizadas · Salvo no banco SQLite
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center p-1 rounded-lg bg-[#121D38] border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('elements');
                  setErrorMessage(null);
                  setStatusMessage(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  activeTab === 'elements'
                    ? 'bg-[#C9A24B] text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Elementos ({customizedCount}/100)
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('back');
                  setErrorMessage(null);
                  setStatusMessage(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  activeTab === 'back'
                    ? 'bg-[#C9A24B] text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Verso do Baralho
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar editor de cartas"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        {activeTab === 'elements' ? (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* Left: 100-Card Selector Grid */}
            <div className="lg:col-span-6 xl:col-span-7 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col min-h-0 max-h-[38dvh] lg:max-h-none">
              {/* Search & Filter */}
              <div className="p-3 sm:p-4 border-b border-white/10 flex flex-wrap items-center gap-2 shrink-0 bg-[#090F1E]">
                <div className="relative flex-1 min-w-[180px]">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar nº (001–100) ou nome..."
                    aria-label="Buscar carta por número ou nome"
                    className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#111A30] border border-white/15 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#C9A24B]"
                  />
                </div>

                <div className="flex items-center p-0.5 rounded-lg bg-[#111A30] border border-white/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => setFilterMode('all')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                      filterMode === 'all'
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Todas (100)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode('customized')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                      filterMode === 'customized'
                        ? 'bg-[#C9A24B] text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Editadas ({customizedCount})
                  </button>
                </div>
              </div>

              {/* Scrollable Grid */}
              <div className="flex-1 overflow-y-auto p-3 sm:p-4">
                {filteredNumbers.length === 0 ? (
                  <div className="py-10 text-center text-xs sm:text-sm text-slate-400">
                    Nenhuma carta encontrada para esse filtro.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {filteredNumbers.map((num) => {
                      const custom = deckSnapshot.cards[num];
                      const isSelected = selectedCard === num;
                      const displayName = custom?.name ?? getCardName(num);
                      return (
                        <button
                          key={num}
                          type="button"
                          data-testid={`knight-editor-card-item-${num}`}
                          onClick={() => setSelectedCard(num)}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                            isSelected
                              ? 'bg-[#172549] border-[#E5C77B] ring-1 ring-[#E5C77B]'
                              : custom
                                ? 'bg-[#101C36] border-emerald-400/45 hover:border-[#C9A24B]'
                                : 'bg-[#090F1E] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-xs font-bold text-[#E5C77B] tabular-nums">
                              {formatCardNumber(num)}
                            </span>
                            {custom && (
                              <span className="text-[10px] font-semibold text-emerald-400">
                                Editada
                              </span>
                            )}
                          </div>

                          <div className="w-full aspect-square rounded-lg overflow-hidden bg-[#070C18] border border-white/10 flex items-center justify-center">
                            {custom?.imageUrl ? (
                              <img
                                src={custom.imageUrl}
                                alt={displayName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <KnightCardArtwork
                                cardNumber={num}
                                className="w-full h-full p-1"
                              />
                            )}
                          </div>

                          <span className="text-[11px] font-semibold text-slate-100 truncate">
                            {displayName}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Active Card Editor & Live 3D Card Preview */}
            <div className="lg:col-span-6 xl:col-span-5 flex flex-col overflow-y-auto p-4 sm:p-5 gap-4 bg-[#0B1224]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#E5C77B]">
                    Editando Carta {formatCardNumber(selectedCard)}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Vence: {formatBeatenRanges(selectedCard)}
                  </p>
                </div>
                {selectedSaved && (
                  <span className="text-xs font-semibold text-emerald-400">
                    Salva no banco
                  </span>
                )}
              </div>

              {/* Live Preview */}
              <div className="flex justify-center py-1">
                <KnightCard3D
                  cardNumber={selectedCard}
                  isRevealed
                  customName={draftName.trim() || getCardName(selectedCard)}
                  customImageUrl={draftImageUrl}
                  customBackImageUrl={deckSnapshot.backImageUrl}
                  size="md"
                  testId="knight-editor-live-preview"
                />
              </div>

              {/* Feedback Banners */}
              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-xl bg-rose-950/70 border border-rose-500/50 text-xs text-rose-200"
                >
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {statusMessage && (
                <div
                  role="status"
                  data-testid="knight-editor-status"
                  className="flex items-start gap-2 p-3 rounded-xl bg-emerald-950/60 border border-emerald-400/50 text-xs text-emerald-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {/* Card Name Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="knight-card-name-input"
                  className="block text-xs font-semibold text-slate-200"
                >
                  Nome da carta ({formatCardNumber(selectedCard)})
                </label>
                <input
                  id="knight-card-name-input"
                  type="text"
                  maxLength={40}
                  value={draftName}
                  onChange={(e) => {
                    setDraftName(e.target.value);
                    setErrorMessage(null);
                    setStatusMessage(null);
                  }}
                  placeholder={getCardName(selectedCard)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#111A30] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#C9A24B]"
                />
              </div>

              {/* Image Upload Control */}
              <div className="space-y-2">
                <label
                  htmlFor="knight-card-image-upload"
                  className="block text-xs font-semibold text-slate-200"
                >
                  Imagem da carta (PNG, JPG, WEBP ou GIF)
                </label>
                <input
                  ref={fileInputRef}
                  id="knight-card-image-upload"
                  data-testid="knight-card-image-input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleCardImageUpload}
                  className="sr-only"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isProcessingImage || isSaving}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 h-11 px-4 rounded-xl bg-[#162344] hover:bg-[#1E305C] border border-[#C9A24B]/45 text-xs sm:text-sm font-bold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {isProcessingImage ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="w-4 h-4 text-[#E5C77B]" aria-hidden="true" />
                    )}
                    <span>
                      {draftImageUrl ? 'Trocar Imagem' : 'Fazer Upload de Imagem'}
                    </span>
                  </button>

                  {draftImageUrl && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => {
                        setDraftImageUrl(null);
                        setStatusMessage(null);
                      }}
                      aria-label="Remover imagem personalizada desta carta"
                      className="h-11 px-3.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-xs font-semibold text-rose-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>Remover</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Save & Reset Actions */}
              <div className="pt-2 flex flex-col sm:flex-row gap-2.5 mt-auto">
                <button
                  type="button"
                  data-testid="knight-save-card-btn"
                  disabled={isSaving || isProcessingImage}
                  onClick={handleSaveCard}
                  className="flex-1 h-11 px-4 rounded-xl bg-[#C9A24B] hover:bg-[#D8B45E] disabled:opacity-60 text-slate-950 font-display text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>Salvar no Banco</span>
                </button>

                <button
                  type="button"
                  data-testid="knight-reset-card-btn"
                  disabled={isSaving}
                  onClick={handleResetCard}
                  className="h-11 px-4 rounded-xl bg-[#141F3A] hover:bg-[#1C2C50] border border-white/15 text-xs sm:text-sm font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Restaurar Padrão</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Verso do Baralho Tab */
          <div className="flex-1 overflow-y-auto p-5 sm:p-8 flex flex-col items-center justify-center gap-5 bg-[#0B1224]">
            <div className="text-center max-w-md space-y-1">
              <h3 className="font-display text-lg font-bold text-white flex items-center justify-center gap-2">
                <Layers className="w-5 h-5 text-[#E5C77B]" aria-hidden="true" />
                <span>Imagem do Verso do Baralho</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-400">
                Personalize o verso exibido para todas as 100 cartas antes da
                revelação. O verso nunca exibe o número da carta.
              </p>
            </div>

            <KnightCard3D
              cardNumber={1}
              isRevealed={false}
              customBackImageUrl={draftBackImageUrl}
              size="md"
              testId="knight-editor-back-preview"
            />

            {errorMessage && (
              <div
                role="alert"
                className="w-full max-w-md flex items-start gap-2 p-3 rounded-xl bg-rose-950/70 border border-rose-500/50 text-xs text-rose-200"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            {statusMessage && (
              <div
                role="status"
                className="w-full max-w-md flex items-start gap-2 p-3 rounded-xl bg-emerald-950/60 border border-emerald-400/50 text-xs text-emerald-200"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{statusMessage}</span>
              </div>
            )}

            <input
              ref={backFileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleBackImageUpload}
              className="sr-only"
            />

            <div className="w-full max-w-md flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={isProcessingImage || isSaving}
                onClick={() => backFileInputRef.current?.click()}
                className="flex-1 h-11 px-4 rounded-xl bg-[#162344] hover:bg-[#1E305C] border border-[#C9A24B]/45 text-sm font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <ImagePlus className="w-4 h-4 text-[#E5C77B]" aria-hidden="true" />
                <span>Enviar Imagem do Verso</span>
              </button>

              <button
                type="button"
                disabled={isSaving || isProcessingImage}
                onClick={handleSaveBackImage}
                className="flex-1 h-11 px-4 rounded-xl bg-[#C9A24B] hover:bg-[#D8B45E] text-slate-950 font-display text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>Salvar Verso</span>
              </button>
            </div>

            {deckSnapshot.backImageUrl && (
              <button
                type="button"
                disabled={isSaving}
                onClick={handleResetBackImage}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E5C77B]" aria-hidden="true" />
                <span>Restaurar brasão dourado padrão</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
