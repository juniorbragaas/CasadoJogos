import { useMemo, useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  LetterRescueTheme,
  LetterRescueWord,
  sanitizeRescueWord,
} from '../../utils/letterRescueEngine';

interface LetterRescueThemesAdminModalProps {
  themes: LetterRescueTheme[];
  words: LetterRescueWord[];
  onCreateTheme: (name: string) => Promise<void>;
  onUpdateTheme: (id: number, name: string) => Promise<void>;
  onDeleteTheme: (id: number) => Promise<void>;
  onCreateWord: (themeId: number, word: string) => Promise<void>;
  onUpdateWord: (id: number, word: string) => Promise<void>;
  onDeleteWord: (id: number) => Promise<void>;
  onClose: () => void;
}

export function LetterRescueThemesAdminModal({
  themes,
  words,
  onCreateTheme,
  onUpdateTheme,
  onDeleteTheme,
  onCreateWord,
  onUpdateWord,
  onDeleteWord,
  onClose,
}: LetterRescueThemesAdminModalProps) {
  const [selectedThemeId, setSelectedThemeId] = useState<number>(
    themes[0]?.id ?? 0
  );
  const [newThemeName, setNewThemeName] = useState('');
  const [editingThemeId, setEditingThemeId] = useState<number | null>(null);
  const [editingThemeName, setEditingThemeName] = useState('');

  const [newWord, setNewWord] = useState('');
  const [editingWordId, setEditingWordId] = useState<number | null>(null);
  const [editingWordText, setEditingWordText] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeTheme = useMemo(
    () => themes.find((t) => t.id === selectedThemeId) ?? themes[0] ?? null,
    [themes, selectedThemeId]
  );

  const themeWords = useMemo(
    () =>
      activeTheme
        ? words.filter((w) => w.themeId === activeTheme.id)
        : [],
    [words, activeTheme]
  );

  const handleAddTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newThemeName.trim();
    if (!clean) {
      setError('Informe o nome do novo tema.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onCreateTheme(clean);
      setNewThemeName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar tema.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveThemeEdit = async (id: number) => {
    const clean = editingThemeName.trim();
    if (!clean) return;
    setBusy(true);
    setError(null);
    try {
      await onUpdateTheme(id, clean);
      setEditingThemeId(null);
      setEditingThemeName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar tema.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveTheme = async (theme: LetterRescueTheme) => {
    if (themes.length <= 1) {
      setError('Mantenha pelo menos 1 tema cadastrado.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onDeleteTheme(theme.id);
      if (selectedThemeId === theme.id) {
        const fallback = themes.find((t) => t.id !== theme.id);
        setSelectedThemeId(fallback?.id ?? 0);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir tema.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTheme) return;
    const check = sanitizeRescueWord(newWord);
    if (!check.valid) {
      setError(check.error ?? 'Palavra inválida.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onCreateWord(activeTheme.id, check.word);
      setNewWord('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao adicionar palavra.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveWordEdit = async (id: number) => {
    const check = sanitizeRescueWord(editingWordText);
    if (!check.valid) {
      setError(check.error ?? 'Palavra inválida.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onUpdateWord(id, check.word);
      setEditingWordId(null);
      setEditingWordText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao editar palavra.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lr-themes-admin-title"
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-2xl bg-white border border-sky-200 text-slate-900 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 bg-sky-50 border-b border-sky-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-sky-700" aria-hidden="true" />
            <div>
              <h2
                id="lr-themes-admin-title"
                className="font-display text-lg font-extrabold text-slate-950 leading-tight"
              >
                Administração de Temas e Palavras
              </h2>
              <p className="text-xs text-slate-600">
                Cadastre novos temas e gerencie palavras em português (sem espaços)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar administração de temas e palavras"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-sky-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mx-5 mt-3 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700"
          >
            {error}
          </div>
        )}

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left: Themes Column */}
          <div className="md:col-span-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Temas ({themes.length})
            </h3>

            <form onSubmit={handleAddTheme} className="flex gap-2">
              <label htmlFor="lr-new-theme" className="sr-only">
                Nome do novo tema
              </label>
              <input
                id="lr-new-theme"
                type="text"
                maxLength={28}
                value={newThemeName}
                onChange={(e) => setNewThemeName(e.target.value)}
                placeholder="Novo tema (ex.: ESPAÇO)"
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-sky-600"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-3 h-9 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Criar</span>
              </button>
            </form>

            <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
              {themes.map((t) => {
                const isSelected = activeTheme?.id === t.id;
                const isEditing = editingThemeId === t.id;
                return (
                  <div
                    key={t.id}
                    className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-sky-50 border-sky-500'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    {isEditing ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          value={editingThemeName}
                          onChange={(e) => setEditingThemeName(e.target.value)}
                          className="flex-1 h-8 px-2 rounded border border-sky-400 text-xs font-bold uppercase"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveThemeEdit(t.id)}
                          className="px-2 py-1 rounded bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                        >
                          OK
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedThemeId(t.id)}
                        className="flex-1 text-left cursor-pointer"
                      >
                        <span className="block font-display text-sm font-bold text-slate-900">
                          {t.name}
                        </span>
                        <span className="block text-[11px] text-slate-500 tabular-nums">
                          {t.wordCount}{' '}
                          {t.wordCount === 1 ? 'palavra' : 'palavras'}
                        </span>
                      </button>
                    )}

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingThemeId(t.id);
                            setEditingThemeName(t.name);
                          }}
                          aria-label={`Renomear tema ${t.name}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-sky-700 hover:bg-sky-100 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemoveTheme(t)}
                          disabled={busy || themes.length <= 1}
                          aria-label={`Excluir tema ${t.name}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-35 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Words in Selected Theme */}
          <div className="md:col-span-7 space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Palavras de {activeTheme?.name ?? '—'} ({themeWords.length})
            </h3>

            <form onSubmit={handleAddWord} className="flex gap-2">
              <label htmlFor="lr-new-word" className="sr-only">
                Nova palavra
              </label>
              <input
                id="lr-new-word"
                type="text"
                maxLength={16}
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="Adicionar palavra única (ex.: CORAÇÃO)"
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 text-sm uppercase focus:outline-none focus:border-sky-600"
              />
              <button
                type="submit"
                disabled={busy || !activeTheme}
                className="px-3.5 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Adicionar</span>
              </button>
            </form>

            {themeWords.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                Nenhuma palavra cadastrada neste tema ainda. Adicione palavras
                acima para jogar com ele.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[360px] overflow-y-auto pr-1">
                {themeWords.map((w) => {
                  const isEditing = editingWordId === w.id;
                  return (
                    <div
                      key={w.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            type="text"
                            maxLength={16}
                            value={editingWordText}
                            onChange={(e) => setEditingWordText(e.target.value)}
                            className="flex-1 h-8 px-2 rounded border border-sky-400 text-xs font-bold uppercase bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveWordEdit(w.id)}
                            className="px-2 py-1 rounded bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Salvar
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="font-mono text-sm font-bold text-slate-900 tracking-wide">
                            {w.word}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingWordId(w.id);
                                setEditingWordText(w.word);
                              }}
                              aria-label={`Editar palavra ${w.word}`}
                              className="p-1 rounded-lg text-slate-500 hover:text-sky-700 hover:bg-sky-100 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteWord(w.id)}
                              disabled={busy}
                              aria-label={`Excluir palavra ${w.word}`}
                              className="p-1 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
