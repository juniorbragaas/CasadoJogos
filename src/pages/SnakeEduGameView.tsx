import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  History,
  Play,
  Settings,
  Sparkles,
  Trophy,
} from 'lucide-react';
import snakeHeroImg from '../assets/images/snake_edu_hero_art_1795995686630.jpg';
import {
  SnakeEduScreen,
  SnakeMatchRecord,
  SnakePhraseItem,
  SnakePlayerProfile,
  SnakeSettings,
} from '../types/snakeEduTypes';
import { getSnakeCharacterModel } from '../utils/snakeEduCatalog';
import {
  loadSnakeHistory,
  loadSnakePhrases,
  loadSnakeProfile,
  loadSnakeSettings,
  saveSnakeHistory,
  saveSnakePhrases,
  saveSnakeProfile,
  saveSnakeSettings,
} from '../services/snakeEduStorage';
import {
  SnakeAvatarBadge,
  SnakeEduLogoLockup,
} from '../components/snakeEdu/SnakeEduArt';
import { SnakeEduArena } from '../components/snakeEdu/SnakeEduArena';
import {
  SnakeEduCharacterScreen,
  SnakeEduPhrasesAdminScreen,
  SnakeEduRankingAndHistoryScreen,
  SnakeEduSettingsScreen,
  SnakeEduSetupScreen,
} from '../components/snakeEdu/SnakeEduScreens';

function shouldAutostartFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export const SnakeEduGameView: React.FC = () => {
  const [screen, setScreen] = useState<SnakeEduScreen>(() =>
    shouldAutostartFromUrl() ? 'playing' : 'menu'
  );
  const [profile, setProfile] = useState<SnakePlayerProfile>(() =>
    loadSnakeProfile()
  );
  const [settings, setSettings] = useState<SnakeSettings>(() =>
    loadSnakeSettings()
  );
  const [phrases, setPhrases] = useState<SnakePhraseItem[]>(() =>
    loadSnakePhrases()
  );
  const [history, setHistory] = useState<SnakeMatchRecord[]>(() =>
    loadSnakeHistory()
  );

  // Sync document.body.dataset.state when outside live arena
  useEffect(() => {
    if (screen !== 'playing') {
      document.body.dataset.state = 'title';
    }
  }, [screen]);

  const activePhrasesCount = useMemo(
    () => phrases.filter((p) => p.active).length,
    [phrases]
  );

  const handleUpdateProfile = (next: SnakePlayerProfile) => {
    setProfile(next);
    saveSnakeProfile(next);
  };

  const handleUpdateSettings = (next: SnakeSettings) => {
    setSettings(next);
    saveSnakeSettings(next);
  };

  const handleSavePhrases = (next: SnakePhraseItem[]) => {
    setPhrases(next);
    saveSnakePhrases(next);
  };

  const handleRecordMatch = (record: SnakeMatchRecord) => {
    setHistory((prev) => {
      const updated = [record, ...prev].slice(0, 120);
      saveSnakeHistory(updated);
      return updated;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveSnakeHistory([]);
  };

  if (screen === 'playing') {
    return (
      <SnakeEduArena
        profile={profile}
        settings={settings}
        phrases={phrases}
        onRecordMatch={handleRecordMatch}
        onExitToMenu={() => setScreen('menu')}
        onOpenRanking={() => setScreen('ranking')}
      />
    );
  }

  if (screen === 'setup') {
    return (
      <SnakeEduSetupScreen
        profile={profile}
        settings={settings}
        activePhrasesCount={activePhrasesCount}
        onUpdateProfile={handleUpdateProfile}
        onUpdateSettings={handleUpdateSettings}
        onStartGame={() => setScreen('playing')}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'character') {
    return (
      <SnakeEduCharacterScreen
        profile={profile}
        onUpdateProfile={handleUpdateProfile}
        onSaveAndPlay={() => setScreen('playing')}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'phrases') {
    return (
      <SnakeEduPhrasesAdminScreen
        phrases={phrases}
        onSavePhrases={handleSavePhrases}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'settings') {
    return (
      <SnakeEduSettingsScreen
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'ranking' || screen === 'history') {
    return (
      <SnakeEduRankingAndHistoryScreen
        mode={screen}
        records={history}
        onClearHistory={handleClearHistory}
        onSwitchMode={(m) => setScreen(m)}
        onBack={() => setScreen('menu')}
      />
    );
  }

  const currentModel = getSnakeCharacterModel(profile.characterId);

  return (
    <div
      className="h-full w-full overflow-y-auto bg-[#ECFDF5] px-4 sm:px-6 py-4 sm:py-6"
      data-testid="snake-menu-screen"
    >
      <div className="max-w-5xl mx-auto flex flex-col gap-5">
        {/* ====================================================================
            JOYFUL STORYBOOK HERO BANNER (Full-bleed Art + Left Title & Play CTA)
            ==================================================================== */}
        <section className="relative rounded-3xl overflow-hidden border-4 border-emerald-300 shadow-xl min-h-[250px] sm:min-h-[300px] flex items-center">
          <img
            src={snakeHeroImg}
            alt="Cenário colorido da Cobrinha Educativa no jardim"
            className="absolute inset-0 w-full h-full object-cover object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/85 via-emerald-950/55 to-emerald-950/10" />

          <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-end justify-between gap-5">
            <div className="max-w-lg">
              <SnakeEduLogoLockup />
              <p className="mt-3 text-sm sm:text-base font-bold text-emerald-50 drop-shadow max-w-md">
                Guie sua cobrinha pelo jardim, colete as letras na ordem certa e
                descubra frases educativas com som e narração!
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-testid="snake-menu-jogar"
                  onClick={() => setScreen('setup')}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black text-base sm:text-lg shadow-lg border-b-4 border-amber-600 transition-transform active:scale-95 cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>JOGAR</span>
                </button>

                <button
                  type="button"
                  onClick={() => setScreen('character')}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/95 hover:bg-white text-emerald-950 font-extrabold text-sm shadow cursor-pointer"
                >
                  <SnakeAvatarBadge avatarId={profile.avatarId} size="sm" />
                  <div className="text-left leading-tight">
                    <div className="text-xs font-black text-emerald-950">
                      {profile.name}
                    </div>
                    <div className="text-[11px] font-bold text-emerald-700">
                      {currentModel.name}
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ====================================================================
            MAIN MENU: 6 ILLUSTRATED CHILDREN'S BUTTONS (Prompt §16)
            ==================================================================== */}
        <section
          aria-label="Menu principal do Jogo da Cobrinha Educativa"
          className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4"
        >
          <button
            type="button"
            onClick={() => setScreen('setup')}
            className="group p-4 sm:p-5 rounded-3xl bg-emerald-600 hover:bg-emerald-500 text-white border-b-4 border-emerald-800 shadow-md flex items-center gap-3.5 text-left transition-transform active:scale-[0.98] cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <Play className="w-6 h-6 fill-current" />
            </div>
            <div>
              <div className="font-black text-base sm:text-lg leading-tight">
                JOGAR
              </div>
              <div className="text-xs font-bold text-emerald-100 mt-0.5">
                Começar nova aventura
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScreen('character')}
            className="group p-4 sm:p-5 rounded-3xl bg-amber-400 hover:bg-amber-300 text-amber-950 border-b-4 border-amber-600 shadow-md flex items-center gap-3.5 text-left transition-transform active:scale-[0.98] cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/55 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6 text-amber-800" />
            </div>
            <div>
              <div className="font-black text-base sm:text-lg leading-tight">
                ESCOLHER PERSONAGEM
              </div>
              <div className="text-xs font-bold text-amber-900/80 mt-0.5">
                6 cobrinhas e 8 cores
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScreen('ranking')}
            className="group p-4 sm:p-5 rounded-3xl bg-sky-500 hover:bg-sky-400 text-white border-b-4 border-sky-700 shadow-md flex items-center gap-3.5 text-left transition-transform active:scale-[0.98] cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="font-black text-base sm:text-lg leading-tight">
                RANKING
              </div>
              <div className="text-xs font-bold text-sky-100 mt-0.5">
                Melhores pontuações
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScreen('phrases')}
            className="group p-4 sm:p-5 rounded-3xl bg-violet-600 hover:bg-violet-500 text-white border-b-4 border-violet-800 shadow-md flex items-center gap-3.5 text-left transition-transform active:scale-[0.98] cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="font-black text-base sm:text-lg leading-tight">
                FRASES EDUCATIVAS
              </div>
              <div className="text-xs font-bold text-violet-100 mt-0.5">
                {activePhrasesCount} frases ativas
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScreen('settings')}
            className="group p-4 sm:p-5 rounded-3xl bg-orange-500 hover:bg-orange-400 text-white border-b-4 border-orange-700 shadow-md flex items-center gap-3.5 text-left transition-transform active:scale-[0.98] cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <div className="font-black text-base sm:text-lg leading-tight">
                CONFIGURAÇÕES
              </div>
              <div className="text-xs font-bold text-orange-100 mt-0.5">
                Velocidade, voz e nível
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScreen('history')}
            className="group p-4 sm:p-5 rounded-3xl bg-teal-600 hover:bg-teal-500 text-white border-b-4 border-teal-800 shadow-md flex items-center gap-3.5 text-left transition-transform active:scale-[0.98] cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <History className="w-6 h-6" />
            </div>
            <div>
              <div className="font-black text-base sm:text-lg leading-tight">
                HISTÓRICO
              </div>
              <div className="text-xs font-bold text-teal-100 mt-0.5">
                {history.length} partidas salvas
              </div>
            </div>
          </button>
        </section>

        {/* Quiet Single-Line Control Hint */}
        <p className="text-center text-xs font-bold text-emerald-900/70">
          Setas ou Botões Direcionais para guiar · Esc Pausar
        </p>
      </div>
    </div>
  );
};
