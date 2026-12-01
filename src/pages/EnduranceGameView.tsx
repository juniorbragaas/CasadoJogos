import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Car,
  Cog,
  Compass,
  History,
  Layers,
  Map as MapIcon,
  Play,
  Sliders,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  EnduranceElementSpec,
  EndurancePlayerProfile,
  EnduranceRaceRecord,
  EnduranceScenarioSpec,
  EnduranceScreen,
  EnduranceSettings,
  EnduranceVehicleSpec,
} from '../types/enduranceTypes';
import {
  DEFAULT_ENDURANCE_ELEMENTS,
  DEFAULT_ENDURANCE_SCENARIOS,
  DEFAULT_ENDURANCE_VEHICLES,
  getModalityById,
} from '../utils/enduranceCatalog';
import enduranceHeroImg from '../assets/images/endurance_racing_hero_art_1795993260589.jpg';
import {
  loadCustomElements,
  loadCustomScenarios,
  loadCustomVehicles,
  loadEnduranceHistory,
  loadEnduranceProfile,
  loadEnduranceSettings,
  saveCustomElements,
  saveCustomScenarios,
  saveCustomVehicles,
  saveEnduranceHistory,
  saveEnduranceProfile,
  saveEnduranceSettings,
} from '../services/enduranceStorage';
import { enduranceAudio } from '../services/enduranceAudio';
import { EnduranceAvatarIcon, EnduranceLogoLockup } from '../components/endurance/EnduranceIcons';
import { EnduranceRaceArena } from '../components/endurance/EnduranceRaceArena';
import {
  EnduranceGarageScreen,
  EnduranceSetupScreen,
  EnduranceVehicleCustomizerScreen,
} from '../components/endurance/EnduranceSetupAndGarage';
import {
  EnduranceElementLibraryScreen,
  EnduranceScenarioEditorScreen,
  EnduranceTracksScreen,
} from '../components/endurance/EnduranceEditors';
import {
  EnduranceHistoryScreen,
  EnduranceRankingScreen,
  EnduranceSettingsScreen,
} from '../components/endurance/EnduranceMetaScreens';

