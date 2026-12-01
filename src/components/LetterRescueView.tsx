import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Clock,
  CloudSun,
  Crosshair,
  History,
  Home,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  buildWordBellyColorPlan,
  computePlayerAccuracy,
  DEFAULT_THEMES_AND_WORDS,
  formatCountdownClock,
  formatDurationSeconds,
  LETTER_RESCUE_AVATARS,
  LETTER_RESCUE_DURATION_SEC,
  LETTER_RESCUE_EQUIPMENTS,
  LetterRescueAvatarId,
  LetterRescueEquipmentId,
  LetterRescuePlayer,
  LetterRescueTheme,
  LetterRescueWord,
  pickNextSessionWord,
} from '../utils/letterRescueEngine';
import {
  createLetterRescuePlayer,
  createLetterRescueTheme,
  createLetterRescueWord,
  deleteLetterRescuePlayer,
  deleteLetterRescueTheme,
  deleteLetterRescueWord,
  fetchLetterRescueBootstrap,
  recordLetterRescueMatch,
  updateLetterRescuePlayer,
  updateLetterRescueTheme,
  updateLetterRescueWord,
} from '../utils/letterRescueApi';
import {
  LetterRescueSfxType,
  playLetterRescueSfx,
} from '../utils/letterRescueAudio';
import {
  LetterRescueAnimalAvatar,
  LetterRescueEquipmentIcon,
} from './letterRescue/LetterRescueAvatars';
import {
  LetterRescueArena,
  LetterRescueArenaHandle,
} from './letterRescue/LetterRescueArena';
import {
  LETTER_RESCUE_SKY_BG_URL,
  LetterRescueLiveHud,
  LetterRescueMatchSummary,
} from './letterRescue/LetterRescuePhaserScene';
import { LetterRescuePlayersModal } from './letterRescue/LetterRescuePlayersModal';
import { LetterRescueThemesAdminModal } from './letterRescue/LetterRescueThemesAdminModal';
import { LetterRescueRankingModal } from './letterRescue/LetterRescueRankingModal';
import emblemAssetUrl from '../assets/images/letter_rescue_emblem_1795813920918.jpg';

const LETTER_RESCUE_EMBLEM_URL = emblemAssetUrl;

const STORAGE_LR_PREFS_KEY = 'brinque_resgate_letras_prefs_v1';

interface SavedLrPrefs {
  playerId: number | null;
  equipmentId: LetterRescueEquipmentId;
  themeId: number | null;
  soundEnabled: boolean;
}

function loadLrPrefs(): SavedLrPrefs {
  const defaults: SavedLrPrefs = {
    playerId: null,
    equipmentId: 'garra',
    themeId: null,
    soundEnabled: true,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_LR_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SavedLrPrefs>;
    const validEquip = LETTER_RESCUE_EQUIPMENTS.some(
      (e) => e.id === parsed.equipmentId
    )
      ? (parsed.equipmentId as LetterRescueEquipmentId)
      : 'garra';
    return {
      playerId: typeof parsed.playerId === 'number' ? parsed.playerId : null,
      equipmentId: validEquip,
      themeId: typeof parsed.themeId === 'number' ? parsed.themeId : null,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    };
  } catch {
    return defaults;
  }
}

