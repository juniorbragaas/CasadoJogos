import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Edit3,
  History,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
  Volume2,
} from 'lucide-react';
import {
  SnakeDifficulty,
  SnakeMatchRecord,
  SnakePhraseCategory,
  SnakePhraseItem,
  SnakePlayerProfile,
  SnakeSettings,
} from '../../types/snakeEduTypes';
import {
  DEFAULT_SNAKE_PHRASES,
  getSnakeCharacterModel,
  getSnakeColorPalette,
  SNAKE_AVATARS,
  SNAKE_CHARACTER_MODELS,
  SNAKE_COLOR_PALETTES,
  SNAKE_DIFFICULTY_PRESETS,
  SNAKE_MAX_ERRORS,
  SNAKE_PHRASE_CATEGORIES,
} from '../../utils/snakeEduCatalog';
import {
  formatDurationClock,
  sortSnakeRanking,
  validatePhraseInput,
} from '../../utils/snakeEduEngine';
import { snakeEduAudio } from '../../services/snakeEduAudio';
import { SnakeAvatarBadge, SnakeCharacterPreview } from './SnakeEduArt';

/* ============================================================================
 * 1. PLAYER & CHARACTER REGISTRATION SCREEN (Setup / Play Prep)
 * ============================================================================ */
export const SnakeEduSetupScreen: React.FC<{
  profile: SnakePlayerProfile;
  settings: SnakeSettings;
  activePhrasesCount: number;
  onUpdateProfile: (next: SnakePlayerProfile) => void;
  onUpdateSettings: (next: SnakeSettings) => void;
  onStartGame: () => void;
  onBack: () => void;
}> = ({
  profile,
  settings,
  activePhrasesCount,
  onUpdateProfile,
  onUpdateSettings,
  onStartGame,
  onBack,
}) => {
  const palette = getSnakeColorPalette(profile.colorId);
  const selectedModel = getSnakeCharacterModel(profile.characterId);

  const handleDifficultyChange = (diff: SnakeDifficulty) => {
    const preset = SNAKE_DIFFICULTY_PRESETS[diff];
    onUpdateSettings({
      ...settings,
      difficulty: diff,
      initialSpeed: preset.initialSpeed,
      maxSpeed: preset.maxSpeed,
      obstacleCount: preset.obstacleCount,
    });
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#ECFDF5] px-4 sm:px-6 py-5">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-3 mb-5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white hover:bg-emerald-50 border-2 border-emerald-200 text-emerald-900 font-extrabold text-sm shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Menu</span>
          </button>
          <h2 className="text-lg sm:text-2xl font-black text-emerald-950">
            Preparar Aventura
          </h2>
          <div className="w-24 hidden sm:block" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Child Name, Avatar, Preview & Start CTA */}
          <div className="lg:col-span-5 bg-white rounded-3xl border-2 border-emerald-200 shadow-sm p-5 flex flex-col justify-between gap-5">
            <div>
              <label
                htmlFor="snake-player-name"
                className="block text-sm font-black text-emerald-950 mb-1.5"
              >
                Nome da Criança / Jogador
              </label>
              <input
                id="snake-player-name"
                type="text"
                maxLength={24}
                value={profile.name}
                onChange={(e) =>
                  onUpdateProfile({ ...profile, name: e.target.value })
                }
                placeholder="Digite seu nome..."
                className="w-full px-4 py-3 rounded-2xl bg-emerald-50/60 border-2 border-emerald-200 focus:border-emerald-500 focus:bg-white outline-none text-slate-900 font-extrabold text-base"
              />

              {/* Live Snake Showcase */}
              <div className="mt-4 rounded-2xl bg-[#DCFCE7] border-2 border-emerald-200 p-4 flex flex-col items-center text-center">
                <SnakeCharacterPreview
                  characterId={profile.characterId}
                  palette={palette}
                  size="lg"
                />
                <div className="mt-1 text-base font-black text-emerald-950">
                  {selectedModel.name}
                </div>
                <div className="text-xs font-semibold text-emerald-800">
                  {palette.name} · {selectedModel.accessoryLabel}
                </div>
              </div>

              {/* Optional Avatar Selector */}
              <div className="mt-4">
                <div className="text-xs font-black uppercase tracking-wide text-slate-600 mb-2">
                  Escolha um Avatar (opcional)
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {SNAKE_AVATARS.map((av) => {
                    const selected = profile.avatarId === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() =>
                          onUpdateProfile({ ...profile, avatarId: av.id })
                        }
                        className={`p-1.5 rounded-2xl border-2 flex flex-col items-center gap-1 transition-all cursor-pointer ${
                          selected
                            ? 'border-emerald-500 bg-emerald-50 shadow-sm scale-[1.03]'
                            : 'border-slate-200 hover:border-emerald-300 bg-white'
                        }`}
                      >
                        <SnakeAvatarBadge avatarId={av.id} size="sm" />
                        <span className="text-[10px] font-bold text-slate-700 truncate w-full text-center">
                          {av.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              {activePhrasesCount === 0 && (
                <p className="text-xs font-bold text-rose-600 mb-2">
                  Ative pelo menos 1 frase em &quot;Frases Educativas&quot; para jogar.
                </p>
              )}
              <button
                type="button"
                data-start-snake="true"
                disabled={activePhrasesCount === 0}
                onClick={onStartGame}
                className="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-lg shadow-lg flex items-center justify-center gap-2.5 transition-transform active:scale-[0.98] cursor-pointer"
              >
                <Play className="w-6 h-6 fill-current" />
                <span>INICIAR JOGO</span>
              </button>
            </div>
          </div>

          {/* Right Column: Character Model, Colors & Difficulty */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* Character Models */}
            <div className="bg-white rounded-3xl border-2 border-emerald-200 shadow-sm p-5">
              <h3 className="text-sm font-black uppercase tracking-wide text-emerald-900 mb-3">
                Escolha sua Cobrinha
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {SNAKE_CHARACTER_MODELS.map((model) => {
                  const active = profile.characterId === model.id;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() =>
                        onUpdateProfile({
                          ...profile,
                          characterId: model.id,
                          colorId: model.defaultColorId,
                        })
                      }
                      className={`p-2.5 rounded-2xl border-2 text-center flex flex-col items-center transition-all cursor-pointer ${
                        active
                          ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                          : 'border-slate-200 hover:border-emerald-300 bg-white'
                      }`}
                    >
                      <SnakeCharacterPreview
                        characterId={model.id}
                        palette={getSnakeColorPalette(
                          active ? profile.colorId : model.defaultColorId
                        )}
                        size="sm"
                      />
                      <span className="mt-1 text-xs font-black text-slate-900">
                        {model.name}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {model.accessoryLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Palettes */}
            <div className="bg-white rounded-3xl border-2 border-emerald-200 shadow-sm p-5">
              <h3 className="text-sm font-black uppercase tracking-wide text-emerald-900 mb-3">
                Cores da Cobrinha
              </h3>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {SNAKE_COLOR_PALETTES.map((c) => {
                  const selected = profile.colorId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      title={c.name}
                      onClick={() =>
                        onUpdateProfile({ ...profile, colorId: c.id })
                      }
                      className={`h-11 rounded-2xl border-2 flex items-center justify-center transition-transform cursor-pointer ${
                        selected
                          ? 'border-slate-900 scale-105 shadow-md'
                          : 'border-slate-200 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.body }}
                    >
                      {selected && <Check className="w-5 h-5 text-white drop-shadow" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Difficulty Picker */}
            <div className="bg-white rounded-3xl border-2 border-emerald-200 shadow-sm p-5">
              <h3 className="text-sm font-black uppercase tracking-wide text-emerald-900 mb-3">
                Nível de Dificuldade
              </h3>
              <div className="grid grid-cols-3 gap-2.5">
                {(['facil', 'medio', 'dificil'] as SnakeDifficulty[]).map((d) => {
                  const preset = SNAKE_DIFFICULTY_PRESETS[d];
                  const active = settings.difficulty === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleDifficultyChange(d)}
                      className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                          : 'border-slate-200 hover:border-emerald-300 bg-white'
                      }`}
                    >
                      <div className="text-sm font-black text-slate-900">
                        {preset.label}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-600 mt-0.5">
                        {preset.obstacleCount} obstáculos
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. CHARACTER STUDIO SCREEN (ESCOLHER PERSONAGEM)
 * ============================================================================ */
export const SnakeEduCharacterScreen: React.FC<{
  profile: SnakePlayerProfile;
  onUpdateProfile: (next: SnakePlayerProfile) => void;
  onSaveAndPlay: () => void;
  onBack: () => void;
}> = ({ profile, onUpdateProfile, onSaveAndPlay, onBack }) => {
  const palette = getSnakeColorPalette(profile.colorId);
  const model = getSnakeCharacterModel(profile.characterId);

  return (
    <div className="h-full w-full overflow-y-auto bg-[#ECFDF5] px-4 sm:px-6 py-5">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-3 mb-5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white hover:bg-emerald-50 border-2 border-emerald-200 text-emerald-900 font-extrabold text-sm shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu</span>
          </button>
          <h2 className="text-lg sm:text-2xl font-black text-emerald-950 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-amber-500" />
            <span>Escolher Personagem</span>
          </h2>
          <button
            type="button"
            onClick={onSaveAndPlay}
            className="px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow cursor-pointer"
          >
            Salvar e Jogar
          </button>
        </div>

        <div className="bg-white rounded-3xl border-2 border-emerald-200 p-5 sm:p-6 shadow-sm mb-5 flex flex-col md:flex-row items-center gap-6">
          <div className="rounded-3xl bg-[#DCFCE7] border-2 border-emerald-200 px-8 py-4 flex items-center justify-center shrink-0">
            <SnakeCharacterPreview
              characterId={profile.characterId}
              palette={palette}
              size="lg"
            />
          </div>
          <div className="text-center md:text-left">
            <div className="text-2xl font-black text-emerald-950">{model.name}</div>
            <p className="text-sm font-semibold text-slate-600 mt-1 max-w-md">
              {model.description}
            </p>
            <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2">
              {SNAKE_COLOR_PALETTES.map((c) => {
                const selected = profile.colorId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onUpdateProfile({ ...profile, colorId: c.id })}
                    className={`px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/20"
                      style={{ backgroundColor: c.body }}
                    />
                    <span>{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SNAKE_CHARACTER_MODELS.map((m) => {
            const selected = profile.characterId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    characterId: m.id,
                    colorId: m.defaultColorId,
                  })
                }
                className={`p-4 rounded-3xl border-2 text-left flex items-center gap-4 transition-all cursor-pointer ${
                  selected
                    ? 'border-emerald-500 bg-emerald-50 shadow-md'
                    : 'border-slate-200 bg-white hover:border-emerald-300'
                }`}
              >
                <SnakeCharacterPreview
                  characterId={m.id}
                  palette={getSnakeColorPalette(
                    selected ? profile.colorId : m.defaultColorId
                  )}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="font-black text-slate-900">{m.name}</div>
                  <div className="text-xs font-bold text-emerald-700">
                    {m.accessoryLabel}
                  </div>
                  <p className="text-xs font-medium text-slate-600 mt-1 line-clamp-2">
                    {m.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. EDUCATIONAL PHRASES ADMIN SCREEN (FRASES EDUCATIVAS)
 * ============================================================================ */
export const SnakeEduPhrasesAdminScreen: React.FC<{
  phrases: SnakePhraseItem[];
  onSavePhrases: (next: SnakePhraseItem[]) => void;
  onBack: () => void;
}> = ({ phrases, onSavePhrases, onBack }) => {
  const [filterCat, setFilterCat] = useState<'TODAS' | SnakePhraseCategory>('TODAS');
  const [textInput, setTextInput] = useState('');
  const [catInput, setCatInput] = useState<SnakePhraseCategory>('Educação');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      filterCat === 'TODAS'
        ? phrases
        : phrases.filter((p) => p.category === filterCat),
    [filterCat, phrases]
  );

  const activeCount = useMemo(
    () => phrases.filter((p) => p.active).length,
    [phrases]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validatePhraseInput(textInput);
    if (!check.valid) {
      setFormError(check.error ?? 'Frase inválida.');
      return;
    }

    if (editingId) {
      onSavePhrases(
        phrases.map((p) =>
          p.id === editingId
            ? { ...p, text: check.normalized, category: catInput }
            : p
        )
      );
      setEditingId(null);
    } else {
      const next: SnakePhraseItem = {
        id: `ph-custom-${Date.now()}`,
        text: check.normalized,
        category: catInput,
        active: true,
        isDefault: false,
      };
      onSavePhrases([next, ...phrases]);
    }
    setTextInput('');
    setFormError(null);
  };

  const handleStartEdit = (item: SnakePhraseItem) => {
    setEditingId(item.id);
    setTextInput(item.text);
    setCatInput(item.category);
    setFormError(null);
  };

  const handleToggleActive = (id: string) => {
    onSavePhrases(
      phrases.map((p) => (p.id === id ? { ...p, active: !p.active } : p))
    );
  };

  const handleDelete = (id: string) => {
    onSavePhrases(phrases.filter((p) => p.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setTextInput('');
    }
  };

  const handleRestoreDefaults = () => {
    const customOnly = phrases.filter((p) => !p.isDefault);
    onSavePhrases([
      ...DEFAULT_SNAKE_PHRASES.map((p) => ({ ...p })),
      ...customOnly,
    ]);
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#ECFDF5] px-4 sm:px-6 py-5">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white hover:bg-emerald-50 border-2 border-emerald-200 text-emerald-900 font-extrabold text-sm shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu</span>
          </button>
          <h2 className="text-lg sm:text-2xl font-black text-emerald-950 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-violet-600" />
            <span>Frases Educativas ({activeCount} ativas)</span>
          </h2>
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white hover:bg-amber-50 border-2 border-amber-200 text-amber-900 font-bold text-xs cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar Padrão</span>
          </button>
        </div>

        {/* Create / Edit Phrase Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border-2 border-violet-200 p-5 shadow-sm mb-5"
        >
          <div className="text-sm font-black text-violet-900 mb-3">
            {editingId ? 'Editar Frase Educativa' : 'Cadastrar Nova Frase Educativa'}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7">
              <input
                type="text"
                data-testid="snake-phrase-input"
                value={textInput}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="Ex: LEIA UM LIVRO TODOS OS DIAS"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-2 border-slate-200 focus:border-violet-500 focus:bg-white outline-none font-bold text-slate-900 text-sm uppercase"
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={catInput}
                onChange={(e) =>
                  setCatInput(e.target.value as SnakePhraseCategory)
                }
                className="w-full px-3 py-3 rounded-2xl bg-slate-50 border-2 border-slate-200 focus:border-violet-500 outline-none font-bold text-slate-800 text-sm"
              >
                {SNAKE_PHRASE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2 flex gap-2">
              <button
                type="submit"
                data-testid="snake-phrase-submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-black text-sm shadow cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{editingId ? 'Salvar' : 'Adicionar'}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setTextInput('');
                  }}
                  className="px-3 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Cancelar
                </button>
              )}
            </div>
          </div>
          {formError && (
            <p className="mt-2 text-xs font-extrabold text-rose-600">
              {formError}
            </p>
          )}
        </form>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {(['TODAS', ...SNAKE_PHRASE_CATEGORIES] as const).map((cat) => {
            const active = filterCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white border-emerald-200 text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Phrase Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="snake-phrases-list">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border-2 p-4 flex items-center justify-between gap-3 transition-opacity ${
                item.active
                  ? 'bg-white border-emerald-200 shadow-sm'
                  : 'bg-slate-50 border-slate-200 opacity-65'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-violet-700 mb-0.5">
                  {item.category}
                </div>
                <div className="font-black text-slate-900 text-sm sm:text-base break-words">
                  {item.text}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleActive(item.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-black border cursor-pointer ${
                    item.active
                      ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                      : 'bg-slate-200 border-slate-300 text-slate-600'
                  }`}
                >
                  {item.active ? 'Ativa' : 'Inativa'}
                </button>
                <button
                  type="button"
                  onClick={() => handleStartEdit(item)}
                  title="Editar"
                  className="p-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  title="Excluir"
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. SETTINGS SCREEN (CONFIGURAÇÕES)
 * ============================================================================ */
export const SnakeEduSettingsScreen: React.FC<{
  settings: SnakeSettings;
  onUpdateSettings: (next: SnakeSettings) => void;
  onBack: () => void;
}> = ({ settings, onUpdateSettings, onBack }) => {
  const applyDifficulty = (diff: SnakeDifficulty) => {
    const p = SNAKE_DIFFICULTY_PRESETS[diff];
    onUpdateSettings({
      ...settings,
      difficulty: diff,
      initialSpeed: p.initialSpeed,
      maxSpeed: p.maxSpeed,
      obstacleCount: p.obstacleCount,
    });
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#ECFDF5] px-4 sm:px-6 py-5">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-3 mb-5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white hover:bg-emerald-50 border-2 border-emerald-200 text-emerald-900 font-extrabold text-sm shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu</span>
          </button>
          <h2 className="text-lg sm:text-2xl font-black text-emerald-950 flex items-center gap-2">
            <Settings className="w-6 h-6 text-orange-500" />
            <span>Configurações</span>
          </h2>
          <div className="w-20 hidden sm:block" />
        </div>

        {/* Difficulty Presets */}
        <div className="bg-white rounded-3xl border-2 border-emerald-200 p-5 shadow-sm mb-5">
          <h3 className="text-sm font-black uppercase tracking-wide text-emerald-900 mb-3">
            Nível de Dificuldade
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(['facil', 'medio', 'dificil'] as SnakeDifficulty[]).map((diff) => {
              const p = SNAKE_DIFFICULTY_PRESETS[diff];
              const active = settings.difficulty === diff;
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => applyDifficulty(diff)}
                  className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                      : 'border-slate-200 hover:border-emerald-300 bg-white'
                  }`}
                >
                  <div className="text-base font-black text-slate-900">
                    {p.label}
                  </div>
                  <p className="text-xs font-semibold text-slate-600 mt-1">
                    {p.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-3xl border-2 border-emerald-200 p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-emerald-900">
              Velocidade e Obstáculos
            </h3>

            <div>
              <div className="flex justify-between text-xs font-extrabold text-slate-700 mb-1">
                <span>Velocidade inicial</span>
                <span>{settings.initialSpeed.toFixed(1)} casas/s</span>
              </div>
              <input
                type="range"
                min={1.2}
                max={4.2}
                step={0.2}
                value={settings.initialSpeed}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  onUpdateSettings({
                    ...settings,
                    initialSpeed: val,
                    maxSpeed: Math.max(val, settings.maxSpeed),
                  });
                }}
                className="w-full accent-emerald-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-extrabold text-slate-700 mb-1">
                <span>Velocidade máxima</span>
                <span>{settings.maxSpeed.toFixed(1)} casas/s</span>
              </div>
              <input
                type="range"
                min={1.6}
                max={5.6}
                step={0.2}
                value={settings.maxSpeed}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  onUpdateSettings({
                    ...settings,
                    maxSpeed: Math.max(settings.initialSpeed, val),
                  });
                }}
                className="w-full accent-emerald-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-extrabold text-slate-700 mb-1">
                <span>Quantidade de obstáculos</span>
                <span>{settings.obstacleCount}</span>
              </div>
              <input
                type="range"
                min={0}
                max={16}
                step={1}
                value={settings.obstacleCount}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    obstacleCount: parseInt(e.target.value, 10),
                  })
                }
                className="w-full accent-emerald-600"
              />
            </div>
          </div>

          <div className="bg-white rounded-3xl border-2 border-emerald-200 p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-emerald-900">
              Áudio, Narração e Controles
            </h3>

            <div>
              <div className="flex justify-between text-xs font-extrabold text-slate-700 mb-1">
                <span>Volume dos efeitos</span>
                <span>{settings.sfxVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={settings.sfxVolume}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    sfxVolume: parseInt(e.target.value, 10),
                  })
                }
                className="w-full accent-sky-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-extrabold text-slate-700 mb-1">
                <span>Volume da narração</span>
                <span>{settings.narrationVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={settings.narrationVolume}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    narrationVolume: parseInt(e.target.value, 10),
                  })
                }
                className="w-full accent-sky-600"
              />
            </div>

            <div className="space-y-2.5 pt-1">
              {[
                {
                  label: 'Narração infantil das frases',
                  checked: settings.narrationEnabled,
                  onChange: (val: boolean) =>
                    onUpdateSettings({ ...settings, narrationEnabled: val }),
                },
                {
                  label: 'Música alegre de fundo',
                  checked: settings.musicEnabled,
                  onChange: (val: boolean) =>
                    onUpdateSettings({ ...settings, musicEnabled: val }),
                },
                {
                  label: 'Exibir setas direcionais na tela',
                  checked: settings.showDirectionalPad,
                  onChange: (val: boolean) =>
                    onUpdateSettings({ ...settings, showDirectionalPad: val }),
                },
              ].map((toggle) => (
                <label
                  key={toggle.label}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer"
                >
                  <span className="text-xs sm:text-sm font-extrabold text-slate-800">
                    {toggle.label}
                  </span>
                  <input
                    type="checkbox"
                    checked={toggle.checked}
                    onChange={(e) => toggle.onChange(e.target.checked)}
                    className="w-5 h-5 accent-emerald-600"
                  />
                </label>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                snakeEduAudio.speakEducationalPhrase(
                  'LAVE AS MÃOS ANTES DE COMER',
                  settings
                )
              }
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-extrabold text-xs sm:text-sm cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>Testar Voz da Narração</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. RANKING & HISTORY SCREEN (RANKING / HISTÓRICO)
 * ============================================================================ */
export const SnakeEduRankingAndHistoryScreen: React.FC<{
  mode: 'ranking' | 'history';
  records: SnakeMatchRecord[];
  onClearHistory: () => void;
  onSwitchMode: (mode: 'ranking' | 'history') => void;
  onBack: () => void;
}> = ({ mode, records, onClearHistory, onSwitchMode, onBack }) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const ranked = useMemo(() => sortSnakeRanking(records), [records]);
  const displayed = mode === 'ranking' ? ranked : records;

  const outcomeLabel: Record<SnakeMatchRecord['outcome'], string> = {
    all_completed: 'Todas as frases!',
    ended_by_player: 'Encerrada',
    game_over: 'Limite de erros',
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#ECFDF5] px-4 sm:px-6 py-5">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white hover:bg-emerald-50 border-2 border-emerald-200 text-emerald-900 font-extrabold text-sm shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu</span>
          </button>

          <div className="inline-flex bg-white p-1 rounded-2xl border-2 border-emerald-200 shadow-sm">
            <button
              type="button"
              onClick={() => onSwitchMode('ranking')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-black cursor-pointer ${
                mode === 'ranking'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span>Ranking</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('history')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-black cursor-pointer ${
                mode === 'history'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Histórico</span>
            </button>
          </div>

          {records.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-3.5 py-2 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-extrabold text-xs cursor-pointer"
            >
              Limpar registros
            </button>
          )}
          {confirmClear && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-black text-xs cursor-pointer"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>

        {displayed.length === 0 ? (
          <div className="bg-white rounded-3xl border-2 border-emerald-200 p-10 text-center shadow-sm">
            <Trophy className="w-12 h-12 text-amber-400 mx-auto mb-3" />
            <h3 className="text-lg font-black text-slate-900 mb-1">
              Nenhuma partida registrada ainda
            </h3>
            <p className="text-sm font-semibold text-slate-600">
              Complete frases educativas com sua cobrinha para aparecer aqui no pódio!
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayed.map((rec, idx) => {
              const dateStr = new Date(rec.playedAt).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              });
              const medalColor =
                mode === 'ranking' && idx === 0
                  ? 'bg-amber-400 text-amber-950'
                  : mode === 'ranking' && idx === 1
                    ? 'bg-slate-300 text-slate-900'
                    : mode === 'ranking' && idx === 2
                      ? 'bg-orange-300 text-orange-950'
                      : 'bg-emerald-100 text-emerald-900';

              return (
                <div
                  key={rec.id}
                  className="bg-white rounded-2xl border-2 border-emerald-200/80 p-3.5 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl font-black text-sm flex items-center justify-center shrink-0 ${medalColor}`}
                    >
                      {mode === 'ranking' ? `#${idx + 1}` : '★'}
                    </div>
                    <SnakeAvatarBadge avatarId={rec.avatarId} size="sm" />
                    <div className="min-w-0">
                      <div className="font-black text-slate-900 text-sm sm:text-base truncate">
                        {rec.playerName}
                      </div>
                      <div className="text-xs font-semibold text-slate-500">
                        {dateStr} · {formatDurationClock(rec.durationSeconds)} ·{' '}
                        {outcomeLabel[rec.outcome]}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-right tabular-nums">
                    <div>
                      <div className="text-[11px] font-bold text-slate-500">
                        Frases
                      </div>
                      <div className="font-black text-emerald-700 text-sm sm:text-base">
                        {rec.phrasesCompleted}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-500">
                        Erros
                      </div>
                      <div className="font-black text-rose-600 text-sm sm:text-base">
                        {rec.errors}/{SNAKE_MAX_ERRORS}
                      </div>
                    </div>
                    <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200">
                      <div className="text-[10px] font-bold text-amber-700 uppercase">
                        Pontos
                      </div>
                      <div className="font-black text-amber-900 text-base">
                        {rec.score}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