export function EnduranceGameView() {
  const [screen, setScreen] = useState<EnduranceScreen>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'menu';
  });

  const [profile, setProfile] = useState<EndurancePlayerProfile>(loadEnduranceProfile);
  const [settings, setSettings] = useState<EnduranceSettings>(loadEnduranceSettings);
  const [customVehicles, setCustomVehicles] =
    useState<EnduranceVehicleSpec[]>(loadCustomVehicles);
  const [customScenarios, setCustomScenarios] =
    useState<EnduranceScenarioSpec[]>(loadCustomScenarios);
  const [customElements, setCustomElements] =
    useState<EnduranceElementSpec[]>(loadCustomElements);
  const [history, setHistory] = useState<EnduranceRaceRecord[]>(loadEnduranceHistory);

  const [editingVehicleId, setEditingVehicleId] = useState<string | undefined>(
    undefined
  );
  const [editingScenarioId, setEditingScenarioId] = useState<string | undefined>(
    undefined
  );
  const [menuMusicActive, setMenuMusicActive] = useState(false);

  const allVehicles = useMemo(
    () => [...DEFAULT_ENDURANCE_VEHICLES, ...customVehicles],
    [customVehicles]
  );
  const allScenarios = useMemo(
    () => [...DEFAULT_ENDURANCE_SCENARIOS, ...customScenarios],
    [customScenarios]
  );
  const allElements = useMemo(
    () => [...DEFAULT_ENDURANCE_ELEMENTS, ...customElements],
    [customElements]
  );

  const activeModality = useMemo(
    () => getModalityById(profile.selectedModalityId),
    [profile.selectedModalityId]
  );
  const activeVehicle = useMemo(
    () =>
      allVehicles.find((v) => v.id === profile.selectedVehicleId) ??
      allVehicles.find((v) => v.modalityId === profile.selectedModalityId) ??
      allVehicles[0],
    [allVehicles, profile.selectedVehicleId, profile.selectedModalityId]
  );
  const activeScenario = useMemo(
    () =>
      allScenarios.find((s) => s.id === profile.selectedScenarioId) ?? allScenarios[0],
    [allScenarios, profile.selectedScenarioId]
  );

  // Sync document.body.dataset.state when outside live race arena
  useEffect(() => {
    if (screen !== 'playing') {
      document.body.dataset.state = screen === 'menu' ? 'title' : screen;
    }
    return () => {
      if (screen !== 'playing') {
        delete document.body.dataset.state;
      }
    };
  }, [screen]);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      enduranceAudio.stopMusic();
      enduranceAudio.stopEngine();
    };
  }, []);

  // Keyboard shortcut on title screen (Enter / Space opens setup/play)
  useEffect(() => {
    if (screen !== 'menu') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setScreen('setup');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen]);

  const handleUpdateProfile = useCallback((patch: Partial<EndurancePlayerProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      saveEnduranceProfile(next);
      return next;
    });
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<EnduranceSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveEnduranceSettings(next);
      return next;
    });
  }, []);

  const handleSaveCustomVehicle = useCallback((veh: EnduranceVehicleSpec) => {
    setCustomVehicles((prev) => {
      const exists = prev.some((item) => item.id === veh.id);
      const next = exists
        ? prev.map((item) => (item.id === veh.id ? veh : item))
        : [...prev, veh];
      saveCustomVehicles(next);
      return next;
    });
  }, []);

  const handleDeleteCustomVehicle = useCallback(
    (id: string) => {
      setCustomVehicles((prev) => {
        const next = prev.filter((v) => v.id !== id);
        saveCustomVehicles(next);
        return next;
      });
      if (profile.selectedVehicleId === id) {
        handleUpdateProfile({
          selectedVehicleId: DEFAULT_ENDURANCE_VEHICLES[0].id,
          selectedModalityId: DEFAULT_ENDURANCE_VEHICLES[0].modalityId,
        });
      }
    },
    [profile.selectedVehicleId, handleUpdateProfile]
  );

  const handleSaveCustomScenario = useCallback((sc: EnduranceScenarioSpec) => {
    setCustomScenarios((prev) => {
      const exists = prev.some((item) => item.id === sc.id);
      const next = exists
        ? prev.map((item) => (item.id === sc.id ? sc : item))
        : [...prev, sc];
      saveCustomScenarios(next);
      return next;
    });
  }, []);

  const handleDeleteCustomScenario = useCallback(
    (id: string) => {
      setCustomScenarios((prev) => {
        const next = prev.filter((s) => s.id !== id);
        saveCustomScenarios(next);
        return next;
      });
      if (profile.selectedScenarioId === id) {
        handleUpdateProfile({
          selectedScenarioId: DEFAULT_ENDURANCE_SCENARIOS[0].id,
        });
      }
    },
    [profile.selectedScenarioId, handleUpdateProfile]
  );

  const handleSaveCustomElement = useCallback((el: EnduranceElementSpec) => {
    setCustomElements((prev) => {
      const exists = prev.some((item) => item.id === el.id);
      const next = exists
        ? prev.map((item) => (item.id === el.id ? el : item))
        : [...prev, el];
      saveCustomElements(next);
      return next;
    });
  }, []);

  const handleDeleteCustomElement = useCallback((id: string) => {
    setCustomElements((prev) => {
      const next = prev.filter((e) => e.id !== id);
      saveCustomElements(next);
      return next;
    });
  }, []);

  const handleFinishRace = useCallback((record: EnduranceRaceRecord) => {
    setHistory((prev) => {
      const next = [record, ...prev].slice(0, 120);
      saveEnduranceHistory(next);
      return next;
    });
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    saveEnduranceHistory([]);
  }, []);

  const toggleMenuMusic = () => {
    if (menuMusicActive) {
      enduranceAudio.stopMusic();
      setMenuMusicActive(false);
    } else {
      enduranceAudio.startMusic({
        ...settings,
        musicVolume: Math.max(30, settings.musicVolume),
      });
      setMenuMusicActive(true);
    }
  };

  if (screen === 'playing') {
    return (
      <div className="h-full w-full overflow-hidden">
        <EnduranceRaceArena
          profile={profile}
          modality={activeModality}
          vehicle={activeVehicle}
          scenario={activeScenario}
          elementsCatalog={allElements}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onFinishRace={handleFinishRace}
          onOpenRanking={() => {
            enduranceAudio.stopEngine();
            enduranceAudio.stopMusic();
            setMenuMusicActive(false);
            setScreen('ranking');
          }}
          onExitToMenu={() => {
            enduranceAudio.stopEngine();
            enduranceAudio.stopMusic();
            setMenuMusicActive(false);
            setScreen('menu');
          }}
        />
      </div>
    );
  }

  if (screen === 'setup') {
    return (
      <div className="h-full w-full overflow-y-auto bg-[#070D19]">
        <EnduranceSetupScreen
          profile={profile}
          vehicles={allVehicles}
          scenarios={allScenarios}
          onUpdateProfile={handleUpdateProfile}
          onStartRace={() => {
            enduranceAudio.stopMusic();
            setMenuMusicActive(false);
            setScreen('playing');
          }}
          onOpenGarage={() => setScreen('garage')}
          onBack={() => setScreen('menu')}
        />
      </div>
    );
  }

  if (screen === 'garage') {
    return (
      <div className="h-full w-full overflow-y-auto bg-[#070D19]">
        <EnduranceGarageScreen
          profile={profile}
          vehicles={allVehicles}
          onUpdateProfile={handleUpdateProfile}
          onOpenCustomizer={(vehId) => {
            setEditingVehicleId(vehId);
            setScreen('vehicle-customizer');
          }}
          onStartRace={() => setScreen('setup')}
          onBack={() => setScreen('menu')}
        />
      </div>
    );
  }

  if (screen === 'vehicle-customizer') {
    return (
      <div className="h-full w-full overflow-y-auto bg-[#070D19]">
        <EnduranceVehicleCustomizerScreen
          vehicles={allVehicles}
          initialVehicleId={editingVehicleId}
          onSaveVehicle={handleSaveCustomVehicle}
          onDeleteVehicle={handleDeleteCustomVehicle}
          onSelectAndRace={(veh) => {
            handleUpdateProfile({
              selectedModalityId: veh.modalityId,
              selectedVehicleId: veh.id,
              selectedVehicleColor: veh.defaultColor,
            });
            setScreen('playing');
          }}
          onBack={() => setScreen('garage')}
        />
      </div>
    );
  }

  if (screen === 'tracks') {
    return (
      <div className="h-full w-full overflow-y-auto bg-[#070D19]">
        <EnduranceTracksScreen
          profile={profile}
          scenarios={allScenarios}
          onSelectScenario={(sc, startNow) => {
            handleUpdateProfile({
              selectedScenarioId: sc.id,
              selectedWeather: sc.defaultWeather,
              ...(sc.isWaterTrack
                ? {
                    selectedModalityId: 'jetski',
                    selectedVehicleId:
                      allVehicles.find((v) => v.modalityId === 'jetski')?.id ??
                      profile.selectedVehicleId,
                  }
                : {}),
            });
            if (startNow) {
              setScreen('playing');
            }
          }}
          onOpenEditor={(scId) => {
            setEditingScenarioId(scId);
            setScreen('scenario-editor');
          }}
          onBack={() => setScreen('menu')}
        />
      </div>
    );
  }

  if (screen === 'scenario-editor') {
    return (
      <div className="h-full w-full overflow-y-auto bg-[#070D19]">
        <EnduranceScenarioEditorScreen
          scenarios={allScenarios}
          elementsCatalog={allElements}
          initialScenarioId={editingScenarioId}
          onSaveScenario={handleSaveCustomScenario}
          onDeleteScenario={handleDeleteCustomScenario}
          onRaceScenario={(sc) => {
            handleUpdateProfile({
              selectedScenarioId: sc.id,
              selectedWeather: sc.defaultWeather,
            });
            setScreen('playing');
          }}
          onBack={() => setScreen('menu')}
        />
      </div>
    );
  }

  if (screen === 'element-library') {
    return (
      <div className="h-full w-full overflow-y-auto bg-[#070D19]">
        <EnduranceElementLibraryScreen
          elements={allElements}
          onSaveElement={handleSaveCustomElement}
          onDeleteElement={handleDeleteCustomElement}
          onBack={() => setScreen('menu')}
        />
      </div>
    );
  }

  if (screen === 'settings') {
    return (
      <div className="h-full w-full overflow-y-auto bg-[#070D19]">
        <EnduranceSettingsScreen
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onBack={() => setScreen('menu')}
        />
      </div>
    );
  }

  if (screen === 'ranking') {
    return (
      <div className="h-full w-full overflow-y-auto bg-[#070D19]">
        <EnduranceRankingScreen
          records={history}
          onStartRace={() => setScreen('setup')}
          onBack={() => setScreen('menu')}
        />
      </div>
    );
  }

  if (screen === 'history') {
    return (
      <div className="h-full w-full overflow-y-auto bg-[#070D19]">
        <EnduranceHistoryScreen
          records={history}
          onClearHistory={handleClearHistory}
          onBack={() => setScreen('menu')}
        />
      </div>
    );
  }

  // MAIN MENU
  const secondaryMenuItems: {
    id: EnduranceScreen;
    label: string;
    icon: typeof Car;
  }[] = [
    { id: 'garage', label: 'GARAGEM', icon: Car },
    { id: 'tracks', label: 'ESCOLHER PISTA', icon: MapIcon },
    { id: 'scenario-editor', label: 'EDITOR DE CENÁRIOS', icon: Compass },
    { id: 'element-library', label: 'BIBLIOTECA DE ELEMENTOS', icon: Layers },
    { id: 'vehicle-customizer', label: 'PERSONALIZAR VEÍCULOS', icon: Sliders },
    { id: 'settings', label: 'CONFIGURAÇÕES', icon: Cog },
    { id: 'ranking', label: 'RANKING', icon: Trophy },
    { id: 'history', label: 'HISTÓRICO DE CORRIDAS', icon: History },
  ];

  return (
    <div
      className="relative h-full w-full overflow-y-auto bg-[#050A14] text-white flex flex-col justify-between"
      data-screen="endurance-menu-screen"
    >
      {/* Full-bleed illustrated Enduro horizon art */}
      <img
        src={enduranceHeroImg}
        alt="Estrada costeira ao pôr do sol com carros de corrida"
        className="absolute inset-0 w-full h-full object-cover object-right sm:object-center select-none pointer-events-none"
      />
      {/* Directional readability scrim preserving the right-hand racing scene */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(96deg, rgba(5,10,20,0.95) 0%, rgba(7,13,25,0.86) 44%, rgba(7,13,25,0.34) 76%, rgba(5,10,20,0.45) 100%)',
        }}
      />

      {/* Top subtle pilot strip + optional menu audio */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-5 sm:px-8 pt-5">
        <div className="flex items-center gap-2.5 bg-slate-950/75 border border-slate-700/70 rounded-xl px-3 py-1.5">
          <EnduranceAvatarIcon
            avatarId={profile.avatarId}
            customAvatarDataUrl={profile.customAvatarDataUrl}
            size={28}
          />
          <div className="leading-tight">
            <div className="text-xs font-extrabold text-white">
              {profile.name.trim() || 'Piloto'}
            </div>
            <div className="text-[11px] text-slate-300">
              {activeModality.name} · {activeVehicle.name}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleMenuMusic}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/75 hover:bg-slate-900 border border-slate-700/80 text-xs font-bold text-slate-200 cursor-pointer"
          title="Alternar música do menu"
        >
          {menuMusicActive ? (
            <Volume2 className="w-4 h-4 text-amber-400" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-400" />
          )}
          <span className="hidden sm:inline">
            {menuMusicActive ? 'Som Ativo' : 'Som Menu'}
          </span>
        </button>
      </div>

      {/* Main focal left stack */}
      <div className="relative z-10 px-5 sm:px-8 py-6 sm:py-8 max-w-2xl">
        <EnduranceLogoLockup />

        <p className="mt-3 text-sm sm:text-base text-slate-200 max-w-lg leading-relaxed">
          Ultrapasse adversários em perspectiva traseira, vença o relógio dos checkpoints sob sol, chuva ou neve e sobreviva o máximo de segundos na pista.
        </p>

        {/* Primary CTA */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={() => setScreen('setup')}
            className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-red-600 hover:bg-red-500 active:scale-[0.99] text-white font-display font-black text-lg tracking-wide shadow-xl shadow-red-950/60 transition-all cursor-pointer"
          >
            <Play className="w-5 h-5 fill-white" />
            JOGAR
          </button>

          <button
            type="button"
            onClick={() => {
              enduranceAudio.stopMusic();
              setMenuMusicActive(false);
              setScreen('playing');
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-slate-950/85 hover:bg-slate-900 border border-amber-400/70 text-amber-300 font-display font-extrabold text-sm tracking-wide transition-colors cursor-pointer"
          >
            Largada Rápida
          </button>
        </div>

        {/* All 8 remaining menu items cleanly structured in a 2-column grid */}
        <nav
          aria-label="Menu Endurance Racing"
          className="mt-5 grid grid-cols-2 sm:grid-cols-2 gap-2.5 max-w-xl"
        >
          {secondaryMenuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                data-endurance-nav={item.id}
                onClick={() => {
                  if (item.id === 'vehicle-customizer') setEditingVehicleId(undefined);
                  if (item.id === 'scenario-editor') setEditingScenarioId(undefined);
                  setScreen(item.id);
                }}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-slate-700/80 hover:border-amber-400/60 text-left text-xs font-extrabold tracking-wide text-slate-100 transition-colors cursor-pointer"
              >
                <Icon className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Quiet single-line control hint */}
      <div className="relative z-10 px-5 sm:px-8 pb-4 text-[11px] font-medium text-slate-300/85">
        Setas Dirigir/Acelerar · Espaço Ação · Esc Pausar
      </div>
    </div>
  );
}