export function LetterRescueView() {
  const initialPrefs = useRef<SavedLrPrefs>(loadLrPrefs()).current;

  const [players, setPlayers] = useState<LetterRescuePlayer[]>([]);
  const [themes, setThemes] = useState<LetterRescueTheme[]>([]);
  const [words, setWords] = useState<LetterRescueWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(
    initialPrefs.playerId
  );
  const [selectedAvatarOverride, setSelectedAvatarOverride] =
    useState<LetterRescueAvatarId | null>(null);
  const [equipmentId, setEquipmentId] = useState<LetterRescueEquipmentId>(
    initialPrefs.equipmentId
  );
  const [selectedThemeId, setSelectedThemeId] = useState<number | null>(
    initialPrefs.themeId
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    initialPrefs.soundEnabled
  );

  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [paused, setPaused] = useState(false);
  const [readyToStart, setReadyToStart] = useState(false);
  const [matchKey, setMatchKey] = useState(1);
  const [activeWord, setActiveWord] = useState<string>('CARRO');
  const [activeThemeName, setActiveThemeName] = useState<string>('OBJETOS');

  const [liveHud, setLiveHud] = useState<LetterRescueLiveHud>({
    status: 'playing',
    wordDisplay: 'CARRO',
    displayChars: ['C', 'A', 'R', 'R', 'O'],
    capturedIndex: 0,
    score: 0,
    remainingSec: LETTER_RESCUE_DURATION_SEC,
    elapsedSec: 0,
    correctCaptures: 0,
    wrongCaptures: 0,
    lostLetters: 0,
    weatherLabel: 'Céu Aberto',
    activeLettersCount: 0,
  });
  const [matchSummary, setMatchSummary] =
    useState<LetterRescueMatchSummary | null>(null);

  const [playersModalOpen, setPlayersModalOpen] = useState(false);
  const [themesModalOpen, setThemesModalOpen] = useState(false);
  const [rankingModalOpen, setRankingModalOpen] = useState(false);
  const [historyTargetPlayer, setHistoryTargetPlayer] =
    useState<LetterRescuePlayer | null>(null);

  const [bgBroken, setBgBroken] = useState(false);
  const [emblemBroken, setEmblemBroken] = useState(false);

  const usedWordsByThemeRef = useRef<Map<number, Set<number>>>(new Map());
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const arenaRef = useRef<LetterRescueArenaHandle | null>(null);
  const autostartConsumedRef = useRef(false);

  // Persist local UI preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_LR_PREFS_KEY,
        JSON.stringify({
          playerId: selectedPlayerId,
          equipmentId,
          themeId: selectedThemeId,
          soundEnabled,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [selectedPlayerId, equipmentId, selectedThemeId, soundEnabled]);

  // Load persisted players, themes, and words from SQLite backend
  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchLetterRescueBootstrap();
      setPlayers(data.players);
      setThemes(data.themes);
      setWords(data.words);

      setSelectedPlayerId((prev) =>
        prev && data.players.some((p) => p.id === prev)
          ? prev
          : data.players[0]?.id ?? null
      );
      setSelectedThemeId((prev) =>
        prev && data.themes.some((t) => t.id === prev)
          ? prev
          : data.themes[0]?.id ?? null
      );
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os dados de Salve Letras.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  const activePlayer = useMemo(
    () => players.find((p) => p.id === selectedPlayerId) ?? players[0] ?? null,
    [players, selectedPlayerId]
  );

  const activeAvatarId: LetterRescueAvatarId =
    selectedAvatarOverride ?? activePlayer?.avatarId ?? 'leao';

  const activeTheme = useMemo(
    () => themes.find((t) => t.id === selectedThemeId) ?? themes[0] ?? null,
    [themes, selectedThemeId]
  );

  const activeThemeWords = useMemo(
    () => (activeTheme ? words.filter((w) => w.themeId === activeTheme.id) : []),
    [words, activeTheme]
  );

  const activeEquipment = useMemo(
    () =>
      LETTER_RESCUE_EQUIPMENTS.find((e) => e.id === equipmentId) ??
      LETTER_RESCUE_EQUIPMENTS[0],
    [equipmentId]
  );

  // Sync document.body.dataset.state for testability
  useEffect(() => {
    const stateValue =
      screen === 'title'
        ? 'title'
        : paused
          ? 'paused'
          : matchSummary
            ? 'gameover'
            : 'playing';
    document.body.dataset.state = stateValue;
    return () => {
      delete document.body.dataset.state;
    };
  }, [screen, paused, matchSummary]);

  const startNewMatch = useCallback(
    (autoBegin = false) => {
      const themeObj = activeTheme ?? themes[0];
      const themeId = themeObj?.id ?? 0;
      const pool = words.filter((w) => w.themeId === themeId);

      let chosenWord = DEFAULT_THEMES_AND_WORDS[3].words[0]; // CARRO fallback
      if (pool.length > 0) {
        let usedSet = usedWordsByThemeRef.current.get(themeId);
        if (!usedSet) {
          usedSet = new Set<number>();
          usedWordsByThemeRef.current.set(themeId, usedSet);
        }
        const pick = pickNextSessionWord(pool, usedSet);
        if (pick) {
          if (pick.resetUsedPool) {
            usedSet.clear();
          }
          usedSet.add(pick.word.id);
          chosenWord = pick.word.word;
        }
      }

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      setActiveWord(chosenWord);
      setActiveThemeName(themeObj?.name ?? 'OBJETOS');
      setMatchSummary(null);
      setPaused(false);
      setReadyToStart(!autoBegin);
      setLiveHud({
        status: 'playing',
        wordDisplay: chosenWord,
        displayChars: Array.from(chosenWord),
        capturedIndex: 0,
        score: 0,
        remainingSec: LETTER_RESCUE_DURATION_SEC,
        elapsedSec: 0,
        correctCaptures: 0,
        wrongCaptures: 0,
        lostLetters: 0,
        weatherLabel: 'Céu Aberto',
        activeLettersCount: 0,
      });
      setMatchKey((prev) => prev + 1);
      document.body.dataset.state = autoBegin ? 'playing' : 'ready';
      setScreen('playing');
    },
    [activeTheme, themes, words]
  );

  const handleBeginMatch = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setReadyToStart(false);
    setPaused(false);
    document.body.dataset.state = 'playing';
  }, []);

  // Honor ?autostart=1 once bootstrap data is ready
  useEffect(() => {
    if (loading || autostartConsumedRef.current) return;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      autostartConsumedRef.current = true;
      startNewMatch(true);
    }
  }, [loading, startNewMatch]);

  // Keyboard shortcuts: Enter/Space on title or ready overlay; Escape/P pause, M mute, R restart while playing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (playersModalOpen || themesModalOpen || rankingModalOpen) {
        if (e.key === 'Escape') {
          setPlayersModalOpen(false);
          setThemesModalOpen(false);
          setRankingModalOpen(false);
        }
        return;
      }

      if (screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          const tag = document.activeElement?.tagName;
          if (tag !== 'INPUT' && tag !== 'BUTTON') {
            e.preventDefault();
            startNewMatch(false);
          }
        }
        return;
      }

      if (readyToStart && !matchSummary) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleBeginMatch();
        }
        return;
      }

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (!matchSummary) {
          e.preventDefault();
          setPaused((prev) => !prev);
        }
      } else if (e.key.toLowerCase() === 'm') {
        setSoundEnabled((prev) => !prev);
      } else if (e.key.toLowerCase() === 'r') {
        startNewMatch(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    readyToStart,
    matchSummary,
    playersModalOpen,
    themesModalOpen,
    rankingModalOpen,
    startNewMatch,
    handleBeginMatch,
  ]);

  const handlePlaySfx = useCallback((sfx: LetterRescueSfxType) => {
    playLetterRescueSfx(sfx, soundEnabledRef.current, 0.72);
  }, []);

  const handleMatchEnd = useCallback(
    (summary: LetterRescueMatchSummary) => {
      setMatchSummary(summary);
      if (!activePlayer) return;

      void recordLetterRescueMatch({
        playerId: activePlayer.id,
        themeName: activeThemeName,
        word: summary.wordDisplay,
        equipmentId,
        avatarId: activeAvatarId,
        outcome: summary.outcome,
        score: summary.score,
        elapsedSec: summary.elapsedSec,
        lettersRescued: summary.lettersRescued,
        wordLength: summary.wordLength,
        errors: summary.errors,
        lostLetters: summary.lostLetters,
      })
        .then((res) => {
          setPlayers(res.players);
        })
        .catch(() => {
          // Keep match result visible even if network drops
        });
    },
    [activePlayer, activeThemeName, equipmentId, activeAvatarId]
  );

  // Sync quick avatar change directly to selected player in DB
  const handleSelectQuickAvatar = async (avId: LetterRescueAvatarId) => {
    setSelectedAvatarOverride(avId);
    if (!activePlayer) return;
    try {
      const res = await updateLetterRescuePlayer(activePlayer.id, {
        name: activePlayer.name,
        nickname: activePlayer.nickname,
        avatarId: avId,
      });
      setPlayers(res.players);
      setSelectedAvatarOverride(null);
    } catch {
      // Keep local selection
    }
  };

  // =========================================================================
  // SCREEN 1: TITLE & MISSION SETUP HUB
  // =========================================================================
  if (screen === 'title') {
    const canPlay = !loading && activePlayer !== null && activeThemeWords.length > 0;

    return (
      <section
        aria-label="Salve Letras - Tela Inicial"
        className="relative flex-1 w-full h-full overflow-y-auto overflow-x-hidden bg-[#E0F2FE] text-slate-900"
      >
        {/* Cartoon Sky Backdrop */}
        <div
          aria-hidden="true"
          className="fixed inset-0 top-14 bottom-11 pointer-events-none overflow-hidden"
        >
          {!bgBroken ? (
            <img
              src={LETTER_RESCUE_SKY_BG_URL}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBgBroken(true)}
              className="w-full h-full object-cover object-bottom opacity-90"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-b from-sky-900/35 via-sky-50/35 to-emerald-950/30" />
        </div>

        {/* Content Container */}
        <div className="relative z-10 max-w-6xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3.5 space-y-3">
          {/* Hero Card: Logo + Primary CTA + Navigation Controls */}
          <div className="rounded-2xl bg-white/95 border border-sky-200 p-3.5 sm:p-4 shadow-lg">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl overflow-hidden border-2 border-amber-400 bg-sky-100 shrink-0 shadow-md flex items-center justify-center">
                  {!emblemBroken ? (
                    <img
                      src={LETTER_RESCUE_EMBLEM_URL}
                      alt="Emblema Salve Letras"
                      referrerPolicy="no-referrer"
                      onError={() => setEmblemBroken(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <LetterRescueAnimalAvatar
                      avatarId={activeAvatarId}
                      className="w-14 h-14"
                    />
                  )}
                </div>

                <div className="min-w-0">
                  <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-slate-950 leading-none">
                    SALVE LETRAS
                  </h1>
                  <p className="font-display text-xs sm:text-sm font-bold text-sky-700 mt-1">
                    SALVE AS LETRAS DO CÉU!
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl leading-snug">
                    Capture somente as letras da palavra na ordem exata em{' '}
                    <strong className="text-slate-900 tabular-nums">
                      40 segundos
                    </strong>
                    . Cuidado com as nuvens e com as letras distrações!
                  </p>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-start="true"
                  disabled={!canPlay}
                  onClick={() => startNewMatch(false)}
                  className="inline-flex items-center justify-center gap-2 px-6 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 active:scale-[0.98] text-slate-950 font-display font-black text-sm tracking-wide shadow-md transition-all cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>JOGAR</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPlayersModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 h-11 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Jogadores</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setHistoryTargetPlayer(null);
                    setRankingModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 h-11 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Ranking</span>
                </button>

                <button
                  type="button"
                  onClick={() => setThemesModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 h-11 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Temas & Palavras</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSoundEnabled((prev) => !prev)}
                  aria-label={soundEnabled ? 'Desativar sons' : 'Ativar sons'}
                  aria-pressed={soundEnabled}
                  className={`inline-flex items-center gap-1.5 px-3 h-11 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    soundEnabled
                      ? 'bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700'
                      : 'bg-slate-200 border-slate-300 text-slate-700 hover:bg-slate-300'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {soundEnabled ? 'Som ON' : 'Som OFF'}
                  </span>
                </button>
              </div>
            </div>

            {loadError && (
              <div
                role="alert"
                className="mt-3 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center justify-between gap-2"
              >
                <span>{loadError}</span>
                <button
                  type="button"
                  onClick={() => void loadBootstrap()}
                  className="underline font-bold cursor-pointer"
                >
                  Tentar novamente
                </button>
              </div>
            )}
          </div>

          {/* Setup Grid: Left = Player & 12 Animal Avatars | Right = 3 Equipments & Themes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            {/* Left Column: Active Player Selector + 12 Animal Avatar Gallery */}
            <div className="lg:col-span-7 rounded-2xl bg-white/95 border border-sky-200 p-3.5 shadow-md flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-950">
                    1. Jogador e Avatar Animal
                  </h2>
                  <p className="text-xs text-slate-600">
                    Escolha quem vai jogar e seu animal de resgate
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {activePlayer && (
                    <button
                      type="button"
                      onClick={() => {
                        setHistoryTargetPlayer(activePlayer);
                        setRankingModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Histórico</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPlayersModalOpen(true)}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                  >
                    + Cadastrar / Editar
                  </button>
                </div>
              </div>

              {/* Quick Player Switcher */}
              {players.length > 0 && (
                <div
                  role="radiogroup"
                  aria-label="Selecionar jogador cadastrado"
                  className="flex flex-wrap gap-2"
                >
                  {players.map((p) => {
                    const selected = activePlayer?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setSelectedPlayerId(p.id);
                          setSelectedAvatarOverride(null);
                        }}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'bg-sky-600 border-sky-700 text-white shadow-sm'
                            : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-sky-400'
                        }`}
                      >
                        <LetterRescueAnimalAvatar
                          avatarId={p.avatarId}
                          className="w-7 h-7 shrink-0"
                        />
                        <div className="leading-tight">
                          <span className="block text-xs font-extrabold whitespace-nowrap">
                            {p.name}
                          </span>
                          <span
                            className={`block text-[10px] tabular-nums ${
                              selected ? 'text-sky-100' : 'text-slate-500'
                            }`}
                          >
                            {p.totalScore.toLocaleString('pt-BR')} pts ·{' '}
                            {p.wordsCompleted} palavras
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 12 Cartoon Animal Avatars Gallery */}
              <div
                role="radiogroup"
                aria-label="Galeria de 12 avatares animais"
                className="grid grid-cols-3 sm:grid-cols-4 gap-2 flex-1"
              >
                {LETTER_RESCUE_AVATARS.map((av) => {
                  const selected = av.id === activeAvatarId;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => void handleSelectQuickAvatar(av.id)}
                      className={`group relative rounded-xl p-1.5 border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                        selected
                          ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/60 scale-[1.02] shadow-xs'
                          : 'bg-slate-50/90 border-slate-200 hover:border-sky-400 hover:bg-sky-50/60'
                      }`}
                    >
                      {selected && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1 right-1 w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center"
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                      <LetterRescueAnimalAvatar
                        avatarId={av.id}
                        className={`w-10 h-10 transition-transform ${
                          selected ? 'scale-105' : 'group-hover:scale-105'
                        }`}
                      />
                      <span className="text-[11px] font-bold text-slate-900 leading-tight">
                        {av.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {activePlayer && (
                <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                  <span>
                    Jogador ativo:{' '}
                    <strong className="text-slate-950">{activePlayer.name}</strong>
                    {activePlayer.nickname ? ` (${activePlayer.nickname})` : ''}
                  </span>
                  <span>
                    Acerto: <strong>{computePlayerAccuracy(activePlayer)}%</strong>{' '}
                    · Melhor tempo:{' '}
                    <strong>{formatDurationSeconds(activePlayer.bestTimeSec)}</strong>
                  </span>
                </div>
              )}
            </div>

            {/* Right Column: 3 Equipments + Theme Selector */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              {/* Equipment Selector */}
              <div className="rounded-2xl bg-white/95 border border-sky-200 p-3.5 shadow-md space-y-2.5">
                <div>
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-950">
                    2. Equipamento de Resgate
                  </h2>
                  <p className="text-xs text-slate-600">
                    Todos capturam letras com colisão real no ar
                  </p>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Escolha o equipamento de resgate"
                  className="space-y-1.5"
                >
                  {LETTER_RESCUE_EQUIPMENTS.map((eq) => {
                    const selected = eq.id === equipmentId;
                    return (
                      <button
                        key={eq.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setEquipmentId(eq.id);
                          playLetterRescueSfx(
                            `launch-${eq.id}` as LetterRescueSfxType,
                            soundEnabledRef.current,
                            0.6
                          );
                        }}
                        className={`w-full rounded-xl p-2 border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                          selected
                            ? 'bg-sky-50 border-sky-600 ring-2 ring-sky-400/50 shadow-xs'
                            : 'bg-slate-50/80 border-slate-200 hover:border-sky-400'
                        }`}
                      >
                        <LetterRescueEquipmentIcon
                          equipmentId={eq.id}
                          className="w-10 h-10 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-extrabold text-slate-950">
                              {eq.name}
                            </span>
                            {selected && (
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-700">
                                Ativo
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-sky-700 leading-tight">
                            {eq.subtitle}
                          </p>
                          <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                            {eq.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme Selector */}
              <div className="rounded-2xl bg-white/95 border border-sky-200 p-3.5 shadow-md space-y-2.5 flex-1 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-950">
                        3. Tema da Palavra
                      </h2>
                      <p className="text-xs text-slate-600">
                        Sorteio aleatório de 1 palavra por partida (sem repetir)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setThemesModalOpen(true)}
                      className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer shrink-0"
                    >
                      Gerenciar
                    </button>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Seleção de tema"
                    className="grid grid-cols-2 gap-2"
                  >
                    {themes.map((t) => {
                      const selected = activeTheme?.id === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setSelectedThemeId(t.id)}
                          className={`rounded-xl px-2.5 py-2 border text-left transition-all cursor-pointer ${
                            selected
                              ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                              : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-emerald-400'
                          }`}
                        >
                          <span className="block font-display text-sm font-extrabold truncate">
                            {t.name}
                          </span>
                          <span
                            className={`block text-[11px] tabular-nums ${
                              selected ? 'text-emerald-100' : 'text-slate-500'
                            }`}
                          >
                            {t.wordCount}{' '}
                            {t.wordCount === 1 ? 'palavra' : 'palavras'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="text-[11px] text-slate-600 pt-2 border-t border-slate-200">
                  Mouse ou toque para mirar e disparar · A/D ou Setas movem o herói
                  · P pausa · 40s por palavra
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Modals */}
        {playersModalOpen && (
          <LetterRescuePlayersModal
            players={players}
            selectedPlayerId={activePlayer?.id ?? null}
            onSelectPlayer={(p) => {
              setSelectedPlayerId(p.id);
              setSelectedAvatarOverride(null);
            }}
            onCreatePlayer={async (payload) => {
              const res = await createLetterRescuePlayer(payload);
              setPlayers(res.players);
              setSelectedPlayerId(res.player.id);
              setSelectedAvatarOverride(null);
            }}
            onUpdatePlayer={async (id, payload) => {
              const res = await updateLetterRescuePlayer(id, payload);
              setPlayers(res.players);
            }}
            onDeletePlayer={async (id) => {
              const res = await deleteLetterRescuePlayer(id);
              setPlayers(res.players);
              if (selectedPlayerId === id) {
                setSelectedPlayerId(res.players[0]?.id ?? null);
              }
            }}
            onOpenHistory={(p) => {
              setPlayersModalOpen(false);
              setHistoryTargetPlayer(p);
              setRankingModalOpen(true);
            }}
            onClose={() => setPlayersModalOpen(false)}
          />
        )}

        {themesModalOpen && (
          <LetterRescueThemesAdminModal
            themes={themes}
            words={words}
            onCreateTheme={async (name) => {
              const res = await createLetterRescueTheme(name);
              setThemes(res.themes);
            }}
            onUpdateTheme={async (id, name) => {
              const res = await updateLetterRescueTheme(id, name);
              setThemes(res.themes);
            }}
            onDeleteTheme={async (id) => {
              const res = await deleteLetterRescueTheme(id);
              setThemes(res.themes);
              setWords(res.words);
            }}
            onCreateWord={async (themeId, word) => {
              const res = await createLetterRescueWord(themeId, word);
              setWords(res.words);
              setThemes(res.themes);
            }}
            onUpdateWord={async (id, word) => {
              const res = await updateLetterRescueWord(id, word);
              setWords(res.words);
            }}
            onDeleteWord={async (id) => {
              const res = await deleteLetterRescueWord(id);
              setWords(res.words);
              setThemes(res.themes);
            }}
            onClose={() => setThemesModalOpen(false)}
          />
        )}

        {rankingModalOpen && (
          <LetterRescueRankingModal
            players={players}
            initialHistoryPlayer={historyTargetPlayer}
            onClose={() => {
              setRankingModalOpen(false);
              setHistoryTargetPlayer(null);
            }}
          />
        )}
      </section>
    );
  }

  // =========================================================================
  // SCREEN 2: FULL-VIEWPORT PHASER 3 GAMEPLAY (HEADER + SKY ARENA + WORD FOOTER)
  // =========================================================================
  const timerUrgent = liveHud.remainingSec <= 10;
  const wordColorPlan = buildWordBellyColorPlan(liveHud.wordDisplay);

  return (
    <section
      aria-label="Salve Letras - Partida em Andamento"
      className="relative flex-1 w-full h-full flex flex-col overflow-hidden bg-[#0C4A6E] text-white select-none"
    >
      {/* GAME HEADER BAR */}
      <div
        data-testid="letter-rescue-hud"
        className="shrink-0 z-20 bg-[#082F49] border-b border-sky-300/30 px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2 sm:gap-4"
      >
        {/* Left: Brand + Player Avatar + Name + Equipment */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <LetterRescueAnimalAvatar
              avatarId={activeAvatarId}
              className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-lg bg-sky-900/90 p-0.5 border border-sky-300/40"
            />
            <div className="hidden sm:block min-w-0 leading-tight">
              <span className="block font-display text-xs sm:text-sm font-black tracking-tight text-white truncate">
                SALVE LETRAS
              </span>
              <span className="block text-[10px] sm:text-[11px] text-sky-200 truncate">
                {activePlayer?.name ?? 'Jogador'} · {activeEquipment.name}
              </span>
            </div>
          </div>

          <span className="hidden lg:inline-flex items-center gap-1 text-[11px] font-semibold text-sky-200 pl-2 border-l border-sky-300/25 whitespace-nowrap">
            <CloudSun className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            {liveHud.weatherLabel} · {activeThemeName}
          </span>
        </div>

        {/* Center: Score + Lost Letters + 40s Countdown Clock */}
        <div className="flex items-center gap-3 sm:gap-5 shrink-0">
          <div className="text-right">
            <span className="block text-[9px] uppercase tracking-wider font-bold text-sky-300 leading-none">
              Pontos
            </span>
            <span
              data-testid="lr-score"
              className="font-display text-base sm:text-xl font-black text-amber-300 tabular-nums leading-tight"
            >
              {liveHud.score.toLocaleString('pt-BR')}
            </span>
          </div>

          <div className="hidden sm:block text-right pl-3 border-l border-sky-300/20">
            <span className="block text-[9px] uppercase tracking-wider font-bold text-sky-300 leading-none">
              Perdidas
            </span>
            <span
              data-testid="lr-lost-count"
              className="font-mono text-sm sm:text-base font-extrabold text-rose-300 tabular-nums leading-tight"
            >
              {liveHud.lostLetters}
            </span>
          </div>

          <div
            data-testid="lr-timer"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border font-mono text-base sm:text-lg font-black tabular-nums transition-colors ${
              timerUrgent
                ? 'bg-rose-600 border-rose-300 text-white animate-pulse'
                : 'bg-[#0C4A6E] border-sky-300/40 text-white'
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{formatCountdownClock(liveHud.remainingSec)}</span>
          </div>
        </div>

        {/* Right: Utility Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setSoundEnabled((prev) => !prev);
            }}
            aria-label={soundEnabled ? 'Desativar som' : 'Ativar som'}
            className="w-8 h-8 rounded-lg bg-[#0C4A6E] hover:bg-sky-700 border border-sky-300/30 flex items-center justify-center text-sky-100 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            disabled={matchSummary !== null || readyToStart}
            onClick={(e) => {
              e.currentTarget.blur();
              setPaused((prev) => !prev);
            }}
            aria-label={paused ? 'Continuar partida' : 'Pausar partida'}
            className="w-8 h-8 rounded-lg bg-[#0C4A6E] hover:bg-sky-700 disabled:opacity-40 border border-sky-300/30 flex items-center justify-center text-sky-100 cursor-pointer"
          >
            <Pause className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              startNewMatch(false);
            }}
            aria-label="Nova palavra"
            className="w-8 h-8 rounded-lg bg-[#0C4A6E] hover:bg-sky-700 border border-sky-300/30 flex items-center justify-center text-sky-100 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setPaused(false);
              setReadyToStart(false);
              setMatchSummary(null);
              setScreen('title');
            }}
            aria-label="Voltar ao menu do Salve Letras"
            className="w-8 h-8 rounded-lg bg-[#0C4A6E] hover:bg-sky-700 border border-sky-300/30 flex items-center justify-center text-sky-100 cursor-pointer"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* CENTER PHASER 3 SKY STAGE */}
      <div className="relative flex-1 w-full min-h-0 overflow-hidden">
        <LetterRescueArena
          ref={arenaRef}
          matchKey={matchKey}
          word={activeWord}
          avatarId={activeAvatarId}
          equipmentId={equipmentId}
          paused={paused || readyToStart}
          onHudUpdate={setLiveHud}
          onSfx={handlePlaySfx}
          onMatchEnd={handleMatchEnd}
        />

        {/* Mobile / Touch Ergonomic Fire Button */}
        {!paused && !readyToStart && !matchSummary && (
          <button
            type="button"
            onClick={() => arenaRef.current?.fireEquipment()}
            aria-label="Disparar equipamento de resgate"
            className="md:hidden absolute right-3 bottom-3 z-10 inline-flex items-center gap-1.5 px-4 h-12 rounded-2xl bg-amber-400 active:scale-95 text-slate-950 font-display font-black text-xs tracking-wide shadow-lg border-2 border-slate-950 cursor-pointer"
          >
            <Crosshair className="w-4 h-4" aria-hidden="true" />
            <span>DISPARAR</span>
          </button>
        )}

        {/* READY-TO-START OVERLAY (DOES NOT AUTO-START) */}
        {readyToStart && !matchSummary && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lr-ready-title"
            data-testid="lr-ready-overlay"
            className="absolute inset-0 z-30 bg-slate-950/55 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md rounded-2xl bg-[#082F49] border-2 border-amber-400/90 p-5 sm:p-6 text-center space-y-4 shadow-2xl">
              <div className="flex items-center justify-center gap-3">
                <LetterRescueAnimalAvatar
                  avatarId={activeAvatarId}
                  className="w-12 h-12 rounded-xl bg-sky-900/90 p-1 border border-sky-300/40 shrink-0"
                />
                <div className="text-left min-w-0">
                  <p className="text-[11px] uppercase tracking-wider font-extrabold text-amber-300">
                    Missão Pronta · {activeThemeName}
                  </p>
                  <h2
                    id="lr-ready-title"
                    className="font-display text-xl sm:text-2xl font-black text-white leading-tight truncate"
                  >
                    {activePlayer?.name ?? 'Jogador'} · {activeEquipment.name}
                  </h2>
                </div>
              </div>

              <div className="rounded-xl bg-[#0C4A6E]/80 border border-sky-300/30 px-3 py-3 space-y-2">
                <p className="text-xs font-semibold text-sky-100">
                  Resgate as letras nesta ordem em{' '}
                  <strong className="text-amber-300 tabular-nums">40 segundos</strong>:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {liveHud.displayChars.map((ch, idx) => {
                    const bellyColor = wordColorPlan.slotColors[idx] ?? {
                      fill: '#0284C7',
                      stroke: '#0C4A6E',
                      accent: '#BAE6FD',
                    };
                    return (
                      <span
                        key={`ready-${ch}-${idx}`}
                        style={{
                          backgroundColor: bellyColor.fill,
                          borderColor: bellyColor.stroke,
                          textShadow: '0 1px 2px rgba(15, 23, 42, 0.95)',
                        }}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-md border-2 inline-flex items-center justify-center font-display text-lg font-black text-white shadow-xs"
                      >
                        {ch}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  data-testid="lr-begin-match-btn"
                  data-begin-game="true"
                  onClick={handleBeginMatch}
                  className="w-full h-12 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display font-black text-base tracking-wide shadow-lg inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                  <span>COMEÇAR JOGO</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => startNewMatch(false)}
                    className="h-10 rounded-xl bg-sky-800 hover:bg-sky-700 border border-sky-300/30 text-white font-bold text-xs sm:text-sm cursor-pointer"
                  >
                    Trocar Palavra
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReadyToStart(false);
                      setPaused(false);
                      setScreen('title');
                    }}
                    className="h-10 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-500/40 text-sky-100 font-semibold text-xs sm:text-sm cursor-pointer"
                  >
                    Voltar ao Menu
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PAUSE MODAL */}
        {paused && !readyToStart && !matchSummary && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lr-pause-title"
            className="absolute inset-0 z-30 bg-slate-950/70 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#082F49] border border-sky-300/45 p-6 text-center space-y-4 shadow-2xl">
              <h2
                id="lr-pause-title"
                className="font-display text-2xl font-black text-white"
              >
                Jogo Pausado
              </h2>
              <p className="text-xs text-sky-100">
                Missão:{' '}
                <strong className="text-amber-300">{liveHud.wordDisplay}</strong>{' '}
                · Tempo:{' '}
                <strong className="font-mono tabular-nums">
                  {formatCountdownClock(liveHud.remainingSec)}
                </strong>
              </p>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-black text-sm cursor-pointer"
                >
                  CONTINUAR
                </button>
                <button
                  type="button"
                  onClick={() => startNewMatch(false)}
                  className="w-full h-10 rounded-xl bg-sky-800 hover:bg-sky-700 border border-sky-300/30 text-white font-bold text-sm cursor-pointer"
                >
                  Sortear Nova Palavra
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaused(false);
                    setReadyToStart(false);
                    setScreen('title');
                  }}
                  className="w-full h-10 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-600/40 text-sky-100 font-semibold text-sm cursor-pointer"
                >
                  Voltar ao Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VICTORY / DEFEAT RESULT MODAL */}
        {matchSummary && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lr-result-title"
            className="absolute inset-0 z-30 bg-slate-950/75 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          >
            <div
              className={`w-full max-w-lg rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 border-2 ${
                matchSummary.outcome === 'won'
                  ? 'bg-[#06324A] border-amber-400 text-white'
                  : 'bg-[#2B1020] border-rose-400 text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                    matchSummary.outcome === 'won'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {matchSummary.outcome === 'won' ? (
                    <Trophy className="w-7 h-7" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-7 h-7" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2
                    id="lr-result-title"
                    className={`font-display text-xl font-black leading-tight ${
                      matchSummary.outcome === 'won'
                        ? 'text-amber-300'
                        : 'text-rose-200'
                    }`}
                  >
                    {matchSummary.outcome === 'won'
                      ? 'MISSÃO CONCLUÍDA! PALAVRA RESGATADA!'
                      : 'TEMPO ESGOTADO!'}
                  </h2>
                  <p className="text-xs text-sky-100 mt-0.5">
                    Palavra:{' '}
                    <strong className="font-mono text-white">
                      {matchSummary.wordDisplay}
                    </strong>{' '}
                    · Tema: <strong>{activeThemeName}</strong>
                  </p>
                </div>
              </div>

              {/* Main Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-xl bg-black/25 border border-white/10 p-2.5">
                  <span className="block text-[10px] uppercase tracking-wider text-sky-200 font-bold">
                    Pontuação
                  </span>
                  <span className="font-display text-lg font-black text-amber-300 tabular-nums">
                    {matchSummary.score.toLocaleString('pt-BR')}
                  </span>
                </div>
                <div className="rounded-xl bg-black/25 border border-white/10 p-2.5">
                  <span className="block text-[10px] uppercase tracking-wider text-sky-200 font-bold">
                    Tempo
                  </span>
                  <span className="font-mono text-lg font-black text-white tabular-nums">
                    {formatDurationSeconds(matchSummary.elapsedSec)}
                  </span>
                </div>
                <div className="rounded-xl bg-black/25 border border-white/10 p-2.5">
                  <span className="block text-[10px] uppercase tracking-wider text-sky-200 font-bold">
                    Letras
                  </span>
                  <span className="font-mono text-lg font-black text-emerald-300 tabular-nums">
                    {matchSummary.lettersRescued}/{matchSummary.wordLength}
                  </span>
                </div>
                <div className="rounded-xl bg-black/25 border border-white/10 p-2.5">
                  <span className="block text-[10px] uppercase tracking-wider text-sky-200 font-bold">
                    Erros / Chão
                  </span>
                  <span className="font-mono text-sm font-extrabold text-rose-200 tabular-nums">
                    {matchSummary.errors} err · {matchSummary.lostLetters} chão
                  </span>
                </div>
              </div>

              {/* Detailed Score Breakdown */}
              <div className="rounded-xl bg-black/20 border border-white/10 p-3 text-xs space-y-1 tabular-nums">
                <div className="flex justify-between text-emerald-200">
                  <span>Capturas corretas</span>
                  <span className="font-mono font-bold">
                    +{matchSummary.breakdown.baseCapturePoints}
                  </span>
                </div>
                {matchSummary.breakdown.completionBonus > 0 && (
                  <div className="flex justify-between text-amber-200">
                    <span>Bônus palavra completa</span>
                    <span className="font-mono font-bold">
                      +{matchSummary.breakdown.completionBonus}
                    </span>
                  </div>
                )}
                {matchSummary.breakdown.speedBonus > 0 && (
                  <div className="flex justify-between text-sky-200">
                    <span>Bônus de velocidade</span>
                    <span className="font-mono font-bold">
                      +{matchSummary.breakdown.speedBonus}
                    </span>
                  </div>
                )}
                {(matchSummary.breakdown.wrongCapturePenalties > 0 ||
                  matchSummary.breakdown.lostCorrectPenalties > 0 ||
                  matchSummary.breakdown.lostWrongPenalties > 0) && (
                  <div className="flex justify-between text-rose-200">
                    <span>Penalidades (erros + chão)</span>
                    <span className="font-mono font-bold">
                      -
                      {matchSummary.breakdown.wrongCapturePenalties +
                        matchSummary.breakdown.lostCorrectPenalties +
                        matchSummary.breakdown.lostWrongPenalties}
                    </span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  data-start="true"
                  onClick={() => startNewMatch(false)}
                  className="flex-1 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-black text-sm cursor-pointer"
                >
                  PRÓXIMA PALAVRA
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHistoryTargetPlayer(null);
                    setRankingModalOpen(true);
                  }}
                  className="h-11 px-4 rounded-xl bg-sky-800 hover:bg-sky-700 border border-sky-300/35 text-white font-bold text-sm cursor-pointer"
                >
                  Ranking
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMatchSummary(null);
                    setScreen('title');
                  }}
                  className="h-11 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/20 text-white font-semibold text-sm cursor-pointer"
                >
                  Menu
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MISSION WORD FOOTER BAR */}
      <div
        data-testid="letter-rescue-word-footer"
        className="shrink-0 z-20 bg-[#082F49] border-t border-sky-300/30 px-3 sm:px-6 py-2 flex flex-wrap items-center justify-center gap-2 sm:gap-4"
      >
        <div className="text-center sm:text-left">
          <span className="block text-[10px] uppercase tracking-wider font-extrabold text-amber-300 leading-none">
            MISSÃO · RESGATE
          </span>
          <span
            data-testid="lr-target-word"
            className="font-display text-sm sm:text-base font-black tracking-wide inline-flex items-center gap-0.5"
          >
            {liveHud.displayChars.map((ch, idx) => {
              const bellyColor = wordColorPlan.slotColors[idx];
              return (
                <span
                  key={`word-ch-${ch}-${idx}`}
                  style={{
                    color: bellyColor?.accent ?? '#FFFFFF',
                    textShadow: '0 1px 2px rgba(15, 23, 42, 0.9)',
                  }}
                >
                  {ch}
                </span>
              );
            })}
          </span>
        </div>

        <div
          aria-label={`Sequência da palavra ${liveHud.wordDisplay}`}
          className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
        >
          {liveHud.displayChars.map((ch, idx) => {
            const isCaptured = idx < liveHud.capturedIndex;
            const isNext =
              idx === liveHud.capturedIndex && liveHud.status === 'playing';
            const bellyColor = wordColorPlan.slotColors[idx] ?? {
              fill: '#0284C7',
              stroke: '#0C4A6E',
              accent: '#BAE6FD',
            };
            return (
              <div
                key={`${ch}-${idx}`}
                data-letter-slot={idx}
                data-letter-state={
                  isCaptured ? 'captured' : isNext ? 'next' : 'pending'
                }
                data-belly-color={bellyColor.fill}
                style={{
                  backgroundColor: bellyColor.fill,
                  borderColor: isNext
                    ? '#FDE047'
                    : isCaptured
                      ? '#86EFAC'
                      : bellyColor.stroke,
                  textShadow: '0 1px 2px rgba(15, 23, 42, 0.95)',
                }}
                className={`relative w-9 h-9 sm:w-11 sm:h-11 rounded-md border-2 flex items-center justify-center font-display text-lg sm:text-xl font-black text-white transition-all ${
                  isCaptured
                    ? 'opacity-70 shadow-xs'
                    : isNext
                      ? 'scale-110 ring-2 ring-amber-300 shadow-[0_0_14px_rgba(250,204,21,0.85)]'
                      : 'opacity-95 shadow-xs'
                }`}
              >
                <span>{ch}</span>
                {isNext && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-amber-300"
                  />
                )}
                {isCaptured && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-400 border border-slate-950 text-slate-950 flex items-center justify-center shadow-xs"
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {rankingModalOpen && (
        <LetterRescueRankingModal
          players={players}
          initialHistoryPlayer={historyTargetPlayer}
          onClose={() => {
            setRankingModalOpen(false);
            setHistoryTargetPlayer(null);
          }}
        />
      )}
    </section>
  );
}
